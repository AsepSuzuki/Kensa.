// Hanya untuk korpus sintetis keluaran docs/phase-04/generate.py.
// Jalankan di localhost dengan build produksi. Jangan gunakan file pribadi.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strict as assert } from 'node:assert';

const dir = resolve(process.argv[2]);
const [head, ...rows] = readFileSync(resolve(dir, 'reference.csv'), 'utf8').trim().split('\n');
assert.equal(rows.length, 120);
const results = [
	head + ',actualFormat,actualStatus,actualComparison,actualDouble,actualFinding,hashMatch,pass'
];
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH });
try {
	const page = await browser.newPage();
	await page.addInitScript(() => {
		window.Worker = class extends Worker {
			constructor(...args) {
				super(...args);
				this.addEventListener('message', ({ data }) => {
					if (data.type === 'complete') window.lastAnalysis = data;
				});
			}
		};
	});
	await page.goto('http://127.0.0.1:4173/');
	await page.evaluate(async () => {
		await document.fonts.load('400 14px "JetBrains Mono"');
	});
	await page.context().setOffline(true);
	let correct = 0,
		valid = 0,
		passed = 0;
	for (const row of rows) {
		const [name, , , digest, eligible, ...expected] = row.split(',');
		assert.match(name, /^[\w-]+(?:\.[\w-]+)+$/);
		await page.locator('input[type=file]').setInputFiles(resolve(dir, name));
		await page.getByRole('button', { name: 'Mulai analisis lokal' }).click();
		const hash = await page.locator('.hash-field code').innerText({ timeout: 32000 });
		const { identification: id, extensionAnalysis: ext } = await page.evaluate(
			() => window.lastAnalysis
		);
		const actual = [
			id.format,
			id.status,
			ext.comparison,
			Number(ext.misleadingDoubleExtension),
			ext.finding
		];
		const pass = actual.join(',') === expected.join(',') && digest === hash;
		if (eligible === '1') {
			valid++;
			if (id.format === expected[0]) correct++;
		}
		if (pass) passed++;
		else console.error('Periksa', name);
		results.push([row, ...actual, digest === hash, pass].join(','));
		if (name === 'foto.jpg') {
			for (const width of [1280, 320]) {
				await page.setViewportSize({ width, height: 850 });
				await page.screenshot({
					path: resolve(dir, `detail-${width}.png`),
					fullPage: true,
					animations: 'disabled'
				});
			}
		}
		await page.getByRole('button', { name: 'Hapus hasil' }).click();
	}
	writeFileSync(resolve(dir, 'results.csv'), results.join('\n') + '\n');
	console.log({ correct, valid, passed, total: rows.length });
	assert.equal(passed, rows.length);
} finally {
	await browser.close();
}
