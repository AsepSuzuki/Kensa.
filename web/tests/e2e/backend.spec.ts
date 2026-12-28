import { expect, test, type Page, type Request } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import manifest from '../../package.json' with { type: 'json' };
import { preview } from './qa';

const bytes = Buffer.from('%PDF-1.7\nKensa SIM-003\n');
const hash = createHash('sha256').update(bytes).digest('hex');
const fileName = 'privat-08.pdf';
const fixture = 'http://127.0.0.1:4174/tests/fixtures/consent/index.html?transport';
async function analyze(page: Page, buffer = bytes, name = fileName) {
	await page
		.locator('input[type=file]')
		.setInputFiles({ name, mimeType: 'application/pdf', buffer });
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update(buffer).digest('hex')
	);
}
async function accessibility(page: Page) {
	const result = await new AxeBuilder({ page }).analyze();
	expect(result.violations.filter((v) => ['critical', 'serious'].includes(v.impact ?? ''))).toEqual(
		[]
	);
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
	).toBeLessThanOrEqual(1);
}

test('SEC-13/17: CSP membatasi koneksi dan analisis lokal tetap berjalan offline', async ({
	page,
	context
}) => {
	await page.addInitScript(() => {
		document.addEventListener('securitypolicyviolation', (event) => {
			const { effectiveDirective, blockedURI } = event;
			console.info('CSP', effectiveDirective, blockedURI);
		});
	});
	const violations: string[] = [];
	page.on('console', (message) => {
		if (message.text().startsWith('CSP ')) violations.push(message.text());
	});

	const response = await page.goto('/');
	const headers = response?.headers();
	expect(headers?.['content-security-policy']).toContain("connect-src 'self'");
	expect(headers?.['content-security-policy']).toContain("frame-ancestors 'none'");
	expect(headers?.['content-security-policy']).not.toMatch(/'unsafe-(inline|eval)'|\*/);
	await expect(page.getByRole('button', { name: 'Pilih file' })).toBeVisible();
	await context.setOffline(true);
	await analyze(page);
	const announcement = page
		.getByRole('status')
		.filter({ hasText: 'Analisis lokal selesai. Laporan tersedia.' });
	await expect(announcement).toHaveCount(1);
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(page.getByRole('heading', { name: 'Detail file' })).toBeVisible();
	await expect(announcement).toHaveCount(1);
	expect(violations).toEqual([]);
	await context.setOffline(false);

	const otherOrigin = 'http://127.0.0.1:4199';
	const attempted: string[] = [];
	await page.route(`${otherOrigin}/**`, (route) => {
		attempted.push(route.request().url());
		return route.abort();
	});
	await page.evaluate(async (url) => {
		await fetch(url).catch(() => undefined);
	}, otherOrigin);
	await expect.poll(() => violations).toEqual([`CSP connect-src ${otherOrigin}/`]);
	expect(attempted).toEqual([]);
});

test('API produksi: GET, POST, status nonaktif, cache, batas permintaan dan larangan unggah', async ({
	request
}) => {
	for (const [path, result] of [
		['health', { status: 'ok' }],
		['version', { version: manifest.version }],
		['providers/status', { available: false, provider: null, reason: 'disabled' }]
	] as const) {
		const response = await request.get(`/api/v1/${path}`);
		expect(response.status()).toBe(200);
		expect(await response.json()).toEqual(result);
	}
	expect((await request.get('/api/v1/providers/status?sha256=tidak-diizinkan')).status()).toBe(400);
	const route = '/api/v1/reputation';
	const disabled = await request.post(route, { data: { sha256: hash } });
	expect(disabled.status()).toBe(503);
	expect(disabled.headers()['cache-control']).toContain('no-store');
	expect(await disabled.json()).toMatchObject({
		status: 'error',
		error: { code: 'provider_unavailable' }
	});
	const upload = { multipart: { file: 'contoh' } };
	expect((await request.post(route, upload)).status()).toBe(403);
	const sameOrigin = await request.post(route, {
		...upload,
		headers: { Origin: new URL(disabled.url()).origin }
	});
	expect(sameOrigin.status()).toBe(400);
	expect(await sameOrigin.json()).toMatchObject({ error: { code: 'invalid_hash' } });
	expect((await request.post('/api/v1/upload', { data: {} })).status()).toBe(404);
	for (let i = 0; i < 8; i++) {
		const response = await request.post(route, {
			data: { sha256: hash, name: fileName },
			headers: { 'x-forwarded-for': `192.0.2.${i}` }
		});
		expect(response.status()).toBe(400);
		expect(await response.text()).not.toContain(hash);
	}
	const limited = await request.post(route, { data: { sha256: hash } });
	expect(limited.status()).toBe(429);
	expect(Number(limited.headers()['retry-after'])).toBeGreaterThan(0);
});

