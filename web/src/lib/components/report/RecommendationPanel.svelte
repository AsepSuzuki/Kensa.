<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<div class="reco" role="note" aria-label="Rekomendasi">
	<b>Rekomendasi:</b>
	{text}
</div>

<style>
	.reco {
		background: var(--color-primary-soft);
		border-radius: 16px;
		padding: 14px 16px;
		font-size: 0.84375rem; /* 13.5px */
		line-height: 1.55;
		color: var(--color-info-text);
		margin-bottom: 14px;
	}

	.reco b {
		color: var(--color-primary-hover);
	}
</style>
