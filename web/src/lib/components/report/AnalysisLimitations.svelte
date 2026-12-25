<!-- Panel cakupan & batasan; Find/Finding summary dari laporan -->
<script lang="ts">
	import type { Scenario } from '$lib/types';
	import { coverageDescription } from '$lib/utils/format';

	let { scenario }: { scenario: Scenario } = $props();

	const limitations: Record<string, string[]> = {
		local_only: [
			'Status berasal hanya dari temuan lokal; reputasi online belum diperiksa.',
			'Tidak ada hash yang dikirim tanpa persetujuanmu pada dialog consent.'
		],
		local_and_reputation: [
			'Penilaian akhir disusun di perangkat ini dari temuan lokal dan reputasi.',
			'Temuan lokal tidak dilemahkan oleh reputasi bersih, dan sebaliknya bukti reputasi kuat tetap menghasilkan Risiko tinggi.'
		],
		partial: [
			'Status akhir belum ditetapkan karena sebagian pemeriksaan belum selesai.',
			'Statistik vendor yang tidak tersedia tidak ditampilkan — Kensa tidak mengarang angka.'
		]
	};

	const items = $derived(
		scenario.simulation
			? [
					'Data berasal dari fixture lokal berlabel SIMULATION, bukan penyedia reputasi nyata.',
					'Tidak ada permintaan jaringan yang memuat SHA-256 pada mode ini.'
				]
			: limitations[scenario.coverage]
	);
</script>

<div class="limitations" role="note" aria-label="Cakupan dan batasan">
	<h3>Batasan analisis</h3>
	<p class="coverage-line">
		Cakupan: <strong>{coverageDescription(scenario)}</strong>
	</p>
	<ul>
		{#each items as item (item)}
			<li>{item}</li>
		{/each}
	</ul>
</div>

<style>
	.limitations {
		background: var(--color-soft);
		border: 1px solid var(--color-outline);
		border-radius: 16px;
		padding: 14px 16px;
		margin-bottom: 14px;
		font-size: 0.84375rem;
		line-height: 1.55;
		color: var(--color-variant);
	}

	.limitations h3 {
		margin: 0 0 6px;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.coverage-line {
		margin: 0 0 8px;
	}

	.coverage-line strong {
		color: var(--color-strong);
	}

	.limitations ul {
		margin: 0;
		padding-left: 20px;
		display: grid;
		gap: 4px;
	}
</style>
