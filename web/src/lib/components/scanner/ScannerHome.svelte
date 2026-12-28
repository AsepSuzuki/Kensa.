<script lang="ts">
	import { DATA_UJI_IDS, getScenario } from '$lib/fixtures/scenarios';
	import type { ScenarioId } from '$lib/types';
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';

	let {
		errorMessage,
		onFiles,
		onClearError,
		onSample,
		onSimulation,
		showFixtures = false
	}: {
		errorMessage: string;
		onFiles: (files: File[]) => void;
		onClearError: () => void;
		onSample: (id: ScenarioId) => void;
		onSimulation: () => void;
		showFixtures?: boolean;
	} = $props();

	let fileInput: HTMLInputElement | undefined = $state();
	let dragging = $state(false);
	let dragDepth = 0;

	const SAMPLE_LABELS: Record<string, string> = {
		suspicious: 'APK undangan · Mencurigakan',
		'high-risk': 'Executable · Risiko tinggi',
		'no-detection': 'PDF · Tidak terdeteksi',
		unknown: 'APK kasir · Tidak dikenal',
		informational: 'Poster PNG · Informasi tambahan',
		partial: 'ZIP tugas · Laporan parsial'
	};

	function openPicker() {
		fileInput?.click();
	}

	function handleChange(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (files.length) onFiles(files);
		input.value = '';
	}

	function handleDragEnter(event: DragEvent) {
		event.preventDefault();
		dragDepth += 1;
		dragging = true;
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		dragDepth = Math.max(0, dragDepth - 1);
		if (dragDepth === 0) dragging = false;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		dragDepth = 0;
		dragging = false;
		const files = Array.from(event.dataTransfer?.files ?? []);
		onFiles(files);
	}
</script>

