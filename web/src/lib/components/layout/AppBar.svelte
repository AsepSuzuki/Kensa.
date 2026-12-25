<script lang="ts">
	import BrandLogo from '$lib/components/layout/BrandLogo.svelte';
	import ModeBadge from '$lib/components/layout/ModeBadge.svelte';
	import type { ModeBadgeState } from '$lib/types';

	let {
		mode,
		activeNav,
		showNav,
		onNavigate
	}: {
		mode: ModeBadgeState;
		activeNav: 'scanner' | 'privacy';
		showNav: boolean;
		onNavigate: (target: 'scanner' | 'privacy') => void;
	} = $props();
</script>

<header class="appbar">
	<div class="appbar-inner">
		<BrandLogo onclick={() => onNavigate('scanner')} />

		{#if showNav}
			<nav class="appbar-nav" aria-label="Navigasi utama">
				<button
					type="button"
					class="appbar-nav-item"
					aria-current={activeNav === 'scanner' ? 'page' : undefined}
					onclick={() => onNavigate('scanner')}
				>
					Scanner
				</button>
				<button
					type="button"
					class="appbar-nav-item"
					aria-current={activeNav === 'privacy' ? 'page' : undefined}
					onclick={() => onNavigate('privacy')}
				>
					Privasi
				</button>
			</nav>
		{/if}

		<ModeBadge {mode} />
	</div>
</header>
