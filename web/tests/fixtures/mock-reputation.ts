import type {
	ReputationClient,
	ReputationProvider,
	ReputationResult
} from '$lib/state/analysis/reputation';

export const MOCK_PROVIDER: ReputationProvider = { id: 'mock', name: 'Penyedia pengujian' };

export function notFoundResponse(provider = 'mock'): ReputationResult {
	return { provider, data: { status: 'unknown', source: 'simulation' } };
}

export interface PendingLookup {
	sha256: string;
	signal: AbortSignal;
	resolve: (result: ReputationResult) => void;
	reject: (reason?: unknown) => void;
}

/**
 * Client reputasi untuk pengujian lifecycle. Tidak ada jaringan yang disentuh
 * dan setiap respons diselesaikan secara manual oleh test.
 */
export class MockReputationClient implements ReputationClient {
	provider: ReputationProvider | null = { ...MOCK_PROVIDER };
	readonly calls: PendingLookup[] = [];

	lookup(sha256: string, signal: AbortSignal): Promise<ReputationResult> {
		return new Promise<ReputationResult>((resolve, reject) => {
			this.calls.push({ sha256, signal, resolve, reject });
		});
	}

	resolve(index = this.calls.length - 1, result: ReputationResult = notFoundResponse()): void {
		const call = this.calls[index];
		if (!call) throw new Error('Lookup reputasi belum dipanggil.');
		call.resolve(result);
	}

	reject(index = this.calls.length - 1, reason: unknown = { code: 'provider' }): void {
		const call = this.calls[index];
		if (!call) throw new Error('Lookup reputasi belum dipanggil.');
		call.reject(reason);
	}
}
