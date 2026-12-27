import { dev } from '$app/environment';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = ({ event, resolve }) => {
	if (!dev && event.route.id === '/pratinjau') {
		return new Response('Halaman tidak ditemukan.', { status: 404 });
	}
	return resolve(event);
};
