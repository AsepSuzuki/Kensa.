<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import FileRow from '$lib/components/ui/FileRow.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import { formatBytes, formatBytesExact } from '$lib/utils/format';
	import type { FileSelection, Scenario } from '$lib/types';

	let {
		selection,
		scenario,
		onBack,
		onAnalyze
	}: {
		selection: FileSelection | null;
		scenario: Scenario;
		onBack: () => void;
		onAnalyze: () => void;
	} = $props();

	const isLocal = $derived(selection?.source === 'local');

	const metadata = $derived.by(() => {
		if (selection) return selection.metadata;
		return {
			name: scenario.file.name,
			sizeBytes: scenario.file.sizeBytes,
			declaredType: scenario.file.formatName
		};
	});

	const isSimulation = $derived(!isLocal && scenario.simulation === true);
	const declaredType = $derived(metadata.declaredType.trim() || 'Tidak dideklarasikan browser');

	const extension = $derived.by(() => {
		const index = metadata.name.lastIndexOf('.');
		if (index <= 0 || index === metadata.name.length - 1) return 'Tanpa ekstensi';
		return metadata.name.slice(index);
	});

	const code = $derived.by(() => {
		if (!isLocal) return scenario.file.formatCode;
		if (extension === 'Tanpa ekstensi') return 'FILE';
		return Array.from(extension.slice(1).toUpperCase()).slice(0, 4).join('');
	});

	const modeLabel = $derived.by(() => {
		if (isLocal) return 'Local (bawaan) — belum ada data dikirim';
		if (isSimulation) return 'Simulation — data fixture berlabel';
		return 'Pratinjau QA — data fixture';
	});
</script>

<div class="selected">
	<h1 class="type-section-title">File siap diperiksa</h1>
	<p class="type-subtitle selected-sub">
		File belum dianalisis. Belum ada data yang dikirim ke mana pun.
	</p>

	<Card>
		<FileRow
			{code}
			name={metadata.name}
			meta={`${formatBytes(metadata.sizeBytes)} · ${isLocal ? 'dipilih dari perangkat ini' : 'data uji pratinjau'}`}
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
			<dd class="mono">{metadata.name}</dd>
			<dt>Ukuran</dt>
			<dd>{formatBytes(metadata.sizeBytes)} ({formatBytesExact(metadata.sizeBytes)})</dd>
			<dt>Tipe yang dideklarasikan browser</dt>
			<dd>{declaredType}</dd>
			<dt>Ekstensi</dt>
			<dd class="mono">{extension}</dd>
			<dt>Mode</dt>
			<dd>{modeLabel}</dd>
		</dl>
	</Card>

	<div class="btnrow">
		<Button variant="ghost" onclick={onBack}>Ganti file</Button>
		<Button
			variant="primary"
			onclick={onAnalyze}
			disabled={isLocal}
			aria-describedby={isLocal ? 'selected-local-note' : undefined}
		>
			Mulai analisis lokal
		</Button>
	</div>
	{#if isLocal}
		<p id="selected-local-note" class="type-small selected-note" role="status">
			File berhasil dipilih. Fitur analisis lokal belum tersedia pada versi ini.
		</p>
	{:else}
		<p class="type-small selected-note">
			Pada prototipe ini langkah berikutnya masih berupa simulasi progres. Penghitungan SHA-256
			nyata dan pembacaan metadata APK sedang dikembangkan; keduanya nanti berjalan di perangkat ini
			dan bisa dibatalkan kapan saja.
		</p>
	{/if}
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
