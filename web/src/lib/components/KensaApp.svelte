<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import AppShell from '$lib/components/layout/AppShell.svelte';
	import ConsentDialog from '$lib/components/privacy/ConsentDialog.svelte';
	import PrivacyScreen from '$lib/components/privacy/PrivacyScreen.svelte';
	import PreviewBar from '$lib/components/preview/PreviewBar.svelte';
	import DetectionDetailsScreen from '$lib/components/report/DetectionDetailsScreen.svelte';
	import FileDetailsScreen from '$lib/components/report/FileDetailsScreen.svelte';
	import ActiveReportScreen from '$lib/components/report/ActiveReportScreen.svelte';
	import PartialScreen from '$lib/components/report/PartialScreen.svelte';
	import ReportScreen from '$lib/components/report/ReportScreen.svelte';
	import SimulationScreen from '$lib/components/report/SimulationScreen.svelte';
	import CancelledScreen from '$lib/components/screens/CancelledScreen.svelte';
	import EmptyScreen from '$lib/components/screens/EmptyScreen.svelte';
	import ErrorScreen from '$lib/components/screens/ErrorScreen.svelte';
	import ProgressScreen from '$lib/components/scanner/ProgressScreen.svelte';
	import ScannerHome from '$lib/components/scanner/ScannerHome.svelte';
	import SelectedScreen from '$lib/components/scanner/SelectedScreen.svelte';
	import Toast from '$lib/components/ui/Toast.svelte';
	import type { KensaController } from '$lib/state/kensa.svelte';

	let { app, previewBar = false }: { app: KensaController; previewBar?: boolean } = $props();

	let lastScreen = untrack(() => app.screen);
	let consentTrigger: HTMLElement | null = null;

	function openConsent(event: MouseEvent, open: () => void) {
		open();
		if (app.pendingConsent || app.screen === 'consent') {
			consentTrigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
		}
	}

	function takeConsentTrigger() {
		const trigger = consentTrigger;
		consentTrigger = null;
		return trigger;
	}

	const consentDialog = $derived.by(() => {
		const consent = app.pendingConsent;
		if (consent) {
			return {
				hash: consent.result.sha256,
				providerName: consent.provider.name,
				onDecline: () => app.declineConsent(consent),
				onApprove: () => app.approveConsent(consent),
				onDismiss: () => app.dismissConsent(consent)
			};
		}
		if (
			app.preview &&
			app.screen === 'consent' &&
			app.analysisState.status === 'idle' &&
			!app.isSimulation
		) {
			const close = () => app.closePreviewConsent();
			return {
				hash: app.scenario.file.hash,
				providerName: 'Penyedia pengujian',
				preview: true,
				onDecline: close,
				onApprove: close,
				onDismiss: close
			};
		}
		return null;
	});

	onMount(() => {
		if (app.preview) app.applyPreviewQuery(window.location.search);
	});

	onDestroy(() => app.destroy());

	$effect(() => {
		const current = app.screen;
		if (current === lastScreen) return;
		const previous = lastScreen;
		lastScreen = current;
		if (current === 'consent' || app.pendingConsent) return;
		const main = document.getElementById('konten');
		const returningToReport =
			current === 'report' || current === 'partial' || current === 'simulation';
		const opener = returningToReport
			? main?.querySelector<HTMLElement>(`[data-report-detail="${previous}"]`)
			: null;
		(opener ?? main)?.focus();
	});

	const copy = (text: string) => app.copyToClipboard(text);
	const previewScenario = $derived(app.preview ? app.scenario : null);
	const simulation = $derived(app.simulationAssessment);
	const canSimulate = $derived(
		app.preview && app.analysisState.status === 'local_ready' && !app.isSimulation
	);
	const resultAnnouncement = $derived.by(() => {
		if (!app.localHash || app.isCheckingReputation || app.localPartial) return '';
		if (app.isSimulation) return 'Laporan SIMULATION tersedia.';
		return app.reportAssessment?.coverage === 'local_and_reputation'
			? 'Pemeriksaan reputasi selesai. Laporan diperbarui.'
			: 'Analisis lokal selesai. Laporan tersedia.';
	});
</script>

<AppShell
	mode={app.modeBadge}
	activeNav={app.activeNav}
	showNav={app.showNav}
	wide={app.wideContent}
	scanner={app.isScannerLayout}
	onNavigate={(target) => (target === 'privacy' ? app.goPrivacy() : app.goScanner())}
