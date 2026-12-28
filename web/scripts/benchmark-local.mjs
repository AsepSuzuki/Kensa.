import { chromium, firefox } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baseURL = process.env.KENSA_BENCHMARK_URL ?? 'http://localhost:4173';
const engine = process.env.KENSA_BENCHMARK_ENGINE ?? 'chromium';
const executablePath = process.env.KENSA_BENCHMARK_EXECUTABLE;
const engines = { chromium, firefox };
if (!Object.hasOwn(engines, engine)) throw new Error(`Browser tidak didukung: ${engine}`);

const browser = await engines[engine].launch({ executablePath });
let temp;
try {
	temp = await mkdtemp(join(tmpdir(), 'kensa-benchmark-'));
	const makeSample = async (size) => {
		const file = join(temp, `${size}.bin`);
		await writeFile(file, '');
		await truncate(file, size);
		const hash = createHash('sha256');
		const bytes = Buffer.alloc(1_000_000);
		for (let offset = 0; offset < size; offset += bytes.length) hash.update(bytes);
		return { file, hash: hash.digest('hex') };
	};

	const samples = await Promise.all([10_000_000, 100_000_000].map(makeSample));
	const rows = [];
	for (let run = 0; run < 3; run++) {
		const context = await browser.newContext({ baseURL });
		try {
			const page = await context.newPage();
			await page.addInitScript(() => {
				const observe = new MutationObserver(() => {
					if (!performance.getEntriesByName('scanner-ready').length) {
						if (document.querySelector('input[type=file]')) performance.mark('scanner-ready');
					}
					if (
						performance.getEntriesByName('analysis-start').length &&
						document.querySelector('.hash-field code')?.textContent?.length === 64
					) {
						performance.measure('analysis-done', 'analysis-start');
						performance.clearMarks('analysis-start');
					}
				});
				observe.observe(document, { childList: true, subtree: true });
			});

			for (const cache of ['cold', 'warm']) {
				await page.goto('/');
				await page.getByRole('button', { name: 'Pilih file' }).waitFor();
				const ms = await page.evaluate(
					() => performance.getEntriesByName('scanner-ready')[0].startTime
				);
				rows.push({ nfr: 'NFR-01', cache, run: run + 1, ms: Math.round(ms) });
			}

			for (const [index, sample] of samples.entries()) {
				await page.locator('input[type=file]').setInputFiles(sample.file);
				const start = page.getByRole('button', { name: 'Mulai analisis lokal' });
				await start.evaluate((button) => {
					button.addEventListener('click', () => performance.mark('analysis-start'), {
						once: true,
						capture: true
					});
				});
				await start.click();
				const hash = page.locator('.hash-field code');
				await hash.waitFor({ timeout: 32_000 });
				if ((await hash.textContent()) !== sample.hash) throw new Error('SHA-256 tidak cocok');
				const ms = await page.evaluate(
					() => performance.getEntriesByName('analysis-done').at(-1).duration
				);
				rows.push({ nfr: `NFR-0${index + 2}`, cache: 'warm', run: run + 1, ms: Math.round(ms) });
				await page.getByRole('button', { name: 'Hapus hasil' }).click();
			}
		} finally {
			await context.close();
		}
	}
	console.log(JSON.stringify({ engine, version: browser.version(), baseURL, rows }, null, 2));
} finally {
	await browser.close();
	if (temp) await rm(temp, { recursive: true, force: true });
}
