import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { preview } from './qa';

const widths = [320, 390, 640, 641, 768, 1024, 1440, 1920];
const screens = [
	['SCR-01', 'scanner', 'Periksa file sebelum dibuka'],
	['SCR-02', 'selected', 'File siap diperiksa'],
	['SCR-03', 'consent', 'Periksa reputasi file ini secara online?'],
	['SCR-04', 'progress', /Menganalisis/],
	['SCR-05', 'report&kasus=no-detection', 'Tidak terdeteksi'],
	['SCR-06', 'report&kasus=suspicious', 'Mencurigakan'],
	['SCR-07', 'report&kasus=high-risk', 'Risiko tinggi'],
	['SCR-08', 'report&kasus=unknown', 'Tidak dikenal'],
	['SCR-09', 'details', 'Detail file'],
	['SCR-10', 'detection&kasus=high-risk', 'Detail deteksi'],
	['SCR-11', 'error', /Koneksi terputus/],
	['SCR-14', 'report&kasus=informational', 'Informasi tambahan'],
	['SCR-15', 'partial&kasus=partial', 'Laporan parsial'],
	['SCR-16', 'cancelled', 'Analisis dibatalkan'],
	['SCR-17', 'privacy', /Privasi/],
	['SCR-18', 'simulation&sim=sim-eicar', /Risiko tinggi.*SIMULATION/]
] as const;

for (const [id, route, heading] of screens) {
	test(`${id}: reflow, gerak terbatas dan aturan axe yang berlaku`, async ({ page }) => {
		await page.setViewportSize({ width: widths[0], height: 800 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.goto(`${preview}?layar=${route}`);
		const screen = id === 'SCR-03' ? page.getByRole('dialog') : page.locator('#konten');
		await expect(screen.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible();
		if (id === 'SCR-04') {
			await expect(screen.getByRole('progressbar')).toHaveAccessibleName('Kemajuan analisis');
			await expect(screen.locator('.spinner')).toHaveCSS('animation-name', 'none');
		}

		for (const width of widths) {
			await page.setViewportSize({ width, height: 800 });
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
				`${id} pada ${width}px`
			).toBeLessThanOrEqual(width);
			if (id === 'SCR-03') {
				expect(await screen.evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBe(0);
			}
			if (width <= 640) {
				const buttons =
					id === 'SCR-03'
						? screen.locator('button:visible')
						: page.locator(':is(#konten, .appbar, .mobile-nav-row) button:visible');
				const smallButtons = await buttons.evaluateAll((buttons) =>
					buttons
						.filter((button) => !button.closest('.preview-bar'))
						.filter((button) => {
							const { width, height } = button.getBoundingClientRect();
							return width < 44 || height < 44;
						})
						.map((button) => button.getAttribute('aria-label') ?? button.textContent?.trim())
				);
				expect(smallButtons, `${id} pada ${width}px`).toEqual([]);
			}
			if (width === 320 || width === 1440) {
				const result = await new AxeBuilder({ page })
					.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
					.analyze();
				expect(
					result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) })),
					`${id} pada ${width}px`
				).toEqual([]);
			}
		}
	});
}
