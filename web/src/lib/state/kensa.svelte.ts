import { DATA_UJI_IDS, SIMULATION_IDS, getScenario } from '$lib/fixtures/scenarios';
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
import type {
	LocalAnalysisError,
	LocalAnalysisResult,
	LocalAnalysisStage
} from '$lib/analysis/types';
import { validateFileSelection } from '$lib/utils/format';

const DEFAULT_SCENARIO: ScenarioId = 'suspicious';
const DEFAULT_SIM_SCENARIO: ScenarioId = 'sim-eicar';

function clearTimer(timer: ReturnType<typeof setTimeout> | ReturnType<typeof setInterval> | null) {
	if (timer !== null) clearTimeout(timer);
}

export class KensaController {
	preview = $state(false);
	screen = $state<Screen>('scanner');
	scenarioId = $state<ScenarioId>(DEFAULT_SCENARIO);
	simScenarioId = $state<ScenarioId>(DEFAULT_SIM_SCENARIO);
	selection = $state<FileSelection | null>(null);
	errorMessage = $state('');
	progress = $state(0);
	progressPhase = $state<'idle' | 'running' | 'paused' | 'done' | 'error'>('idle');
	progressBytes = $state(0);
	localStage = $state<LocalAnalysisStage>('preparing');
	inspectedContainer = $state(false);
	progressTotalBytes = $state(0);
	localHash = $state<LocalAnalysisResult | null>(null);
	localError = $state<LocalAnalysisError | null>(null);
	showApkPreview = $state(false);
	toast = $state<ToastState | null>(null);

	private progressTimer: ReturnType<typeof setInterval> | null = null;
	private toastTimer: ReturnType<typeof setTimeout> | null = null;
	private runToken = 0;
	private toastCounter = 0;
	private readyForFocus = false;
	private readonly analysisService: LocalAnalysisService;

	constructor(preview = false, options: { analysisService?: LocalAnalysisService } = {}) {
		this.preview = preview;
		this.analysisService = options.analysisService ?? new LocalAnalysisService();
	}

	scenario = $derived.by(() => {
		if (this.screen === 'simulation') return getScenario(this.simScenarioId);
		if (this.screen === 'partial') return getScenario('partial');
		return getScenario(this.scenarioId);
	});

	isSimulation = $derived(this.screen === 'simulation' || Boolean(this.scenario.simulation));

	selectedFile = $derived<SelectedFile | null>(this.selection?.metadata ?? null);

	isLocalSelection = $derived(this.selection?.source === 'local');

	isAnalyzing = $derived(this.screen === 'progress' && this.progressPhase === 'running');

