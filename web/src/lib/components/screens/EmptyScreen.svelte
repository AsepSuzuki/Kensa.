<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';

	let { onPick }: { onPick: () => void } = $props();
</script>

<Card soft class="empty-card">
	<p class="empty-title">Belum ada file yang diperiksa pada sesi ini</p>
	<p class="type-small empty-text">
		Keadaan kosong Riwayat sesi dan Scanner setelah Hapus hasil (FR-009).
	</p>
	<Button variant="primary" onclick={onPick}>Pilih file untuk diperiksa</Button>
</Card>

<style>
	:global(.empty-card) {
		text-align: center;
		padding: 26px 18px;
	}

	.empty-title {
		font-weight: 600;
		color: var(--color-strong);
		margin: 0;
	}

	.empty-text {
		margin: 6px 0 14px;
	}
</style>
