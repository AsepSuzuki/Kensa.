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
		baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173',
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
	webServer: process.env.PLAYWRIGHT_BASE_URL
		? undefined
		: {
				command: 'npm run dev -- --port 5173 --host 127.0.0.1',
				url: 'http://127.0.0.1:5173',
				reuseExistingServer: true,
				timeout: 120_000
			}
});