test('SEC-16: pratinjau, parameter dan data QA tidak tersedia pada build produksi', async ({
	page
}) => {
	for (const path of [
		'/pratinjau',
		'/pratinjau?layar=simulation',
		'/tests/fixtures/simulation/table.ts'
	]) {
		expect((await page.goto(path))?.status()).toBe(404);
	}
	const production = await page.goto('/?layar=simulation&sim=sim-eicar');
	expect(await production?.text()).not.toContain('TEST_ONLY_NOT_A_REAL_KEY');
	await analyze(page);
	await expect(page.getByText('SIMULATION', { exact: true })).toHaveCount(0);
	await expect(page.getByRole('button', { name: /Simulasikan|Periksa reputasi/ })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Belum diketahui' })).toBeVisible();
	const root = 'build/client';
	const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) =>
		/\.(js|html|map)$/.test(f)
	);
	expect(files.length).toBeGreaterThan(0);
	for (const file of files) {
		const content = readFileSync(join(root, file), 'utf8');
		expect(
			content.includes(hash) ||
				content.includes('TEST_ONLY_NOT_A_REAL_KEY') ||
				/275a021bbfb6489e|undangan-pernikahan\.pdf\.apk|Vendor contoh|Data uji prototipe/.test(
					content
				),
			file
		).toBe(false);
	}
});

test('TC-014/019/041/042: Worker aktual, detail, tiga ulangan, offline dan hash asing', async ({
	page,
	context
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const requests: Request[] = [];
	context.on('request', (r) => requests.push(r));
	await page.goto(`${preview}?layar=scanner`);
	for (let i = 0; i < 3; i++) {
		await analyze(page);
		await expect(page.getByRole('heading', { name: 'Belum diketahui' })).toBeVisible();
		if (i === 2) await context.setOffline(true);
		const simulate = page.getByRole('button', { name: 'Simulasikan reputasi' });
		await simulate.focus();
		await page.keyboard.press('Enter');
		await expect(page.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })).toBeVisible();
		await expect(page.locator('dt:has-text("Berbahaya (malicious)") + dd')).toHaveText('5');
		await expect(page.locator('dt:has-text("Mencurigakan (suspicious)") + dd')).toHaveText('0');
		if (i === 0) await accessibility(page);
		await page.getByRole('button', { name: 'Detail deteksi' }).click();
		await expect(page.getByText('Vendor contoh 5')).toBeVisible();
		await expect(page.locator('.detection').getByText('SIMULATION', { exact: true })).toBeVisible();
		if (i === 0) await accessibility(page);
		await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
		await page.getByRole('button', { name: 'Detail file' }).click();
		await expect(page.locator('.hash-field code')).toHaveText(hash);
		await expect(page.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })).toBeVisible();
		await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
		await page.getByRole('button', { name: 'Hapus hasil' }).click();
		await expect(page.locator('.hash-field')).toHaveCount(0);
	}
	await context.setOffline(false);
	await analyze(page, Buffer.from('%PDF-1.7\nasing\n'));
	await page.getByRole('button', { name: 'Simulasikan reputasi' }).click();
	await expect(page.getByRole('heading', { name: /Belum diketahui.*SIMULATION/ })).toBeVisible();
	await expect(page.getByText(/Hash file ini tidak ditemukan/)).toBeVisible();
	await expect(page.getByText('Vendor yang memberi hasil')).toHaveCount(0);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await page.getByRole('button', { name: 'Periksa file lain' }).click();
	await analyze(page, bytes, 'nama-baru.png');
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(page.getByText('Tidak sesuai', { exact: true })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Informasi tambahan' })).toBeVisible();
	await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
	await page.getByRole('button', { name: 'Simulasikan reputasi' }).click();
	await expect(page.locator('dt:has-text("Berbahaya (malicious)") + dd')).toHaveText('5');
	await expect(page.locator('dt:has-text("Mencurigakan (suspicious)") + dd')).toHaveText('0');
	await expect(page.getByText(/nama file memakai ekstensi \.png/)).toBeVisible();
	for (const r of requests) {
		expect(r.method()).toBe('GET');
		expect(new URL(r.url()).origin).toBe(new URL(preview).origin);
		expect(r.postDataBuffer()).toBeNull();
		expect(r.url() + JSON.stringify(await r.allHeaders())).not.toMatch(
			/\/api\/|[a-f0-9]{64}|privat-08|nama-baru/i
		);
	}
});

