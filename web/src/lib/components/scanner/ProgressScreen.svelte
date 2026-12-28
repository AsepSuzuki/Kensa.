<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import { formatBytes } from '$lib/utils/format';
	import type { Scenario } from '$lib/types';
	import { stageLabels, type LocalAnalysisStage } from '$lib/analysis/types';

	let {
		fileName,
		fileSize,
		scenario,
		progress,
		phase,
		stage,
		inspectedContainer,
		onCancel,
		onClear,
		isLocal = false,
		checkingReputation = false,
		processedBytes = 0,
		totalBytes = fileSize,
		errorMessage = '',
		errorCode = null,
		canRetry = false,
		onRetry,
		onPickAnother
	}: {
		fileName: string;
		fileSize: number;
		scenario: Scenario | null;
		progress: number;
		phase: 'idle' | 'running' | 'paused' | 'done' | 'error';
		stage: LocalAnalysisStage;
		inspectedContainer: boolean;
		onCancel: () => void;
		onClear?: () => void;
		isLocal?: boolean;
		checkingReputation?: boolean;
		processedBytes?: number;
		totalBytes?: number;
		errorMessage?: string;
		errorCode?: import('$lib/analysis/types').LocalAnalysisErrorCode | null;
		canRetry?: boolean;
		onRetry?: () => void;
		onPickAnother?: () => void;
	} = $props();

	const fixtureSteps = [
		'Mengenali format file (magic bytes & kontainer)',
		'Memeriksa kesesuaian ekstensi',
		'Menghitung SHA-256 secara bertahap',
		'Menyusun temuan lokal',
		'Menyusun laporan keamanan'
	];

	const localSteps = $derived(
		Object.entries(stageLabels)
			.filter(([key]) => key !== 'inspecting_container' || inspectedContainer)
			.map(([, label]) => label)
	);
	const measured = $derived(!isLocal || stage === 'hashing');

	const steps = $derived(isLocal ? localSteps : fixtureSteps);

	const clamped = $derived(Math.max(0, Math.min(100, Math.round(progress))));

	const stepsDone = $derived.by(() => {
		if (!isLocal) return [20, 36, 90, 96, 100].map((threshold) => clamped >= threshold);
		return localSteps.map((_, i) => i < localSteps.indexOf(stageLabels[stage]) || phase === 'done');
	});

	const displayBytes = $derived(
		isLocal
			? Math.max(0, Math.min(totalBytes, Math.floor(processedBytes)))
			: Math.round((fileSize * clamped) / 100)
	);
	const displayTotal = $derived(isLocal ? totalBytes : fileSize);

	const activeIndex = $derived.by(() => {
		const index = stepsDone.findIndex((done) => !done);
		return index === -1 ? steps.length - 1 : index;
	});

	const currentLabel = $derived.by(() => {
		if (phase === 'error') return 'Analisis lokal gagal';
		if (phase === 'paused') return 'Dijeda sementara';
		if (isLocal) {
			return stageLabels[stage];
		}
		if (clamped >= 100) return 'Menyusun laporan selesai';
		return steps[activeIndex];
	});

	type StepState = 'done' | 'now' | 'todo';

	const stepStates = $derived<StepState[]>(
		steps.map((_, index) => (stepsDone[index] ? 'done' : index === activeIndex ? 'now' : 'todo'))
	);
</script>