<div class="scanner">
	<h1 class="type-page-title">Periksa file sebelum dibuka</h1>
	<p class="type-subtitle scanner-sub">
		Kensa mengenali format dari isi file, memeriksa ekstensi, dan menghitung SHA-256 di browser ini.
		File tidak pernah diunggah.
	</p>

	{#if errorMessage}
		<div class="scanner-error" role="alert">
			<Icon name="alert" size={19} />
			<div>
				<strong>File belum dapat diperiksa.</strong>
				<p>{errorMessage}</p>
			</div>
			<button
				type="button"
				class="error-close"
				onclick={onClearError}
				aria-label="Tutup pesan kesalahan"
			>
				<Icon name="x" size={15} />
			</button>
		</div>
	{/if}

	<div
		class={['dropzone', { dragging }]}
		role="group"
		aria-label="Area pemilihan file"
		ondragenter={handleDragEnter}
		ondragover={handleDragOver}
		ondragleave={handleDragLeave}
		ondrop={handleDrop}
	>
		<div class="drop-ic" aria-hidden="true">
			<Icon name="upload" size={26} />
		</div>
		<div class="drop-title">{dragging ? 'Lepaskan file di sini' : 'Seret file ke sini'}</div>
		<p class="drop-hint">
			Satu file, maks. 100 MB. APK, PDF, dokumen Office, arsip ZIP, gambar, dan format umum lainnya.
		</p>
		<Button variant="primary" onclick={openPicker}>Pilih file</Button>
		<input
			bind:this={fileInput}
			class="sr-only"
			type="file"
			tabindex="-1"
			aria-hidden="true"
			onchange={handleChange}
		/>
	</div>

	<Card soft class="local-note">
		<Icon name="lock" size={20} class="note-icon" />
		<p>
			<strong>Mode Local adalah bawaan.</strong>
			Nama file, isi, dan hash tetap di perangkat ini. Pemeriksaan reputasi online belum tersedia.
		</p>
	</Card>

	{#if import.meta.env.DEV && showFixtures}
		<Card flat class="samples">
			<div class="samples-head">
				<h2 class="samples-title">Data uji prototipe</h2>
				<Pill tone="gray">Tanpa analisis nyata</Pill>
			</div>
			<p class="type-small">
				Pilih file contoh di bawah untuk melihat keadaan laporan. Tidak ada file yang dibaca,
				di-hash, atau dikirim.
			</p>
			<div class="sample-list">
				{#each DATA_UJI_IDS as id (id)}
					<Button variant="ghost" class="sample-btn" onclick={() => onSample(id)}>
						<span class="sample-code mono">{getScenario(id).file.formatCode}</span>
						<span>{SAMPLE_LABELS[id]}</span>
					</Button>
				{/each}
				<Button variant="ghost" class="sample-btn" onclick={onSimulation}>
					<span class="sample-code mono sim">SIM</span>
					<span>Mode Simulation</span>
				</Button>
			</div>
		</Card>
	{/if}
</div>

<style>
	.scanner-sub {
		margin-bottom: 16px;
		max-width: 68ch;
	}

	.scanner-error {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		background: var(--color-high-bg);
		border: 1px solid var(--color-high-border);
		border-radius: 14px;
		padding: 12px 14px;
		margin-bottom: 14px;
		color: var(--color-high-text);
		font-size: 0.84375rem;
		line-height: 1.5;
	}

	.scanner-error > :global(svg) {
		color: var(--color-high);
		margin-top: 1px;
	}

	.scanner-error > div {
		flex: 1;
		min-width: 0;
	}

	.scanner-error strong {
		color: var(--color-high);
		font-weight: 600;
	}

	.scanner-error p {
		margin: 2px 0 0;
	}

	.error-close {
		flex: none;
		width: 32px;
		height: 32px;
		min-height: 32px;
		border-radius: 8px;
		border: 1px solid transparent;
		background: transparent;
		color: var(--color-high);
		display: grid;
		place-items: center;
		padding: 0;
	}

	.error-close:hover {
		border-color: var(--color-high-border);
		background: rgba(255, 255, 255, 0.55);
	}

	@media (max-width: 640px) {
		.error-close {
			width: 44px;
			min-height: 44px;
		}
	}

	.dropzone {
		border: 2px dashed var(--color-control);
		border-radius: var(--radius-card);
		background: var(--color-soft);
		padding: 30px 18px;
		text-align: center;
		transition:
			border-color var(--motion-base) var(--ease-standard),
			background-color var(--motion-base) var(--ease-standard);
	}

	.dropzone.dragging {
		border-color: var(--color-primary);
		border-style: solid;
		background: var(--color-primary-soft);
	}

	.drop-ic {
		width: 52px;
		height: 52px;
		border-radius: 16px;
		background: var(--color-primary-soft);
		color: var(--color-primary);
		display: grid;
		place-items: center;
		margin: 0 auto 12px;
	}

	.drop-title {
		font-weight: 600;
		color: var(--color-strong);
		font-size: 1rem;
		line-height: 1.4;
	}

	.drop-hint {
		margin: 6px auto 16px;
		max-width: 52ch;
		font-size: 0.78125rem;
		line-height: 1.5;
		color: var(--color-muted);
	}

	:global(.local-note) {
		margin-top: 14px;
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}

	:global(.local-note .note-icon) {
		color: var(--color-primary);
		margin-top: 2px;
	}

	:global(.local-note p) {
		font-size: 0.84375rem;
		line-height: 1.55;
	}

	:global(.local-note strong) {
		color: var(--color-strong);
		font-weight: 600;
	}

	:global(.samples) {
		margin-top: 14px;
		padding: 16px;
	}

	.samples-head {
		display: flex;
		align-items: center;
		gap: 8px 10px;
		flex-wrap: wrap;
		margin-bottom: 4px;
	}

	.samples-title {
		margin: 0 !important;
		font-size: 0.9375rem !important;
		font-weight: 600;
		color: var(--color-strong);
	}

	.sample-list {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 12px;
	}

	:global(.sample-btn) {
		padding: 7px 12px !important;
		min-height: 40px !important;
		font-size: 0.78125rem !important;
		font-weight: 600 !important;
		justify-content: flex-start !important;
		gap: 8px !important;
	}

	.sample-code {
		font-size: 0.625rem;
		font-weight: 600;
		line-height: 1.4;
		background: var(--color-primary-soft);
		color: var(--color-primary);
		border-radius: 5px;
		padding: 1px 5px;
		flex: none;
	}

	.sample-code.sim {
		background: var(--color-sim-bg);
		color: var(--color-sim-text);
	}

	@media (max-width: 640px) {
		.dropzone {
			padding: 26px 14px;
		}

		.dropzone :global(.btn) {
			width: 100%;
		}

		:global(.local-note) {
			padding: 16px;
		}

		.sample-list {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
		}

		:global(.sample-btn) {
			width: 100%;
			min-height: 44px !important;
			justify-content: flex-start !important;
			text-align: left;
		}
	}
</style>
