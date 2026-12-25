<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import FileRow from '$lib/components/ui/FileRow.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import { formatBytes, formatBytesExact } from '$lib/utils/format';
	import type { Scenario, SelectedFile } from '$lib/types';

	let {
		file,
		scenario,
		onBack,
		onAnalyze
	}: {
		file: SelectedFile | null;
		scenario: Scenario;
		onBack: () => void;
		onAnalyze: () => void;
	} = $props();

	const displayFile = $derived.by<SelectedFile>(() => {
		if (file) return file;
		return {
			name: scenario.file.name,
			sizeBytes: scenario.file.sizeBytes,
			declaredType: scenario.file.formatName
		};
	});

	const isFixtureFile = $derived(displayFile.name === scenario.file.name);

	const code = $derived.by(() => {
		if (isFixtureFile) return scenario.file.formatCode;
		const parts = displayFile.name.split('.');
		if (parts.length < 2 || !parts.at(-1)) return 'FILE';
		return parts.at(-1)!.toUpperCase().slice(0, 4);
	});

	const extension = $derived.by(() => {
		const index = displayFile.name.lastIndexOf('.');
		return index > 0 ? displayFile.name.slice(index) : 'tanpa ekstensi';
	});

	const isSimulation = $derived(scenario.simulation === true);
</script>

<div class="selected">
	<h1 class="type-section-title">File siap diperiksa</h1>
	<p class="type-subtitle selected-sub">
		File belum dianalisis. Belum ada data yang dikirim ke mana pun.
	</p>

	<Card>
		<FileRow
			{code}
			name={displayFile.name}
			meta={`${formatBytes(displayFile.sizeBytes)} · dipilih dari perangkat ini`}
		/>
		{#if isSimulation}
			<div class="sim-row">
				<Pill tone="sim">SIMULATION</Pill>
				<span class="type-small">
					Data fixture lokal, bukan file nyata dan bukan reputasi nyata.
				</span>
			</div>
		{/if}
	</Card>

	<Card flat>
		<h2 class="card-title">Informasi awal</h2>
		<dl class="kv">
			<dt>Nama file</dt>
			<dd class="mono">{displayFile.name}</dd>
			<dt>Ukuran</dt>
			<dd>{formatBytes(displayFile.sizeBytes)} ({formatBytesExact(displayFile.sizeBytes)})</dd>
			<dt>Tipe yang dideklarasikan</dt>
			<dd>{displayFile.declaredType}</dd>
			<dt>Ekstensi</dt>
			<dd class="mono">{extension}</dd>
			<dt>Mode</dt>
			<dd>Local (bawaan) — belum ada data dikirim</dd>
		</dl>
	</Card>

	<div class="btnrow">
		<Button variant="ghost" onclick={onBack}>Ganti file</Button>
		<Button variant="primary" onclick={onAnalyze}>Mulai analisis lokal</Button>
	</div>
	<p class="type-small selected-note">
		Pada prototipe ini langkah berikutnya masih berupa simulasi progres. Penghitungan SHA-256 nyata
		dan pembacaan metadata APK sedang dikembangkan; keduanya nanti berjalan di perangkat ini dan
		bisa dibatalkan kapan saja.
	</p>
</div>

<style>
	.selected-sub {
		margin-bottom: 16px;
	}

	.selected :global(.card-title) {
		margin: 0 0 10px;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.sim-row {
		display: flex;
		align-items: center;
		gap: 8px 10px;
		flex-wrap: wrap;
		margin-top: 12px;
		padding-top: 12px;
		border-top: 1px solid var(--color-outline);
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

	.selected-note {
		margin-top: 12px;
	}

	@media (max-width: 420px) {
		.btnrow {
			flex-direction: column-reverse;
		}

		.btnrow :global(.btn) {
			flex-basis: auto;
		}
	}
</style>
