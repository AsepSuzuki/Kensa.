import { mount } from 'svelte';
import KensaApp from '$lib/components/KensaApp.svelte';
import { KensaController } from '$lib/state/kensa.svelte';
import '../../../src/app.css';
import { MOCK_PROVIDER, notFoundResponse } from '../mock-reputation';
import IconSprite from '$lib/components/layout/IconSprite.svelte';

const target = document.querySelector('#fixture');
if (!target) throw new Error('Target pengujian belum tersedia.');

const app = new KensaController(false, {
	reputationClient: {
		provider: MOCK_PROVIDER,
		lookup: () => Promise.resolve(notFoundResponse(MOCK_PROVIDER.name))
	}
});
mount(IconSprite, { target });
mount(KensaApp, { target, props: { app } });
