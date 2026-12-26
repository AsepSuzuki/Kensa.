<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';

	interface Details {
		hash: string;
		providerName: string;
		preview?: boolean;
		onDecline: () => void;
		onApprove: () => void;
		onDismiss: () => void;
	}

	let { details, takeTrigger }: { details: Details; takeTrigger: () => HTMLElement | null } =
		$props();
	const { hash, providerName, preview, onDecline, onApprove, onDismiss } = untrack(() => details);

	let dialog: HTMLDialogElement | undefined = $state();

	onMount(() => {
		const modal = dialog;
		if (!modal) return;
		const activeElement = document.activeElement;
		const opener = takeTrigger() ?? (activeElement instanceof HTMLElement ? activeElement : null);
		modal.showModal();
		modal.querySelector<HTMLElement>('[data-consent-initial]')?.focus({ preventScroll: true });
		modal.scrollTop = 0;

		return () => {
			modal.close();
			void tick().then(() => {
				if (document.querySelector('dialog[open]')) return;
				if (opener?.isConnected && opener !== document.body) {
					opener.focus({ preventScroll: true });
					if (document.activeElement === opener) return;
				}
				document.getElementById('konten')?.focus({ preventScroll: true });
			});
		};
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

		{#if preview}
			<p class="type-small consent-preview">
				Pratinjau dialog. Tidak ada pemeriksaan reputasi atau pengiriman SHA-256.
			</p>
		{/if}
		<p class="consent-provider"><strong>Penyedia reputasi:</strong> {providerName}</p>
		<ul class="findings consent-list">
			<li>
				<span class="fi" data-tone="ok"><Icon name="check" size={17} /></span>
				<span>
					<b>Yang dikirim saat pemeriksaan online:</b> hanya SHA-256 file ini, lewat backend Kensa.
				</span>
			</li>
			<li>
				<span class="fi" data-tone="ok"><Icon name="check" size={17} /></span>
				<span>
					<b>Yang tetap di perangkat:</b> isi file, nama file, serta metadata APK seperti nama paket,
					versi, izin, dan sidik jari sertifikat.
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
			<p class="hash-label">SHA-256 file ini</p>
			<HashField {hash} copyable={false} label="SHA-256" />
		</div>

		<p class="type-small consent-foot">
			Jika menolak, kamu tetap bisa membaca hasil lokal. Persetujuan berlaku untuk satu pemeriksaan
			reputasi atas file ini.
		</p>
		<div class="btnrow">
			<Button variant="ghost" onclick={onDecline} data-consent-initial>
				Gunakan hasil lokal saja
			</Button>
			<Button variant="ghost" onclick={onDismiss}>Batalkan</Button>
			<Button variant="primary" onclick={onApprove}>Lanjutkan pemeriksaan online</Button>
		</div>
	</div>
</dialog>

<style>
	.consent {
		border: 1px solid var(--color-outline);
		border-radius: var(--radius-card);
		padding: 0;
		width: min(460px, calc(100vw - 32px));
		max-width: 460px;
		max-height: calc(100dvh - 24px);
		overflow-wrap: anywhere;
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
		margin-top: 10px;
	}

	.consent-provider,
	.consent-preview {
		margin-top: 14px;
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
