import type { Coverage, Scenario, SelectedFile } from '$lib/types';

const COVERAGE_LABEL: Record<Coverage, string> = {
	local_only: 'lokal',
	local_and_reputation: 'lokal + reputasi',
	partial: 'partial'
};

export const MAX_FILE_SIZE_BYTES = 100_000_000; // 100 MB sesuai PRD/MVP

export interface FileLike {
	name: string;
	size: number;
	type?: string;
}

export type FileValidation =
	| { ok: true; file: SelectedFile }
	| {
			ok: false;
			code: 'empty_selection' | 'multiple' | 'empty_file' | 'too_large';
			message: string;
	  };

const numberFormat = new Intl.NumberFormat('id-ID');

export function formatBytes(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes < 0) return '0 byte';
	if (bytes < 1024) return `${numberFormat.format(bytes)} byte`;

	const units = ['KB', 'MB', 'GB'];
	let value = bytes / 1024;
	let unitIndex = 0;

	while (value >= 1024 && unitIndex < units.length - 1) {
		value /= 1024;
		unitIndex += 1;
	}

	const rounded = numberFormat.format(Number(value.toFixed(1)));
	return `${rounded} ${units[unitIndex]}`;
}

export function formatBytesExact(bytes: number): string {
	return `${numberFormat.format(bytes)} byte`;
}

export function validateFileSelection(files: FileLike[]): FileValidation {
	if (files.length === 0) {
		return {
			ok: false,
			code: 'empty_selection',
			message: 'Belum ada file yang dipilih. Pilih satu file untuk diperiksa.'
		};
	}

	if (files.length > 1) {
		return {
			ok: false,
			code: 'multiple',
			message: 'Pilih satu file saja. Kensa memeriksa satu file per pemeriksaan.'
		};
	}

	const file = files[0];

	if (file.size === 0) {
		return {
			ok: false,
			code: 'empty_file',
			message: 'File kosong (0 byte) tidak dapat diperiksa. Pilih file lain.'
		};
	}

	if (file.size > MAX_FILE_SIZE_BYTES) {
		return {
			ok: false,
			code: 'too_large',
			message: `Ukuran file melebihi batas 100 MB (${numberFormat.format(MAX_FILE_SIZE_BYTES)} byte). File tidak diproses sebagian.`
		};
	}

	return {
		ok: true,
		file: {
			name: file.name,
			sizeBytes: file.size,
			declaredType: file.type || 'Tidak dideklarasikan browser'
		}
	};
}

export function scenarioFileSummary(scenario: Scenario): string {
	const size = formatBytes(scenario.file.sizeBytes);
	if (scenario.simulation) {
		return `${size} · ${scenario.file.formatShort} · sumber: SIMULATION`;
	}
	return `${size} · ${scenario.file.formatShort} · cakupan: ${COVERAGE_LABEL[scenario.coverage]}`;
}

export function coverageDescription(scenario: Scenario): string {
	if (scenario.simulation) return 'Simulasi (fixture lokal berlabel SIMULATION)';

	switch (scenario.coverage) {
		case 'local_only':
			return 'Lokal saja (reputasi belum diperiksa)';
		case 'local_and_reputation':
			return 'Lokal + reputasi';
		case 'partial':
			return 'Parsial (sebagian pemeriksaan belum selesai)';
	}
}

export function formatShortHash(hash: string): string {
	if (hash.length <= 16) return hash;
	return `${hash.slice(0, 8)}…${hash.slice(-8)}`;
}
