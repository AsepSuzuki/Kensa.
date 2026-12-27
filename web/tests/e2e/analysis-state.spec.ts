import AxeBuilder from '@axe-core/playwright';
import { qaOrigin } from './qa';
import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HASH_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const CLEAR_TOAST = 'Hasil pemeriksaan dihapus dari sesi ini.';

let tempDir = '';
let largeFile = '';

test.beforeAll(() => {
	tempDir = mkdtempSync(join(tmpdir(), 'kensa-state-e2e-'));
	largeFile = join(tempDir, 'besar-100mb.bin');
	writeFileSync(largeFile, '');
	truncateSync(largeFile, 100_000_000);
});

test.afterAll(() => {
	if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

async function expectNoCriticalAxe(page: Page) {
	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(v) => v.impact === 'critical' || v.impact === 'serious'
	);
	expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
}

async function chooseSmall(page: Page, name = 'abc.txt', content = 'abc') {
	await page.locator('input[type="file"]').setInputFiles({
		name,
		mimeType: 'text/plain',
		buffer: Buffer.from(content)
	});
}

test('state lokal: pilih file, analisis, Detail File, lalu Hapus hasil kembali ke Scanner', async ({
	page
}) => {
	await page.goto('/');
	await chooseSmall(page);
	await expect(page.getByRole('button', { name: 'Mulai analisis lokal' })).toBeVisible();
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();

	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	expect(await page.getByRole('main').ariaSnapshot()).toContain(
		'heading "Belum diketahui" [level=2]'
	);
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);
	const details = page.getByRole('button', { name: 'Detail file' });
	await details.press('Enter');
	await expect(page.getByRole('heading', { name: 'Detail file' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);
	await page.getByRole('button', { name: 'Kembali ke laporan' }).press('Enter');
	await expect(details).toBeFocused();
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(CLEAR_TOAST)).toBeVisible();
	await expect(page.getByText(HASH_ABC)).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Detail file' })).toHaveCount(0);
	await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('konten');
});

test('batalkan hashing 100 MB lewat keyboard, kembali ke Scanner, lalu pilih file baru', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles(largeFile);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', /^[1-9]\d?$/);

	const cancel = page.getByRole('button', { name: 'Batalkan analisis' });
	await cancel.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Analisis dibatalkan' })).toBeVisible();
	await expect(page.getByRole('progressbar')).toHaveCount(0);
	await expect(page.getByText('besar-100mb.bin')).toHaveCount(0);
	await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('konten');

	await page.getByRole('button', { name: 'Kembali ke Scanner', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await chooseSmall(page, 'baru.txt', 'baru');
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update('baru').digest('hex')
	);
	await expect(page.getByText('besar-100mb.bin')).toHaveCount(0);
});

test('Hapus hasil saat proses aktif menghentikan pemeriksaan dan membersihkan state', async ({
	page
}) => {
	test.setTimeout(90_000);
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles(largeFile);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', /^[1-9]\d?$/);

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(CLEAR_TOAST)).toBeVisible();
	await expect(page.getByRole('progressbar')).toHaveCount(0);
	await expect(page.getByText('besar-100mb.bin')).toHaveCount(0);

	await chooseSmall(page, 'sesudah-hapus.txt', 'isi sesudah hapus');
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update('isi sesudah hapus').digest('hex')
	);
});

