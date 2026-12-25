<script lang="ts">
	import '../app.css';
	import type { Snippet } from 'svelte';
	import IconSprite from '$lib/components/layout/IconSprite.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<IconSprite />
{@render children()}
