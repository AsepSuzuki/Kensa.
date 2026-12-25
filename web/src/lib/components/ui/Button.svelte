<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';
	import Icon from './Icon.svelte';
	import type { IconName } from '$lib/types';

	interface Props extends HTMLButtonAttributes {
		variant?: 'primary' | 'ghost' | 'danger-ghost';
		block?: boolean;
		icon?: IconName;
		children?: Snippet;
	}

	let {
		variant = 'primary',
		block = false,
		icon,
		children,
		class: className = '',
		type = 'button',
		...rest
	}: Props = $props();
</script>

<button class={['btn', className, { block }]} data-variant={variant} {type} {...rest}>
	{#if icon}<Icon name={icon} size={17} />{/if}
	{@render children?.()}
</button>

<style>
	.btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		border-radius: 8px;
		border: 1px solid transparent;
		padding: 8px 18px;
		min-height: 40px;
		font-size: 0.875rem; /* 14px */
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		background: #fff;
		color: var(--color-primary);
		touch-action: manipulation;
		transition:
			background-color var(--motion-base) var(--ease-standard),
			border-color var(--motion-base) var(--ease-standard),
			color var(--motion-base) var(--ease-standard);
	}

	.btn[data-variant='primary'] {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: #fff;
	}

	.btn[data-variant='primary']:hover {
		background: var(--color-primary-hover);
		border-color: var(--color-primary-hover);
	}

	.btn[data-variant='primary']:active {
		background: var(--color-primary-hover);
	}

	.btn[data-variant='ghost'],
	.btn[data-variant='danger-ghost'] {
		background: #fff;
		border-color: var(--color-control);
		color: var(--color-variant);
	}

	.btn[data-variant='ghost']:hover,
	.btn[data-variant='danger-ghost']:hover {
		border-color: var(--color-control-hover);
		color: var(--color-strong);
		background: var(--color-soft);
	}

	.btn[data-variant='ghost']:active,
	.btn[data-variant='danger-ghost']:active {
		background: var(--color-soft);
	}

	.btn.block {
		width: 100%;
	}

	.btn:disabled {
		opacity: 0.55;
	}

	@media (max-width: 640px) {
		.btn {
			min-height: 44px;
		}
	}
</style>
