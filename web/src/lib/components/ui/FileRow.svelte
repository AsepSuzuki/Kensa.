<script lang="ts">
	import type { PillTone } from '$lib/types';

	let {
		code,
		name,
		meta,
		pill,
		pillTone = 'gray'
	}: {
		code: string;
		name: string;
		meta: string;
		pill?: string;
		pillTone?: PillTone;
	} = $props();
</script>

<div class="filerow">
	<div class="fileic" aria-hidden="true">{code}</div>
	<div class="filemeta">
		<div class="fn">{name}</div>
		<div class="fm">{meta}</div>
	</div>
	{#if pill}
		<span class="pill filepill" data-tone={pillTone}>{pill}</span>
	{/if}
</div>

<style>
	.filerow {
		display: flex;
		gap: 12px;
		align-items: center;
		flex-wrap: wrap;
	}

	.fileic {
		width: 44px;
		height: 44px;
		border-radius: 12px;
		background: var(--color-primary-soft);
		color: var(--color-primary);
		display: grid;
		place-items: center;
		flex: none;
		font-weight: 700;
		font-size: 0.6875rem; /* 11px */
		letter-spacing: 0.01em;
	}

	.filemeta {
		min-width: 0;
		flex: 1 1 180px;
	}

	.fn {
		font-weight: 600;
		color: var(--color-strong);
		word-break: break-all;
		overflow-wrap: anywhere;
	}

	.fm {
		font-size: 0.78125rem; /* 12.5px */
		color: var(--color-muted);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.filepill {
		margin-left: auto;
	}

	@media (max-width: 420px) {
		.filepill {
			margin-left: 56px;
		}
	}
</style>
