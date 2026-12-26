import type {
	LocalAnalysisError,
	LocalAnalysisProgress,
	LocalAnalysisResult,
	LocalAnalysisStage
} from '$lib/analysis/types';
import type { SelectedFile } from '$lib/types';
import type { ReputationReport } from '$lib/analysis/risk/reputation';
import type { ReputationFailure, ReputationProvider } from './reputation';

/**
 * Semua kejadian yang dapat mengubah Analysis State Machine.
 *
 * Event asinkron (Worker maupun reputasi) wajib membawa identitas proses.
 * State machine akan mengabaikan event yang identitasnya tidak cocok dengan
 * proses aktif, sehingga respons terlambat tidak dapat mencampur hasil.
 */
export type AnalysisEvent =
	| {
			type: 'FILE_SELECTED';
			analysisId: string;
			file: File;
			metadata: SelectedFile;
	  }
	| { type: 'VALIDATION_STARTED' }
	| { type: 'VALIDATION_SUCCEEDED' }
	| { type: 'VALIDATION_REJECTED'; message?: string }
	| { type: 'START_ANALYSIS' }
	| {
			type: 'STAGE_CHANGED';
			analysisId: string;
			stage: LocalAnalysisStage;
	  }
	| {
			type: 'HASH_PROGRESS';
			analysisId: string;
			progress: LocalAnalysisProgress;
	  }
	| {
			type: 'LOCAL_SUCCEEDED';
			analysisId: string;
			result: LocalAnalysisResult;
	  }
	| {
			type: 'LOCAL_FAILED';
			analysisId: string;
			error: LocalAnalysisError;
	  }
	| {
			type: 'LOCAL_TIMEOUT';
			analysisId: string;
			error?: LocalAnalysisError;
	  }
	| { type: 'REQUEST_REPUTATION'; provider: ReputationProvider }
	| { type: 'APPROVE_CONSENT'; requestId: string }
	| { type: 'DECLINE_CONSENT' }
	| { type: 'DISMISS_CONSENT' }
	| {
			type: 'REPUTATION_SUCCEEDED';
			analysisId: string;
			requestId: string;
			reputation: ReputationReport;
	  }
	| {
			type: 'REPUTATION_FAILED';
			analysisId: string;
			requestId: string;
			error: ReputationFailure;
	  }
	| {
			type: 'REPUTATION_TIMEOUT';
			analysisId: string;
			requestId: string;
			error?: ReputationFailure;
	  }
	| { type: 'RETRY_REPUTATION'; provider: ReputationProvider }
	| { type: 'USE_LOCAL_RESULT' }
	| { type: 'CANCEL' }
	| { type: 'CLEAR_RESULTS' }
	| {
			type: 'RETRY_LOCAL';
			/** Identitas proses baru untuk percobaan ulang. */
			analysisId: string;
	  }
	| { type: 'RETURN_TO_SCANNER' }
	| { type: 'PICK_ANOTHER_FILE' };

export type AnalysisEventType = AnalysisEvent['type'];
