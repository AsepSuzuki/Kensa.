import AxeBuilder from '@axe-core/playwright';
import { preview } from './qa';
import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, truncateSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HASH_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';

function sha256Text(text: string): string {
	return createHash('sha256').update(text).digest('hex');
}

function sha256Zeros(size: number): string {
	const hash = createHash('sha256');
	const chunk = Buffer.alloc(1024 * 1024);
	let remaining = size;
	while (remaining > 0) {
		const length = Math.min(remaining, chunk.length);
		hash.update(chunk.subarray(0, length));
		remaining -= length;
	}
	return hash.digest('hex');
}

let tempDir = '';

test.beforeAll(() => {
	tempDir = mkdtempSync(join(tmpdir(), 'kensa-e2e-'));
});

test.afterAll(() => {
	if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

function createSizedFile(name: string, size: number): string {
	const filePath = join(tempDir, name);
	writeFileSync(filePath, '');
	truncateSync(filePath, size);
	return filePath;
}

async function expectNoCriticalAxe(page: Page) {
	await expect(page).toHaveTitle(/Kensa/);
	const results = await new AxeBuilder({ page }).analyze();
	const serious = results.violations.filter(
		(v) => v.impact === 'critical' || v.impact === 'serious'
	);
	expect(serious, JSON.stringify(serious.map((v) => v.id))).toEqual([]);
}

async function dropFiles(page: Page, files: { name: string; content: string; type?: string }[]) {
	await expect(page.locator('.dropzone')).toBeVisible();
	await page.evaluate((inputFiles) => {
		const dt = new DataTransfer();
		for (const file of inputFiles) {
			dt.items.add(new File([file.content], file.name, { type: file.type ?? '' }));
		}
		const zone = document.querySelector('.dropzone');
		if (!zone) throw new Error('dropzone tidak ditemukan');
		zone.dispatchEvent(
			new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
		zone.dispatchEvent(
			new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
		zone.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
	}, files);
}

async function assignPickerFiles(
	page: Page,
	files: { name: string; content: string; type?: string }[]
) {
	await expect(page.locator('input[type="file"]')).toBeAttached();
	await page.evaluate((inputFiles) => {
		const dt = new DataTransfer();
		for (const file of inputFiles) {
			dt.items.add(new File([file.content], file.name, { type: file.type ?? '' }));
		}
		const input = document.querySelector<HTMLInputElement>('input[type="file"]');
		if (!input) throw new Error('input file tidak ditemukan');
		input.files = dt.files;
		input.dispatchEvent(new Event('change', { bubbles: true }));
	}, files);
}

test('alur utama QA: pilih contoh APK -> terpilih -> progres -> dibatalkan', async ({ page }) => {
	await page.goto(`${preview}?layar=scanner`);
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await page.getByRole('button', { name: /APK undangan · Mencurigakan/ }).click();
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('undangan-pernikahan.pdf.apk').first()).toBeVisible();
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('progressbar')).toBeVisible();
	await page.getByRole('button', { name: 'Batalkan analisis' }).click();
	await expect(page.getByRole('heading', { name: 'Analisis dibatalkan' })).toBeVisible();
});

test('halaman utama / memakai mode local dan tidak menampilkan data uji', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByRole('group', { name: 'Area pemilihan file' })).toBeVisible();
	await expect(page.getByText('Data uji prototipe')).toHaveCount(0);
	await expect(page.getByRole('button', { name: /APK undangan/ })).toHaveCount(0);
});

test('picker: file asli menampilkan metadata aktual dan tombol analisis aktif', async ({
	page
}) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	await input.setInputFiles({
		name: 'laporan akhir.pdf',
		mimeType: 'application/pdf',
		buffer: Buffer.from('halo')
	});

	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('laporan akhir.pdf').first()).toBeVisible();
	await expect(page.locator('.kv dd').nth(1)).toHaveText('4 byte (4 byte)');
	await expect(page.locator('.kv dd').nth(2)).toHaveText('application/pdf');
	await expect(page.locator('.kv dd').nth(3)).toHaveText('.pdf');
	await expect(page.locator('.kv dd').nth(4)).toContainText('Local (bawaan)');
	const analyze = page.getByRole('button', { name: 'Mulai analisis lokal' });
	await expect(analyze).toBeEnabled();
	await expect(
		page.getByText('SHA-256 akan dihitung secara bertahap di perangkat ini.')
	).toBeVisible();
	await expectNoCriticalAxe(page);
});

