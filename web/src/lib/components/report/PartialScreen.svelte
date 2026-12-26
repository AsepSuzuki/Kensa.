<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import RecommendationPanel from '$lib/components/report/RecommendationPanel.svelte';
	import RiskStatusCard from '$lib/components/report/RiskStatusCard.svelte';
	import type { Scenario } from '$lib/types';

	let {
		scenario,
		onRetry,
		onLocal,
		onDetails,
		onNewFile,
		onClear
	}: {
		scenario: Scenario;
		onRetry: () => void;
		onLocal: () => void;
		onDetails: () => void;
		onNewFile: () => void;
		onClear: () => void;
	} = $props();
</script>

<div class="partial">
	<h1 class="type-section-title">Laporan parsial</h1>
	<p class="type-subtitle partial-sub">
		<span class="mono file-name">{scenario.file.name}</span>
		· cakupan:
		<Pill tone="gray">partial</Pill>
	</p>

	<RiskStatusCard
		tone="info"
		title={scenario.statusTitle}
		description={scenario.statusDescription}
		icon="info"
	/>

	<Card flat>
		<h3>Hasil yang sudah tersedia</h3>
		<FindingsList items={scenario.findings} />
	</Card>

	{#if scenario.recommendation}
		<RecommendationPanel text={scenario.recommendation} />
	{/if}

	<div class="btnrow">
		<Button variant="ghost" onclick={onRetry}>Coba lagi reputasi</Button>
		<Button variant="primary" onclick={onLocal}>Lanjut hasil lokal</Button>
	</div>
	<div class="btnrow">
		<Button variant="ghost" onclick={onDetails}>Detail file</Button>
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
		<Button variant="ghost" onclick={onNewFile}>Periksa file lain</Button>
	</div>
	<p class="type-small partial-note">
		Pada pratinjau ini “Coba lagi” dan “Lanjut hasil lokal” belum memanggil backend; keduanya hanya
		menunjukkan keadaan UI.
	</p>
</div>

<style>
	.partial-sub {
		display: flex;
		gap: 6px 8px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}

	.file-name {
		overflow-wrap: anywhere;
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

	.partial-note {
		margin-top: 12px;
	}

	@media (max-width: 480px) {
		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
