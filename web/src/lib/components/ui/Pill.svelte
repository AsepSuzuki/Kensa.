<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { PillTone } from '$lib/types';

	let {
		tone = 'gray',
		class: className = '',
		children
	}: {
		tone?: PillTone;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<span class="pill {className}" data-tone={tone}>{@render children()}</span>
