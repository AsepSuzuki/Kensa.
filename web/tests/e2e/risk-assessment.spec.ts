import AxeBuilder from '@axe-core/playwright';
import { preview } from './qa';
import { expect, test, type Page } from '@playwright/test';
import { archive } from '../fixtures/identification';

async function analyze(page: Page, name: string, buffer: Buffer) {
	await page.locator('input[type="file"]').setInputFiles({
		name,
		mimeType: 'application/octet-stream',
		buffer
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
}

test('penilaian lokal memakai isi dan nama file aktif pada 320 px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.goto('/');
	const apk = archive(['AndroidManifest.xml', 'classes.dex']);
	await analyze(page, 'undangan.jpg', apk);
	const assessment = page.getByRole('region', { name: 'Penilaian risiko' });
	await expect(assessment.getByRole('heading', { name: 'Mencurigakan' })).toBeVisible();
	await expect(assessment.getByText('Hanya lokal')).toBeVisible();
	await expect(assessment.getByText('Jangan instal aplikasi ini.', { exact: false })).toBeVisible();
	await expect(assessment.getByText(/memakai ekstensi \.jpg/)).toBeVisible();
	const hash = await page.locator('.hash-field code').textContent();
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations.filter(({ impact }) => impact === 'critical' || impact === 'serious')).toEqual(
		[]
	);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

	await page.getByRole('button', { name: 'Hapus hasil' }).press('Enter');
	await expect(assessment).toHaveCount(0);
	await expect(page.locator('#konten')).toBeFocused();
	await analyze(page, 'undangan.apk', apk);
	await expect(page.locator('.hash-field code')).toHaveText(hash ?? '');
	await expect(assessment.getByRole('heading', { name: 'Belum diketahui' })).toBeVisible();
	await expect(assessment.getByText(/Jangan instal/)).toHaveCount(0);
});

test('TC-045: JPEG yang bernama PNG mendapat Informasi tambahan', async ({ page }) => {
	await page.goto('/');
	const jpeg = Buffer.from(
		await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			return canvas.toDataURL('image/jpeg').split(',')[1];
		}),
		'base64'
	);
	await analyze(page, 'foto.png', jpeg);
	const assessment = page.getByRole('region', { name: 'Penilaian risiko' });
	await expect(assessment.getByRole('heading', { name: 'Informasi tambahan' })).toBeVisible();
	await expect(assessment.getByRole('heading', { name: 'Mencurigakan' })).toHaveCount(0);
});

test('TC-014/023/041/042: ringkasan QA dihitung dari fakta sintetis, tanpa request lookup', async ({
	page,
	context
}) => {
	const requests: string[] = [];
	context.on('request', (request) =>
		requests.push(`${request.method()} ${request.url()} ${request.postData() ?? ''}`)
	);
	await page.goto(`${preview}?layar=simulation&sim=sim-eicar`);
	const assessment = page.getByRole('region', { name: 'Penilaian risiko' });
	await expect(
		assessment.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })
	).toBeVisible();
	await expect(assessment.locator('dt:has-text("Berbahaya (malicious)") + dd')).toHaveText('5');
	await expect(assessment.locator('dt:has-text("Mencurigakan (suspicious)") + dd')).toHaveText('0');

	await page.getByRole('button', { name: 'PDF dengan laporan lama' }).click();
	await expect(
		assessment.getByRole('heading', { name: /Belum diketahui.*SIMULATION/ })
	).toBeVisible();
	await expect(assessment.locator('time')).toHaveAttribute('datetime', '2026-10-01T00:00:00Z');
	await expect(assessment.getByText(/Usia laporan melebihi 30 hari/)).toBeVisible();

	await page.getByRole('button', { name: 'PDF dengan deteksi pada laporan lama' }).click();
	await expect(
		assessment.getByRole('heading', { name: /Risiko tinggi.*SIMULATION/ })
	).toBeVisible();
	await expect(assessment.locator('dt:has-text("Berbahaya (malicious)") + dd')).toHaveText('5');
	await expect(assessment.locator('dt:has-text("Mencurigakan (suspicious)") + dd')).toHaveText('0');
	await expect(assessment.locator('time')).toHaveAttribute('datetime', '2026-10-01T00:00:00Z');
	await expect(assessment.getByText(/Usia laporan melebihi 30 hari/)).toBeVisible();
	await expect(assessment.getByText(/Periksa ulang di lain waktu/)).toBeVisible();
	await expect(assessment.getByText(/Pastikan sumber file dapat dipercaya/)).toBeVisible();

	await page.getByRole('button', { name: /Hash asing/ }).click();
	await expect(
		assessment.getByRole('heading', { name: /Belum diketahui.*SIMULATION/ })
	).toBeVisible();
	await expect(assessment.getByText(/Hash file ini tidak ditemukan/)).toBeVisible();
	await expect(assessment.getByText('Vendor yang memberi hasil')).toHaveCount(0);
	await expect(assessment.getByRole('heading', { name: 'Statistik reputasi' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(
		assessment.getByRole('heading', { name: /Belum diketahui.*SIMULATION/ })
	).toBeVisible();
	await page.getByRole('button', { name: 'Kembali ke laporan' }).click();
	await expect(page.getByRole('group', { name: 'Pilih skenario simulasi' })).toBeVisible();
	await expect(page.getByRole('dialog')).toHaveCount(0);
	expect(requests.every((request) => request.startsWith('GET '))).toBe(true);
	expect(requests.join('\n')).not.toMatch(/\/api\/|[a-f0-9]{64}/i);
});
