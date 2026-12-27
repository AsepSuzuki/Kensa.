<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import type { Scenario, ScenarioId, SelectedFile } from '$lib/types';
	import { formatBytes, scenarioFileSummary } from '$lib/utils/format';
	import { SIMULATION_IDS, getScenario } from '$lib/fixtures/scenarios';
	import RiskAssessmentSummary from '$lib/components/report/RiskAssessmentSummary.svelte';
	import type { RiskAssessment } from '$lib/analysis/risk/assess-risk';

	let {
		scenario,
		actual,
		assessment,
		onDetection,
		simScenarioId,
		onChoose,
		onDetails,
		onNewFile,
		onClear
	}: {
		scenario: Scenario;
		actual: SelectedFile | null;
		assessment: RiskAssessment;
		onDetection: () => void;
		simScenarioId: ScenarioId;
		onChoose: (id: ScenarioId) => void;
		onDetails: () => void;
		onNewFile: () => void;
		onClear: () => void;
	} = $props();

	const options = SIMULATION_IDS.map((id) => getScenario(id));
</script>

<div class="simulation">
	<div class="filerow">
		<div class="fileic" aria-hidden="true">{actual ? 'SIM' : scenario.file.formatCode}</div>
		<div class="filemeta">
			<h1 class="fn">{actual?.name ?? scenario.file.name}</h1>
			<div class="fm">{actual ? formatBytes(actual.sizeBytes) : scenarioFileSummary(scenario)}</div>
		</div>
	</div>
	<p class="sim-head type-small">
		Browser mencocokkan SHA-256 dengan data uji lokal. Hash tetap di perangkat dan hasil ini hanya
		untuk simulasi.
	</p>

	<RiskAssessmentSummary {assessment} simulation />

	{#if !actual}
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
				Untuk menguji file sendiri, pilih Periksa file lain. Setelah analisis lokal, pilih
				Simulasikan reputasi.
			</p>
		</Card>
	{/if}

	<div class="btnrow">
		<Button variant="ghost" onclick={onDetails}>Detail file</Button>
		{#if assessment.reputation?.kind === 'available' && assessment.reputation.detections?.length}
			<Button variant="ghost" onclick={onDetection}>Detail deteksi</Button>
		{/if}
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
		<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
	</div>
</div>

<style>
	.sim-head {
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
		font-size: 1rem;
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
