<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import RiskAssessmentSummary from '$lib/components/report/RiskAssessmentSummary.svelte';
	import type { RiskAssessment } from '$lib/analysis/risk/assess-risk';
	import { evidenceLabels, formatLabels, statusLabels } from '$lib/analysis/identification/types';
	import type { LocalAnalysisResult } from '$lib/analysis/types';
	import type { ReputationFailure } from '$lib/state/analysis/reputation';
	import type { SelectedFile } from '$lib/types';
	import { formatBytes } from '$lib/utils/format';

	let {
		metadata,
		result,
		assessment,
		error,
		onDetails,
		onDetection,
		onConsent,
		onSimulate,
		onCopy,
		onRetry,
		onLocal,
		onClear,
		onNewFile
	}: {
		metadata: SelectedFile;
		result: LocalAnalysisResult;
		assessment: RiskAssessment;
		error?: ReputationFailure;
		onDetails: () => void;
		onDetection?: () => void;
		onConsent?: (event: MouseEvent) => void;
		onSimulate?: () => void;
		onCopy: (text: string) => void | Promise<boolean>;
		onRetry: (event: MouseEvent) => void;
		onLocal: () => void;
		onClear: () => void;
		onNewFile: () => void;
	} = $props();
</script>

<div class="report">
	<h1 class="type-section-title">{error ? 'Laporan parsial' : 'Laporan keamanan'}</h1>
	<p class="type-subtitle mono file-name">{metadata.name}</p>

	<RiskAssessmentSummary {assessment} />

	{#if error}
		<Card flat>
			<h2 class="card-title">Pemeriksaan reputasi online tidak selesai</h2>
			<p class="partial-message" role="alert">
				{error.message}
				{#if error.code === 'rate_limited' && error.retryAfterSeconds}
					Coba lagi dalam {error.retryAfterSeconds} detik.
				{/if}
			</p>
			<div class="btnrow">
				<Button variant="ghost" onclick={onRetry}>Coba lagi reputasi</Button>
				<Button variant="primary" onclick={onLocal}>Lanjut hasil lokal</Button>
			</div>
		</Card>
	{/if}

	<Card flat>
		<h2 class="card-title">Informasi file</h2>
		<dl class="kv">
			<dt>Ukuran</dt>
			<dd>{formatBytes(metadata.sizeBytes)}</dd>
			<dt>Format terdeteksi</dt>
			<dd>{formatLabels[result.identification.format]}</dd>
			<dt>Status identifikasi</dt>
			<dd>{statusLabels[result.identification.status]}</dd>
			<dt>Bukti dari analisis lokal</dt>
			<dd>{evidenceLabels[result.identification.evidence]}</dd>
		</dl>
		<h3 class="hash-title">SHA-256 file</h3>
		<HashField hash={result.sha256} label="SHA-256 file" {onCopy} />
	</Card>
	{#if !onConsent && !error && assessment.coverage === 'local_only' && assessment.reputationReasons.includes('not_requested')}
		<p class="type-small">Pemeriksaan reputasi online nyata belum tersedia.</p>
	{/if}

	<div class="btnrow">
		<Button variant="ghost" data-report-detail="details" onclick={onDetails}>Detail file</Button>
		{#if onDetection}
			<Button variant="ghost" data-report-detail="detection" onclick={onDetection}>
				Detail deteksi
			</Button>
		{/if}
		{#if onConsent}
			<Button variant="ghost" onclick={onConsent}>Periksa reputasi online</Button>
		{/if}
		{#if onSimulate}
			<Button variant="ghost" onclick={onSimulate}>Simulasikan reputasi</Button>
		{/if}
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
		<Button variant="primary" onclick={onNewFile}>Periksa file lain</Button>
	</div>
</div>

<style>
	.report {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
	}

	.file-name {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.card-title {
		margin: 0 0 8px;
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.partial-message {
		margin: 0;
		line-height: 1.5;
		color: var(--color-strong);
	}

	.partial-message + .btnrow {
		margin-top: 12px;
	}

	.hash-title {
		margin: 14px 0 8px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.btnrow {
		display: flex;
		gap: 10px;
		flex-wrap: wrap;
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
