<script lang="ts">
	import KensaApp from '$lib/components/KensaApp.svelte';
	import { KensaController } from '$lib/state/kensa.svelte';

	const app = new KensaController(false);
</script>

<svelte:head>
	<title>Kensa — Periksa file sebelum dibuka</title>
	<meta
		name="description"
		content="Kensa: periksa format asli file dan SHA-256 secara lokal di browser. File tidak diunggah."
	/>
</svelte:head>

<KensaApp {app} />
