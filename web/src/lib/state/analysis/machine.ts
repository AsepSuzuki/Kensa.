import type { LocalAnalysisError } from '$lib/analysis/types';
import type { AnalysisEvent } from './events';
import { createReputationFailure } from './reputation';
import type {
	AnalysisState,
	AnalysisStateBase,
	AnalysisStatus,
	AnalyzingAnalysisState
} from './types';
import { ANALYSIS_STATUSES, INITIAL_ANALYSIS_STATE } from './types';

const TIMEOUT_ERROR: LocalAnalysisError = {
	code: 'timeout',
	message:
		'Analisis melebihi batas waktu 30 detik dan telah dihentikan. Coba lagi atau pilih file lain.'
};

function idleUnlessAlready(state: AnalysisState): AnalysisState {
	return state.status === 'idle' ? state : INITIAL_ANALYSIS_STATE;
}

function createAnalyzing(
	analysisId: string,
	state: Pick<AnalysisStateBase, 'metadata'> & { file: File }
): AnalyzingAnalysisState {
	return {
		status: 'analyzing',
		analysisId,
		file: state.file,
		metadata: state.metadata,
		stage: 'preparing',
		progress: {
			bytesProcessed: 0,
			totalBytes: state.file.size,
			percent: 0
		},
		inspectedContainer: false
	};
}

/**
 * Fungsi transisi murni untuk Analysis State Machine.
 *
 * - Tidak melakukan I/O, membuat Worker, memanggil jaringan, atau mengakses DOM.
 * - Event yang tidak valid atau milik proses lain dikembalikan sebagai state
 *   yang sama (identity), sehingga aman dipanggil berulang.
 * - Penghentian resource (Worker, timer, request) dilakukan controller/lifecycle.
 */
