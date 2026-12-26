<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { Scenario, ScenarioId } from '$lib/types';
	import { scenarioFileSummary } from '$lib/utils/format';
	import { SIMULATION_IDS, getScenario } from '$lib/fixtures/scenarios';
	import RiskStatusCard from '$lib/components/report/RiskStatusCard.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import RecommendationPanel from '$lib/components/report/RecommendationPanel.svelte';

	let {
		scenario,
		simScenarioId,
		statusIcon,
		onChoose,
		onDetails,
		onNewFile,
		onClear
	}: {
		scenario: Scenario;
		simScenarioId: ScenarioId;
		statusIcon: import('$lib/types').IconName;
		onChoose: (id: ScenarioId) => void;
		onDetails: () => void;
		onNewFile: () => void;
		onClear: () => void;
	} = $props();

	const options = SIMULATION_IDS.map((id) => getScenario(id));
</script>

<div class="simulation">
	<div class="sim-head">
		<Pill tone="sim">SIMULATION</Pill>
		<span class="type-small">
			Data fixture lokal untuk pengujian internal — bukan reputasi nyata, dan tidak ada permintaan
			jaringan yang memuat SHA-256.
		</span>
	</div>

	<div class="filerow">
		<div class="fileic" aria-hidden="true">{scenario.file.formatCode}</div>
		<div class="filemeta">
			<div class="fn">{scenario.file.name}</div>
			<div class="fm">{scenarioFileSummary(scenario)}</div>
		</div>
	</div>

	<RiskStatusCard
		tone={scenario.tone}
		title={scenario.statusTitle}
		description={scenario.statusDescription}
		icon={statusIcon}
		simulation
	/>

	<Card flat>
		<h3>Skenario demo</h3>
		<div class="scenario-list" role="group" aria-label="Pilih skenario simulasi">
			{#each options as option (option.id)}
				<Button
					variant="ghost"
					class="scenario-btn"
					aria-pressed={option.id === simScenarioId}
					onclick={() => onChoose(option.id)}
				>
					{#if option.id === simScenarioId}
						<Icon name="check" size={15} />
					{/if}
					<span>{option.label}</span>
				</Button>
			{/each}
		</div>
		<p class="type-small scenario-note">
			Hash di luar fixture menghasilkan status Tidak dikenal berlabel SIMULATION, tanpa statistik
			karangan. Dialog consent online tidak ditampilkan pada mode ini.
		</p>
	</Card>

	{#if scenario.findings.length}
		<Card flat>
			<h3>{scenario.findingsTitle ?? 'Sumber data'}</h3>
			<FindingsList items={scenario.findings} />
		</Card>
	{/if}

	{#if scenario.recommendation}
		<RecommendationPanel text={scenario.recommendation} />
	{/if}

	<div class="btnrow">
		<Button variant="ghost" onclick={onDetails}>Detail file</Button>
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
		<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
	</div>
</div>

<style>
	.sim-head {
		display: flex;
		gap: 8px 10px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.filerow {
		display: flex;
		gap: 12px;
		align-items: center;
		margin-bottom: 14px;
	}

	.fileic {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		background: var(--color-primary-soft);
		color: var(--color-primary);
		display: grid;
		place-items: center;
		flex: none;
		font-weight: 700;
		font-size: 0.6875rem;
	}

	.filemeta {
		min-width: 0;
	}

	.fn {
		font-weight: 600;
		color: var(--color-strong);
		word-break: break-all;
		overflow-wrap: anywhere;
	}

	.fm {
		font-size: 0.78125rem;
		color: var(--color-muted);
		line-height: 1.5;
	}

	.scenario-list {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	:global(.scenario-btn) {
		font-size: 0.8125rem !important;
	}

	:global(.scenario-btn[aria-pressed='true']) {
		border-color: var(--color-primary) !important;
		color: var(--color-primary) !important;
		background: var(--color-primary-soft) !important;
	}

	.scenario-note {
		margin-top: 12px;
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

	@media (max-width: 480px) {
		.scenario-list {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}

		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