test('picker dapat dioperasikan dengan keyboard dan pilihan kosong tidak error', async ({
	page
}) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	await input.setInputFiles([]);
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();

	const chooserPromise = page.waitForEvent('filechooser');
	await page.getByRole('button', { name: 'Pilih file' }).focus();
	await page.keyboard.press('Enter');
	const chooser = await chooserPromise;
	await chooser.setFiles({
		name: 'keyboard.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('abc')
	});
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('keyboard.txt').first()).toBeVisible();
});

test('validasi ukuran: 0 byte ditolak, tepat 100.000.000 diterima, 100.000.001 ditolak', async ({
	page
}) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');

	await input.setInputFiles({
		name: 'kosong.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from([])
	});
	await expect(page.getByRole('alert')).toContainText('File kosong');
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();

	const exactPath = createSizedFile('tepat-100mb.bin', 100_000_000);
	await input.setInputFiles(exactPath);
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.locator('.kv dd').nth(1)).toContainText('100.000.000 byte');
	await page.getByRole('button', { name: 'Ganti file' }).click();

	const overPath = createSizedFile('lebih-100mb.bin', 100_000_001);
	await input.setInputFiles(overPath);
	await expect(page.getByRole('alert')).toContainText('melebihi batas 100 MB');
	await expect(page.getByText('100.000.000 byte')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toHaveCount(0);
});

test('validasi beberapa file ditolak lewat picker maupun drag & drop', async ({ page }) => {
	await page.goto('/');
	await assignPickerFiles(page, [
		{ name: 'a.txt', content: 'a', type: 'text/plain' },
		{ name: 'b.txt', content: 'b', type: 'text/plain' }
	]);
	await expect(page.getByRole('alert')).toContainText('Pilih satu file saja');
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toHaveCount(0);

	await dropFiles(page, [
		{ name: 'c.txt', content: 'c', type: 'text/plain' },
		{ name: 'd.txt', content: 'd', type: 'text/plain' }
	]);
	await expect(page.getByRole('alert')).toContainText('Pilih satu file saja');
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toHaveCount(0);
});

test('drag & drop: indikator aktif lalu file diterima', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('.dropzone')).toBeVisible();
	await page.evaluate(() => {
		const dt = new DataTransfer();
		dt.items.add(new File(['isi seret'], 'seret.txt', { type: 'text/plain' }));
		(window as unknown as { __kensaDropDT?: DataTransfer }).__kensaDropDT = dt;
		const zone = document.querySelector('.dropzone');
		if (!zone) throw new Error('dropzone tidak ditemukan');
		zone.dispatchEvent(
			new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
	});
	await expect(page.locator('.drop-title')).toHaveText('Lepaskan file di sini');
	await expect(page.locator('.dropzone')).toHaveClass(/dragging/);

	await page.evaluate(() => {
		const dt = (window as unknown as { __kensaDropDT?: DataTransfer }).__kensaDropDT;
		const zone = document.querySelector('.dropzone');
		if (!dt || !zone) throw new Error('dropzone tidak ditemukan');
		zone.dispatchEvent(
			new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
		zone.dispatchEvent(
			new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt })
		);
	});

	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('seret.txt').first()).toBeVisible();
	await expect(page.locator('.kv dd').nth(1)).toHaveText('9 byte (9 byte)');
	await expect(page.locator('.kv dd').nth(2)).toHaveText('text/plain');
});

test('memilih ulang file yang sama dan mengganti file lama', async ({ page }) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	const fileA = {
		name: 'file-a.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('file a')
	};

	await input.setInputFiles(fileA);
	await expect(page.getByText('file-a.txt').first()).toBeVisible();
	await page.getByRole('button', { name: 'Ganti file' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(input).toHaveValue('');

	await input.setInputFiles(fileA);
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('file-a.txt').first()).toBeVisible();
	await page.getByRole('button', { name: 'Ganti file' }).click();

	await input.setInputFiles({
		name: 'file-b.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('file b')
	});
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.getByText('file-b.txt').first()).toBeVisible();
	await expect(page.getByText('file-a.txt')).toHaveCount(0);
});

