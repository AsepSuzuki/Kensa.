<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';

	let { onScanner, onPickAgain }: { onScanner: () => void; onPickAgain: () => void } = $props();
</script>

<div class="cancelled">
	<span class="cancel-icon" aria-hidden="true"><Icon name="x" size={28} /></span>
	<h1 class="type-section-title cancel-title">Analisis dibatalkan</h1>
	<p class="type-subtitle cancel-sub">
		Proses dihentikan atas permintaanmu. Tidak ada hasil sebagian yang disimpan, dan tidak ada data
		yang dikirim.
	</p>
	<div class="btnrow">
		<Button variant="ghost" onclick={onScanner}>Kembali ke Scanner</Button>
		<Button variant="primary" onclick={onPickAgain}>Pilih file lagi</Button>
	</div>
</div>

<style>
	.cancelled {
		text-align: center;
		padding-top: 24px;
		max-width: 460px;
		margin-inline: auto;
	}

	.cancel-icon {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		background: var(--color-soft);
		border: 1px solid var(--color-outline);
		color: var(--color-muted);
		display: inline-grid;
		place-items: center;
	}

	.cancel-title {
		margin-top: 18px;
	}

	.cancel-sub {
		margin: 6px auto 20px;
		max-width: 420px;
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
