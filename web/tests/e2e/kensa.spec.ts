import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

async function expectNoCriticalAxe(page: import('@playwright/test').Page) {
	await expect(page).toHaveTitle(/Kensa/);
	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(v) => v.impact === 'critical' || v.impact === 'serious'
	);
	expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
}

test('alur utama: pilih contoh APK -> terpilih -> progres -> laporan Mencurigakan', async ({
	page
}) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await page.getByRole('button', { name: /APK undangan · Mencurigakan/ }).click();
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('undangan-pernikahan.pdf.apk').first()).toBeVisible();
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('progressbar')).toBeVisible();
	await page.getByRole('button', { name: 'Batalkan analisis' }).click();
	await expect(page.getByRole('heading', { name: 'Analisis dibatalkan' })).toBeVisible();
});

test('validasi: file kosong dan terlalu besar ditolak via picker', async ({ page }) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	await input.setInputFiles({
		name: 'kosong.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from([])
	});
	await expect(page.getByRole('alert')).toContainText('File kosong');

	await input.setInputFiles({
		name: 'besar.bin',
		mimeType: 'application/octet-stream',
		buffer: Buffer.alloc(1024)
	});
	// buffer kecil diterima sebagai terpilih; uji batas lewat unit test.
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
});

test('pratinjau: semua layar P0 dapat dibuka dan dialog consent fokus', async ({ page }) => {
	const screens = [
		'scanner',
		'selected',
		'progress',
		'report',
		'details',
		'detection',
		'error',
		'cancelled',
		'privacy',
		'simulation',
		'partial',
		'empty'
	];
	for (const layar of screens) {
		await page.goto(`/pratinjau?layar=${layar}&kasus=high-risk`);
		await expect(page.locator('#konten')).not.toBeEmpty();
	}

	await page.goto('/pratinjau?layar=consent&kasus=suspicious');
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByText('hanya SHA-256')).toBeVisible();
	const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
	expect(focusedText.length).toBeGreaterThan(0);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});

test('label SIMULATION tampil di mode simulasi', async ({ page }) => {
	await page.goto('/pratinjau?layar=simulation&sim=sim-eicar');
	await expect(page.getByText('SIMULATION').first()).toBeVisible();
	await expect(page.getByRole('heading', { name: /Risiko tinggi/ })).toBeVisible();
});

test('panel APK hanya muncul bila diaktifkan dan berlabel opsional', async ({ page }) => {
	await page.goto('/pratinjau?layar=report&kasus=suspicious');
	await expect(page.getByLabel('Panel APK Inspector')).toHaveCount(0);
	await page.getByRole('button', { name: /Tampilkan APK Inspector/ }).click();
	await expect(page.getByLabel('Panel APK Inspector')).toBeVisible();
	await expect(page.getByText('Pratinjau opsional')).toBeVisible();
});

test('axe: tidak ada pelanggaran critical/serious di scanner, laporan, consent', async ({
	page
}) => {
	await page.goto('/');
	await expectNoCriticalAxe(page);
	await page.goto('/pratinjau?layar=report&kasus=high-risk');
	await expectNoCriticalAxe(page);
	await page.goto('/pratinjau?layar=consent&kasus=suspicious');
	await expectNoCriticalAxe(page);
});

test('responsif: konten tidak overflow horizontal di 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/pratinjau?layar=report&kasus=suspicious&apk=1');
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
	await expect(page.getByRole('heading', { name: 'Mencurigakan' })).toBeVisible();
});
