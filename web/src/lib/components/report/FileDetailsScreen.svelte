<script lang="ts">
	import ApkInspectorPanel from '$lib/components/apk/ApkInspectorPanel.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import RiskAssessmentSummary from '$lib/components/report/RiskAssessmentSummary.svelte';
	import type { RiskAssessment } from '$lib/analysis/risk/assess-risk';
	import type { FileSelection, PillTone, Scenario } from '$lib/types';
	import type { LocalAnalysisResult } from '$lib/analysis/types';
	import { formatLabels, statusLabels, evidenceLabels } from '$lib/analysis/identification/types';
	import Icon from '$lib/components/ui/Icon.svelte';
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
		assessment = null,
		simulating = false,
		onSimulate,
		onClear,
		onConsent
	}: {
		scenario: Scenario | null;
		simulating?: boolean;
		onSimulate?: () => void;
		showApk: boolean;
		onCopy: (text: string) => void | Promise<boolean>;
		onBack: () => void;
		onNewFile: () => void;
		onToggleApk: (value: boolean) => void;
		selection?: FileSelection | null;
		localResult?: LocalAnalysisResult | null;
		assessment?: RiskAssessment | null;
		onClear?: () => void;
		onConsent?: (event: MouseEvent) => void;
	} = $props();

	const pillTone: PillTone = $derived(
		scenario?.tone === 'susp'
			? 'susp'
			: scenario?.tone === 'high'
				? 'high'
				: scenario?.tone === 'ok'
					? 'ok'
					: scenario?.tone === 'info'
						? 'info'
						: 'gray'
	);

	const localMetadata = $derived(selection?.source === 'local' ? selection.metadata : null);
	const id = $derived(localResult?.identification);
	const ext = $derived(localResult?.extensionAnalysis);
	const comparisonLabels = {
		match: 'Sesuai',
		mismatch: 'Tidak sesuai',
		no_extension: 'Tanpa ekstensi',
		not_comparable: 'Tidak dapat dibandingkan'
	};
</script>

{#if localMetadata && localResult && id && ext}
	<div class="details">
		<h1 class="type-section-title">Detail file</h1>
		<p class="type-subtitle details-sub">
			<span class="mono file-name">{localMetadata.name}</span>
			{#if simulating}<Pill tone="sim">SIMULATION</Pill>
			{:else if assessment?.reputation?.source === 'live'}<Pill tone="gray">
					Lokal dan reputasi
				</Pill>
			{:else}<Pill tone="gray">Mode Local</Pill>{/if}
		</p>

		{#if assessment}
			<RiskAssessmentSummary {assessment} />
		{/if}

		<Card flat>
			<h2 class="card-title">Metadata file aktual</h2>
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
				<dd class="mono">
					{ext.originalExtension ? `.${ext.originalExtension}` : 'Tanpa ekstensi'}
				</dd>
				<dt>Mode</dt>
				<dd>
					{simulating
						? 'SIMULATION'
						: assessment?.reputation?.source === 'live'
							? 'Lokal dan reputasi'
							: 'Local (bawaan), diproses di perangkat ini'}
				</dd>
			</dl>
		</Card>

		<Card flat>
			<h2 class="card-title">Identifikasi file</h2>
			<dl class="kv">
				<dt>Format terdeteksi</dt>
				<dd>{formatLabels[id.format]}</dd>
				<dt>Status identifikasi</dt>
				<dd>{statusLabels[id.status]}</dd>
				<dt>Dasar identifikasi</dt>
				<dd>{evidenceLabels[id.evidence]}</dd>
				<dt>Kesesuaian ekstensi</dt>
				<dd>{comparisonLabels[ext.comparison]}</dd>
			</dl>
			{#if ext.finding}
				<p class="finding">
					<Icon name={ext.finding === 'suspicious' ? 'alert' : 'info'} size={18} />
					<span>
						<strong>
							{ext.finding === 'suspicious'
								? 'Ketidaksesuaian mencurigakan'
								: 'Informasi tambahan'}:
						</strong>
						Ekstensi .{ext.originalExtension} tidak sesuai dengan format {formatLabels[id.format]} yang
						ditemukan di dalam file.
					</span>
				</p>
			{/if}
			{#if ext.misleadingDoubleExtension}
				<p class="finding">
					<Icon name="alert" size={18} />
					<span>
						<strong>Ekstensi ganda menyesatkan.</strong> Ekstensi terakhir pada nama file ini adalah
						.{ext.originalExtension}.
					</span>
				</p>
			{/if}
			<h2 class="hash-title card-title">SHA-256 file</h2>
			<HashField hash={localResult.sha256} label="SHA-256 file" {onCopy} />
		</Card>

		<Card flat>
			<h2 class="card-title">Batasan versi ini</h2>
			<p class="limitation">
				Kensa menilai temuan dari struktur dasar dan nama file.
				{#if simulating}
					Data reputasi berasal dari simulasi lokal.
				{:else if assessment?.reputation?.source === 'live'}
					Penyedia reputasi: {assessment.reputation.provider}.
				{:else if onConsent}
					Pemeriksaan reputasi bersifat opsional dan memerlukan persetujuan.
				{:else}
					Pemeriksaan reputasi online nyata belum tersedia.
				{/if}
			</p>
			<p class="type-small limitation-note">
				{#if assessment?.reputation?.source === 'live'}
					Hanya SHA-256 yang dikirim untuk pemeriksaan ini. Isi file tetap di perangkat.
				{:else if onConsent}
					Isi file tetap di perangkat. Setiap pemeriksaan online memerlukan izin untuk mengirim
					SHA-256.
				{:else}
					Hash ini hanya sidik jari isi file. Hash tidak membuktikan file aman atau berbahaya, dan
					tidak ada isi file atau hash yang dikirim ke jaringan.
				{/if}
			</p>
		</Card>

		<div class="btnrow">
			{#if onSimulate}
				<Button variant="ghost" onclick={onSimulate}>Simulasikan reputasi</Button>
			{:else if simulating}
				<Button variant="ghost" onclick={onBack}>Kembali ke laporan</Button>
			{/if}
			{#if onConsent}
				<Button variant="ghost" onclick={onConsent}>Periksa reputasi online</Button>
			{/if}
			{#if onClear}
				<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			{/if}
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	</div>
{:else if !localMetadata && scenario}
	<div class="details">
		<h1 class="type-section-title">Detail file</h1>
		<p class="type-subtitle details-sub">
			<span class="mono file-name">{scenario.file.name}</span>
			{#if !assessment}
				· status
				<Pill tone={pillTone}>{scenario.statusTitle}</Pill>
			{/if}
		</p>

		{#if assessment}
			<RiskAssessmentSummary {assessment} simulation={scenario.simulation} />
		{/if}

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
				{#if !assessment}
					<dt>Cakupan analisis</dt>
					<dd>{coverageDescription(scenario)}</dd>
				{/if}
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
			{#if onClear}
				<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			{/if}
			<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
		</div>
	</div>
{/if}

<style>
	.finding {
		display: flex;
		gap: 8px;
		margin-top: 12px;
		overflow-wrap: anywhere;
		line-height: 1.5;
	}
	.finding :global(svg) {
		flex: none;
		margin-top: 2px;
	}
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
