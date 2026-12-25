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
	progressPhase = $state<'idle' | 'running' | 'paused' | 'done'>('idle');
	showApkPreview = $state(false);
	toast = $state<ToastState | null>(null);

	private progressTimer: ReturnType<typeof setInterval> | null = null;
	private toastTimer: ReturnType<typeof setTimeout> | null = null;
	private runToken = 0;
	private toastCounter = 0;
	private readyForFocus = false;

	constructor(preview = false) {
		this.preview = preview;
	}

	scenario = $derived.by(() => {
		if (this.screen === 'simulation') return getScenario(this.simScenarioId);
		if (this.screen === 'partial') return getScenario('partial');
		return getScenario(this.scenarioId);
	});

	isSimulation = $derived(this.screen === 'simulation' || Boolean(this.scenario.simulation));

	selectedFile = $derived<SelectedFile | null>(this.selection?.metadata ?? null);

	isLocalSelection = $derived(this.selection?.source === 'local');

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
		if (this.screen === 'selected' && this.selection?.source === 'local') return 'local' as const;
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

	// ---------- Navigasi / alur ----------
	private stopProgressTimer() {
		if (this.progressTimer !== null) {
			clearInterval(this.progressTimer);
			this.progressTimer = null;
		}
		this.runToken += 1;
	}

	goScanner() {
		this.stopProgressTimer();
		this.screen = 'scanner';
		this.selection = null;
		this.errorMessage = '';
		this.progress = 0;
		this.progressPhase = 'idle';
	}

	goPrivacy() {
		this.stopProgressTimer();
		this.screen = 'privacy';
	}

	acceptFiles(files: File[]) {
		const result = validateFileSelection(files);
		if (!result.ok) {
			this.stopProgressTimer();
			this.progress = 0;
			this.progressPhase = 'idle';
			this.errorMessage = result.message;
			this.screen = 'scanner';
			return;
		}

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
		if (this.selection?.source === 'local') return;
		if (!this.preview && !this.selection) {
			this.goScanner();
			return;
		}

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

	cancelAnalysis() {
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
		if (this.selection?.source === 'local') this.selection = null;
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
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				this.showToast('Tersalin ke papan klip.', 'success');
				return true;
			}
		} catch {
			// lanjut ke fallback
		}

		try {
			const textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.setAttribute('readonly', '');
			textarea.style.position = 'fixed';
			textarea.style.opacity = '0';
			document.body.appendChild(textarea);
			textarea.select();
			const ok = document.execCommand('copy');
			document.body.removeChild(textarea);
			if (ok) {
				this.showToast('Tersalin ke papan klip.', 'success');
				return true;
			}
		} catch {
			// jatuh ke pesan gagal
		}

		this.showToast('Gagal menyalin — salin manual dari teks di samping.', 'error');
		return false;
	}

	destroy() {
		this.stopProgressTimer();
		this.selection = null;
		this.progress = 0;
		this.progressPhase = 'idle';
		clearTimer(this.toastTimer);
		this.toastTimer = null;
	}
}
