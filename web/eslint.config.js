import js from '@eslint/js';
import { config } from 'typescript-eslint';
import ts from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default config(
	js.configs.recommended,
	...ts.configs.recommended,
	...svelte.configs['flat/recommended'],
	{
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node
			}
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				parser: ts.parser,
				projectService: true,
				extraFileExtensions: ['.svelte']
			}
		},
		rules: {
			// Properti yang diteruskan ke komponen lain (mis. `class`, `id`, `for`) cukup umum di basis kode ini.
			'svelte/no-unused-props': 'off'
		}
	},
	{
		files: ['**/*.ts'],
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: [
						'vitest.config.ts',
						'playwright.config.ts',
						'eslint.config.js',
						'svelte.config.js'
					]
				}
			}
		}
	},
	{
		ignores: ['.svelte-kit/', 'build/', 'node_modules/', 'test-results/', 'playwright-report/']
	}
);
