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
 * Sebelas state resmi Analysis State Machine (PRD §14 / MVP §5).
 * Nilai status tidak boleh dicampur dengan status identifikasi, temuan
 * ekstensi, status risiko, atau nama layar UI.
 */
export const ANALYSIS_STATUSES = [
	'idle',
	'selected',
	'validating',
	'analyzing',
	'local_ready',
	'awaiting_consent',
	'checking_reputation',
	'completed',
	'partial',
	'failed',
	'cancelled'
] as const;

export type AnalysisStatus = (typeof ANALYSIS_STATUSES)[number];

export interface AnalysisStateBase {
	analysisId: string;
	metadata: SelectedFile;
}

export interface SelectedAnalysisState extends AnalysisStateBase {
	status: 'selected';
	file: File;
	validated: boolean;
}

export interface ValidatingAnalysisState extends AnalysisStateBase {
	status: 'validating';
	file: File;
}

export interface AnalyzingAnalysisState extends AnalysisStateBase {
	status: 'analyzing';
	file: File;
	stage: LocalAnalysisStage;
	progress: LocalAnalysisProgress;
	inspectedContainer: boolean;
}

export interface LocalReadyAnalysisState extends AnalysisStateBase {
	status: 'local_ready';
	result: LocalAnalysisResult;
	reputationDeclined?: true;
}

export interface AwaitingConsentAnalysisState extends AnalysisStateBase {
	status: 'awaiting_consent';
	result: LocalAnalysisResult;
	provider: ReputationProvider;
}

export interface CheckingReputationAnalysisState extends AnalysisStateBase {
	status: 'checking_reputation';
	requestId: string;
	result: LocalAnalysisResult;
}

export interface CompletedAnalysisState extends AnalysisStateBase {
	status: 'completed';
	result: LocalAnalysisResult;
	reputation: ReputationReport;
}

export interface PartialAnalysisState extends AnalysisStateBase {
	status: 'partial';
	result: LocalAnalysisResult;
	error: ReputationFailure;
}

export interface FailedAnalysisState extends AnalysisStateBase {
	status: 'failed';
	file: File | null;
	error: LocalAnalysisError;
	stage: LocalAnalysisStage;
	progress: LocalAnalysisProgress;
	inspectedContainer: boolean;
}

export interface IdleAnalysisState {
	status: 'idle';
}

export interface CancelledAnalysisState {
	status: 'cancelled';
}

export type AnalysisState =
	| IdleAnalysisState
	| SelectedAnalysisState
	| ValidatingAnalysisState
	| AnalyzingAnalysisState
	| LocalReadyAnalysisState
	| AwaitingConsentAnalysisState
	| CheckingReputationAnalysisState
	| CompletedAnalysisState
	| PartialAnalysisState
	| FailedAnalysisState
	| CancelledAnalysisState;

/** State yang masih menyimpan referensi File pengguna. */
export type AnalysisStateWithFile =
	| SelectedAnalysisState
	| ValidatingAnalysisState
	| AnalyzingAnalysisState
	| (FailedAnalysisState & { file: File });

/** State yang sudah memiliki hasil analisis lokal tervalidasi. */
export type AnalysisStateWithResult =
	| LocalReadyAnalysisState
	| AwaitingConsentAnalysisState
	| CheckingReputationAnalysisState
	| CompletedAnalysisState
	| PartialAnalysisState;

export const INITIAL_ANALYSIS_STATE: AnalysisState = { status: 'idle' };

export function hasAnalysisFile(state: AnalysisState): state is AnalysisStateWithFile {
	if (state.status === 'failed') return state.file !== null;
	return (
		(state.status === 'selected' ||
			state.status === 'validating' ||
			state.status === 'analyzing') &&
		state.file instanceof File
	);
}

export function hasAnalysisResult(state: AnalysisState): state is AnalysisStateWithResult {
	return (
		state.status === 'local_ready' ||
		state.status === 'awaiting_consent' ||
		state.status === 'checking_reputation' ||
		state.status === 'completed' ||
		state.status === 'partial'
	);
}