test('TC-007/008/012/034/037: transport mock, consent unik, batas, gagal, respons rusak dan Unknown', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const calls: Request[] = [];
	const provider = { id: 'mock', name: 'Penyedia uji HTTP' };
	const tag = `"${encodeURIComponent(JSON.stringify([provider.id, provider.name]))}"`;
	await page.route('**/api/v1/providers/status', (route) =>
		route.fulfill({ json: { available: true, provider }, headers: { etag: tag } })
	);
	await page.route('**/api/v1/reputation', (route) => {
		calls.push(route.request());
		switch (calls.length) {
			case 1:
				return route.fulfill({
					status: 429,
					json: {
						status: 'error',
						error: { code: 'rate_limited', message: `${hash} ${fileName}`, retryAfterSeconds: 45 }
					}
				});
			case 2:
				return route.fulfill({
					status: 504,
					json: { status: 'error', error: { code: 'provider_timeout', message: 'timeout' } }
				});
			case 3:
			case 4:
				return route.fulfill({
					status: calls.length === 3 ? 502 : 503,
					json: { status: 'error', error: { code: 'provider_unavailable', message: hash } }
				});
			case 5:
				return route.fulfill({
					status: 500,
					json: { status: 'error', error: { code: 'internal_error', message: hash } }
				});
			case 6:
				return route.fulfill({ json: { status: 'completed', source: 'live', provider: 'mock' } });
			case 7:
				return route.fulfill({
					json: { status: 'unknown', source: 'simulation', provider: 'mock' }
				});
			default:
				return route.fulfill({ json: { status: 'unknown', source: 'live', provider: 'mock' } });
		}
	});
	await page.goto(fixture);
	await analyze(page);
	const open = page.getByRole('button', { name: 'Periksa reputasi online' });
	await open.click();
	await page.getByRole('button', { name: 'Gunakan hasil lokal saja' }).click();
	await open.click();
	const messages = [
		/45 detik/,
		/melebihi batas waktu/,
		/sedang bermasalah/,
		/sedang bermasalah/,
		/belum dapat diselesaikan/,
		/tidak valid/,
		/tidak valid/
	];
	for (let i = 0; i <= messages.length; i++) {
		await expect(page.getByRole('dialog')).toContainText(provider.name);
		expect(calls.length).toBe(i);
		await page.getByRole('button', { name: 'Lanjutkan pemeriksaan online' }).dblclick();
		if (i === messages.length) break;
		await expect(page.getByRole('heading', { name: 'Laporan parsial' })).toBeVisible();
		await expect(page.getByRole('alert').filter({ hasText: messages[i] })).toBeVisible();
		await expect(page.locator('.partial-message')).not.toContainText(hash);
		await expect(page.locator('.hash-field code')).toHaveText(hash);
		await expect(page.getByText('SIMULATION', { exact: true })).toHaveCount(0);
		if (i === 0) await accessibility(page);
		if (i === 1) {
			const details = page.getByRole('button', { name: 'Detail file' });
			await details.click();
			await expect(page.locator('.hash-field code')).toHaveText(hash);
			await expect(page.getByText('Parsial', { exact: true })).toBeVisible();
			await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
			await expect(details).toBeFocused();
			await expect(page.getByRole('alert')).toContainText(messages[i]);
			expect(calls).toHaveLength(i + 1);
		}
		await page.getByRole('button', { name: 'Coba lagi reputasi' }).click();
	}
	await expect(page.getByText(/Hash file ini tidak ditemukan/)).toBeVisible();
	expect(calls).toHaveLength(messages.length + 1);
	for (const req of calls) {
		expect(req.method()).toBe('POST');
		expect(req.url()).toBe('http://127.0.0.1:4174/api/v1/reputation');
		expect(req.postDataJSON()).toEqual({ sha256: hash });
		const headers = await req.allHeaders();
		expect(headers['if-match']).toBe(tag);
		expect(JSON.stringify(headers)).not.toContain(hash);
		expect(JSON.stringify(headers)).not.toContain(fileName);
	}
});

