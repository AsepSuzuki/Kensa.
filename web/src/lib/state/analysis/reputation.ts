/**
 * Kontrak minimal untuk jalur reputasi Phase 05.
 *
 * Phase 05 hanya menguji lifecycle (consent, pembatalan, timeout, respons
 * terlambat, retry) dengan mock yang terkontrol. Skema backend final mengikuti
 * Phase 08 dan tetap menunggu keputusan provider production (DEC-10).
 */
export const DEFAULT_REPUTATION_TIMEOUT_MS = 20_000;

export type ReputationFailureCode =
	'unavailable' | 'network' | 'timeout' | 'invalid_response' | 'provider' | 'rate_limited';

export interface ReputationFailure {
	code: ReputationFailureCode;
	message: string;
	retryAfterSeconds?: number;
}

export interface ReputationResult {
	/** Nama penyedia atau sumber hasil; skema rinci ditetapkan Phase 08. */
	provider: string;
	checkedAt?: string;
	data?: unknown;
}

export interface ReputationClient {
	lookup(sha256: string, signal: AbortSignal): Promise<ReputationResult>;
}

const FAILURE_MESSAGES: Record<ReputationFailureCode, string> = {
	unavailable:
		'Pemeriksaan reputasi online belum dapat diselesaikan. Hasil pemeriksaan lokal tetap tersedia.',
	network: 'Koneksi ke layanan reputasi terputus. Hasil pemeriksaan lokal tetap tersedia.',
	timeout: 'Pemeriksaan reputasi melebihi batas waktu. Hasil pemeriksaan lokal tetap tersedia.',
	invalid_response:
		'Respons pemeriksaan reputasi tidak valid. Hasil pemeriksaan lokal tetap tersedia.',
	provider: 'Layanan reputasi sedang bermasalah. Hasil pemeriksaan lokal tetap tersedia.',
	rate_limited:
		'Batas permintaan layanan reputasi tercapai. Hasil pemeriksaan lokal tetap tersedia.'
};

export function reputationFailureMessage(code: ReputationFailureCode): string {
	return FAILURE_MESSAGES[code];
}

export function createReputationFailure(
	code: ReputationFailureCode,
	overrides: Partial<Omit<ReputationFailure, 'code'>> = {}
): ReputationFailure {
	const failure: ReputationFailure = {
		code,
		message: overrides.message ?? FAILURE_MESSAGES[code]
	};
	if (overrides.retryAfterSeconds !== undefined) {
		failure.retryAfterSeconds = overrides.retryAfterSeconds;
	}
	return failure;
}

export function isReputationResult(value: unknown): value is ReputationResult {
	if (typeof value !== 'object' || value === null) return false;
	const candidate = value as Record<string, unknown>;
	return typeof candidate.provider === 'string' && candidate.provider.trim().length > 0;
}

export function isReputationFailure(value: unknown): value is ReputationFailure {
	if (typeof value !== 'object' || value === null) return false;
	const candidate = value as Record<string, unknown>;
	return typeof candidate.code === 'string' && typeof candidate.message === 'string';
}

/**
 * Menormalkan error dari client reputasi menjadi ReputationFailure tanpa
 * membocorkan detail internal ke pengguna.
 */
export function reputationFailureFromError(error: unknown): ReputationFailure {
	if (isReputationFailure(error)) return createReputationFailure(error.code, error);
	if (typeof error === 'object' && error !== null) {
		const candidate = error as Record<string, unknown>;
		const retryAfter = candidate.retryAfterSeconds;
		const code = candidate.code;
		if (code === 'rate_limited' || code === 'timeout' || code === 'network') {
			return createReputationFailure(code, {
				retryAfterSeconds:
					typeof retryAfter === 'number' && Number.isFinite(retryAfter) && retryAfter > 0
						? Math.ceil(retryAfter)
						: undefined
			});
		}
	}
	return createReputationFailure('unavailable');
}
