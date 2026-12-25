<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import AppShell from '$lib/components/layout/AppShell.svelte';
	import ConsentDialog from '$lib/components/privacy/ConsentDialog.svelte';
	import PrivacyScreen from '$lib/components/privacy/PrivacyScreen.svelte';
	import PreviewBar from '$lib/components/preview/PreviewBar.svelte';
	import DetectionDetailsScreen from '$lib/components/report/DetectionDetailsScreen.svelte';
	import FileDetailsScreen from '$lib/components/report/FileDetailsScreen.svelte';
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

	onMount(() => {
		if (app.preview) app.applyPreviewQuery(window.location.search);
	});

	onDestroy(() => app.destroy());

	const copy = (text: string) => app.copyToClipboard(text);
</script>

<AppShell
	mode={app.modeBadge}
	activeNav={app.activeNav}
	showNav={app.showNav}
	wide={app.wideContent}
	scanner={app.isScannerLayout}
	onNavigate={(target) => (target === 'privacy' ? app.goPrivacy() : app.goScanner())}
>
	{#if previewBar}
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
			scenario={app.scenario}
			onBack={() => app.goScanner()}
			onAnalyze={() => app.startAnalysis()}
		/>
	{:else if app.screen === 'progress'}
		<ProgressScreen
			fileName={app.selectedFile?.name ?? app.scenario.file.name}
			fileSize={app.selectedFile?.sizeBytes ?? app.scenario.file.sizeBytes}
			scenario={app.scenario}
			progress={app.progress}
			phase={app.progressPhase}
			stage={app.localStage}
			inspectedContainer={app.inspectedContainer}
			isLocal={app.selection?.source === 'local'}
			processedBytes={app.progressBytes}
			totalBytes={app.progressTotalBytes}
			errorMessage={app.localError?.message ?? ''}
			canRetry={app.canRetryLocal}
			onRetry={() => app.retryLocalAnalysis()}
			onPickAnother={() => app.goScanner()}
			onCancel={() => app.cancelAnalysis()}
		/>
	{:else if app.screen === 'report' || app.screen === 'consent'}
		<ReportScreen
			scenario={app.scenario}
			statusIcon={app.statusIcon}
			showApk={app.showApkPreview}
			onCopy={copy}
			onDetails={() => app.openDetails()}
			onDetection={() => app.openDetection()}
			onConsent={() => app.openConsent()}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
			onToggleApk={(value) => app.setApkPreview(value)}
		/>
	{:else if app.screen === 'details'}
		<FileDetailsScreen
			scenario={app.scenario}
			showApk={app.showApkPreview}
			onCopy={copy}
			onBack={() => app.backToReport()}
			onNewFile={() => app.newFile()}
			onClear={() => app.clearResults()}
			onToggleApk={(value) => app.setApkPreview(value)}
			selection={app.selection}
			localResult={app.localHash}
		/>
	{:else if app.screen === 'detection'}
		<DetectionDetailsScreen scenario={app.scenario} onBack={() => app.backToReport()} />
	{:else if app.screen === 'partial'}
		<PartialScreen
			scenario={app.scenario}
			onRetry={() => app.retryReputation()}
			onLocal={() => app.backToReport()}
			onDetails={() => app.openDetails()}
			onNewFile={() => app.newFile()}
		/>
	{:else if app.screen === 'simulation'}
		<SimulationScreen
			scenario={app.scenario}
			simScenarioId={app.simScenarioId}
			statusIcon={app.statusIcon}
			onChoose={(id) => app.chooseSimScenario(id)}
			onDetails={() => app.openDetails()}
			onNewFile={() => app.newFile()}
		/>
	{:else if app.screen === 'error'}
		<ErrorScreen
			onRetry={() => app.retryReputation()}
			onLocal={() => app.backToReport()}
			onScanner={() => app.goScanner()}
		/>
	{:else if app.screen === 'cancelled'}
		<CancelledScreen onScanner={() => app.goScanner()} onPickAgain={() => app.goScanner()} />
	{:else if app.screen === 'empty'}
		<EmptyScreen onPick={() => app.goScanner()} />
	{:else if app.screen === 'privacy'}
		<PrivacyScreen />
	{/if}
</AppShell>

{#if app.screen === 'consent'}
	<ConsentDialog
		scenario={app.scenario}
		onDecline={() => app.declineConsent()}
		onApprove={() => app.approveConsent()}
		onDismiss={() => app.dismissConsent()}
	/>
{/if}

<Toast toast={app.toast} />
