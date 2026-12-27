import { DATA_UJI_IDS, SIMULATION_IDS, getScenario, qa } from '$lib/fixtures/scenarios';
import { simulate, assessPreviewRisk } from '$lib/fixtures/risk-preview';
import { isPreviewScreen } from '$lib/fixtures/preview';
import { SvelteURL, SvelteURLSearchParams } from 'svelte/reactivity';
import type {
	FileSelection,
	Screen,
	ScenarioId,
	SelectedFile,
	StatusTone,
	ToastState
} from '$lib/types';
import { LocalAnalysisService, localAnalysisErrorMessage } from '$lib/analysis/local-analysis';
import { isSha256Hex } from '$lib/analysis/sha256';
import { assessRisk } from '$lib/analysis/risk/assess-risk';
import type {
	LocalAnalysisError,
	LocalAnalysisResult,
	LocalAnalysisStage
} from '$lib/analysis/types';
import { validateFileSelection } from '$lib/utils/format';
import { transition } from './analysis/machine';
import type { AnalysisEvent } from './analysis/events';
import type { AnalysisState, AwaitingConsentAnalysisState } from './analysis/types';
import { INITIAL_ANALYSIS_STATE, hasAnalysisResult } from './analysis/types';
import {
	DEFAULT_REPUTATION_TIMEOUT_MS,
	type ReputationClient,
	type ReputationProvider
} from './analysis/reputation';
import { ReputationSession, formatProcessId } from './analysis/lifecycle';

const DEFAULT_SCENARIO: ScenarioId = 'suspicious';
const DEFAULT_SIM_SCENARIO: ScenarioId = 'sim-eicar';
const REPUTATION_UNAVAILABLE = 'Pemeriksaan reputasi online belum tersedia.';

type ProgressPhase = 'idle' | 'running' | 'paused' | 'done' | 'error';

function clearTimer(timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval> | null) {
	if (timer !== null) clearTimeout(timer);
}

export interface KensaControllerOptions {
	analysisService?: LocalAnalysisService;
	reputationClient?: ReputationClient | null;
	reputationTimeoutMs?: number;
	now?: () => number;
}

export class KensaController {
	preview = $state(false);
	screen = $state<Screen>('scanner');
	scenarioId = $state<ScenarioId>(DEFAULT_SCENARIO);
	simScenarioId = $state<ScenarioId>(DEFAULT_SIM_SCENARIO);
	/**
	 * Satu sumber kebenaran untuk pemeriksaan file pengguna asli.
	 * Jalur pratinjau QA (/pratinjau) memakai state terpisah di bawah.
	 */
	analysisState = $state.raw<AnalysisState>(INITIAL_ANALYSIS_STATE);
	errorMessage = $state('');
	showApkPreview = $state(false);
	toast = $state<ToastState | null>(null);

	// State khusus pratinjau QA; tidak pernah dipakai untuk file pengguna asli.
	private fixtureSelection = $state<FileSelection | null>(null);
	private previewProgress = $state(0);
	private previewPhase = $state<ProgressPhase>('idle');
	private previewStage = $state<LocalAnalysisStage>('preparing');
	private previewInspectedContainer = $state(false);
	private simulationDetails = $state(false);
	private simulatedAnalysisId = $state<string | null>(null);

	private previewTimer: ReturnType<typeof setInterval> | null = null;
	private toastTimer: ReturnType<typeof setTimeout> | null = null;
	private previewRunToken = 0;
	private analysisCounter = 0;
	private reputationCounter = 0;
	private toastCounter = 0;
	private readonly analysisService: LocalAnalysisService;
	private readonly reputationClient: ReputationClient | null;
	private readonly reputationTimeoutMs: number;
	private readonly now: () => number;
	private readonly reputationSession = new ReputationSession();

	constructor(preview = false, options: KensaControllerOptions = {}) {
		this.preview = preview && !!qa;
		this.analysisService = options.analysisService ?? new LocalAnalysisService();
		this.reputationClient = options.reputationClient ?? null;
		this.reputationTimeoutMs = options.reputationTimeoutMs ?? DEFAULT_REPUTATION_TIMEOUT_MS;
		this.now = options.now ?? Date.now;
	}

