<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import type { Scenario } from '$lib/types';

	let {
		scenario,
		hash,
		onDecline,
		onApprove,
		onDismiss,
		onClear
	}: {
		scenario: Scenario;
		hash?: string;
		onDecline: () => void;
		onApprove: () => void;
		onDismiss: () => void;
		onClear: () => void;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();

	onMount(() => {
		if (dialog && !dialog.open) dialog.showModal();
		dialog?.querySelector<HTMLButtonElement>('.consent-foot, .btnrow .btn')?.focus();
	});

	function handleCancel(event: Event) {
		event.preventDefault();
		onDismiss();
	}

	function handleBackdrop(event: MouseEvent) {
		if (event.target === dialog) onDismiss();
	}
</script>

<!-- Dialog consent (SCR-03). Native <dialog> memberi fokus awal, Escape, dan backdrop. -->
<dialog
	bind:this={dialog}
	class="consent"
	aria-labelledby="consent-title"
	aria-describedby="consent-desc"
	oncancel={handleCancel}
	onclick={handleBackdrop}
>
	<div class="consent-body">
		<div class="consent-head">
			<span class="consent-icon" aria-hidden="true"><Icon name="lock" size={20} /></span>
			<div>
				<h2 id="consent-title" class="type-section-title consent-title">
					Periksa reputasi file ini secara online?
				</h2>
				<p id="consent-desc" class="type-small consent-sub">
					Hasil lokal sudah tersedia. Langkah ini opsional.
				</p>
			</div>
		</div>

		<ul class="findings consent-list">
			<li>
				<span class="fi" data-tone="ok"><Icon name="check" size={17} /></span>
				<span>
					<b>Yang dikirim:</b> hanya SHA-256 file ini, lewat backend Kensa ke penyedia reputasi.
				</span>
			</li>
			<li>
				<span class="fi" data-tone="ok"><Icon name="check" size={17} /></span>
				<span>
					<b>Yang tidak dikirim:</b> isi file, nama file, nama paket, versi, dan izin APK. Metadata itu
					tetap lokal.
				</span>
			</li>
			<li>
				<span class="fi" data-tone="susp"><Icon name="info" size={17} /></span>
				<span>
					Hash file yang sudah dikenal penyedia dapat dikaitkan dengan sampel yang telah tercatat di
					sana.
				</span>
			</li>
		</ul>

		<div class="consent-hash">
			<p class="hash-label">SHA-256 yang akan dikirim</p>
			<HashField hash={hash ?? scenario.file.hash} copyable={false} label="SHA-256" />
		</div>

		<div class="btnrow">
			<Button variant="ghost" onclick={onDecline}>Tidak, tetap lokal</Button>
			<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
			<Button variant="primary" onclick={onApprove}>Setuju, kirim SHA-256</Button>
		</div>
		<p class="type-small consent-foot">
			Pada versi ini belum ada pemeriksaan reputasi nyata — tidak ada SHA-256 yang dikirim ke
			jaringan.
		</p>
	</div>
</dialog>

<style>
	.consent {
		border: 1px solid var(--color-outline);
		border-radius: var(--radius-card);
		padding: 0;
		width: min(460px, calc(100vw - 32px));
		max-width: 460px;
		box-shadow: var(--shadow-dialog);
	}

	.consent::backdrop {
		background: var(--color-scrim);
	}

	.consent-body {
		padding: 22px 18px 18px;
	}

	.consent-head {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}

	.consent-icon {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		background: var(--color-primary-soft);
		color: var(--color-primary);
		display: grid;
		place-items: center;
		flex: none;
	}

	.consent-title {
		margin: 0;
	}

	.consent-sub {
		margin-top: 4px;
	}

	.consent-list {
		margin-top: 16px;
	}

	.consent-hash {
		margin-top: 14px;
	}

	.hash-label {
		margin: 0 0 6px;
		font-size: 0.78125rem;
		font-weight: 600;
		color: var(--color-strong);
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

	.consent-foot {
		margin-top: 10px;
	}

	@media (max-width: 480px) {
		.consent {
			width: calc(100vw - 24px);
			margin: auto 12px;
		}

		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