test('nama file panjang, Unicode, tanpa ekstensi, dan markup tampil sebagai teks', async ({
	page
}) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	const names = [
		'<b>contoh</b>.txt',
		'写真.png',
		'dokumen.revisi.final.pdf',
		'laporan akhir semester.pdf',
		'Laporan-Tahun-2026-' + 'X'.repeat(120) + '-Final.docx',
		'README'
	];

	for (const name of names) {
		await input.setInputFiles({ name, mimeType: '', buffer: Buffer.from('isi') });
		await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
		await expect(page.locator('.selected .kv dd').first()).toHaveText(name);
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow, `overflow horizontal untuk ${name}`).toBeLessThanOrEqual(1);
		if (name === '<b>contoh</b>.txt') {
			await expect(page.locator('.selected b')).toHaveCount(0);
		}
		if (name === 'README') {
			await expect(page.locator('.kv dd').nth(3)).toHaveText('Tanpa ekstensi');
		}
		await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
		await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
		await expect(page.locator('.file-name')).toHaveText(name);
		await expect(page.locator('dt:text-is("Ukuran") + dd')).toHaveText('3 byte');
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			320
		);
		await page.getByRole('button', { name: 'Periksa file lain' }).click();
	}

	await dropFiles(page, [{ name: 'sintetis:karakter?.txt', content: 'isi', type: 'text/plain' }]);
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.locator('.selected .kv dd').first()).toHaveText('sintetis:karakter?.txt');
	await page.getByRole('button', { name: 'Ganti file' }).click();

	await dropFiles(page, [{ name: 'tanpa-tipe', content: 'isi', type: '' }]);
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await expect(page.locator('.kv dd').nth(2)).toHaveText('Tidak dideklarasikan browser');
	await expect(page.locator('.kv dd').nth(3)).toHaveText('Tanpa ekstensi');
});

test('nama file yang sama dengan fixture tetap Local dengan hash aktual tanpa laporan palsu', async ({
	page
}) => {
	await page.goto('/');
	const input = page.locator('input[type="file"]');
	const content = 'isi teks aman, bukan file fixture';
	const expectedHash = sha256Text(content);

	for (const name of ['undangan-pernikahan.pdf.apk', 'invoice-pembayaran.scr']) {
		await input.setInputFiles({
			name,
			mimeType: 'application/octet-stream',
			buffer: Buffer.from(content)
		});
		await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
		await expect(page.locator('.selected .kv dd').first()).toHaveText(name);
		await expect(page.locator('.kv dd').nth(4)).toContainText('Local (bawaan)');
		await expect(page.getByRole('button', { name: 'Mulai analisis lokal' })).toBeEnabled();
		await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
		await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
		await expect(page.getByText(expectedHash)).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Mencurigakan' })).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'Risiko tinggi' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Periksa file lain' }).click();
		await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	}
});

