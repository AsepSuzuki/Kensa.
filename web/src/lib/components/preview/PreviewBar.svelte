<script lang="ts">
	import { DATA_UJI_IDS, SIMULATION_IDS } from '$lib/fixtures/scenarios';
	import { PREVIEW_SCREEN_OPTIONS } from '$lib/fixtures/preview';
	import { resolve } from '$app/paths';
	import type { ScenarioId, Screen } from '$lib/types';

	let {
		screen,
		scenarioId,
		simScenarioId,
		showApk,
		onScreen,
		onScenario,
		onSimScenario,
		onApk
	}: {
		screen: Screen;
		scenarioId: ScenarioId;
		simScenarioId: ScenarioId;
		showApk: boolean;
		onScreen: (screen: Screen) => void;
		onScenario: (id: ScenarioId) => void;
		onSimScenario: (id: ScenarioId) => void;
		onApk: (value: boolean) => void;
	} = $props();
</script>

<div class="preview-bar" aria-label="Kontrol pratinjau QA">
	<div class="preview-field">
		<label for="preview-layar">Layar</label>
		<select
			id="preview-layar"
			value={screen}
			onchange={(event) => onScreen(event.currentTarget.value as Screen)}
		>
			{#each PREVIEW_SCREEN_OPTIONS as option (option.value)}
				<option value={option.value}>{option.label}</option>
			{/each}
		</select>
	</div>

	<div class="preview-field">
		<label for="preview-kasus">Kasus data uji</label>
		<select
			id="preview-kasus"
			value={scenarioId}
			onchange={(event) => onScenario(event.currentTarget.value as ScenarioId)}
		>
			{#each DATA_UJI_IDS as id (id)}
				<option value={id}>{id}</option>
			{/each}
		</select>
	</div>

	<div class="preview-field">
		<label for="preview-sim">Skenario simulasi</label>
		<select
			id="preview-sim"
			value={simScenarioId}
			onchange={(event) => onSimScenario(event.currentTarget.value as ScenarioId)}
		>
			{#each SIMULATION_IDS as id (id)}
				<option value={id}>{id}</option>
			{/each}
		</select>
	</div>

	<label class="preview-check">
		<input
			type="checkbox"
			checked={showApk}
			onchange={(event) => onApk(event.currentTarget.checked)}
		/>
		<span>Tampilkan APK Inspector</span>
	</label>

	<p class="preview-note">
		Pratinjau QA. Pilih file di Scanner untuk menguji hash asli, lalu pilih Simulasikan reputasi di
		Detail file.
		<a href={resolve('/')}>Buka alur utama</a>
	</p>
</div>

<style>
	.preview-bar {
		display: flex;
		gap: 10px 14px;
		align-items: end;
		flex-wrap: wrap;
		background: var(--color-soft);
		border: 1px solid var(--color-outline);
		border-radius: 16px;
		padding: 12px 14px;
		margin-bottom: 16px;
	}

	.preview-field {
		display: grid;
		gap: 4px;
	}

	.preview-field label,
	.preview-check {
		font-size: 0.78125rem;
		font-weight: 600;
		color: var(--color-variant);
	}

	.preview-field select {
		min-height: 44px;
		cursor: pointer;
		border: 1px solid var(--color-control);
		border-radius: 8px;
		background: #fff;
		padding: 6px 10px;
		font-size: 0.8125rem;
		color: var(--color-strong);
		max-width: 100%;
	}

	.preview-check {
		display: inline-flex;
		gap: 8px;
		align-items: center;
		min-height: 44px;
		cursor: pointer;
	}

	.preview-check input {
		cursor: pointer;
		width: 18px;
		height: 18px;
		accent-color: var(--color-primary);
	}

	.preview-note {
		flex: 1 1 220px;
		margin: 0;
		font-size: 0.78125rem;
		line-height: 1.5;
		color: var(--color-muted);
	}

	.preview-note a {
		text-decoration: underline;
		text-underline-offset: 2px;
		font-weight: 600;
	}

	@media (max-width: 640px) {
		.preview-note a {
			display: flex;
			align-items: center;
			min-height: 44px;
		}

		.preview-field {
			flex: 1 1 100%;
		}

		.preview-field select {
			width: 100%;
		}
	}
</style>
