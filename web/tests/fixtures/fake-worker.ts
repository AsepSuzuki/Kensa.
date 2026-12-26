import type { AnalysisWorker } from '$lib/analysis/local-analysis';
import type { HashWorkerRequest, LocalAnalysisResult } from '$lib/analysis/types';

export const HASH_A = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
export const HASH_B = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

export class FakeWorker implements AnalysisWorker {
	readonly requests: HashWorkerRequest[] = [];
	terminated = 0;
	onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
	onerror: ((event: ErrorEvent) => void) | null = null;
	onmessageerror: ((event: MessageEvent<unknown>) => void) | null = null;

	postMessage(message: HashWorkerRequest): void {
		this.requests.push(message);
	}

	terminate(): void {
		this.terminated += 1;
	}

	emit(data: unknown): void {
		this.onmessage?.({ data } as MessageEvent<unknown>);
	}

	latestJobId(): string {
		const request = this.requests[this.requests.length - 1];
		if (!request) throw new Error('Belum ada pekerjaan Worker.');
		return request.jobId;
	}
}

export function makeResult(sha256 = HASH_A): LocalAnalysisResult {
	return {
		identification: { format: 'unknown', status: 'unknown', evidence: 'unknown' },
		extensionAnalysis: {
			originalExtension: 'txt',
			normalizedExtension: 'txt',
			comparison: 'not_comparable',
			misleadingDoubleExtension: false,
			finding: null
		},
		sha256,
		bytesProcessed: 3,
		totalBytes: 3,
		durationMs: 5
	};
}

export function completeMessage(jobId: string, sha256 = HASH_A, totalBytes = 3) {
	return {
		type: 'complete' as const,
		jobId,
		...makeResult(sha256),
		bytesProcessed: totalBytes,
		totalBytes
	};
}