export function transition(state: AnalysisState, event: AnalysisEvent): AnalysisState {
	switch (event.type) {
		case 'FILE_SELECTED': {
			if (!event.analysisId) return state;
			return {
				status: 'selected',
				analysisId: event.analysisId,
				file: event.file,
				metadata: event.metadata,
				validated: false
			};
		}

		case 'VALIDATION_STARTED': {
			if (state.status !== 'selected') return state;
			return {
				status: 'validating',
				analysisId: state.analysisId,
				file: state.file,
				metadata: state.metadata
			};
		}

		case 'VALIDATION_SUCCEEDED': {
			if (state.status !== 'validating') return state;
			return {
				status: 'selected',
				analysisId: state.analysisId,
				file: state.file,
				metadata: state.metadata,
				validated: true
			};
		}

		case 'VALIDATION_REJECTED': {
			if (state.status !== 'validating') return state;
			return INITIAL_ANALYSIS_STATE;
		}

		case 'START_ANALYSIS': {
			if (state.status !== 'selected' || !state.validated) return state;
			return createAnalyzing(state.analysisId, state);
		}

		case 'STAGE_CHANGED': {
			if (state.status !== 'analyzing' || state.analysisId !== event.analysisId) return state;
			if (
				state.stage === event.stage &&
				(state.inspectedContainer || event.stage !== 'inspecting_container')
			) {
				return state;
			}
			return {
				...state,
				stage: event.stage,
				inspectedContainer: state.inspectedContainer || event.stage === 'inspecting_container'
			};
		}

		case 'HASH_PROGRESS': {
			if (state.status !== 'analyzing' || state.analysisId !== event.analysisId) return state;
			const totalBytes = state.progress.totalBytes;
			const requested = Number.isFinite(event.progress.bytesProcessed)
				? Math.floor(event.progress.bytesProcessed)
				: 0;
			const clampedBytes = Math.max(0, Math.min(totalBytes, requested));
			const bytesProcessed = Math.max(state.progress.bytesProcessed, clampedBytes);
			const computedPercent =
				totalBytes > 0 ? Math.min(100, Math.floor((bytesProcessed / totalBytes) * 100)) : 0;
			const percent = Math.max(state.progress.percent, computedPercent);
			if (bytesProcessed === state.progress.bytesProcessed && percent === state.progress.percent) {
				return state;
			}
			return {
				...state,
				progress: { bytesProcessed, totalBytes, percent }
			};
		}

		case 'LOCAL_SUCCEEDED': {
			if (state.status !== 'analyzing' || state.analysisId !== event.analysisId) return state;
			return {
				status: 'local_ready',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: event.result
			};
		}

		case 'LOCAL_FAILED':
		case 'LOCAL_TIMEOUT': {
			if (state.status !== 'analyzing' || state.analysisId !== event.analysisId) return state;
			const error = event.type === 'LOCAL_TIMEOUT' ? (event.error ?? TIMEOUT_ERROR) : event.error;
			return {
				status: 'failed',
				analysisId: state.analysisId,
				file: state.file,
				metadata: state.metadata,
				error,
				stage: state.stage,
				progress: state.progress,
				inspectedContainer: state.inspectedContainer
			};
		}

		case 'REQUEST_REPUTATION': {
			if (state.status !== 'local_ready') return state;
			return {
				status: 'awaiting_consent',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result
			};
		}

		case 'APPROVE_CONSENT': {
			if (state.status !== 'awaiting_consent' || !event.requestId) return state;
			return {
				status: 'checking_reputation',
				analysisId: state.analysisId,
				requestId: event.requestId,
				metadata: state.metadata,
				result: state.result
			};
		}

		case 'DECLINE_CONSENT':
		case 'DISMISS_CONSENT': {
			if (state.status !== 'awaiting_consent') return state;
			return {
				status: 'local_ready',
				...(event.type === 'DECLINE_CONSENT' ? { reputationDeclined: true } : {}),
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result
			};
		}

		case 'REPUTATION_SUCCEEDED': {
			if (
				state.status !== 'checking_reputation' ||
				state.analysisId !== event.analysisId ||
				state.requestId !== event.requestId
			) {
				return state;
			}
			return {
				status: 'completed',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result,
				reputation: event.reputation
			};
		}

		case 'REPUTATION_FAILED':
		case 'REPUTATION_TIMEOUT': {
			if (
				state.status !== 'checking_reputation' ||
				state.analysisId !== event.analysisId ||
				state.requestId !== event.requestId
			) {
				return state;
			}
			const error =
				event.type === 'REPUTATION_TIMEOUT'
					? (event.error ?? createReputationFailure('timeout'))
					: event.error;
			return {
				status: 'partial',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result,
				error
			};
		}

		case 'RETRY_REPUTATION': {
			if (state.status !== 'partial') return state;
			return {
				status: 'awaiting_consent',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result
			};
		}

		case 'USE_LOCAL_RESULT': {
			if (state.status !== 'partial') return state;
			return {
				status: 'local_ready',
				analysisId: state.analysisId,
				metadata: state.metadata,
				result: state.result
			};
		}

		case 'CANCEL': {
			if (state.status === 'cancelled') return state;
			if (state.status !== 'analyzing' && state.status !== 'checking_reputation') return state;
			return { status: 'cancelled' };
		}

		case 'CLEAR_RESULTS': {
			return idleUnlessAlready(state);
		}

		case 'RETRY_LOCAL': {
			if (state.status !== 'failed' || !state.file || !event.analysisId) return state;
			return createAnalyzing(event.analysisId, {
				metadata: state.metadata,
				file: state.file
			});
		}

		case 'RETURN_TO_SCANNER': {
			if (state.status === 'cancelled' || state.status === 'failed') {
				return INITIAL_ANALYSIS_STATE;
			}
			return state;
		}

		case 'PICK_ANOTHER_FILE': {
			return idleUnlessAlready(state);
		}

		default: {
			const exhaustive: never = event;
			void exhaustive;
			return state;
		}
	}
}

/** Identitas proses aktif; null untuk Idle/Cancelled. */
export function activeAnalysisId(state: AnalysisState): string | null {
	return state.status === 'idle' || state.status === 'cancelled' ? null : state.analysisId;
}

export function isAnalysisStatus(value: unknown): value is AnalysisStatus {
	return typeof value === 'string' && (ANALYSIS_STATUSES as readonly string[]).includes(value);
}

// Re-export kecil agar pemakai machine tidak perlu mengimpor dua modul.
export { INITIAL_ANALYSIS_STATE };
export type { AnalysisState };
