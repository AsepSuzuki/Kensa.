import { defineConfig, devices } from '@playwright/test';

const useSystemChromium = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
	testDir: './tests/e2e',
	timeout: 60_000,
	expect: { timeout: 10_000 },
	fullyParallel: false,
	retries: 0,
	reporter: [['list']],
	use: {
		baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173',
		trace: 'retain-on-failure',
		launchOptions: useSystemChromium
			? { executablePath: useSystemChromium, args: ['--no-sandbox'] }
			: { args: ['--no-sandbox'] }
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	],
	webServer: [
		...(process.env.PLAYWRIGHT_BASE_URL
			? []
			: [
					{
						command:
							'npm run build >/dev/null 2>&1 && ORIGIN=http://127.0.0.1:4173 PORT=4173 HOST=127.0.0.1 node build',
						url: 'http://127.0.0.1:4173',
						reuseExistingServer: false,
						timeout: 180_000
					}
				]),
		{
			command: 'vite dev --host 127.0.0.1 --port 4175 --strictPort',
			url: 'http://127.0.0.1:4175/pratinjau',
			reuseExistingServer: false
		},
		{
			command:
				'vite --config tests/fixtures/consent/vite.config.ts --host 127.0.0.1 --port 4174 --strictPort',
			url: 'http://127.0.0.1:4174/tests/fixtures/consent/index.html',
			reuseExistingServer: false
		}
	]
});
