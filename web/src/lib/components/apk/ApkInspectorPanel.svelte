<script lang="ts">
	import Card from '$lib/components/ui/Card.svelte';
	import HashField from '$lib/components/ui/HashField.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Pill from '$lib/components/ui/Pill.svelte';
	import type { ApkInspectorData } from '$lib/types';

	let {
		data,
		onCopy
	}: { data: ApkInspectorData; onCopy: (text: string) => void | Promise<boolean> } = $props();
</script>

<Card class="apk-panel">
	<section aria-label="Panel APK Inspector">
		<div class="apk-head">
			<h2 class="apk-title">APK Inspector</h2>
			<Pill tone="info">Pratinjau opsional</Pill>
			<span class="apk-meta">
				<Icon name="lock" size={13} />
				Diproses lokal di perangkat ini
			</span>
		</div>

		<dl class="kv apk-kv">
			<dt>Nama paket</dt>
			<dd class="mono">{data.packageName}</dd>
			<dt>Versi aplikasi</dt>
			<dd>{data.versionName} (versionCode {data.versionCode})</dd>
			<dt>Manifest</dt>
			<dd>{data.manifestNote}</dd>
		</dl>

		<h3 class="apk-subtitle">Izin yang diminta</h3>
		<div class="perm-list">
			{#each data.permissions as perm (perm.name)}
				<div class={['perm', { sensitive: perm.sensitive }]}>
					<div class="perm-body">
						<div class="pn mono">{perm.name}</div>
						<div class="pc">{perm.description}</div>
					</div>
					{#if perm.sensitive}
						<Pill tone="susp">Izin sensitif{perm.category ? ` · ${perm.category}` : ''}</Pill>
					{:else}
						<Pill tone="gray">Umum</Pill>
					{/if}
				</div>
			{/each}
		</div>

		<h3 class="apk-subtitle">Sidik jari sertifikat (SHA-256)</h3>
		<HashField hash={data.certificateFingerprint} label="sidik jari sertifikat" {onCopy} />

		<p class="type-small apk-note">
			Panel ini adalah fixture pratinjau yang terisolasi: nama paket, versi, dan izin adalah
			metadata lokal dan tidak dikirim ke server. APK tidak dijalankan selama pemeriksaan. Izin
			sensitif saja tidak pernah menghasilkan status Risiko tinggi.
		</p>
	</section>
</Card>

<style>
	.apk-head {
		display: flex;
		align-items: center;
		gap: 8px 10px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.apk-title {
		margin: 0;
		font-size: 0.9375rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.apk-meta {
		margin-left: auto;
		display: inline-flex;
		gap: 5px;
		align-items: center;
		font-size: 0.78125rem;
		color: var(--color-muted);
	}

	.apk-subtitle {
		margin: 18px 0 10px;
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-strong);
	}

	.perm-list {
		display: grid;
		gap: 8px;
	}

	.perm {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 10px 12px;
		border: 1px solid var(--color-outline);
		border-radius: 12px;
		background: #fff;
		flex-wrap: wrap;
	}

	.perm.sensitive {
		border-color: var(--color-susp-border);
		background: #fffbf2;
	}

	.perm-body {
		min-width: 0;
		flex: 1 1 180px;
	}

	.pn {
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-strong);
		word-break: break-all;
		overflow-wrap: anywhere;
	}

	.pc {
		font-size: 0.75rem;
		color: var(--color-muted);
		line-height: 1.45;
	}

	.perm :global(.pill) {
		margin-left: auto;
		white-space: normal;
		text-align: center;
		line-height: 1.35;
	}

	.apk-note {
		margin-top: 12px;
	}

	@media (max-width: 640px) {
		.apk-meta {
			margin-left: 0;
		}
	}
</style>
