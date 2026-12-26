<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import Card from '$lib/components/ui/Card.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import RiskStatusCard from '$lib/components/report/RiskStatusCard.svelte';
	import type { Finding } from '$lib/types';

	let {
		onRetry,
		onLocal,
		onScanner,
		onClear
	}: {
		onRetry: () => void;
		onLocal: () => void;
		onScanner: () => void;
		onClear: () => void;
	} = $props();

	const issues: Finding[] = [
		{
			title: 'File terlalu besar.',
			text: 'Batas MVP 100 MB; file tidak diproses sebagian.',
			tone: 'susp'
		},
		{
			title: 'Manifest tidak dapat diuraikan.',
			text: 'Sebagian metadata APK tidak dapat dibaca. Hasil lain tetap berlaku.',
			tone: 'susp'
		},
		{
			title: 'Reputasi gagal dimuat.',
			text: 'Laporan lokal ditampilkan sebagai laporan parsial, tanpa statistik karangan.',
			tone: 'muted'
		}
	];
</script>

<div class="error-screen">
	<RiskStatusCard
		tone="unknown"
		title="Koneksi terputus — analisis lokal tetap berjalan"
		description="Pada rancangan produk, halaman dan aset yang sudah termuat membuat analisis lokal tetap dapat berjalan, sedangkan pemeriksaan reputasi online menunggu koneksi kembali. Pada prototipe ini keadaan tersebut hanya digambarkan."
		icon="info"
	/>

	<Card flat>
		<h3>Keadaan error lain</h3>
		<FindingsList items={issues} />
	</Card>

	<p class="type-small error-note">
		Sesuai DEC-09, membuka ulang situs saat offline belum dijanjikan pada MVP. PWA dan service
		worker adalah pekerjaan lanjutan setelah MVP tervalidasi.
	</p>

	<div class="btnrow">
		<Button variant="ghost" onclick={onRetry}>Coba lagi reputasi</Button>
		<Button variant="primary" onclick={onLocal}>Lanjut analisis lokal</Button>
	</div>
	<div class="btnrow">
		<Button variant="ghost" onclick={onScanner}>Kembali ke Scanner</Button>
		<Button variant="ghost" onclick={onClear}>Hapus hasil</Button>
	</div>
</div>

<style>
	.error-note {
		margin-bottom: 4px;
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

	@media (max-width: 480px) {
		.btnrow :global(.btn) {
			flex-basis: 100%;
		}
	}
</style>
