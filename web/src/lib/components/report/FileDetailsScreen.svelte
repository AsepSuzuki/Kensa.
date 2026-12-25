<script lang="ts">
	import ApkInspectorPanel from '$lib/components/apk/ApkInspectorPanel.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { FileSelection, PillTone, Scenario } from '$lib/types';
	import type { LocalAnalysisResult } from '$lib/analysis/types';
	import { coverageDescription, formatBytes, formatBytesExact } from '$lib/utils/format';

	let {
		scenario,
		showApk,
		onCopy,
		onBack,
		onNewFile,
		onToggleApk,
		selection = null,
		localResult = null,
		onClear
	}: {
		scenario: Scenario;
		showApk: boolean;
		onCopy: (text: string) => void | Promise<boolean>;
		onBack: () => void;
		onNewFile: () => void;
		onToggleApk: (value: boolean) => void;
		selection?: FileSelection | null;
		localResult?: LocalAnalysisResult | null;
		onClear?: () => void;
	} = $props();

	const pillTone: PillTone = $derived(
		scenario.tone === 'susp'
			? 'susp'
			: scenario.tone === 'high'
				? 'high'
				: scenario.tone === 'ok'
					? 'ok'
					: scenario.tone === 'info'
						? 'info'
						: 'gray'
	);

	const localMetadata = $derived(selection?.source === 'local' ? selection.metadata : null);
	const localHash = $derived(localMetadata && localResult ? localResult.sha256 : null);

	const localExtension = $derived.by(() => {
		if (!localMetadata) return '';
		const index = localMetadata.name.lastIndexOf('.');
		if (index <= 0 || index === localMetadata.name.length - 1) return 'Tanpa ekstensi';
		return localMetadata.name.slice(index);
	});
</script>

{#if localMetadata && localHash}
	<div class="details">
		<h1 class="type-section-title">Detail file</h1>
		<p class="type-subtitle details-sub">
			<span class="mono file-name">{localMetadata.name}</span>
			· <Pill tone="gray">Mode Local</Pill>
		</p>

		<Card flat>
			<h3>Metadata file aktual</h3>
			<dl class="kv">
				<dt>Nama file</dt>
				<dd class="mono">{localMetadata.name}</dd>
				<dt>Ukuran</dt>
				<dd>
					{formatBytes(localMetadata.sizeBytes)} ({formatBytesExact(localMetadata.sizeBytes)})
				</dd>
				<dt>Tipe yang dideklarasikan browser</dt>
				<dd>{localMetadata.declaredType}</dd>
				<dt>Ekstensi</dt>
				<dd class="mono">{localExtension}</dd>
				<dt>Mode</dt>
				<dd>Local (bawaan) — diproses di perangkat ini</dd>
			</dl>

			<h3 class="hash-title">SHA-256 file</h3>
			<HashField hash={localHash} label="SHA-256 file" {onCopy} />
		</Card>

		<Card flat>
			<h2 class="card-title">Batasan versi ini</h2>
			<p class="limitation">
				SHA-256 berhasil dihitung di perangkat ini. Identifikasi format dan penilaian risiko belum
				tersedia pada versi ini.
			</p>
			<p class="type-small limitation-note">
				Hash ini hanya sidik jari isi file. Hash tidak membuktikan file aman atau berbahaya, dan
				tidak ada isi file atau hash yang dikirim ke jaringan.
			</p>
		</Card>

		<div class="btnrow">
			{#if onClear}
				<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			{/if}
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	</div>
{:else}
	<div class="details">
		<h1 class="type-section-title">Detail file</h1>
		<p class="type-subtitle details-sub">
			<span class="mono file-name">{scenario.file.name}</span>
			· status
			<Pill tone={pillTone}>{scenario.statusTitle}</Pill>
			{#if scenario.simulation}<Pill tone="sim">SIMULATION</Pill>{/if}
		</p>

		<Card flat>
			<h3>Identitas file</h3>
			<dl class="kv">
				<dt>Nama file</dt>
				<dd class="mono">{scenario.file.name}</dd>
				<dt>Ukuran</dt>
				<dd>
					{formatBytes(scenario.file.sizeBytes)} ({formatBytesExact(scenario.file.sizeBytes)})
				</dd>
				<dt>Format terdeteksi</dt>
				<dd>{scenario.file.formatName}</dd>
				<dt>Ekstensi</dt>
				<dd class="mono">{scenario.file.extension}</dd>
				<dt>Status identifikasi</dt>
				<dd>{scenario.file.identificationStatus}</dd>
				{#if scenario.file.mismatch}
					<dt>Ketidaksesuaian</dt>
					<dd>{scenario.file.mismatch}</dd>
				{/if}
				<dt>Cakupan analisis</dt>
				<dd>{coverageDescription(scenario)}</dd>
			</dl>

			<h3 class="hash-title">SHA-256 file</h3>
			<HashField hash={scenario.file.hash} label="SHA-256 file" {onCopy} />
		</Card>

		{#if scenario.apkPreview}
			<div class="apk-toggle-row">
				<Button variant="ghost" aria-expanded={showApk} onclick={() => onToggleApk(!showApk)}>
					{showApk ? 'Sembunyikan APK Inspector' : 'Tampilkan APK Inspector (pratinjau)'}
				</Button>
				<span class="type-small">Fixture lokal; tidak memengaruhi status inti.</span>
			</div>
			{#if showApk}
				<ApkInspectorPanel data={scenario.apkPreview} {onCopy} />
			{/if}
		{/if}

		<div class="btnrow">
			<Button variant="ghost" onclick={onBack}>Kembali ke laporan</Button>
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	</div>
{/if}

<style>
	.details-sub {
		display: flex;
		gap: 6px 8px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}

	.file-name {
		overflow-wrap: anywhere;
	}

	.hash-title {
		margin: 18px 0 8px !important;
		font-size: 0.875rem !important;
	}

	.card-title {
		margin: 0 0 8px;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.limitation {
		margin: 0 0 8px;
		line-height: 1.5;
		color: var(--color-strong);
	}

	.limitation-note {
		margin: 0;
	}

	.apk-toggle-row {
		display: flex;
		gap: 8px 12px;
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

	@media (max-width: 480px) {
		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
