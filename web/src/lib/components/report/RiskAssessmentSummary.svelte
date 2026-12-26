<script lang="ts">
	import { formatLabels } from '$lib/analysis/identification/types';
	import type { RiskAssessment, RiskLevel } from '$lib/analysis/risk/assess-risk';
	import { recommendationLabels } from '$lib/analysis/risk/reputation';
	import RecommendationPanel from '$lib/components/report/RecommendationPanel.svelte';
	import RiskStatusCard from '$lib/components/report/RiskStatusCard.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import type { Coverage, IconName, StatusTone } from '$lib/types';

	let { assessment, simulation = false }: { assessment: RiskAssessment; simulation?: boolean } =
		$props();

	const levels: Record<
		RiskLevel,
		{ title: string; tone: StatusTone; icon: IconName; description: string }
	> = {
		high_risk: {
			title: 'Risiko tinggi',
			tone: 'high',
			icon: 'alert',
			description: 'Bukti reputasi mendukung peringatan risiko tinggi.'
		},
		suspicious: {
			title: 'Mencurigakan',
			tone: 'susp',
			icon: 'alert',
			description: 'Ada indikasi risiko pada file ini.'
		},
		informational: {
			title: 'Informasi tambahan',
			tone: 'info',
			icon: 'info',
			description: 'Temuan lokal membantu menjelaskan format atau nama file ini.'
		},
		unknown: {
			title: 'Belum diketahui',
			tone: 'unknown',
			icon: 'info',
			description: 'Bukti yang tersedia belum cukup untuk menilai risiko file ini.'
		},
		no_detection: {
			title: 'Tidak ada deteksi',
			tone: 'ok',
			icon: 'shield',
			description:
				'Pemeriksaan dengan cakupan dan usia data yang memadai tidak menemukan deteksi. File tetap perlu ditangani dengan hati-hati.'
		}
	};
	const coverageLabels: Record<Coverage, string> = {
		local_only: 'Hanya lokal',
		local_and_reputation: 'Lokal dan reputasi',
		partial: 'Parsial'
	};
	const reputationMessages: Record<RiskAssessment['reputationReasons'][number], string> = {
		not_requested: 'Reputasi belum diperiksa.',
		declined: 'Pemeriksaan reputasi tidak disetujui.',
		failed: 'Pemeriksaan reputasi tidak selesai. Hasil lokal masih tersedia.',
		not_found: 'Hash file ini tidak ditemukan. Tidak ada statistik vendor untuk ditampilkan.',
		no_vendor_results: 'Tidak ada vendor yang memberi hasil yang dapat dihitung.',
		insufficient_vendors: 'Kurang dari 30 vendor memberi hasil.',
		stale: 'Usia laporan melebihi 30 hari. Hasil pemeriksaan terbaru mungkin berbeda.',
		unknown_date: 'Tanggal analisis reputasi tidak dapat diverifikasi.',
		many_malicious: 'Setidaknya lima vendor melaporkan deteksi malicious.',
		consistent_malicious:
			'Setidaknya dua deteksi malicious memiliki bukti kategori ancaman yang konsisten.',
		malicious_reports: 'Ada vendor yang melaporkan deteksi malicious.',
		suspicious_reports: 'Setidaknya tiga vendor melaporkan indikasi mencurigakan.',
		few_suspicious_reports:
			'Satu atau dua vendor melaporkan indikasi mencurigakan. Laporan ini bisa merupakan salah deteksi.',
		no_detections: 'Tidak ada deteksi malicious atau suspicious. Format file sesuai ekstensi.'
	};
	const dateFormatter = new Intl.DateTimeFormat('id-ID', {
		dateStyle: 'long',
		timeStyle: 'short',
		timeZone: 'UTC'
	});
	const status = $derived(levels[assessment.riskLevel]);
	const { identification, extensionAnalysis, privacyEvidence } = $derived(assessment.localEvidence);
	const extension = $derived(
		extensionAnalysis.originalExtension ? `.${extensionAnalysis.originalExtension}` : ''
	);
	const localMessages = $derived({
		executable_mismatch: `Isi file berformat ${formatLabels[identification.format]}, tetapi nama file memakai ekstensi ${extension}.`,
		format_mismatch: `Isi file berformat ${formatLabels[identification.format]}; nama file memakai ekstensi ${extension}.`,
		double_extension: `Nama file memakai ekstensi ganda dengan akhiran ${extension}.`,
		privacy_notice: privacyEvidence ?? '',
		unconfirmed_format: 'Kesesuaian format dan ekstensi belum dapat dipastikan.'
	});
</script>

<section class="assessment" aria-label="Penilaian risiko">
	<RiskStatusCard
		{...status}
		simulation={simulation || assessment.reputation?.source === 'simulation'}
	/>
	<Card flat>
		<dl class="kv">
			<dt>Cakupan analisis</dt>
			<dd>{coverageLabels[assessment.coverage]}</dd>
			{#if assessment.respondingVendors !== null}
				<dt>Vendor yang memberi hasil</dt>
				<dd>{assessment.respondingVendors}</dd>
			{/if}
			{#if assessment.reputation?.kind === 'available'}
				<dt>Deteksi reputasi</dt>
				<dd>
					{assessment.reputation.statistics.malicious} malicious,
					{assessment.reputation.statistics.suspicious} suspicious
				</dd>
			{/if}
			{#if assessment.lastAnalysisAt}
				<dt>Analisis reputasi terakhir</dt>
				<dd>
					<time datetime={assessment.lastAnalysisAt}>
						{dateFormatter.format(new Date(assessment.lastAnalysisAt))} UTC
					</time>
				</dd>
			{/if}
		</dl>
		<ul class="evidence">
			{#each assessment.localReasons as reason (reason)}
				<li><strong>Lokal:</strong> {localMessages[reason]}</li>
			{/each}
			{#each assessment.reputationReasons as reason (reason)}
				<li>
					<strong>
						Reputasi{assessment.reputation ? ` (${assessment.reputation.provider})` : ''}:
					</strong>
					{reputationMessages[reason]}
				</li>
			{/each}
		</ul>
	</Card>
	<RecommendationPanel
		text={assessment.recommendations.map((code) => recommendationLabels[code]).join(' ')}
	/>
</section>

<style>
	.assessment {
		display: grid;
		gap: 12px;
		overflow-wrap: anywhere;
	}

	.evidence {
		margin: 10px 0 0;
		padding-inline-start: 20px;
		font-size: 0.84375rem;
		line-height: 1.55;
	}
</style>
