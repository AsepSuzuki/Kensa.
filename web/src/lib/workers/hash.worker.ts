import { identifyFile } from '$lib/analysis/identification/identify-file';
import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { hashBlobIncremental, LocalAnalysisFailure } from '$lib/analysis/sha256';
import type {
	HashWorkerRequest,
	HashWorkerResponse,
	LocalAnalysisStage,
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
	void analyze(request);
};

async function analyze(request: HashWorkerRequest) {
	const send = (message: HashWorkerResponse) => scope.postMessage(message);
	const stage = (stage: LocalAnalysisStage) => send({ type: 'stage', jobId: request.jobId, stage });

	try {
		stage('identifying');
		const identification = await identifyFile(request.file, {
			onInspectingContainer: () => stage('inspecting_container')
		});
		stage('checking_extension');
		const extensionAnalysis = analyzeExtension(request.file.name, identification);
		stage('hashing');
		const result = await hashBlobIncremental(request.file, {
			onProgress: (bytesProcessed, totalBytes) => {
				send({ type: 'progress', jobId: request.jobId, bytesProcessed, totalBytes });
			}
		});

		send({
			type: 'complete',
			identification,
			extensionAnalysis,
			jobId: request.jobId,
			sha256: result.sha256,
			bytesProcessed: result.bytesProcessed,
			totalBytes: result.totalBytes
		});
	} catch (error) {
		const code: LocalAnalysisErrorCode =
			error instanceof LocalAnalysisFailure ? error.code : 'worker_runtime';
		send({ type: 'error', jobId: request.jobId, code });
	}
}
