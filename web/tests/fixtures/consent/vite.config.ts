import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

export default defineConfig({
	cacheDir: 'node_modules/.vite-consent',
	plugins: [tailwindcss(), svelte()],
	publicDir: 'static',
	resolve: {
		alias: {
			$lib: fileURLToPath(new URL('../../../src/lib', import.meta.url)),
			'$app/paths': fileURLToPath(new URL('./paths.ts', import.meta.url))
		}
	}
});