test('privasi: pemilihan file tidak mengirim request atau menyimpan metadata', async ({ page }) => {
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'pemanasan.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('pemanasan aset')
	});
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: 'Ganti file' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();

	const marker = 'penanda-rahasia-9f3c';
	const requests: string[] = [];
	const consoleMessages: string[] = [];
	page.on('request', (request) => {
		requests.push(`${request.method()} ${request.url()} ${request.postData() ?? ''}`);
	});
	page.on('console', (message) => consoleMessages.push(message.text()));

	const input = page.locator('input[type="file"]');
	await input.setInputFiles({
		name: `${marker}.txt`,
		mimeType: 'text/plain',
		buffer: Buffer.from(`token-${marker}`)
	});
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await page.getByRole('button', { name: 'Ganti file' }).click();

	await dropFiles(page, [
		{ name: `drop-${marker}.txt`, content: `isi-${marker}`, type: 'text/plain' }
	]);
	await expect(page.getByRole('heading', { name: 'File siap diperiksa' })).toBeVisible();
	await page.getByRole('button', { name: 'Ganti file' }).click();

	await input.setInputFiles({
		name: `kosong-${marker}.txt`,
		mimeType: 'text/plain',
		buffer: Buffer.from([])
	});
	await expect(page.getByRole('alert')).toContainText('File kosong');
	await page.waitForTimeout(300);

	expect(requests).toEqual([]);
	expect(consoleMessages.filter((message) => message.includes(marker))).toEqual([]);
	expect(page.url()).not.toContain(marker);

	const storage = await page.evaluate(async () => {
		const idb = indexedDB as IDBFactory & {
			databases?: () => Promise<{ name?: string }[]>;
		};
		const databases = idb.databases ? await idb.databases() : [];
		return {
			local: Object.keys(localStorage),
			session: Object.keys(sessionStorage),
			indexedDB: databases.map((database) => database.name ?? '')
		};
	});
	expect(storage).toEqual({ local: [], session: [], indexedDB: [] });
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
		await page.goto(`${preview}?layar=${layar}&kasus=high-risk`);
		await expect(page.locator('#konten')).not.toBeEmpty();
	}

	await page.goto(`${preview}?layar=consent&kasus=suspicious`);
	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByText('hanya SHA-256')).toBeVisible();
	const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
	expect(focusedText.length).toBeGreaterThan(0);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
});

test('label SIMULATION tampil di mode simulasi', async ({ page }) => {
	await page.goto(`${preview}?layar=simulation&sim=sim-eicar`);
	await expect(page.getByText('SIMULATION').first()).toBeVisible();
	await expect(page.getByRole('heading', { name: /Risiko tinggi/ })).toBeVisible();
});

test('panel APK hanya muncul bila diaktifkan dan berlabel opsional', async ({ page }) => {
	await page.goto(`${preview}?layar=report&kasus=suspicious`);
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
	await page.goto(`${preview}?layar=report&kasus=high-risk`);
	await expectNoCriticalAxe(page);
	await page.goto(`${preview}?layar=consent&kasus=suspicious`);
	await expectNoCriticalAxe(page);
});

test('responsif: konten tidak overflow horizontal di 320px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto(`${preview}?layar=report&kasus=suspicious&apk=1`);
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth
	);
	expect(overflow).toBeLessThanOrEqual(1);
	await expect(page.getByRole('heading', { name: 'Mencurigakan' })).toBeVisible();
});

test('analisis lokal: hash SHA-256 aktual, batasan jelas, salin tepat, dan hapus hasil', async ({
	page,
	context
}) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'abc.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('abc')
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();

	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);
	await expect(page.getByText(/Pemeriksaan reputasi online nyata\s+belum tersedia/)).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Belum diketahui' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Mencurigakan' })).toHaveCount(0);
	await expect(page.getByRole('heading', { name: 'Risiko tinggi' })).toHaveCount(0);
	await expectNoCriticalAxe(page);

	await page.getByRole('button', { name: 'Salin SHA-256 file' }).click();
	await expect(page.getByText('Tersalin ke papan klip.')).toBeVisible();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(HASH_ABC);

	await page.getByRole('button', { name: 'Hapus hasil' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await expect(page.getByText(HASH_ABC)).toHaveCount(0);
});

test('fallback salin manual tetap tersedia saat Clipboard API ditolak (TC-043)', async ({
	page
}) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'clipboard', {
			configurable: true,
			value: {
				writeText: () => Promise.reject(new DOMException('ditolak', 'NotAllowedError'))
			}
		});
	});
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'abc.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('abc')
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();

	await page.getByRole('button', { name: 'Salin SHA-256 file' }).click();
	const manual = page.getByLabel('SHA-256 file untuk disalin manual');
	await expect(manual).toBeVisible();
	await expect(manual).toHaveValue(HASH_ABC);
	await expect(page.getByText('Penyalinan otomatis gagal.')).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(HASH_ABC);
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
});

test('hash 10 MB dan 100 MB cocok dengan referensi independen', async ({ page }) => {
	test.setTimeout(120_000);
	for (const size of [10_000_000, 100_000_000]) {
		const path = createSizedFile(`ukuran-${size}.bin`, size);
		await page.goto('/');
		await page.locator('input[type="file"]').setInputFiles(path);
		await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
		await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible({
			timeout: 45_000
		});
		await expect(page.locator('.hash-field code')).toHaveText(sha256Zeros(size));
	}
});