test('laporan dari mock HTTP: retry dengan izin baru, daftar deteksi parsial dan kembali tanpa lookup', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 800 });
	const provider = { id: 'mock', name: 'Penyedia uji HTTP' };
	const etag = `"${encodeURIComponent(JSON.stringify([provider.id, provider.name]))}"`;
	const timestamp = new Date().toISOString();
	const vendor = '<b>Vendor uji</b>';
	const calls: Request[] = [];
	await page.route('**/api/v1/providers/status', (route) =>
		route.fulfill({ json: { available: true, provider }, headers: { etag } })
	);
	await page.route('**/api/v1/reputation', (route) => {
		calls.push(route.request());
		if (calls.length === 1) {
			return route.fulfill({
				status: 504,
				json: { status: 'error', error: { code: 'provider_timeout', message: 'timeout' } }
			});
		}
		return route.fulfill({
			json: {
				status: 'completed',
				source: 'live',
				provider: provider.id,
				lastAnalysisAt: timestamp,
				statistics: {
					malicious: 5,
					suspicious: 0,
					undetected: 24,
					harmless: 1,
					unsupported: 2,
					timeout: 3,
					confirmedTimeout: 4,
					failure: 5
				},
				detections: [{ vendor, result: 'Deteksi sintetis', category: 'malicious' }],
				reputationRecommendations: ['delete_file', 'delete_file', 'no_action_needed']
			}
		});
	});

	await page.goto(fixture);
	await analyze(page);
	await page.getByRole('button', { name: 'Periksa reputasi online' }).click();
	const approve = page.getByRole('button', { name: 'Lanjutkan pemeriksaan online' });
	await approve.click();
	await expect(page.getByRole('heading', { name: 'Laporan parsial' })).toBeVisible();
	await expect(page.getByRole('alert')).toContainText('melebihi batas waktu');
	await page.getByRole('button', { name: 'Coba lagi reputasi' }).click();
	await expect(page.getByRole('dialog')).toContainText(provider.name);
	expect(calls).toHaveLength(1);
	await approve.click();

	await expect(page.getByRole('heading', { name: 'Risiko tinggi' })).toBeVisible();
	await expect(page.getByText('SIMULATION', { exact: true })).toHaveCount(0);
	await expect(page.getByText('Lokal dan reputasi', { exact: true })).toBeVisible();
	await expect(page.locator('time')).toHaveAttribute('datetime', timestamp);
	await expect(page.getByRole('note', { name: 'Rekomendasi' })).toHaveText(
		'Rekomendasi: Jangan buka file ini. Hapus file dari perangkat. Pastikan sumber file dapat dipercaya.'
	);
	const details = page.getByRole('button', { name: 'Detail deteksi' });
	await details.click();
	await expect(page.getByRole('heading', { name: 'Detail deteksi' })).toBeVisible();
	await expect(page.getByText(vendor, { exact: true })).toBeVisible();
	await expect(page.locator('.vendor')).toHaveCount(1);
	await expect(page.locator('.vendor b')).toHaveCount(0);
	await expect(page.locator('time')).toHaveAttribute('datetime', timestamp);
	await accessibility(page);
	await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
	await expect(details).toBeFocused();
	await expect(page.locator('.hash-field code')).toHaveText(hash);
	expect(calls.map((call) => call.postDataJSON())).toEqual([{ sha256: hash }, { sha256: hash }]);

	await details.click();
	await page.getByRole('button', { name: 'Periksa file lain' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(vendor, { exact: true })).toHaveCount(0);
	await expect(page.locator('.hash-field')).toHaveCount(0);
});
