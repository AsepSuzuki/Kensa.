<script lang="ts">
	import Card from '$lib/components/ui/Card.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import type { Finding } from '$lib/types';

	const points: Finding[] = [
		{
			title: 'File tidak pernah diunggah.',
			text: 'Identifikasi format, hash, dan metadata APK diproses lokal di browser.',
			tone: 'ok'
		},
		{
			title: 'Hanya SHA-256 yang dapat dikirim,',
			text: 'itu pun hanya setelah persetujuan eksplisit pada dialog consent.',
			tone: 'ok'
		},
		{
			title: 'Metadata APK tetap lokal.',
			text: 'Nama paket, versi, izin, dan sidik jari sertifikat tidak dikirim ke backend.',
			tone: 'ok'
		},
		{
			title: 'Tanpa akun, tanpa database.',
			text: 'Riwayat hanya hidup di sesi browser ini dan hilang saat tab ditutup.',
			tone: 'ok'
		},
		{
			text: 'Hash yang sudah dikenal penyedia reputasi dapat dikaitkan dengan sampel yang tercatat di sana — itu sebabnya consent selalu diminta lebih dulu.',
			tone: 'susp'
		}
	];
</script>

<div class="privacy">
	<h1 class="type-page-title privacy-title">Privasi di Kensa</h1>
	<p class="type-subtitle privacy-sub">
		Kensa dirancang privacy-first: pemeriksaan utama tidak memerlukan akun dan tidak mengunggah
		file.
	</p>

	<Card flat>
		<FindingsList items={points} />
	</Card>

	<p class="type-small">
		Prototipe ini hanya memakai data fixture di perangkatmu. Tidak ada backend, tidak ada penyedia
		reputasi yang dihubungi, dan tidak ada file yang meninggalkan browser.
	</p>
</div>

<style>
	.privacy-title {
		font-size: 1.625rem;
	}

	.privacy-sub {
		margin-bottom: 16px;
		max-width: 68ch;
	}
</style>