>
	{#if import.meta.env.DEV && previewBar && !app.isLocalSelection}
		<PreviewBar
			screen={app.screen}
			scenarioId={app.scenarioId}
			simScenarioId={app.simScenarioId}
			showApk={app.showApkPreview}
			onScreen={(screen) => app.previewSetScreen(screen)}
			onScenario={(id) => app.previewSetScenario(id)}
			onSimScenario={(id) => app.previewSetSimScenario(id)}
			onApk={(value) => app.previewSetApk(value)}
		/>
	{/if}

	{#if app.screen === 'scanner'}
		<ScannerHome
			errorMessage={app.errorMessage}
			onFiles={(files) => app.acceptFiles(files)}
			onClearError={() => app.clearError()}
			onSample={(id) => app.selectFixture(id)}
			onSimulation={() => app.openSimulation()}
			showFixtures={app.preview}
		/>
	{:else if app.screen === 'selected'}
		<SelectedScreen
			selection={app.selection}
			scenario={previewScenario}
			onBack={() => app.goScanner()}
			onAnalyze={() => app.startAnalysis()}
		/>
	{:else if app.screen === 'progress'}
		<ProgressScreen
			fileName={app.selectedFile?.name ?? previewScenario?.file.name ?? ''}
			fileSize={app.selectedFile?.sizeBytes ?? previewScenario?.file.sizeBytes ?? 0}
			scenario={previewScenario}
			progress={app.progress}
			phase={app.progressPhase}
			stage={app.localStage}
			inspectedContainer={app.inspectedContainer}
			isLocal={app.selection?.source === 'local'}
			checkingReputation={app.isCheckingReputation}
			processedBytes={app.progressBytes}
			totalBytes={app.progressTotalBytes}
			errorMessage={app.localError?.message ?? ''}
			errorCode={app.localErrorCode}
			canRetry={app.canRetryLocal}
			onRetry={() => app.retryLocalAnalysis()}
			onPickAnother={() => app.goScanner()}
			onCancel={() => app.cancelAnalysis()}
			onClear={() => app.clearResults()}
		/>
	{:else if (app.screen === 'report' || app.screen === 'partial' || app.screen === 'simulation') && app.localHash && app.selectedFile && app.reportAssessment}
		<ActiveReportScreen
			metadata={app.selectedFile}
			result={app.localHash}
			assessment={app.reportAssessment}
			error={app.localPartial?.error}
			onCopy={copy}
			onDetails={() => app.openDetails()}
			onDetection={app.canOpenDetection ? () => app.openDetection() : undefined}
			onConsent={app.offersReputation
				? (event) => openConsent(event, () => app.openConsent())
				: undefined}
			onSimulate={canSimulate ? () => app.simulateFile() : undefined}
			onRetry={(event) => openConsent(event, () => app.retryReputation())}
			onLocal={() => app.useLocalResult()}
			onClear={() => app.clearResults()}
			onNewFile={() => app.newFile()}
		/>
	{:else if import.meta.env.DEV && app.preview && (app.screen === 'report' || app.screen === 'consent')}
		<ReportScreen
			scenario={app.scenario}
			statusIcon={app.statusIcon}
			showApk={app.showApkPreview}
			onCopy={copy}
			onDetails={() => app.openDetails()}
			onDetection={() => app.openDetection()}
			onConsent={(event) => openConsent(event, () => app.openConsent())}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
			onToggleApk={(value) => app.setApkPreview(value)}
		/>
	{:else if app.screen === 'details'}
		<FileDetailsScreen
			scenario={previewScenario}
			showApk={app.showApkPreview}
			onCopy={copy}
			onBack={() => app.backToReport()}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
			onConsent={app.offersReputation
				? (event) => openConsent(event, () => app.openConsent())
				: undefined}
			onToggleApk={(value) => app.setApkPreview(value)}
			selection={app.selection}
			localResult={app.localHash}
			assessment={app.reportAssessment}
			simulating={app.simulatingFile}
			onSimulate={canSimulate ? () => app.simulateFile() : undefined}
		/>
	{:else if app.screen === 'detection' && (app.canOpenDetection || (import.meta.env.DEV && app.preview && !app.localHash))}
		<DetectionDetailsScreen
			scenario={app.localHash ? null : previewScenario}
			assessment={app.reportAssessment}
			fileName={app.localHash ? app.selectedFile?.name : undefined}
			onBack={() => app.backToReport()}
			onClear={() => app.clearResults()}
			onNewFile={() => app.newFile()}
		/>
	{:else if import.meta.env.DEV && app.preview && app.screen === 'partial'}
		<PartialScreen
			scenario={app.scenario}
			onRetry={() => app.retryReputation()}
			onLocal={() => app.backToReport()}
			onDetails={() => app.openDetails()}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
		/>
	{:else if import.meta.env.DEV && app.screen === 'simulation' && simulation}
		<SimulationScreen
			assessment={simulation}
			onDetection={() => app.openDetection()}
			scenario={app.scenario}
			simScenarioId={app.simScenarioId}
			onChoose={(id) => app.chooseSimScenario(id)}
			onDetails={() => app.openDetails()}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
		/>
	{:else if app.screen === 'error'}
		<ErrorScreen
			onRetry={() => app.retryReputation()}
			onLocal={() => app.backToReport()}
			onScanner={() => app.goScanner()}
			onClear={() => app.clearResults()}
		/>
	{:else if app.screen === 'cancelled'}
		<CancelledScreen onScanner={() => app.goScanner()} onPickAgain={() => app.goScanner()} />
	{:else if app.screen === 'empty'}
		<EmptyScreen onPick={() => app.goScanner()} />
	{:else if app.screen === 'privacy'}
		<PrivacyScreen />
	{/if}
	<div class="sr-only" role="status" aria-atomic="true">{resultAnnouncement}</div>
</AppShell>

{#if consentDialog}
	{#key consentDialog}
		<ConsentDialog details={consentDialog} takeTrigger={takeConsentTrigger} />
	{/key}
{/if}

<Toast toast={app.toast} />
