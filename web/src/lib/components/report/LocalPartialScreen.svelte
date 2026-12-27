<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import RiskAssessmentSummary from '$lib/components/report/RiskAssessmentSummary.svelte';
	import type { RiskAssessment } from '$lib/analysis/risk/assess-risk';
	import { formatLabels, statusLabels } from '$lib/analysis/identification/types';
	import type { LocalAnalysisResult } from '$lib/analysis/types';
	import type { ReputationFailure } from '$lib/state/analysis/reputation';
	import type { SelectedFile } from '$lib/types';

	let {
		metadata,
		result,
		assessment,
		error,
		onCopy,
		onRetry,
		onLocal,
		onClear,
		onNewFile
	}: {
		metadata: SelectedFile;
		result: LocalAnalysisResult;
		assessment: RiskAssessment;
		error: ReputationFailure;
		onCopy: (text: string) => void | Promise<boolean>;
		onRetry: (event: MouseEvent) => void;
		onLocal: () => void;
		onClear: () => void;
		onNewFile: () => void;
	} = $props();
</script>

<div class="partial">
	<h1 class="type-section-title">Laporan parsial</h1>
	<p class="type-subtitle partial-sub">
		<span class="mono file-name">{metadata.name}</span>
	</p>

	<RiskAssessmentSummary {assessment} />

	<Card flat>
		<h2 class="card-title">Pemeriksaan reputasi online tidak selesai</h2>
		<p class="partial-message" role="alert">
			{error.message}
			{#if error.code === 'rate_limited' && error.retryAfterSeconds}
				Coba lagi dalam {error.retryAfterSeconds} detik.
			{/if}
		</p>
		<p class="type-small partial-note">
			Hasil pemeriksaan lokal tetap tersedia dan dapat digunakan tanpa pemeriksaan reputasi.
		</p>
	</Card>

	<Card flat>
		<h2 class="card-title">Hasil lokal yang tersedia</h2>
		<dl class="kv">
			<dt>Nama file</dt>
			<dd class="mono">{metadata.name}</dd>
			<dt>Format terdeteksi</dt>
			<dd>{formatLabels[result.identification.format]}</dd>
			<dt>Status identifikasi</dt>
			<dd>{statusLabels[result.identification.status]}</dd>
		</dl>
		<h3 class="hash-title">SHA-256 file</h3>
		<HashField hash={result.sha256} label="SHA-256 file" {onCopy} />
	</Card>

	<div class="btnrow">
		<Button variant="ghost" onclick={onRetry}>Coba lagi reputasi</Button>
		<Button variant="primary" onclick={onLocal}>Lanjut hasil lokal</Button>
	</div>
	<div class="btnrow">
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
		<Button variant="ghost" onclick={onNewFile}>Periksa file lain</Button>
	</div>
</div>

<style>
	.partial {
		display: grid;
		gap: 14px;
	}

	.partial-sub {
		display: flex;
		gap: 6px 8px;
		align-items: center;
		flex-wrap: wrap;
		margin: 0;
	}

	.file-name {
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

	.partial-note {
		margin: 8px 0 0;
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
