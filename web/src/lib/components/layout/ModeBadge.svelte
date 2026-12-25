<script lang="ts">
	import type { ModeBadgeState } from '$lib/types';

	let { mode }: { mode: ModeBadgeState } = $props();

	const LABELS: Record<ModeBadgeState, string> = {
		local: 'Local',
		'local-reputation': 'Local + reputasi',
		simulation: 'Simulation',
		offline: 'Offline'
	};
</script>

<span class={['mode', { sim: mode === 'simulation', offline: mode === 'offline' }]}>
	<span class="dot" aria-hidden="true"></span>
	{LABELS[mode]}
</span>

<style>
	.mode {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		background: var(--color-soft);
		border: 1px solid var(--color-outline);
		border-radius: 999px;
		padding: 4px 12px;
		font-size: 0.78125rem; /* 12.5px */
		font-weight: 600;
		line-height: 1.45;
		color: var(--color-variant);
		white-space: nowrap;
		flex: none;
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--color-ok);
		flex: none;
	}

	.mode.sim {
		background: var(--color-susp-bg);
		border-color: var(--color-susp-border);
		color: var(--color-susp);
	}

	.mode.sim .dot {
		background: var(--color-susp);
	}

	.mode.offline .dot {
		background: var(--color-susp);
	}

	@media (max-width: 400px) {
		.mode {
			padding: 4px 10px;
			font-size: 0.75rem;
		}
	}
</style>
