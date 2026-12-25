<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import { formatBytes } from '$lib/utils/format';
	import type { Scenario } from '$lib/types';

	let {
		fileName,
		fileSize,
		scenario,
		progress,
		phase,
		onCancel
	}: {
		fileName: string;
		fileSize: number;
		scenario: Scenario;
		progress: number;
		phase: 'idle' | 'running' | 'paused' | 'done';
		onCancel: () => void;
	} = $props();

	const steps = [
		'Mengenali format file (magic bytes & kontainer)',
		'Memeriksa kesesuaian ekstensi',
		'Menghitung SHA-256 secara bertahap',
		'Menyusun temuan lokal',
		'Menyusun laporan keamanan'
	];

	const clamped = $derived(Math.max(0, Math.min(100, Math.round(progress))));
	const stepsDone = $derived([20, 36, 90, 96, 100].map((threshold) => clamped >= threshold));
	const processedBytes = $derived(Math.round((fileSize * clamped) / 100));

	const activeIndex = $derived.by(() => {
		const index = stepsDone.findIndex((done) => !done);
		return index === -1 ? steps.length - 1 : index;
	});

	const currentLabel = $derived.by(() => {
		if (phase === 'paused') return 'Dijeda sementara';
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
		Menganalisis <span class="file-name">{fileName}</span>
	</h1>
	<p class="type-subtitle progress-sub">
		Pratinjau progres prototipe — belum ada file yang benar-benar diproses pada tahap ini.
	</p>

	{#if scenario.simulation}
		<div class="sim-banner">
			<Pill tone="sim">SIMULATION</Pill>
			<span class="type-small">Progres tiruan untuk pratinjau; bukan proses analisis nyata.</span>
		</div>
	{/if}

	<Card>
		<div class="progress-head">
			<span class="progress-label">
				{phase === 'paused' ? 'Dijeda untuk pratinjau' : currentLabel}
			</span>
			<span class="progress-meta mono">
				{clamped}% · {formatBytes(processedBytes)} / {formatBytes(fileSize)}
			</span>
		</div>
		<div
			class="progress"
			role="progressbar"
			aria-label="Kemajuan analisis"
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={clamped}
			aria-valuetext={`${clamped} persen — ${currentLabel}`}
		>
			<i style={`width: ${clamped}%`}></i>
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
	</Card>

	<div class="btnrow">
		<Button variant="danger-ghost" onclick={onCancel}>Batalkan analisis</Button>
	</div>
	<p class="type-small cancel-note">
		Pembatalan menghentikan proses seketika. Hasil sebagian tidak dicampur dengan pemeriksaan
		berikutnya.
	</p>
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
</style>
