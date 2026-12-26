<script lang="ts">
	import ApkInspectorPanel from '$lib/components/apk/ApkInspectorPanel.svelte';
	import AnalysisLimitations from '$lib/components/report/AnalysisLimitations.svelte';
	import RecommendationPanel from '$lib/components/report/RecommendationPanel.svelte';
	import RiskStatusCard from '$lib/components/report/RiskStatusCard.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import FileRow from '$lib/components/ui/FileRow.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { IconName, Scenario } from '$lib/types';
	import { scenarioFileSummary } from '$lib/utils/format';

	let {
		scenario,
		statusIcon,
		showApk,
		isSimulationScreen = false,
		onCopy,
		onDetails,
		onDetection,
		onConsent,
		onNewFile,
		onClear,
		onToggleApk
	}: {
		scenario: Scenario;
		statusIcon: IconName;
		showApk: boolean;
		isSimulationScreen?: boolean;
		onCopy: (text: string) => void | Promise<boolean>;
		onDetails: () => void;
		onDetection: () => void;
		onConsent: (event: MouseEvent) => void;
		onNewFile: () => void;
		onClear: () => void;
		onToggleApk: (value: boolean) => void;
	} = $props();

	const sim = $derived(Boolean(scenario.simulation) || isSimulationScreen);
	const showApkPanel = $derived(showApk && Boolean(scenario.apkPreview));
	const isLocalOnly = $derived(scenario.coverage === 'local_only' && !sim);
</script>

<div class="report">
	{#if sim}
		<div class="sim-head">
			<Pill tone="sim">SIMULATION</Pill>
			<span class="type-small">
				Data fixture lokal untuk pengujian internal — bukan reputasi nyata, dan tidak ada permintaan
				jaringan yang memuat SHA-256.
			</span>
		</div>
	{/if}

	<FileRow
		code={scenario.file.formatCode}
		name={scenario.file.name}
		meta={scenarioFileSummary(scenario)}
		pill={scenario.file.mismatchPill}
		pillTone={scenario.file.mismatchTone ?? 'gray'}
	/>

	<RiskStatusCard
		tone={scenario.tone}
		title={scenario.statusTitle}
		description={scenario.statusDescription}
		icon={statusIcon}
		simulation={sim}
	/>

	{#if scenario.findings.length}
		<Card flat>
			<h3>{scenario.findingsTitle ?? 'Temuan'}</h3>
			<FindingsList items={scenario.findings} />
			{#if scenario.vendors?.length}
				<div class="btnrow inset">
					<Button variant="ghost" onclick={onDetection}>Lihat detail deteksi per vendor</Button>
				</div>
			{/if}
		</Card>
	{/if}

	{#if scenario.summary?.length}
		<Card flat>
			<h3>{scenario.summaryTitle ?? 'Ringkasan'}</h3>
			<dl class="kv">
				{#each scenario.summary as row (row.label)}
					<dt>{row.label}</dt>
					<dd>{row.value}</dd>
				{/each}
			</dl>
		</Card>
	{/if}

	{#if scenario.apkPreview}
		<div class="apk-toggle-row">
			<Button variant="ghost" aria-expanded={showApkPanel} onclick={() => onToggleApk(!showApk)}>
				{showApkPanel ? 'Sembunyikan APK Inspector' : 'Tampilkan APK Inspector (pratinjau)'}
			</Button>
			<span class="type-small">Panel opsional terisolasi — bukan bagian inti MVP.</span>
		</div>
		{#if showApkPanel && scenario.apkPreview}
			<ApkInspectorPanel data={scenario.apkPreview} {onCopy} />
		{/if}
	{/if}

	{#if scenario.recommendation}
		<RecommendationPanel text={scenario.recommendation} />
	{/if}

	<AnalysisLimitations {scenario} />

	{#if sim}
		<div class="btnrow">
			<Button variant="ghost" onclick={onDetails}>Detail file</Button>
			<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	{:else if scenario.riskStatus === 'high_risk'}
		<div class="btnrow">
			<Button variant="danger-ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	{:else if isLocalOnly}
		<div class="btnrow">
			<Button variant="ghost" onclick={onDetails}>Detail file</Button>
			<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onConsent}>Periksa reputasi online</Button>
		</div>
	{:else if scenario.riskStatus === 'unknown'}
		<div class="btnrow">
			<Button variant="ghost" onclick={onDetails}>Detail file &amp; APK Inspector</Button>
			<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	{:else}
		<div class="btnrow">
			<Button variant="ghost" onclick={onDetails}>Detail file</Button>
			<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	{/if}
</div>

<style>
	.report :global(.filerow) {
		margin-bottom: 14px;
	}

	.sim-head {
		display: flex;
		gap: 8px 10px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.btnrow {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-top: 14px;
	}

	.btnrow :global(.btn) {
		flex: 1 1 160px;
	}

	.btnrow.inset {
		margin-top: 12px;
	}

	.btnrow.inset :global(.btn) {
		flex: 1 1 auto;
	}

	.apk-toggle-row {
		display: flex;
		gap: 8px 12px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	@media (max-width: 480px) {
		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
