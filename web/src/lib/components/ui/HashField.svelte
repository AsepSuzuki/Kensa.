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
		onCopy?: (text: string) => boolean | void | Promise<boolean | void>;
	} = $props();

	let manualCopy = $state(false);

	async function handleCopy() {
		if (!onCopy) {
			manualCopy = true;
			return;
		}
		try {
			const copied = await onCopy(hash);
			manualCopy = copied === false;
		} catch {
			manualCopy = true;
		}
	}

	function selectManual(event: FocusEvent) {
		const input = event.currentTarget as HTMLInputElement | null;
		input?.select();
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

{#if manualCopy}
	<div class="manual-copy" role="status">
		<label for="hash-manual-input">Salin manual</label>
		<input
			id="hash-manual-input"
			class="manual-input mono"
			type="text"
			readonly
			value={hash}
			onfocus={selectManual}
			onclick={selectManual}
			aria-label={`${label} untuk disalin manual`}
		/>
		<p class="manual-hint">
			Penyalinan otomatis gagal. Pilih seluruh teks hash di bidang ini, lalu salin dengan Ctrl+C
			atau Cmd+C. Hasil tetap tersimpan.
		</p>
	</div>
{/if}

<style>
	.manual-copy {
		margin-top: 10px;
		padding: 10px;
		border: 1px solid var(--color-outline);
		border-radius: 8px;
		background: var(--color-soft);
	}

	.manual-copy label {
		display: block;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--color-strong);
		margin-bottom: 6px;
	}

	.manual-input {
		width: 100%;
		min-height: 44px;
		padding: 8px 10px;
		border: 1px solid var(--color-control);
		border-radius: 8px;
		background: #fff;
		color: var(--color-strong);
		font-size: 0.8125rem;
	}

	.manual-hint {
		margin: 6px 0 0;
		font-size: 0.75rem;
		line-height: 1.45;
		color: var(--color-muted);
		overflow-wrap: anywhere;
	}

	@media (max-width: 640px) {
		.copy-btn {
			min-height: 44px;
		}
	}
</style>
