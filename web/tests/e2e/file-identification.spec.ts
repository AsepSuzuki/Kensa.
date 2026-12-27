import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { archive } from '../fixtures/identification';

const apk = archive(['AndroidManifest.xml', 'classes.dex', 'META-INF/MANIFEST.MF']);
const start = (page: Page) => page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
async function inspect(page: Page, name: string, buffer: Buffer) {
	await page.locator('input[type=file]').setInputFiles({ name, buffer, mimeType: 'image/jpeg' });
	await expect(page.getByText('Format terdeteksi')).toHaveCount(0);
	await start(page);
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update(buffer).digest('hex')
	);
}

test('TC-001/002/003/017/027/045: nama, MIME dan ekstensi ganda pada layar 320 px', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 720 });
	await page.goto('/');
	const jpeg = Buffer.from(
		await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			return canvas.toDataURL('image/jpeg').split(',')[1];
		}),
		'base64'
	);
	for (const [name, bytes, format, comparison] of [
		['foto.JPEG', jpeg, 'JPEG', 'Sesuai'],
		['foto.png', jpeg, 'JPEG', 'Tidak sesuai'],
		['README', jpeg, 'JPEG', 'Tanpa ekstensi'],
		['undangan.pdf.apk', apk, 'Android Package (APK)', 'Sesuai'],
		['undangan.jpg', apk, 'Android Package (APK)', 'Tidak sesuai']
	] as const) {
		await inspect(page, name, bytes);
		await expect(page.getByText(format, { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Detail file' }).click();
		await expect(page.getByText(comparison, { exact: true }).last()).toBeVisible();
		await expect(page.getByText('Ekstensi ganda menyesatkan.')).toHaveCount(
			name.endsWith('.apk') ? 1 : 0
		);
		if (name === 'foto.png') await expect(page.getByText('Informasi tambahan:')).toBeVisible();
		if (name === 'undangan.jpg') {
			await expect(page.getByText('Ketidaksesuaian mencurigakan:')).toBeVisible();
			const { violations } = await new AxeBuilder({ page }).analyze();
			expect(violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')).toEqual(
				[]
			);
		}
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			320
		);
		await page.getByRole('button', { name: 'Hapus hasil' }).click();
	}
});

test('TC-015/022/031/038: Office, arsip terbatas, ambigu dan APK konfigurasi', async ({ page }) => {
	await page.goto('/');
	for (const [name, bytes, expected] of [
		['a.docx', archive(['[Content_Types].xml', 'word/document.xml']), 'Microsoft Word (DOCX)'],
		['a.xlsx', archive(['[Content_Types].xml', 'xl/workbook.xml']), 'Microsoft Excel (XLSX)'],
		[
			'a.pptx',
			archive(['[Content_Types].xml', 'ppt/presentation.xml']),
			'Microsoft PowerPoint (PPTX)'
		],
		['a.zip', apk.subarray(0, 40), 'Tidak dikenal (Unknown)'],
		['b.zip', archive(['[Content_Types].xml', 'xl/a', 'ppt/b']), 'Ambigu'],
		['c.apk', archive(['AndroidManifest.xml', 'res/a']), 'Kemungkinan']
	] as const) {
		await inspect(page, name, bytes);
		await expect(page.getByText(expected, { exact: true })).toBeVisible();
		await expect(page.getByText('Tidak sesuai', { exact: true })).toHaveCount(0);
		await page.getByRole('button', { name: 'Periksa file lain' }).click();
	}
});

test('TC-009/016/040: ZIP biasa diseret saat offline, nama entri tetap privat', async ({
	page,
	context
}) => {
	await page.goto('/');
	// Font lokal untuk nama dan hash baru dipakai pada layar pilihan/detail.
	await page.evaluate(async () => {
		await document.fonts.load('400 14px "JetBrains Mono"');
	});
	await page.waitForLoadState('networkidle');
	const requests: string[] = [],
		logs: string[] = [];
	page.on('request', (request) => {
		if (/^https?:/.test(request.url())) requests.push(request.url());
	});
	page.on('console', (message) => logs.push(message.text()));
	await context.setOffline(true);
	const secret = 'entri-pribadi-021';
	const bytes = archive([secret]);
	await page.evaluate(
		(data) => {
			const dt = new DataTransfer();
			dt.items.add(new File([new Uint8Array(data)], 'arsip.jpg'));
			document
				.querySelector('.dropzone')
				?.dispatchEvent(new DragEvent('drop', { dataTransfer: dt }));
		},
		[...bytes]
	);
	await start(page);
	await expect(page.getByText('ZIP Archive', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Detail file' }).click();
	await expect(page.getByText('Tidak dapat dibandingkan', { exact: true })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(
		createHash('sha256').update(bytes).digest('hex')
	);
	expect(requests).toEqual([]);
	expect(logs.join('')).not.toContain(secret);
	await expect(page.getByText(secret)).toHaveCount(0);
});

test('TC-011/028: batalkan saat memeriksa direktori ZIP, lalu pilih file lain', async ({
	page
}) => {
	await page.goto('/');
	await page.locator('input[type=file]').setInputFiles({
		name: 'banyak.zip',
		mimeType: 'application/zip',
		buffer: archive(
			Array.from({ length: 10000 }, (_, i) => `file${i}`),
			8388608
		)
	});
	// Bereaksi pada perubahan DOM di browser agar klik tidak menunggu perjalanan ke runner.
	await page.evaluate(() => {
		const observer = new MutationObserver(() => {
			if (
				document.querySelector('.progress-label')?.textContent?.trim() !== 'Memeriksa struktur ZIP'
			)
				return;
			observer.disconnect();
			document.querySelector<HTMLButtonElement>('.progress-screen .btnrow button')?.click();
		});
		observer.observe(document.body, { childList: true, subtree: true, characterData: true });
	});
	await start(page);
	await expect(page.getByRole('heading', { name: 'Analisis dibatalkan' })).toBeVisible();
	await page.getByRole('button', { name: 'Kembali ke Scanner', exact: true }).click();
	await inspect(page, 'baru.pdf', Buffer.from('%PDF-1.7'));
	await expect(page.getByText('PDF', { exact: true })).toBeVisible();
	await expect(page.getByText('banyak.zip')).toHaveCount(0);
});
