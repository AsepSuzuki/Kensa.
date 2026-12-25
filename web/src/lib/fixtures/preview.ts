import type { PreviewScreen } from '$lib/types';

export interface PreviewScreenOption {
	value: PreviewScreen;
	label: string;
}

export const PREVIEW_SCREEN_OPTIONS: PreviewScreenOption[] = [
	{ value: 'scanner', label: 'SCR-01 · Scanner' },
	{ value: 'selected', label: 'SCR-02 · File terpilih' },
	{ value: 'progress', label: 'SCR-04 · Progres analisis' },
	{ value: 'consent', label: 'SCR-03 · Persetujuan privasi' },
	{ value: 'report', label: 'Laporan · SCR-05/06/07/08/14' },
	{ value: 'details', label: 'SCR-09 · Detail file' },
	{ value: 'detection', label: 'SCR-10 · Detail deteksi' },
	{ value: 'error', label: 'SCR-11 · Error & offline' },
	{ value: 'cancelled', label: 'SCR-16 · Dibatalkan' },
	{ value: 'privacy', label: 'SCR-17 · Privasi' },
	{ value: 'simulation', label: 'SCR-18 · Simulasi' },
	{ value: 'partial', label: 'SCR-15 · Laporan parsial' },
	{ value: 'empty', label: 'Keadaan kosong' }
];

export const PREVIEW_SCREEN_VALUES = new Set<string>(
	PREVIEW_SCREEN_OPTIONS.map((option) => option.value)
);

export function isPreviewScreen(value: string | null): value is PreviewScreen {
	return value !== null && PREVIEW_SCREEN_VALUES.has(value);
}
