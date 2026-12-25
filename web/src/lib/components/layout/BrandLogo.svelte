<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';

	let { onclick }: { onclick: () => void } = $props();
</script>

<button type="button" class="logo" {onclick} aria-label="Kensa — kembali ke Scanner">
	<span class="mark"><Icon name="shield" size={16} /></span>
	<span>Kensa</span>
</button>

<style>
	.logo {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 0;
		min-height: 44px;
		border: 0;
		background: transparent;
		color: var(--color-strong);
		font-size: 1.0625rem; /* 17px */
		font-weight: 700;
		line-height: 1.2;
		border-radius: 8px;
	}

	.logo:hover {
		color: var(--color-primary-hover);
	}

	.mark {
		width: 28px;
		height: 28px;
		border-radius: 8px;
		background: var(--color-primary);
		display: grid;
		place-items: center;
		color: #fff;
		flex: none;
	}
</style>
