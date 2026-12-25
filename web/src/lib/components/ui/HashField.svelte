<script lang="ts">
	let {
		hash,
		copyable = true,
		label = 'SHA-256',
		onCopy
	}: {
		hash: string;
		copyable?: boolean;
		label?: string;
		onCopy?: (text: string) => void | Promise<boolean>;
	} = $props();

	function handleCopy() {
		if (onCopy) void onCopy(hash);
	}
</script>

<div class="hash-field">
	<code class="mono">{hash}</code>
	{#if copyable}
		<button type="button" class="copy-btn" onclick={handleCopy} aria-label={`Salin ${label}`}>
			Salin
		</button>
	{/if}
</div>
