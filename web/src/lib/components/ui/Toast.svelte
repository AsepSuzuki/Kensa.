<script lang="ts">
	import type { ToastState } from '$lib/types';

	let { toast }: { toast: ToastState | null } = $props();
</script>

<div
	class={['toast', { show: Boolean(toast), error: toast?.kind === 'error' }]}
	role="status"
	aria-live="polite"
	aria-atomic="true"
>
	{toast?.message ?? ''}
</div>

<style>
	.toast {
		position: fixed;
		left: 50%;
		bottom: calc(22px + env(safe-area-inset-bottom, 0px));
		transform: translateX(-50%) translateY(16px);
		background: var(--color-strong);
		color: #fff;
		border-radius: 999px;
		padding: 10px 20px;
		font-size: 0.84375rem; /* 13.5px */
		font-weight: 500;
		line-height: 1.4;
		max-width: min(92vw, 520px);
		text-align: center;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity var(--motion-slow) var(--ease-standard),
			transform var(--motion-slow) var(--ease-standard);
		z-index: 50;
	}

	.toast.show {
		opacity: 1;
		transform: translateX(-50%) translateY(0);
	}

	.toast.error {
		background: var(--color-high);
	}

	@media (prefers-reduced-motion: reduce) {
		.toast {
			transform: translateX(-50%);
		}
	}
</style>