test('membatalkan hashing di tengah jalan menghentikan proses tanpa hasil sebagian', async ({
	page
}) => {
	test.setTimeout(60_000);
	const path = createSizedFile('batal-100mb.bin', 100_000_000);
	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles(path);
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', /^[1-9]\d?$/);
	await page.getByRole('button', { name: 'Batalkan analisis' }).click();
	await expect(page.getByRole('heading', { name: 'Analisis dibatalkan' })).toBeVisible();
	await page.getByRole('button', { name: 'Kembali ke Scanner', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
});

test('privasi: analisis lokal tidak mengirim file, metadata, atau hash', async ({ page }) => {
	const marker = 'penanda-analisis-7b2e';
	const content = `token-${marker}`;
	const expectedHash = sha256Text(content);

	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'pemanasan.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('pemanasan aset')
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await page.getByRole('button', { name: 'Periksa file lain' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();
	await page.evaluate(() => document.fonts.ready);
	await page.waitForLoadState('networkidle');

	const requests: Array<{
		method: string;
		url: string;
		postData: string | null;
		headers: Record<string, string>;
	}> = [];
	const consoleMessages: string[] = [];
	page.on('request', (request) => {
		requests.push({
			method: request.method(),
			url: request.url(),
			postData: request.postData(),
			headers: request.headers()
		});
	});
	page.on('console', (message) => consoleMessages.push(message.text()));

	const input = page.locator('input[type="file"]');
	await input.setInputFiles({
		name: `${marker}.txt`,
		mimeType: 'text/plain',
		buffer: Buffer.from(content)
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible();
	await expect(page.locator('.hash-field code')).toHaveText(expectedHash);

	for (const request of requests) {
		expect(request.method).toBe('GET');
		expect(request.postData).toBeNull();
		expect(request.url).not.toContain(marker);
		expect(request.url).not.toContain(expectedHash);
		expect(new URL(request.url).origin).toBe(new URL(page.url()).origin);
		expect(JSON.stringify(request.headers)).not.toContain(marker);
		expect(JSON.stringify(request.headers)).not.toContain(expectedHash);
	}
	expect(consoleMessages.join('\n')).not.toContain(marker);
	expect(consoleMessages.join('\n')).not.toContain(expectedHash);
	expect(page.url()).not.toContain(marker);
	const storage = await page.evaluate(async () => {
		const idb = indexedDB as IDBFactory & {
			databases?: () => Promise<{ name?: string }[]>;
		};
		const databases = idb.databases ? await idb.databases() : [];
		return {
			local: Object.keys(localStorage),
			session: Object.keys(sessionStorage),
			indexedDB: databases.map((database) => database.name ?? ''),
			cacheStorage: await caches.keys()
		};
	});
	expect(storage).toEqual({ local: [], session: [], indexedDB: [], cacheStorage: [] });
});

test('offline setelah aset termuat: analisis lokal tetap selesai', async ({ page, context }) => {
	const warmupHash = sha256Text('pemanasan aset');
	const marker = 'offline-lokal-4d9a';
	const expectedHash = sha256Text(marker);

	await page.goto('/');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'pemanasan.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('pemanasan aset')
	});
	await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
	await expect(page.locator('.hash-field code')).toHaveText(warmupHash);
	await page.getByRole('button', { name: 'Periksa file lain' }).click();
	await expect(page.getByRole('heading', { name: 'Periksa file sebelum dibuka' })).toBeVisible();

	await context.setOffline(true);
	try {
		await page.locator('input[type="file"]').setInputFiles({
			name: 'offline.txt',
			mimeType: 'text/plain',
			buffer: Buffer.from(marker)
		});
		await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
		await expect(page.getByRole('heading', { name: 'Laporan keamanan' })).toBeVisible({
			timeout: 15_000
		});
		await expect(page.locator('.hash-field code')).toHaveText(expectedHash);
	} finally {
		await context.setOffline(false);
	}
});
