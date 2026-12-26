<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { Scenario } from '$lib/types';

	let {
		scenario,
		onBack,
		onClear
	}: {
		scenario: Scenario;
		onBack: () => void;
		onClear: () => void;
	} = $props();
</script>

<div class="detection">
	<h1 class="type-section-title">Detail deteksi</h1>
	<p class="type-subtitle detection-sub">
		<span class="mono file-name">{scenario.file.name}</span>
		·
		<Pill tone="high">{scenario.statusTitle}</Pill>
		{#if scenario.detectionSummary}<span>· {scenario.detectionSummary}</span>{/if}
		{#if scenario.simulation}<Pill tone="sim">SIMULATION</Pill>{/if}
	</p>

	<Card flat>
		{#if scenario.vendors?.length}
			<ul class="vendor-list">
				{#each scenario.vendors as vendor (vendor.name)}
					<li class="vendor">
						<span class="vn">{vendor.name}</span>
						<Pill tone={vendor.tone}>{vendor.label}</Pill>
						<span class={['vr', { mono: vendor.mono }]}>{vendor.detail}</span>
					</li>
				{/each}
			</ul>
			{#if scenario.vendorNote}
				<p class="type-small vendor-note">{scenario.vendorNote}</p>
			{/if}
		{:else}
			<p class="type-subtitle">Tidak ada data vendor pada fixture ini.</p>
		{/if}
	</Card>

	<Card soft>
		<h3>Cakupan &amp; batasan</h3>
		<p class="limit-text">
			Penilaian akhir disusun di perangkat ini dari temuan lokal dan reputasi. Temuan lokal yang
			Mencurigakan tidak dilemahkan oleh reputasi bersih, dan sebaliknya bukti reputasi kuat tetap
			menghasilkan Risiko tinggi.
		</p>
	</Card>

	<div class="btnrow">
		<Button variant="ghost" onclick={onBack}>Kembali ke laporan</Button>
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
	</div>
</div>

<style>
	.detection-sub {
		display: flex;
		gap: 6px 8px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}

	.file-name {
		overflow-wrap: anywhere;
	}

	.vendor-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.vendor {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 9px 0;
		border-bottom: 1px solid var(--color-soft);
		font-size: 0.84375rem;
		flex-wrap: wrap;
	}

	.vendor:last-child {
		border-bottom: 0;
	}

	.vn {
		font-weight: 500;
		color: var(--color-strong);
	}

	.vr {
		margin-left: auto;
		font-size: 0.78125rem;
		color: var(--color-muted);
		overflow-wrap: anywhere;
	}

	.vendor-note {
		margin-top: 12px;
	}

	.limit-text {
		margin: 0;
		font-size: 0.84375rem;
		line-height: 1.6;
		color: var(--color-variant);
	}

	.btnrow {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
		margin-top: 14px;
	}

	.btnrow :global(.btn) {
		flex: 1;
	}
</style>
