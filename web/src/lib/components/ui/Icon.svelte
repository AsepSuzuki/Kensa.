<script lang="ts">
	import type { IconName } from '$lib/types';

	let {
		name,
		size = 18,
		class: className = ''
	}: { name: IconName; size?: number; class?: string } = $props();
</script>

<svg class="icon {className}" width={size} height={size} aria-hidden="true" focusable="false">
	<use href={`#kensa-i-${name}`}></use>
</svg>

<style>
	.icon {
		display: inline-block;
		flex: none;
	}
</style>
