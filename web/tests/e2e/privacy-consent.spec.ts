import { createHash } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';
import { archive } from '../fixtures/identification';
import { preview } from './qa';

const fixture = 'http://127.0.0.1:4174/tests/fixtures/consent/index.html';
const marker = 'consent-sintetis-91ea';
const apk = archive(['AndroidManifest.xml', 'classes.dex', `${marker}.txt`]);
const hash = createHash('sha256').update(apk).digest('hex');

function observeNetwork(context: BrowserContext) {
	const requests: Request[] = [];
	context.on('request', (request) => requests.push(request));
	return requests;
}

async function expectAppAssetsOnly(requests: Request[], url: string) {
	const origin = new URL(url).origin;
	for (const request of requests) {
		const endpoint = new URL(request.url());
		expect(endpoint.origin).toBe(origin);
		expect(endpoint.pathname).not.toMatch(/\/api(?:\/|$)/);
		expect(request.method()).toBe('GET');
		expect(request.postDataBuffer()).toBeNull();
		const metadata = JSON.stringify(await request.allHeaders());
		for (const value of [request.url(), metadata]) {
			expect(value).not.toContain(hash);
			expect(value).not.toContain(marker);
		}
	}
}

async function expectNoExamStorage(page: Page) {
	expect(page.url()).not.toContain(hash);
	expect(page.url()).not.toContain(marker);
	expect(
		await page.evaluate(async () => ({
			local: Object.keys(localStorage),
			session: Object.keys(sessionStorage),
			databases: await indexedDB.databases(),
			caches: await caches.keys()
		}))
	).toEqual({ local: [], session: [], databases: [], caches: [] });
}

async function analyze(page: Page, name = `${marker}.jpg`) {
	await page.locator('input[type="file"]').setInputFiles({
		name,
		mimeType: 'application/octet-stream',
		buffer: apk
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(hash);
}

test('TC-010/018/024: tolak atau tutup consent tanpa request; fokus kembali dan hasil lokal bertahan', async ({
	page,
	context
}) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.goto(fixture);
	const requests = observeNetwork(context);
	const consoleMessages: string[] = [];
	page.on('console', (message) => consoleMessages.push(message.text()));
	await analyze(page);
	await page.waitForLoadState('networkidle');
	await expectAppAssetsOnly(requests, page.url());
	requests.length = 0;

	const assessment = page.getByRole('region', { name: 'Penilaian risiko' });
	const opener = page.getByRole('button', { name: 'Periksa reputasi online' });
	await opener.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Periksa reputasi file ini secara online?' });
	const decline = dialog.getByRole('button', { name: 'Gunakan hasil lokal saja' });
	const cancel = dialog.getByRole('button', { name: 'Batalkan' });
	const approve = dialog.getByRole('button', { name: 'Lanjutkan pemeriksaan online' });
	await expect(dialog.getByText('Penyedia pengujian', { exact: false })).toBeVisible();
	await expect(dialog.locator('code')).toHaveText(hash);
	await expect(dialog.getByRole('button')).toHaveCount(3);
	await expect(decline).toBeFocused();
	await expect(dialog.getByText(/dapat dikaitkan dengan sampel yang telah tercatat/)).toBeVisible();
	await expect(dialog.getByText(/Jika menolak, kamu tetap bisa membaca hasil lokal/)).toBeVisible();
	await expect(dialog).toHaveAccessibleDescription(
		'Hasil lokal sudah tersedia. Langkah ini opsional.'
	);
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')).toEqual(
		[]
	);
	for (const width of [320, 375, 768, 1280]) {
		await page.setViewportSize({ width, height: 720 });
		expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
			true
		);
	}

	await page.keyboard.press('Tab');
	await expect(cancel).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(approve).toBeFocused();
	await page.keyboard.press('Shift+Tab');
	await expect(cancel).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();

	await opener.click();
	await cancel.click();
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();

	await opener.click();
	await page.mouse.click(1, 1);
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();

	await opener.press('Enter');
	await expect(decline).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();
	await expect(assessment.getByText('Hanya lokal')).toBeVisible();
	await expect(assessment.getByText(/Pemeriksaan reputasi tidak disetujui/)).toBeVisible();
	await expect(assessment.getByRole('heading', { name: 'Mencurigakan' })).toBeVisible();
	await expect(assessment.getByText(/Jangan instal aplikasi ini/)).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(hash);
	expect(requests).toEqual([]);
	expect(consoleMessages.join('\n')).not.toContain(hash);
	expect(consoleMessages.join('\n')).not.toContain(marker);
	await expectNoExamStorage(page);
});

