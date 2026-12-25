<script lang="ts">
	import type { Snippet } from 'svelte';
	import AppBar from '$lib/components/layout/AppBar.svelte';
	import type { ModeBadgeState } from '$lib/types';
	import Button from '$lib/components/ui/Button.svelte';

	let {
		mode,
		activeNav,
		showNav,
		wide = false,
		scanner = false,
		onNavigate,
		children
	}: {
		mode: ModeBadgeState;
		activeNav: 'scanner' | 'privacy';
		showNav: boolean;
		wide?: boolean;
		scanner?: boolean;
		onNavigate: (target: 'scanner' | 'privacy') => void;
		children: Snippet;
	} = $props();
</script>

<a class="skip-link" href="#konten">Lewati ke konten</a>

<div class="app-shell">
	<AppBar {mode} {activeNav} {showNav} {onNavigate} />

	{#if showNav}
		<nav class="mobile-nav-row" aria-label="Navigasi seluler">
			<Button
				variant="ghost"
				block
				aria-current={activeNav === 'scanner' ? 'page' : undefined}
				onclick={() => onNavigate('scanner')}
			>
				Scanner
			</Button>
			<Button
				variant="ghost"
				block
				aria-current={activeNav === 'privacy' ? 'page' : undefined}
				onclick={() => onNavigate('privacy')}
			>
				Privasi
			</Button>
		</nav>
	{/if}

	<main
		id="konten"
		class={['app-content', { 'is-wide': wide, 'app-content--scanner': scanner }]}
		tabindex="-1"
	>
		{@render children()}
	</main>
</div>
