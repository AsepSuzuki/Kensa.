import { describe, expect, it } from 'vitest';
import {
	MAX_FILE_SIZE_BYTES,
	formatBytes,
	formatBytesExact,
	validateFileSelection,
	scenarioFileSummary,
	coverageDescription
} from '$lib/utils/format';
import { getScenario } from '$lib/fixtures/scenarios';
import { isPreviewScreen } from '$lib/fixtures/preview';

describe('formatBytes', () => {
	it('formats small sizes', () => {
		expect(formatBytes(0)).toBe('0 byte');
		expect(formatBytes(68)).toBe('68 byte');
		expect(formatBytes(1023)).toBe('1.023 byte');
	});

	it('formats KB/MB with id-ID commas', () => {
		expect(formatBytes(1536)).toBe('1,5 KB');
		expect(formatBytes(14_891_520)).toBe('14,2 MB');
		expect(formatBytesExact(14_891_520)).toBe('14.891.520 byte');
	});
});

describe('validateFileSelection', () => {
	it('rejects empty selection', () => {
		const result = validateFileSelection([]);
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.code).toBe('empty_selection');
	});

	it('rejects multiple files even when each file is valid', () => {
		const result = validateFileSelection([
			{ name: 'a.txt', size: 10 },
			{ name: 'b.txt', size: 20 }
		]);
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.code).toBe('multiple');
			expect(result.message).toContain('satu file');
		}
	});

	it('rejects 0-byte file', () => {
		const result = validateFileSelection([{ name: 'a.txt', size: 0 }]);
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.code).toBe('empty_file');
			expect(result.message).toContain('0 byte');
		}
	});

	it('accepts valid boundary sizes in bytes', () => {
		expect(MAX_FILE_SIZE_BYTES).toBe(100_000_000);
		for (const size of [1, 99_999_999, 100_000_000]) {
			expect(validateFileSelection([{ name: 'a.bin', size }]).ok).toBe(true);
		}
	});

	it('accepts file exactly at 100 MB and rejects above', () => {
		expect(validateFileSelection([{ name: 'a.bin', size: 100_000_000 }]).ok).toBe(true);
		const over = validateFileSelection([{ name: 'a.bin', size: 100_000_001 }]);
		expect(over.ok).toBe(false);
		if (!over.ok) {
			expect(over.code).toBe('too_large');
			expect(over.message).toContain('100 MB');
		}
	});

	it('keeps declared type or fallback', () => {
		const withType = validateFileSelection([{ name: 'a.pdf', size: 12, type: 'application/pdf' }]);
		expect(withType.ok && withType.file.declaredType).toBe('application/pdf');
		const without = validateFileSelection([{ name: 'a.pdf', size: 12 }]);
		expect(without.ok && without.file.declaredType).toBe('Tidak dideklarasikan browser');
		const emptyType = validateFileSelection([{ name: 'a.pdf', size: 12, type: '' }]);
		expect(emptyType.ok && emptyType.file.declaredType).toBe('Tidak dideklarasikan browser');
	});

	it('returns metadata matching input without restricting name or format', () => {
		const cases = [
			{ name: 'README', size: 5, type: '' },
			{ name: '写真.png', size: 12, type: 'image/png' },
			{ name: 'laporan akhir semester.pdf', size: 2048, type: 'application/pdf' },
			{ name: 'file.tidak-dikenal', size: 7, type: 'application/x-tidak-dikenal' }
		];

		for (const input of cases) {
			const result = validateFileSelection([input]);
			expect(result.ok).toBe(true);
			if (result.ok) {
				expect(result.file).toEqual({
					name: input.name,
					sizeBytes: input.size,
					declaredType: input.type || 'Tidak dideklarasikan browser'
				});
			}
		}
	});
});

describe('scenario helpers', () => {
	it('labels simulation in summary', () => {
		expect(scenarioFileSummary(getScenario('sim-eicar'))).toContain('SIMULATION');
		expect(coverageDescription(getScenario('sim-eicar'))).toContain('SIMULATION');
	});

	it('distinguishes coverage labels', () => {
		expect(coverageDescription(getScenario('suspicious'))).toContain('Lokal saja');
		expect(coverageDescription(getScenario('partial'))).toContain('Parsial');
	});

	it('every scenario hash is 64 hex chars', () => {
		for (const id of [
			'suspicious',
			'high-risk',
			'no-detection',
			'unknown',
			'informational',
			'partial',
			'sim-eicar'
		] as const) {
			expect(getScenario(id).file.hash).toMatch(/^[0-9a-f]{64}$/);
		}
	});
});

describe('isPreviewScreen', () => {
	it('accepts known screens', () => {
		expect(isPreviewScreen('report')).toBe(true);
		expect(isPreviewScreen('consent')).toBe(true);
		expect(isPreviewScreen('bogus')).toBe(false);
		expect(isPreviewScreen(null)).toBe(false);
	});
});