<div class="progress-screen">
	<h1 class="type-section-title">
		{#if checkingReputation}
			Memeriksa reputasi <span class="file-name">{fileName}</span>
		{:else}
			Menganalisis <span class="file-name">{fileName}</span>
		{/if}
	</h1>
	<p class="type-subtitle progress-sub">
		{#if checkingReputation}
			Hanya SHA-256 yang kamu setujui yang dapat diperiksa ke layanan reputasi. Hasil lokal tetap
			tersimpan di perangkat ini.
		{:else if isLocal}
			File diproses di perangkat ini. Tidak ada isi file, nama, metadata, atau hash yang dikirim ke
			jaringan.
		{:else}
			Pratinjau progres prototipe — belum ada file yang benar-benar diproses pada tahap ini.
		{/if}
	</p>

	{#if !isLocal && scenario?.simulation}
		<div class="sim-banner">
			<Pill tone="sim">SIMULATION</Pill>
			<span class="type-small">Progres tiruan untuk pratinjau; bukan proses analisis nyata.</span>
		</div>
	{/if}

	{#if phase === 'error'}
		<Card>
			<div class="local-error" role="alert">
				<h2 class="card-title">Analisis lokal tidak selesai</h2>
				<p class="error-message">{errorMessage || 'Terjadi kesalahan saat memproses file.'}</p>
				<p class="type-small">
					{#if canRetry}
						File masih tersedia di perangkat ini. Coba lagi untuk memulai proses baru, atau pilih
						file lain.
					{:else if errorCode === 'unsupported'}
						Browser ini belum mendukung fitur yang diperlukan. Perbarui browser atau gunakan browser
						lain, lalu pilih file kembali.
					{:else}
						Referensi file sudah dilepaskan. Pilih file lagi untuk memulai pemeriksaan baru.
					{/if}
				</p>
			</div>
			<div class="btnrow">
				<Button variant="ghost" onclick={() => onPickAnother?.()}>Pilih file lain</Button>
				{#if onClear}
					<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
				{/if}
				{#if canRetry && onRetry}
					<Button variant="primary" onclick={onRetry}>Coba lagi</Button>
				{/if}
			</div>
		</Card>
	{:else}
		<Card>
			{#if checkingReputation}
				<div class="progress-head">
					<span class="progress-label" role="status">Memeriksa reputasi online</span>
				</div>
				<div
					class="progress reputation-progress"
					role="progressbar"
					aria-label="Kemajuan pemeriksaan reputasi"
					aria-valuetext="Menunggu respons layanan reputasi"
				>
					<i></i>
				</div>
				<p class="type-small reputation-note">
					Kamu dapat membatalkan penantian ini kapan saja. Respons yang terlambat tidak akan
					mengubah hasil pemeriksaan lain.
				</p>
			{:else}
				<div class="progress-head">
					<span class="progress-label" role="status">
						{phase === 'paused' ? 'Dijeda untuk pratinjau' : currentLabel}
					</span>
					{#if measured}<span class="progress-meta mono">
							{clamped}% · {formatBytes(displayBytes)} / {formatBytes(displayTotal)}
						</span>{/if}
				</div>
				<div
					class="progress"
					role="progressbar"
					aria-label="Kemajuan analisis"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={measured ? clamped : undefined}
					aria-valuetext={measured ? `${clamped} persen — ${currentLabel}` : currentLabel}
				>
					<i
						{@attach (fill) => {
							fill.style.width = `${clamped}%`;
						}}
					></i>
				</div>

				<ol class="steps">
					{#each steps as step, index (step)}
						<li
							class={[{ done: stepStates[index] === 'done', now: stepStates[index] === 'now' }]}
							aria-current={stepStates[index] === 'now' ? 'step' : undefined}
						>
							<span class="st" aria-hidden="true">
								{#if stepStates[index] === 'done'}
									<Icon name="check" size={12} />
								{:else if stepStates[index] === 'now'}
									<span class="spinner"></span>
								{:else}
									{index + 1}
								{/if}
							</span>
							<span>{step}</span>
							<span class="sr-only">
								{stepStates[index] === 'done'
									? '— selesai'
									: stepStates[index] === 'now'
										? '— sedang berjalan'
										: '— menunggu'}
							</span>
						</li>
					{/each}
				</ol>
			{/if}
		</Card>

		<div class="btnrow">
			<Button variant="danger-ghost" onclick={onCancel}>Batalkan analisis</Button>
			{#if onClear}
				<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			{/if}
		</div>
		<p class="type-small cancel-note">
			{#if checkingReputation}
				Pembatalan menghentikan penantian pemeriksaan reputasi. Hasil lokal yang sudah ada tidak
				disimpan setelah pembatalan.
			{:else if isLocal}
				Pembatalan menghentikan Worker seketika, melepaskan referensi file, dan tidak menyimpan
				hasil sebagian.
			{:else}
				Pembatalan menghentikan proses seketika. Hasil sebagian tidak dicampur dengan pemeriksaan
				berikutnya.
			{/if}
		</p>
	{/if}
</div>

<style>
	.progress-sub {
		margin-bottom: 16px;
	}

	.file-name {
		overflow-wrap: anywhere;
	}

	.sim-banner {
		display: flex;
		gap: 8px 10px;
		align-items: center;
		flex-wrap: wrap;
		margin-bottom: 12px;
	}

	.progress-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px 14px;
		flex-wrap: wrap;
		font-size: 0.84375rem;
		margin-bottom: 8px;
	}

	.progress-label {
		font-weight: 600;
		color: var(--color-strong);
	}

	.progress-meta {
		color: var(--color-muted);
		font-size: 0.8125rem;
	}

	.progress {
		height: 10px;
		border-radius: 999px;
		background: var(--color-soft);
		border: 1px solid var(--color-outline);
		overflow: hidden;
	}

	.progress i {
		display: block;
		height: 100%;
		background: var(--color-primary);
		border-radius: 999px;
		transition: width var(--motion-fast) linear;
	}

	.reputation-progress i {
		width: 38%;
		animation: reputation-slide 1.4s ease-in-out infinite alternate;
	}

	.reputation-note {
		margin-top: 12px;
	}

	@keyframes reputation-slide {
		from {
			transform: translateX(0);
		}
		to {
			transform: translateX(162%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.reputation-progress i {
			animation: none;
			transform: none;
		}
	}

	.steps {
		list-style: none;
		margin: 14px 0 0;
		padding: 0;
		display: grid;
		gap: 12px;
		font-size: 0.84375rem;
	}

	.steps li {
		display: flex;
		gap: 10px;
		align-items: center;
		color: var(--color-muted);
		line-height: 1.45;
	}

	.steps li.done {
		color: var(--color-variant);
	}

	.steps li.now {
		color: var(--color-strong);
		font-weight: 600;
	}

	.st {
		width: 22px;
		height: 22px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		flex: none;
		border: 1.5px solid var(--color-control);
		font-size: 0.6875rem;
		font-weight: 600;
		background: #fff;
		line-height: 1;
	}

	.steps li.done .st {
		background: var(--color-ok);
		border-color: var(--color-ok);
		color: #fff;
	}

	.steps li.now .st {
		border-color: var(--color-primary);
		color: var(--color-primary);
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

	.cancel-note {
		margin-top: 12px;
	}

	.local-error {
		margin-bottom: 4px;
	}

	.card-title {
		margin: 0 0 8px;
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.error-message {
		margin: 0 0 8px;
		color: var(--color-strong);
		line-height: 1.5;
	}
</style>
