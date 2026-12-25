import { hashBlobIncremental, LocalAnalysisFailure } from '$lib/analysis/sha256';
import type {
	HashWorkerRequest,
	HashWorkerResponse,
	LocalAnalysisErrorCode
} from '$lib/analysis/types';

interface WorkerScope {
	onmessage: ((event: MessageEvent<HashWorkerRequest>) => void) | null;
	postMessage(message: HashWorkerResponse): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
	const request = event.data;
	if (!request || request.type !== 'start') return;
	void runHash(request);
};

async function runHash(request: HashWorkerRequest) {
	const send = (message: HashWorkerResponse) => scope.postMessage(message);

	try {
		const result = await hashBlobIncremental(request.file, {
			onProgress: (bytesProcessed, totalBytes) => {
				send({ type: 'progress', jobId: request.jobId, bytesProcessed, totalBytes });
			}
		});

		send({
			type: 'complete',
			jobId: request.jobId,
			sha256: result.sha256,
			bytesProcessed: result.bytesProcessed,
			totalBytes: result.totalBytes
		});
	} catch (error) {
		const code: LocalAnalysisErrorCode =
			error instanceof LocalAnalysisFailure ? error.code : 'hash';
		send({
			type: 'error',
			jobId: request.jobId,
			code,
			message: error instanceof Error ? error.message : 'Penghitungan SHA-256 gagal.'
		});
	}
}
