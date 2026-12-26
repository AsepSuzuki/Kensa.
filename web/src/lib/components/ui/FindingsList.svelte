<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';
	import type { Finding, IconName } from '$lib/types';

	let { items }: { items: Finding[] } = $props();

	const ICONS: Record<Finding['tone'], IconName> = {
		high: 'alert',
		susp: 'alert',
		ok: 'check',
		info: 'info',
		muted: 'info'
	};
</script>

{#if items.length}
	<ul class="findings">
		{#each items as item (`${item.tone}:${item.title ?? ''}:${item.text}`)}
			<li>
				<span class="fi" data-tone={item.tone}>
					<Icon name={ICONS[item.tone]} size={17} />
				</span>
				<span>
					{#if item.title}
						<b>{item.title}</b> {item.text}
					{:else}
						{item.text}
					{/if}
				</span>
			</li>
		{/each}
	</ul>
{/if}
