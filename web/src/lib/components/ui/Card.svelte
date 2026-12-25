<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		flat = false,
		soft = false,
		class: className = '',
		children
	}: {
		flat?: boolean;
		soft?: boolean;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<div class={['card', className, { flat, soft }]}>
	{@render children()}
</div>

<style>
	.card {
		background: #fff;
		border: 1px solid var(--color-outline);
		border-radius: var(--radius-card);
		padding: 16px;
		box-shadow: var(--shadow-card);
		margin-bottom: 14px;
	}

	.card.flat {
		box-shadow: none;
	}

	.card.soft {
		background: var(--color-soft);
		box-shadow: none;
	}

	.card :global(h3) {
		margin: 0 0 10px;
		font-size: 0.9375rem; /* 15px */
		font-weight: 600;
		line-height: 1.4;
		color: var(--color-strong);
	}

	@media (min-width: 641px) {
		.card {
			padding: 18px;
		}
	}
</style>
