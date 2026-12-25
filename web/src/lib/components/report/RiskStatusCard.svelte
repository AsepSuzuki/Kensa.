<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { IconName, StatusTone } from '$lib/types';

	let {
		tone,
		title,
		description,
		icon,
		simulation = false
	}: {
		tone: StatusTone;
		title: string;
		description: string;
		icon: IconName;
		simulation?: boolean;
	} = $props();
</script>

<div class="status" data-tone={tone}>
	<div class="status-head">
		<span class="status-icon" aria-hidden="true">
			<Icon name={icon} size={22} />
		</span>
		<div class="status-copy">
			<h2 class="status-title">
				<span>{title}</span>
				{#if simulation}<Pill tone="sim">SIMULATION</Pill>{/if}
			</h2>
			<p class="status-description">{description}</p>
		</div>
	</div>
</div>

<style>
	.status-head {
		display: flex;
		gap: 12px;
		align-items: flex-start;
	}

	.status-icon {
		width: 42px;
		height: 42px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		flex: none;
		background: #fff;
	}

	.status-copy {
		min-width: 0;
	}

	.status-title {
		margin: 0;
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		font-size: 1.25rem; /* 20px */
		font-weight: 600;
		line-height: 1.3;
	}

	.status-description {
		margin: 4px 0 0;
		font-size: 0.84375rem; /* 13.5px */
		line-height: 1.55;
	}

	@media (max-width: 640px) {
		.status {
			padding: 16px;
		}

		.status-title {
			font-size: 1.125rem; /* 18px */
		}
	}
</style>
