import { readReputationReport, type ReputationReport } from '$lib/analysis/risk/reputation';
import {
	DEFAULT_REPUTATION_TIMEOUT_MS,
	createReputationFailure,
	isReputationResult,
	reputationFailureFromError,
	type ReputationClient,
	type ReputationFailure,
	type ReputationResult
} from './reputation';

export interface ReputationCallbacks {
	onSuccess(result: ReputationReport): void;
	onFailure(failure: ReputationFailure): void;
}

export interface ReputationStartOptions {
	timeoutMs?: number;
}

/**
 * Satu percobaan pemeriksaan reputasi yang dapat dibatalkan.
 *
 * Tanggung jawab:
 * - membuat AbortController dan meneruskan signal ke client;
 * - memasang timeout (default 20 detik sesuai MVP §11.4);
 * - mengabaikan hasil/gagal yang tiba setelah pembatalan, timeout, atau
 *   penggantian percobaan;
 * - membersihkan timer dan listener saat selesai.
 */
export class ReputationSession {
	private active: {
		controller: AbortController;
		timer: ReturnType<typeof setTimeout>;
	} | null = null;
	private disposed = false;

	get isActive(): boolean {
		return this.active !== null;
	}

	start(
		client: ReputationClient,
		sha256: string,
		options: ReputationStartOptions = {},
		callbacks: ReputationCallbacks
	): boolean {
		if (this.disposed || this.active !== null) return false;

		const controller = new AbortController();
		let settled = false;

		const release = (): boolean => {
			const current = this.active;
			if (!current || current.controller !== controller) return false;
			clearTimeout(current.timer);
			this.active = null;
			return true;
		};

		const timer = setTimeout(() => {
			if (settled || this.active?.controller !== controller) return;
			settled = true;
			release();
			controller.abort();
			callbacks.onFailure(createReputationFailure('timeout'));
		}, options.timeoutMs ?? DEFAULT_REPUTATION_TIMEOUT_MS);

		this.active = { controller, timer };

		let request: Promise<ReputationResult>;
		try {
			request = client.lookup(sha256, controller.signal);
		} catch (error) {
			if (!settled && this.active?.controller === controller) {
				settled = true;
				release();
				callbacks.onFailure(reputationFailureFromError(error));
			}
			return true;
		}

		Promise.resolve(request).then(
			(result) => {
				if (settled || this.active?.controller !== controller) return;
				settled = true;
				release();
				const report = isReputationResult(result)
					? readReputationReport(result.provider, result.data)
					: null;
				if (!report) {
					callbacks.onFailure(createReputationFailure('invalid_response'));
					return;
				}
				callbacks.onSuccess(report);
			},
			(error: unknown) => {
				if (settled || this.active?.controller !== controller) return;
				settled = true;
				release();
				callbacks.onFailure(reputationFailureFromError(error));
			}
		);

		return true;
	}

	cancel(): void {
		const current = this.active;
		if (!current) return;
		this.active = null;
		clearTimeout(current.timer);
		current.controller.abort();
	}

	dispose(): void {
		this.disposed = true;
		this.cancel();
	}
}

export function formatProcessId(prefix: string, sequence: number): string {
	return `${prefix}-${String(sequence).padStart(3, '0')}`;
}