	scenario = $derived.by(() => {
		if (
			this.screen === 'simulation' ||
			(['details', 'detection'].includes(this.screen) && this.simulationDetails)
		) {
			return getScenario(this.simScenarioId);
		}
		if (this.screen === 'partial') return getScenario('partial');
		return getScenario(this.scenarioId);
	});

	simulatingFile = $derived(
		this.analysisState.status === 'local_ready' &&
			this.analysisState.analysisId === this.simulatedAnalysisId
	);

	private localSelection = $derived.by((): FileSelection | null => {
		const state = this.analysisState;
		if (state.status === 'idle' || state.status === 'cancelled') return null;
		return {
			source: 'local',
			file: 'file' in state ? state.file : null,
			metadata: state.metadata
		};
	});

	selection = $derived<FileSelection | null>(this.localSelection ?? this.fixtureSelection);

	selectedFile = $derived<SelectedFile | null>(this.selection?.metadata ?? null);

	isLocalSelection = $derived(this.selection?.source === 'local');

	private usePreviewProgress = $derived(
		this.fixtureSelection !== null ||
			(this.analysisState.status === 'idle' && this.screen === 'progress')
	);

	private actualProgress = $derived.by(() => {
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'failed') {
			return state.progress.percent;
		}
		if (hasAnalysisResult(state)) return 100;
		return 0;
	});

	progress = $derived(this.usePreviewProgress ? this.previewProgress : this.actualProgress);

	private actualProgressPhase = $derived.by((): ProgressPhase => {
		const state = this.analysisState;
		switch (state.status) {
			case 'analyzing':
			case 'checking_reputation':
				return 'running';
			case 'local_ready':
			case 'awaiting_consent':
			case 'completed':
			case 'partial':
				return 'done';
			case 'failed':
				return 'error';
			default:
				return 'idle';
		}
	});

	progressPhase = $derived(this.usePreviewProgress ? this.previewPhase : this.actualProgressPhase);

	progressBytes = $derived.by(() => {
		if (this.usePreviewProgress) return 0;
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'failed') {
			return state.progress.bytesProcessed;
		}
		if (hasAnalysisResult(state)) return state.result.bytesProcessed;
		return 0;
	});

	progressTotalBytes = $derived.by(() => {
		if (this.usePreviewProgress) return 0;
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'failed') {
			return state.progress.totalBytes;
		}
		if (hasAnalysisResult(state)) return state.result.totalBytes;
		return 0;
	});

	localStage = $derived.by((): LocalAnalysisStage => {
		if (this.usePreviewProgress) return this.previewStage;
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'failed') return state.stage;
		return 'preparing';
	});

	inspectedContainer = $derived.by(() => {
		if (this.usePreviewProgress) return this.previewInspectedContainer;
		const state = this.analysisState;
		return state.status === 'analyzing' || state.status === 'failed'
			? state.inspectedContainer
			: false;
	});

	localHash = $derived<LocalAnalysisResult | null>(
		this.usePreviewProgress
			? null
			: hasAnalysisResult(this.analysisState)
				? this.analysisState.result
				: null
	);

	isSimulation = $derived(
		this.simulatingFile ||
			this.screen === 'simulation' ||
			(this.preview && !this.isLocalSelection && Boolean(this.scenario.simulation))
	);

	simulationAssessment = $derived(
		this.simulatingFile && this.localHash
			? simulate(this.localHash, this.localHash.sha256)
			: this.isSimulation
				? assessPreviewRisk(this.scenario)
				: null
	);

	riskAssessment = $derived.by(() => {
		const state = this.analysisState;
		if (!hasAnalysisResult(state)) return null;
		switch (state.status) {
			case 'completed':
				return assessRisk(state.result, state.reputation, this.now());
			case 'partial':
				return assessRisk(state.result, { kind: 'failed' }, this.now());
			case 'local_ready':
				return assessRisk(
					state.result,
					{ kind: state.reputationDeclined ? 'declined' : 'not_requested' },
					this.now()
				);
			default:
				return assessRisk(state.result, { kind: 'not_requested' }, this.now());
		}
	});

	reportAssessment = $derived(this.simulationAssessment ?? this.riskAssessment);

	canOpenDetection = $derived(
		this.reportAssessment?.reputation?.kind === 'available' &&
			Boolean(this.reportAssessment.reputation.detections?.length)
	);

	localError = $derived<LocalAnalysisError | null>(
		this.usePreviewProgress
			? null
			: this.analysisState.status === 'failed'
				? this.analysisState.error
				: null
	);

	isAnalyzing = $derived(this.screen === 'progress' && this.progressPhase === 'running');

	pendingConsent = $derived(
		this.analysisState.status === 'awaiting_consent' ? this.analysisState : null
	);

	isAwaitingConsent = $derived(this.pendingConsent !== null);

	offersReputation = $derived.by(() => {
		const state = this.analysisState;
		return (
			(state.status === 'local_ready' || state.status === 'awaiting_consent') &&
			this.reputationTarget(state.result) !== null
		);
	});

	isCheckingReputation = $derived(this.analysisState.status === 'checking_reputation');

	localPartial = $derived.by(() => {
		const state = this.analysisState;
		if (state.status !== 'partial') return null;
		return { metadata: state.metadata, result: state.result, error: state.error };
	});

	canRetryLocal = $derived(
		!this.usePreviewProgress &&
			this.analysisState.status === 'failed' &&
			this.analysisState.file !== null &&
			this.analysisState.error.code !== 'unsupported' &&
			this.screen === 'progress'
	);

	localErrorCode = $derived(
		!this.usePreviewProgress && this.analysisState.status === 'failed'
			? this.analysisState.error.code
			: null
	);

	wideContent = $derived(
		['report', 'consent', 'details', 'detection', 'error', 'partial', 'simulation'].includes(
			this.screen
		)
	);

	showNav = $derived(
		!['progress', 'consent', 'cancelled', 'simulation', 'error'].includes(this.screen)
	);

	activeNav = $derived<'scanner' | 'privacy'>(this.screen === 'privacy' ? 'privacy' : 'scanner');

	isScannerLayout = $derived(this.screen === 'scanner');

	modeBadge = $derived.by(() => {
		if (this.simulatingFile) return 'simulation' as const;
		if (this.analysisState.status !== 'idle' && this.analysisState.status !== 'cancelled') {
			if (
				this.analysisState.status === 'completed' ||
				this.analysisState.status === 'checking_reputation'
			) {
				return 'local-reputation' as const;
			}
			return 'local' as const;
		}
		if (this.screen === 'error') return 'offline' as const;
		if (!this.preview) return 'local' as const;
		if (this.screen === 'simulation' || this.scenario.simulation) return 'simulation' as const;
		if (
			(this.screen === 'selected' || this.screen === 'progress') &&
			this.selection?.source === 'local'
		) {
			return 'local' as const;
		}
		if (
			(this.screen === 'details' || this.screen === 'report') &&
			this.selection?.source === 'local'
		) {
			return 'local' as const;
		}
		if (this.scenario.coverage === 'local_and_reputation' && this.screen !== 'partial') {
			return 'local-reputation' as const;
		}
		return 'local' as const;
	});

	statusIcon = $derived.by(() => {
		const tone: StatusTone = this.scenario.tone;
		if (this.scenario.riskStatus === 'no_detection') return 'check' as const;
		if (this.scenario.riskStatus === 'informational' || this.scenario.riskStatus === 'partial') {
			return 'info' as const;
		}
		if (this.scenario.riskStatus === 'unknown') return 'eye' as const;
		void tone;
		return 'alert' as const;
	});

	// ---------- Lifecycle & cleanup ----------

	private nextAnalysisId(): string {
		this.analysisCounter += 1;
		return formatProcessId('analysis', this.analysisCounter);
	}

	private nextRequestId(): string {
		this.reputationCounter += 1;
		return formatProcessId('reputation', this.reputationCounter);
	}

	private dispatch(event: AnalysisEvent): void {
		this.analysisState = transition(this.analysisState, event);
	}

	private cleanupActiveProcess(): void {
		this.analysisService.cancel();
		this.reputationSession.cancel();
	}

	private stopPreviewTimer(): void {
		if (this.previewTimer !== null) {
			clearInterval(this.previewTimer);
			this.previewTimer = null;
		}
		this.previewRunToken += 1;
	}

	private resetPreviewState(): void {
		this.simulatedAnalysisId = null;
		this.stopPreviewTimer();
		this.simulationDetails = false;
		this.fixtureSelection = null;
		this.previewProgress = 0;
		this.previewPhase = 'idle';
		this.previewStage = 'preparing';
		this.previewInspectedContainer = false;
	}

	private resetAllAnalysis(): void {
		this.cleanupActiveProcess();
		this.resetPreviewState();
		if (this.analysisState.status !== 'idle') {
			this.analysisState = transition(this.analysisState, { type: 'CLEAR_RESULTS' });
		}
		this.errorMessage = '';
	}

	private clearToast(): void {
		clearTimer(this.toastTimer);
		this.toastTimer = null;
		this.toast = null;
	}

	// ---------- Navigasi / alur ----------

	goScanner() {
		this.resetAllAnalysis();
		this.clearToast();
		this.screen = 'scanner';
	}

	goPrivacy() {
		this.resetAllAnalysis();
		this.clearToast();
		this.screen = 'privacy';
	}

	acceptFiles(files: File[]) {
		this.clearToast();
		const result = validateFileSelection(files);
		if (!result.ok) {
			this.resetAllAnalysis();
			this.errorMessage = result.message;
			this.screen = 'scanner';
			return;
		}

		this.resetAllAnalysis();
		const file = files[0];
		let next = transition(this.analysisState, {
			type: 'FILE_SELECTED',
			analysisId: this.nextAnalysisId(),
			file,
			metadata: result.file
		});
		next = transition(next, { type: 'VALIDATION_STARTED' });
		next = transition(next, { type: 'VALIDATION_SUCCEEDED' });
		this.analysisState = next;
		this.screen = 'selected';
	}

	selectFixture(id: ScenarioId) {
		const scenario = getScenario(id);
		if (!scenario || scenario.simulation || !this.preview) return;
		this.clearToast();
		this.resetAllAnalysis();
		this.scenarioId = id;
		this.fixtureSelection = {
			source: 'fixture',
			scenarioId: id,
			metadata: {
				name: scenario.file.name,
				sizeBytes: scenario.file.sizeBytes,
				declaredType: scenario.file.formatName
			}
		};
		this.screen = 'selected';
	}

	clearError() {
		this.errorMessage = '';
	}

	startAnalysis() {
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'checking_reputation') return;
		if (state.status === 'selected') {
			this.startLocalAnalysis();
			return;
		}
		if (state.status === 'failed') {
			this.retryLocalAnalysis();
			return;
		}
		if (state.status === 'validating') return;
		if (state.status === 'local_ready' || state.status === 'awaiting_consent') return;
		if (state.status === 'completed' || state.status === 'partial') return;

		if (!this.preview && !this.selection) {
			this.goScanner();
			return;
		}

		// Jalur pratinjau QA (fixture): progres tiruan terisolasi dari Worker.
		this.cleanupActiveProcess();
		if (this.analysisState.status !== 'idle' && this.analysisState.status !== 'cancelled') {
			this.analysisState = transition(this.analysisState, { type: 'CLEAR_RESULTS' });
		}
		this.stopPreviewTimer();
		this.previewProgress = 0;
		this.previewPhase = 'running';
		this.previewStage = 'preparing';
		this.previewInspectedContainer = false;
		this.errorMessage = '';
		this.screen = 'progress';

		const token = this.previewRunToken;
		this.previewTimer = setInterval(() => {
			if (token !== this.previewRunToken) {
				this.stopPreviewTimer();
				return;
			}

			const next = Math.min(100, this.previewProgress + 2);
			this.previewProgress = next;

			if (next >= 100) {
				this.stopPreviewTimer();
				this.previewPhase = 'done';
				this.screen = 'report';
			}
		}, 50);
	}

	private startLocalAnalysis() {
		const state = this.analysisState;
		if (state.status !== 'selected') return;

		const file = state.file;
		if (!file) {
			this.goScanner();
			return;
		}
		if (this.analysisService.isActive) return;

		this.stopPreviewTimer();
		this.fixtureSelection = null;
		this.reputationSession.cancel();
		this.errorMessage = '';

		const analysisId = state.analysisId;
		const next = transition(state, { type: 'START_ANALYSIS' });
		if (next.status !== 'analyzing') return;
		this.analysisState = next;
		this.screen = 'progress';

		this.launchLocalWorker(analysisId, file);
	}

	private launchLocalWorker(analysisId: string, file: File): void {
		const matches = (): boolean => {
			const current = this.analysisState;
			return current.status === 'analyzing' && current.analysisId === analysisId;
		};

		const started = this.analysisService.start(file, {
			onStage: (stage) => {
				if (!matches()) return;
				this.dispatch({ type: 'STAGE_CHANGED', analysisId, stage });
			},
			onProgress: (progress) => {
				if (!matches()) return;
				this.dispatch({ type: 'HASH_PROGRESS', analysisId, progress });
			},
			onComplete: (result) => {
				if (!matches()) return;
				if (!isSha256Hex(result.sha256)) {
					this.dispatch({
						type: 'LOCAL_FAILED',
						analysisId,
						error: {
							code: 'invalid_result',
							message: localAnalysisErrorMessage('invalid_result')
						}
					});
					return;
				}

				this.dispatch({ type: 'LOCAL_SUCCEEDED', analysisId, result });
				if (
					this.analysisState.status === 'local_ready' &&
					this.analysisState.analysisId === analysisId
				) {
					this.screen = 'report';
				}
			},
			onError: (error) => {
				if (!matches()) return;
				if (error.code === 'timeout') {
					this.dispatch({ type: 'LOCAL_TIMEOUT', analysisId, error });
				} else {
					this.dispatch({ type: 'LOCAL_FAILED', analysisId, error });
				}
			}
		});

		if (!started && matches()) {
			this.dispatch({
				type: 'LOCAL_FAILED',
				analysisId,
				error: {
					code: 'worker_start',
					message: localAnalysisErrorMessage('worker_start')
				}
			});
		}
	}

	retryLocalAnalysis() {
		const state = this.analysisState;
		if (state.status === 'analyzing' || state.status === 'checking_reputation') return;
		if (state.status === 'selected' || state.status === 'validating') {
			this.startLocalAnalysis();
			return;
		}
		if (state.status !== 'failed') {
			this.goScanner();
			return;
		}
		if (!state.file || state.error.code === 'unsupported') {
			this.goScanner();
			return;
		}

		this.cleanupActiveProcess();
		this.stopPreviewTimer();
		this.fixtureSelection = null;
		this.errorMessage = '';

		const analysisId = this.nextAnalysisId();
		const next = transition(state, { type: 'RETRY_LOCAL', analysisId });
		if (next.status !== 'analyzing') {
			this.goScanner();
			return;
		}
		this.analysisState = next;
		this.screen = 'progress';
		this.launchLocalWorker(analysisId, next.file);
	}

	cancelAnalysis() {
		this.cleanupActiveProcess();
		const status = this.analysisState.status;
		if (status === 'analyzing' || status === 'checking_reputation') {
			this.analysisState = transition(this.analysisState, { type: 'CANCEL' });
		} else if (status !== 'idle' && status !== 'cancelled') {
			// Pembatalan di luar proses aktif hanya mungkin dipanggil secara
			// programatik; bersihkan data agar tidak tampil di layar Cancelled.
			this.analysisState = transition(this.analysisState, { type: 'CLEAR_RESULTS' });
		}
		this.stopPreviewTimer();
		this.fixtureSelection = null;
		this.previewProgress = 0;
		this.previewPhase = 'idle';
		this.previewStage = 'preparing';
		this.previewInspectedContainer = false;
		this.errorMessage = '';
		this.clearToast();
		this.screen = 'cancelled';
		if (this.preview) this.syncPreviewUrl();
	}

	preparePausedProgress() {
		this.stopPreviewTimer();
		this.previewProgress = 62;
		this.previewPhase = 'paused';
	}

	openDetails() {
		if (!this.localHash && !this.preview) return;
		this.stopPreviewTimer();
		this.simulationDetails = this.screen === 'simulation';
		this.screen = 'details';
	}

	openDetection() {
		if (this.localHash || this.isSimulation) {
			if (!this.canOpenDetection) return;
			this.simulationDetails = this.isSimulation;
			this.screen = 'detection';
			return;
		}
		if (!this.preview || this.analysisState.status !== 'idle') return;
		this.stopPreviewTimer();
		if (!this.scenario.vendors?.length) this.scenarioId = 'high-risk';
		this.screen = 'detection';
	}

	openConsent() {
		if (this.analysisState.status === 'local_ready') {
			this.requestReputation();
			return;
		}
		if (!this.preview || this.analysisState.status !== 'idle' || this.isSimulation) return;
		this.stopPreviewTimer();
		this.screen = 'consent';
	}

	requestReputation() {
		const state = this.analysisState;
		if (state.status !== 'local_ready') return;
		const provider = this.reputationTarget(state.result);
		if (!provider) {
			this.showToast(REPUTATION_UNAVAILABLE, 'error');
			return;
		}
		this.dispatch({ type: 'REQUEST_REPUTATION', provider });
	}

	declineConsent(consent = this.pendingConsent) {
		if (!consent || this.analysisState !== consent) return;
		this.dispatch({ type: 'DECLINE_CONSENT' });
	}

	approveConsent(consent = this.pendingConsent) {
		if (!consent || this.analysisState !== consent) return;
		this.startReputationLookup(consent);
	}

	dismissConsent(consent = this.pendingConsent) {
		if (!consent || this.analysisState !== consent) return;
		this.dispatch({ type: 'DISMISS_CONSENT' });
	}

	closePreviewConsent() {
		if (this.preview && this.screen === 'consent' && this.analysisState.status === 'idle') {
			this.screen = 'report';
			this.syncPreviewUrl();
		}
	}

	private reputationTarget(result: LocalAnalysisResult): ReputationProvider | null {
		if (this.isSimulation) return null;
		if (typeof result.sha256 !== 'string' || !isSha256Hex(result.sha256)) return null;
		const provider = this.reputationClient?.provider;
		const id = typeof provider?.id === 'string' ? provider.id.trim() : '';
		const name = typeof provider?.name === 'string' ? provider.name.trim() : '';
		return id && name ? { id, name } : null;
	}

	private startReputationLookup(state: AwaitingConsentAnalysisState): void {
		const provider = this.reputationTarget(state.result);
		if (!provider || !this.reputationClient) {
			this.dismissConsent(state);
			this.showToast(REPUTATION_UNAVAILABLE, 'error');
			return;
		}
		if (provider.id !== state.provider.id || provider.name !== state.provider.name) {
			this.dismissConsent(state);
			this.showToast(
				'Penyedia reputasi berubah. Minta pemeriksaan lagi untuk melanjutkan.',
				'error'
			);
			return;
		}

		const analysisId = state.analysisId;
		const requestId = this.nextRequestId();
		const sha256 = state.result.sha256;
		const next = transition(state, { type: 'APPROVE_CONSENT', requestId });
		if (next.status !== 'checking_reputation') return;
		this.analysisState = next;
		this.screen = 'progress';

		const matches = (): boolean => {
			const current = this.analysisState;
			return (
				current.status === 'checking_reputation' &&
				current.analysisId === analysisId &&
				current.requestId === requestId
			);
		};

		const started = this.reputationSession.start(
			this.reputationClient,
			sha256,
			{ timeoutMs: this.reputationTimeoutMs },
			{
				onSuccess: (reputation) => {
					if (!matches()) return;
					this.dispatch({
						type: 'REPUTATION_SUCCEEDED',
						analysisId,
						requestId,
						reputation
					});
					this.screen = 'report';
				},
				onFailure: (failure) => {
					if (!matches()) return;
					if (failure.code === 'timeout') {
						this.dispatch({
							type: 'REPUTATION_TIMEOUT',
							analysisId,
							requestId,
							error: failure
						});
					} else {
						this.dispatch({
							type: 'REPUTATION_FAILED',
							analysisId,
							requestId,
							error: failure
						});
					}
					this.screen = 'partial';
				}
			}
		);

		if (!started && matches()) {
			this.dispatch({
				type: 'REPUTATION_FAILED',
				analysisId,
				requestId,
				error: {
					code: 'unavailable',
					message:
						'Pemeriksaan reputasi online belum dapat diselesaikan. Hasil pemeriksaan lokal tetap tersedia.'
				}
			});
			this.screen = 'partial';
		}
	}

	useLocalResult() {
		if (this.analysisState.status !== 'partial') return;
		const next = transition(this.analysisState, { type: 'USE_LOCAL_RESULT' });
		this.analysisState = next;
		if (
			next.status === 'local_ready' &&
			(this.screen === 'partial' || this.screen === 'progress')
		) {
			this.screen = 'report';
		}
	}

	retryReputation() {
		const state = this.analysisState;
		if (state.status === 'partial') {
			const provider = this.reputationTarget(state.result);
			if (!provider) {
				this.showToast(REPUTATION_UNAVAILABLE, 'error');
				return;
			}
			this.cleanupActiveProcess();
			this.dispatch({ type: 'RETRY_REPUTATION', provider });
			this.screen = 'report';
			return;
		}
		this.showToast(
			'Pratinjau: percobaan ulang reputasi memerlukan backend dan belum dijalankan.',
			'success'
		);
	}

	backToReport() {
		if (this.isSimulation) {
			this.screen = 'simulation';
			return;
		}
		if (this.analysisState.status === 'partial') {
			this.screen = 'partial';
			return;
		}
		if (this.analysisState.status !== 'idle' && this.analysisState.status !== 'cancelled') {
			if (hasAnalysisResult(this.analysisState)) this.screen = 'report';
			return;
		}
		this.screen = this.scenario.simulation ? 'simulation' : 'report';
	}

	setApkPreview(value: boolean) {
		this.showApkPreview = value;
		if (this.preview) this.syncPreviewUrl();
	}

	newFile() {
		this.goScanner();
	}

	clearResults() {
		this.resetAllAnalysis();
		this.clearToast();
		this.screen = 'scanner';
		if (this.preview) this.syncPreviewUrl();
		this.showToast('Hasil pemeriksaan dihapus dari sesi ini.', 'success');
	}

	chooseSimScenario(id: ScenarioId) {
		if (!this.preview || !SIMULATION_IDS.includes(id)) return;
		this.resetAllAnalysis();
		this.simScenarioId = id;
		this.screen = 'simulation';
		this.syncPreviewUrl();
	}

	simulateFile() {
		if (!this.preview || this.analysisState.status !== 'local_ready') return;
		this.simulatedAnalysisId = this.analysisState.analysisId;
		this.screen = 'simulation';
	}

	openSimulation() {
		if (!qa) return;
		this.resetAllAnalysis();
		this.clearToast();
		this.simScenarioId = DEFAULT_SIM_SCENARIO;
		this.screen = 'simulation';
	}

	// ---------- Pratinjau QA ----------

	previewSetScreen(screen: Screen) {
		this.resetAllAnalysis();
		this.clearToast();

		if (screen === 'progress') {
			this.preparePausedProgress();
		} else {
			this.previewProgress = 0;
			this.previewPhase = 'idle';
		}

		if (screen === 'consent' && this.scenario.simulation) {
			this.scenarioId = 'suspicious';
		}

		if (screen === 'detection' && !getScenario(this.scenarioId).vendors?.length) {
			this.scenarioId = 'high-risk';
		}

		if (screen === 'simulation') {
			if (!SIMULATION_IDS.includes(this.simScenarioId)) this.simScenarioId = DEFAULT_SIM_SCENARIO;
		}

		this.screen = screen;
		this.syncPreviewUrl();
	}

	previewSetScenario(id: ScenarioId) {
		this.simulationDetails = false;
		if (this.analysisState.status !== 'idle') {
			this.resetAllAnalysis();
		} else {
			this.stopPreviewTimer();
			this.previewProgress = 0;
			this.previewPhase = 'idle';
			this.previewStage = 'preparing';
			this.previewInspectedContainer = false;
		}
		const scenario = getScenario(id);
		if (this.fixtureSelection?.source === 'fixture' && scenario) {
			this.fixtureSelection = {
				source: 'fixture',
				scenarioId: id,
				metadata: {
					name: scenario.file.name,
					sizeBytes: scenario.file.sizeBytes,
					declaredType: scenario.file.formatName
				}
			};
		}
		this.scenarioId = id;
		if (this.screen === 'partial' || this.screen === 'simulation') {
			this.screen = 'report';
		}
		if (this.screen === 'detection' && !scenario.vendors?.length) {
			this.screen = 'report';
		}
		if (this.screen === 'consent' && scenario.simulation) {
			this.scenarioId = 'suspicious';
		}
		this.syncPreviewUrl();
	}

	previewSetSimScenario(id: ScenarioId) {
		this.chooseSimScenario(id);
		this.syncPreviewUrl();
	}

	previewSetApk(value: boolean) {
		this.showApkPreview = value;
		if (
			value &&
			['report', 'details', 'consent'].includes(this.screen) &&
			!this.scenario.apkPreview
		) {
			this.scenarioId = 'suspicious';
		}
		this.syncPreviewUrl();
	}

	applyPreviewQuery(search: string) {
		const params = new SvelteURLSearchParams(search);
		this.resetAllAnalysis();
		this.clearToast();
		const kasus = params.get('kasus');
		if (kasus && DATA_UJI_IDS.includes(kasus as ScenarioId)) {
			this.scenarioId = kasus as ScenarioId;
		}
		const sim = params.get('sim');
		if (sim && SIMULATION_IDS.includes(sim as ScenarioId)) {
			this.simScenarioId = sim as ScenarioId;
		}
		this.showApkPreview = params.get('apk') === '1';
		const layar = params.get('layar');
		if (isPreviewScreen(layar)) {
			this.previewSetScreen(layar);
		} else {
			this.screen = 'scanner';
		}
	}

	syncPreviewUrl() {
		if (!this.preview || typeof window === 'undefined') return;
		const url = new SvelteURL(window.location.href);
		url.searchParams.set('layar', this.screen);
		if (this.screen === 'simulation') {
			url.searchParams.set('sim', this.simScenarioId);
		} else {
			url.searchParams.delete('sim');
			if (this.screen !== 'partial') url.searchParams.set('kasus', this.scenarioId);
		}
		if (this.showApkPreview) url.searchParams.set('apk', '1');
		else url.searchParams.delete('apk');
		window.history.replaceState(window.history.state, '', url);
	}

	// ---------- Toast & clipboard ----------

	showToast(message: string, kind: 'success' | 'error' = 'success') {
		this.toastCounter += 1;
		this.toast = { id: this.toastCounter, message, kind };
		if (this.toastTimer !== null) clearTimeout(this.toastTimer);
		this.toastTimer = setTimeout(() => {
			this.toast = null;
			this.toastTimer = null;
		}, 2200);
	}

	async copyToClipboard(text: string): Promise<boolean> {
		try {
			if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				this.showToast('Tersalin ke papan klip.', 'success');
				return true;
			}
		} catch {
			// Clipboard API ditolak atau gagal; tampilkan fallback manual di HashField.
		}

		this.showToast('Gagal menyalin otomatis — pilih dan salin teks hash secara manual.', 'error');
		return false;
	}

	destroy() {
		this.cleanupActiveProcess();
		this.stopPreviewTimer();
		this.reputationSession.dispose();
		this.analysisService.destroy();
		this.fixtureSelection = null;
		this.analysisState = INITIAL_ANALYSIS_STATE;
		this.previewProgress = 0;
		this.previewPhase = 'idle';
		this.previewStage = 'preparing';
		this.previewInspectedContainer = false;
		this.errorMessage = '';
		this.clearToast();
	}
}