	canRetryLocal = $derived(
		this.selection?.source === 'local' && this.selection.file !== null && this.screen === 'progress'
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
		if (this.screen === 'error') return 'offline' as const;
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

	// ---------- Lifecycle engine lokal ----------
	private resetLocalAnalysisState() {
		this.analysisService.cancel();
		this.localStage = 'preparing';
		this.inspectedContainer = false;
		this.progressBytes = 0;
		this.progressTotalBytes = 0;
		this.progress = 0;
		this.progressPhase = 'idle';
		this.localHash = null;
		this.localError = null;
	}

	private releaseLocalFile() {
		if (this.selection?.source === 'local' && this.selection.file !== null) {
			this.selection = {
				source: 'local',
				file: null,
				metadata: this.selection.metadata
			};
		}
	}

	// ---------- Navigasi / alur ----------
	private stopProgressTimer() {
		if (this.progressTimer !== null) {
			clearInterval(this.progressTimer);
			this.progressTimer = null;
		}
		this.runToken += 1;
	}

	goScanner() {
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.screen = 'scanner';
		this.selection = null;
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'idle';
	}

	goPrivacy() {
		this.resetLocalAnalysisState();
		this.selection = null;
		this.stopProgressTimer();
		this.screen = 'privacy';
	}

	acceptFiles(files: File[]) {
		clearTimer(this.toastTimer);
		this.toastTimer = null;
		this.toast = null;
		const result = validateFileSelection(files);
		if (!result.ok) {
			this.resetLocalAnalysisState();
			this.selection = null;
			this.stopProgressTimer();
			this.progress = 0;
			this.progressPhase = 'idle';
			this.errorMessage = result.message;
			this.screen = 'scanner';
			return;
		}

		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'idle';
		this.selection = {
			source: 'local',
			file: files[0],
			metadata: result.file
		};
		this.screen = 'selected';
	}

	selectFixture(id: ScenarioId) {
		const scenario = getScenario(id);
		if (!scenario || scenario.simulation || !this.preview) return;
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.scenarioId = id;
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'idle';
		this.selection = {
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
		if (this.selection?.source === 'local') {
			this.startLocalAnalysis();
			return;
		}

		if (!this.preview && !this.selection) {
			this.goScanner();
			return;
		}

		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		const token = this.runToken;
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'running';
		this.screen = 'progress';

		this.progressTimer = setInterval(() => {
			if (token !== this.runToken) {
				this.stopProgressTimer();
				return;
			}

			const next = Math.min(100, this.progress + 2);
			this.progress = next;

			if (next >= 100) {
				this.stopProgressTimer();
				this.progressPhase = 'done';
				this.screen = 'report';
			}
		}, 50);
	}

	private startLocalAnalysis() {
		const selection = this.selection;
		if (!selection || selection.source !== 'local') return;
		if (this.isAnalyzing) return;

		const file = selection.file;
		if (!file) {
			this.goScanner();
			return;
		}

		this.stopProgressTimer();
		this.resetLocalAnalysisState();
		this.errorMessage = '';
		this.progressTotalBytes = file.size;
		this.progressPhase = 'running';
		this.screen = 'progress';

		const started = this.analysisService.start(file, {
			onStage: (stage) => {
				this.localStage = stage;
				if (stage === 'inspecting_container') this.inspectedContainer = true;
			},
			onProgress: (progress) => {
				if (this.screen !== 'progress' || this.progressPhase !== 'running') return;
				this.progressBytes = progress.bytesProcessed;
				this.progressTotalBytes = progress.totalBytes;
				this.progress = progress.percent;
			},
			onComplete: (result) => {
				if (this.screen !== 'progress') return;
				if (!isSha256Hex(result.sha256)) {
					this.localError = {
						code: 'invalid_result',
						message: localAnalysisErrorMessage('invalid_result')
					};
					this.progressPhase = 'error';
					return;
				}

				this.localHash = result;
				this.localError = null;
				this.progress = 100;
				this.progressBytes = result.bytesProcessed;
				this.progressTotalBytes = result.totalBytes;
				this.progressPhase = 'done';
				this.releaseLocalFile();
				this.screen = 'details';
			},
			onError: (error) => {
				if (this.screen !== 'progress') return;
				this.localError = error;
				this.progressPhase = 'error';
			}
		});

		if (!started && this.progressPhase === 'running') {
			this.localError = {
				code: 'worker_start',
				message: localAnalysisErrorMessage('worker_start')
			};
			this.progressPhase = 'error';
		}
	}

	retryLocalAnalysis() {
		if (this.selection?.source === 'local' && this.selection.file) {
			this.startLocalAnalysis();
			return;
		}
		this.goScanner();
	}

	cancelAnalysis() {
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.progress = 0;
		this.progressPhase = 'idle';
		this.selection = null;
		this.screen = 'cancelled';
	}

	preparePausedProgress() {
		this.stopProgressTimer();
		this.progress = 62;
		this.progressPhase = 'paused';
	}

	openDetails() {
		this.stopProgressTimer();
		this.screen = 'details';
	}

	openDetection() {
		this.stopProgressTimer();
		if (!this.scenario.vendors?.length) this.scenarioId = 'high-risk';
		this.screen = 'detection';
	}

	openConsent() {
		if (this.scenario.simulation) return;
		this.stopProgressTimer();
		this.screen = 'consent';
	}

	declineConsent() {
		this.screen = 'report';
	}

	approveConsent() {
		this.screen = 'report';
		this.showToast(
			'Pratinjau: persetujuan dicatat, tetapi tidak ada SHA-256 yang dikirim.',
			'success'
		);
	}

	dismissConsent() {
		this.screen = 'report';
	}

	retryReputation() {
		this.showToast(
			'Pratinjau: percobaan ulang reputasi memerlukan backend dan belum dijalankan.',
			'success'
		);
	}

	backToReport() {
		this.screen = 'report';
	}

	setApkPreview(value: boolean) {
		this.showApkPreview = value;
		if (this.preview) this.syncPreviewUrl();
	}

	newFile() {
		this.goScanner();
	}

	clearResults() {
		this.goScanner();
		this.showToast('Hasil pemeriksaan dihapus dari sesi ini.', 'success');
	}

	chooseSimScenario(id: ScenarioId) {
		if (SIMULATION_IDS.includes(id)) this.simScenarioId = id;
	}

	openSimulation() {
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.selection = null;
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'idle';
		this.simScenarioId = DEFAULT_SIM_SCENARIO;
		this.screen = 'simulation';
	}

	// ---------- Pratinjau QA ----------
	previewSetScreen(screen: Screen) {
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.selection = null;

		if (screen === 'progress') {
			this.preparePausedProgress();
		} else {
			this.progress = 0;
			this.progressPhase = 'idle';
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
		if (this.selection?.source === 'local') {
			this.resetLocalAnalysisState();
			this.selection = null;
		}
		this.scenarioId = id;
		if (this.screen === 'partial' || this.screen === 'simulation') {
			this.screen = 'report';
		}
		if (this.screen === 'detection' && !getScenario(id).vendors?.length) {
			this.screen = 'report';
		}
		if (this.screen === 'consent' && getScenario(id).simulation) {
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
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.selection = null;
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
		this.readyForFocus = true;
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
		this.resetLocalAnalysisState();
		this.stopProgressTimer();
		this.analysisService.destroy();
		this.selection = null;
		this.progress = 0;
		this.progressPhase = 'idle';
		clearTimer(this.toastTimer);
		this.toastTimer = null;
	}
}