test('persetujuan memakai hasil Worker aktif; nama lain dengan hash sama tetap perlu persetujuan', async ({
	page,
	context
}) => {
	const requests = observeNetwork(context);
	await page.goto(fixture);
	await analyze(page);
	const dialog = page.getByRole('dialog');
	const assessment = page.getByRole('region', { name: 'Penilaian risiko' });
	await expect(assessment.getByText('Hanya lokal')).toBeVisible();
	await page.getByRole('button', { name: 'Periksa reputasi online' }).click();
	await expect(dialog.locator('code')).toHaveText(hash);
	await dialog.getByRole('button', { name: 'Lanjutkan pemeriksaan online' }).click();
	await expect(dialog).toBeHidden();
	await expect(assessment.getByText('Lokal dan reputasi')).toBeVisible();
	await expect(assessment.getByText(/Hash file ini tidak ditemukan/)).toBeVisible();
	await expect(page.locator('#konten')).toBeFocused();

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await analyze(page, `${marker}.apk`);
	await context.setOffline(true);
	await context.setOffline(false);
	await expect(assessment.getByText('Hanya lokal')).toBeVisible();
	await expect(assessment.getByText(/Hash file ini tidak ditemukan/)).toHaveCount(0);
	await page.getByRole('button', { name: 'Periksa reputasi online' }).click();
	await expect(dialog.locator('code')).toHaveText(hash);
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(dialog).toHaveCount(0);
	await expectAppAssetsOnly(requests, page.url());
	await expectNoExamStorage(page);
});

test('TC-040: build produksi tetap lokal dan halaman Privasi menjelaskan kemampuan saat ini', async ({
	page,
	context
}) => {
	const response = await context.request.get('/tests/fixtures/consent/index.html');
	expect(response.status()).toBe(404);
	await page.goto('/?layar=consent');
	const requests = observeNetwork(context);
	await analyze(page);
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Periksa reputasi online' })).toHaveCount(0);
	await expect(page.getByText(/Pemeriksaan reputasi online nyata belum tersedia/)).toBeVisible();
	await page
		.getByRole('button', { name: 'Privasi', exact: true })
		.filter({ visible: true })
		.click();
	await expect(page.getByRole('heading', { name: 'Privasi di Kensa' })).toBeVisible();
	await expect(page.getByText(/browser\. Kensa mengenali format/)).toBeVisible();
	await expect(page.getByText(/Isi dan nama file tidak diunggah/)).toBeVisible();
	await expect(page.getByText(/SHA-256 atau\s+menghubungi penyedia reputasi/)).toBeVisible();
	await expectAppAssetsOnly(requests, page.url());
	await expectNoExamStorage(page);
});

test('TC-042: Simulation tetap berlabel, tanpa persetujuan atau pengiriman hash', async ({
	page,
	context
}) => {
	const requests = observeNetwork(context);
	await page.goto(`${preview}?layar=simulation&sim=sim-stale-positive`);
	await expect(page.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })).toBeVisible();
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(page.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	await expect(page.getByRole('button', { name: 'Periksa reputasi online' })).toHaveCount(0);
	await expectAppAssetsOnly(requests, page.url());
	for (const request of requests) {
		expect([request.url(), JSON.stringify(await request.allHeaders())].join('\n')).not.toMatch(
			/[a-f0-9]{64}/i
		);
	}
});
