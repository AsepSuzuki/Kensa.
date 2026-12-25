import type { ExtensionAnalysis, FileIdentification } from './identification/types';

export const stageLabels = {
	preparing: 'Mempersiapkan pemeriksaan',
	identifying: 'Mengenali format file',
	inspecting_container: 'Memeriksa struktur ZIP',
	checking_extension: 'Memeriksa kesesuaian ekstensi',
	hashing: 'Menghitung SHA-256 secara bertahap'
};
export type LocalAnalysisStage = keyof typeof stageLabels;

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
	identification: FileIdentification;
	extensionAnalysis: ExtensionAnalysis;
	sha256: string;
	bytesProcessed: number;
	totalBytes: number;
	durationMs: number;
}

export interface LocalAnalysisCallbacks {
	onStage?: (stage: LocalAnalysisStage) => void;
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
	| { type: 'stage'; jobId: string; stage: LocalAnalysisStage }
	| {
			type: 'progress';
			jobId: string;
			bytesProcessed: number;
			totalBytes: number;
	  }
	| {
			type: 'complete';
			jobId: string;
			identification: FileIdentification;
			extensionAnalysis: ExtensionAnalysis;
			sha256: string;
			bytesProcessed: number;
			totalBytes: number;
	  }
	| {
			type: 'error';
			jobId: string;
			code: LocalAnalysisErrorCode;
	  };
