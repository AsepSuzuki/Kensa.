<script lang="ts">
	import KensaApp from '$lib/components/KensaApp.svelte';
	import { KensaController } from '$lib/state/kensa.svelte';

	const app = new KensaController(true);
</script>

<svelte:head>
	<title>Kensa — Pratinjau QA</title>
	<meta name="robots" content="noindex" />
</svelte:head>

{#if import.meta.env.DEV}
	<KensaApp {app} previewBar />
{/if}
