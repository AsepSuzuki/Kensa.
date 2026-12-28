import { defineConfig, devices } from '@playwright/test';

const useSystemChromium = process.env.PLAYWRIGHT_CHROMIUM_PATH;
// Kredensial sintetis memastikan build produksi tetap fail-closed dan tidak
// membawa API key ke bundel client ketika environment privat aktif.
const syntheticLiveEnv =
	'REPUTATION_LIVE_ENABLED=true REPUTATION_PROVIDER=mock-live REPUTATION_PROVIDER_API_KEY=TEST_ONLY_NOT_A_REAL_KEY';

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
		},
		...(process.env.PLAYWRIGHT_FIREFOX
			? [{ name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: {} } }]
			: [])
	],
	webServer: [
		...(process.env.PLAYWRIGHT_BASE_URL
			? []
			: [
					{
						command: `${syntheticLiveEnv} npm run build >/dev/null 2>&1 && ${syntheticLiveEnv} ORIGIN=http://127.0.0.1:4173 PORT=4173 HOST=127.0.0.1 node build`,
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