test('Worker gagal sekali dapat dicoba kembali dan selesai dengan job baru (TC-033)', async ({
	page
}) => {
	await page.addInitScript(() => {
		const NativeWorker = window.Worker;
		let failFirst = true;
		function FlakyWorker(scriptURL: string | URL, options?: WorkerOptions): Worker {
			const worker = new NativeWorker(scriptURL, options);
			const send = worker.postMessage.bind(worker) as unknown as (...args: unknown[]) => void;
			Object.defineProperty(worker, 'postMessage', {
				configurable: true,
				value(message: unknown, transferOrOptions?: unknown) {
					if (failFirst) {
						failFirst = false;
						queueMicrotask(() => {
							worker.onerror?.(new ErrorEvent('error'));
						});
						return;
					}
					if (transferOrOptions === undefined) send(message);
					else send(message, transferOrOptions);
				}
			});
			return worker;
		}
		window.Worker = FlakyWorker as unknown as typeof Worker;
	});
	await page.goto('/');
	await chooseSmall(page);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();

	await expect(page.getByRole('heading', { name: 'Analisis lokal tidak selesai' })).toBeVisible();
	await expect(page.getByText(/berhenti karena kesalahan/)).toBeVisible();
	await page.getByRole('button', { name: 'Coba lagi' }).click();

	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);
});

test('browser tanpa Web Worker menampilkan pesan kompatibilitas (TC-032)', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(window, 'Worker', { configurable: true, value: undefined });
	});
	await page.goto('/');
	await chooseSmall(page);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();

	await expect(page.getByRole('heading', { name: 'Analisis lokal tidak selesai' })).toBeVisible();
	const alert = page.getByRole('alert');
	await expect(alert).toContainText(/Browser ini belum mendukung Web Worker/);
	await expect(alert).toContainText(/Perbarui browser atau gunakan\s+browser\s+lain/);
	await expect(page.getByRole('button', { name: 'Coba lagi' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
});

test('320 px, axe, dan keyboard pada Detail File lokal', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.goto('/');
	await chooseSmall(page);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(page.getByRole('heading', { name: 'Detail file' })).toBeVisible();
	await expectNoCriticalAxe(page);
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		)
	).toBeLessThanOrEqual(1);

	await page.getByRole('button', { name: 'Hapus hasil' }).focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(CLEAR_TOAST)).toBeVisible();
});

test('pratinjau tetap terisolasi saat memilih file lokal', async ({ page }) => {
	await page.goto(`${qaOrigin}/pratinjau?layar=scanner`);
	await chooseSmall(page, 'file-lokal.txt', 'file lokal pratinjau');
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();

	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update('file lokal pratinjau').digest('hex')
	);
	await expect(page.getByText('Mencurigakan')).toHaveCount(0);
	await expect(page.getByText('Risiko tinggi')).toHaveCount(0);

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(CLEAR_TOAST)).toBeVisible();
});

test('Hapus hasil tersedia pada seluruh variasi laporan pratinjau dan kembali ke Scanner', async ({
	page
}) => {
	const routes = [
		'/pratinjau?layar=report&kasus=suspicious',
		'/pratinjau?layar=report&kasus=high-risk',
		'/pratinjau?layar=report&kasus=unknown',
		'/pratinjau?layar=report&kasus=informational',
		'/pratinjau?layar=report&kasus=no-detection',
		'/pratinjau?layar=details&kasus=suspicious',
		'/pratinjau?layar=partial&kasus=partial',
		'/pratinjau?layar=detection&kasus=high-risk',
		'/pratinjau?layar=simulation&sim=sim-eicar',
		'/pratinjau?layar=error',
		'/pratinjau?layar=consent&kasus=suspicious'
	];
	for (const route of routes) {
		await page.goto(qaOrigin + route);
		if (route.includes('layar=consent')) {
			const dialog = page.getByRole('dialog');
			await expect(dialog.getByRole('button', { name: 'Hapus hasil' })).toHaveCount(0);
			await dialog.getByRole('button', { name: 'Batalkan', exact: true }).click();
			await expect(dialog).toBeHidden();
			expect(page.url()).toContain('layar=report');
		}
		const clear = page.locator('#konten').getByRole('button', { name: 'Hapus hasil' });
		await expect(clear, route).toBeVisible();
		await clear.click();
		await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
		await expect(page.getByText(CLEAR_TOAST)).toBeVisible();
		expect(page.url()).toContain('layar=scanner');
		await expect(page.getByRole('dialog')).toHaveCount(0);
	}
});
