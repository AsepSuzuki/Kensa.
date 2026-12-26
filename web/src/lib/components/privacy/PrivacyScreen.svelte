<script lang="ts">
	import Card from '$lib/components/ui/Card.svelte';
	import FindingsList from '$lib/components/ui/FindingsList.svelte';
	import type { Finding } from '$lib/types';

	const points: Finding[] = [
		{
			title: 'Pemeriksaan berlangsung di browser.',
			text: 'Kensa mengenali format dan menghitung SHA-256 di perangkatmu. Isi dan nama file tidak diunggah.',
			tone: 'ok'
		},
		{
			title: 'Pemeriksaan reputasi online belum tersedia.',
			text: 'Jika tersedia, langkah ini opsional. Sebelum kamu menyetujui pengiriman SHA-256, Kensa akan menampilkan hash dan nama penyedia tujuannya.',
			tone: 'ok'
		},
		{
			title: 'Metadata APK tetap lokal.',
			text: 'Jika tersedia, nama paket, versi, izin, dan sidik jari sertifikat tetap berada di perangkat.',
			tone: 'ok'
		},
		{
			title: 'Kamu bisa memakai atau menghapus hasil lokal.',
			text: 'Hasil pemeriksaan hanya ada di memori halaman. Pilih Hapus hasil untuk membersihkannya, atau muat ulang halaman.',
			tone: 'ok'
		},
		{
			text: 'Penyedia reputasi bisa mengaitkan SHA-256 yang sudah dikenal dengan sampel yang tercatat di layanannya.',
			tone: 'susp'
		}
	];
</script>

<div class="privacy">
	<h1 class="type-page-title privacy-title">Privasi di Kensa</h1>
	<p class="type-subtitle privacy-sub">
		Kamu bisa memeriksa file tanpa akun. Pemeriksaan lokal tidak mengirim isi file atau SHA-256.
	</p>

	<Card flat>
		<FindingsList items={points} />
	</Card>

	<p class="type-small">
		Pratinjau berlabel SIMULATION memakai data contoh. Mode tersebut tidak mengirim SHA-256 atau
		menghubungi penyedia reputasi.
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
