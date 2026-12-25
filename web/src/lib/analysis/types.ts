export type LocalAnalysisErrorCode =
	| 'unsupported'
	| 'worker_start'
	| 'worker_runtime'
	| 'file_read'
	| 'library'
	| 'hash'
	| 'invalid_result'
	| 'timeout';

export interface LocalAnalysisError {
	code: LocalAnalysisErrorCode;
	message: string;
}

export interface LocalAnalysisProgress {
	bytesProcessed: number;
	totalBytes: number;
	percent: number;
}

export interface LocalAnalysisResult {
	sha256: string;
	bytesProcessed: number;
	totalBytes: number;
	durationMs: number;
}

export interface LocalAnalysisCallbacks {
	onProgress?: (progress: LocalAnalysisProgress) => void;
	onComplete?: (result: LocalAnalysisResult) => void;
	onError?: (error: LocalAnalysisError) => void;
}

export interface HashWorkerStartRequest {
	type: 'start';
	jobId: string;
	file: File;
}

export type HashWorkerRequest = HashWorkerStartRequest;

export type HashWorkerResponse =
	| {
			type: 'progress';
			jobId: string;
			bytesProcessed: number;
			totalBytes: number;
	  }
	| {
			type: 'complete';
			jobId: string;
			sha256: string;
			bytesProcessed: number;
			totalBytes: number;
	  }
	| {
			type: 'error';
			jobId: string;
			code: LocalAnalysisErrorCode;
			message: string;
	  };
