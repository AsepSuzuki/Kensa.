import { describe, expect, it } from 'vitest';
import { identified } from '$lib/analysis/identification/types';
import {
	assessRisk,
	MAX_ANALYSIS_AGE_MS,
	type ReputationInput,
	type RiskAssessment
} from '$lib/analysis/risk/assess-risk';
import { readReputationReport } from '$lib/analysis/risk/reputation';
import { local, NOW, report } from '../fixtures/risk-assessment';

const localOnly = { kind: 'not_requested' } as const;
const hiddenApk = local('undangan.jpg', identified('apk'));
const unexpectedJpeg = local('foto.png', identified('jpeg'));
const notFound = { kind: 'not_found', source: 'simulation', provider: 'Mock' } as const;

describe('MVP §8.3 — matriks risiko', () => {
	it.each([
		['RM-001 / TC-014', report({ malicious: 5 }), 'high_risk', 'many_malicious'],
		[
			'RM-002',
			report({ malicious: 2 }, { consistentThreatCategory: true }),
			'high_risk',
			'consistent_malicious'
		],
		['RM-003', report({ malicious: 1 }), 'suspicious', 'malicious_reports'],
		[
			'RM-003, tanpa bukti',
			report({ malicious: 2 }, { threatCategory: 'contoh' }),
			'suspicious',
			'malicious_reports'
		],
		[
			'RM-003, tidak konsisten',
			report({ malicious: 4 }, { consistentThreatCategory: false }),
			'suspicious',
			'malicious_reports'
		],
		['RM-004', report({ suspicious: 3 }), 'suspicious', 'suspicious_reports'],
		['RM-005, 1', report({ suspicious: 1 }), 'suspicious', 'few_suspicious_reports'],
		['RM-005, 2', report({ suspicious: 2 }), 'suspicious', 'few_suspicious_reports'],
		['RM-008', report({ undetected: 25, harmless: 5 }), 'no_detection', 'no_detections'],
		[
			'RM-009 / TC-047, cakupan',
			report({ undetected: 29, unsupported: 100 }),
			'unknown',
			'insufficient_vendors'
		],
		[
			'RM-009 / TC-047, usia',
			report({}, { lastAnalysisAt: '2026-10-01T00:00:00Z' }),
			'unknown',
			'stale'
		],
		['RM-011 / TC-025', report({ undetected: 0, unsupported: 70 }), 'unknown', 'no_vendor_results'],
		[
			'RM-011 / TC-026',
			report({ undetected: 0, timeout: 3, confirmedTimeout: 5, failure: 12 }),
			'unknown',
			'no_vendor_results'
		]
	] as const)('%s', (_name, reputation, riskLevel, reason) => {
		const result = assessRisk(local(), reputation, NOW);
		expect(result).toMatchObject({ riskLevel, coverage: 'local_and_reputation' });
		expect(result.reputationReasons).toContain(reason);
	});

	it.each(['apk', 'exe', 'elf'] as const)('RM-006: %s menyamar sebagai gambar', (format) => {
		const result = assessRisk(local('foto.jpg', identified(format)), localOnly, NOW);
		expect(result).toMatchObject({ riskLevel: 'suspicious', coverage: 'local_only' });
		expect(result.localReasons).toContain('executable_mismatch');
	});

	it('RM-007 / TC-045: JPEG memakai ekstensi PNG', () => {
		const result = assessRisk(unexpectedJpeg, localOnly, NOW);
		expect(result).toMatchObject({ riskLevel: 'informational', localReasons: ['format_mismatch'] });
	});

	it.each([
		[notFound, 'local_and_reputation'],
		[{ kind: 'declined' }, 'local_only'],
		[{ kind: 'not_requested' }, 'local_only'],
		[{ kind: 'failed' }, 'partial']
	] as const)('RM-010 / TC-007: %j', (input, coverage) => {
		const result = assessRisk(local(), input, NOW);
		expect(result).toMatchObject({ riskLevel: 'unknown', coverage, respondingVendors: null });
		expect(result.reputationReasons).toEqual([input.kind]);
	});

	it('RM-012: penanda format saja tidak menghasilkan peringatan ancaman', () => {
		const result = assessRisk(local('undangan.pdf.apk', identified('apk')), localOnly, NOW);
		expect(result).toMatchObject({
			riskLevel: 'informational',
			localReasons: ['double_extension']
		});
		expect(result.recommendations).not.toContain('avoid_install');
	});

	it('RM-012: temuan privasi tanpa indikasi ancaman tetap Informational', () => {
		const privacyEvidence = 'Contoh QA: dokumen memuat metadata penulis.';
		expect(assessRisk({ ...local(), privacyEvidence }, report(), NOW)).toMatchObject({
			riskLevel: 'informational',
			localReasons: ['privacy_notice'],
			localEvidence: { privacyEvidence }
		});
	});

	it('TC-046: fakta reputasi tidak menghilangkan bukti atau saran lokal', () => {
		const clean = report(
			{},
			{ reputationRecommendations: ['verify_source', 'no_action_needed', 'avoid_install'] }
		);
		const result = assessRisk(hiddenApk, clean, NOW);
		expect(result).toMatchObject({
			riskLevel: 'suspicious',
			localReasons: ['executable_mismatch']
		});
		expect(result.recommendations).toEqual(['avoid_install', 'check_extension', 'verify_source']);
		expect(assessRisk(hiddenApk, report({ malicious: 12 }), NOW)).toMatchObject({
			riskLevel: 'high_risk',
			localReasons: result.localReasons
		});
		expect(assessRisk(hiddenApk, { kind: 'failed' }, NOW)).toMatchObject({
			riskLevel: 'suspicious',
			coverage: 'partial'
		});
	});

	it('memisahkan format biasa, ambigu, tanpa ekstensi, dan nama bertitik', () => {
		expect(assessRisk(local('laporan.final.pdf'), localOnly, NOW).riskLevel).toBe('unknown');
		expect(assessRisk(local('foto.jpg', identified('zip')), localOnly, NOW).riskLevel).toBe(
			'unknown'
		);
		expect(
			assessRisk(
				local('data.zip', { format: 'unknown', status: 'ambiguous', evidence: 'conflict' }),
				localOnly,
				NOW
			).localReasons
		).toEqual(['unconfirmed_format']);
		expect(assessRisk(local('README'), report(), NOW).riskLevel).toBe('unknown');
	});
});

describe('DEC-14 — syarat gabungan dan nilai batas', () => {
	it.each([0, 29, 30, 31])('%i vendor yang memberi hasil', (count) => {
		const result = assessRisk(
			local(),
			report({
				undetected: count,
				unsupported: 20,
				timeout: 20,
				confirmedTimeout: 20,
				failure: 20
			}),
			NOW
		);
		expect(result.respondingVendors).toBe(count);
		expect(result.riskLevel).toBe(count >= 30 ? 'no_detection' : 'unknown');
	});

	it.each([
		[0, 'no_detection', 'current'],
		[MAX_ANALYSIS_AGE_MS - 86_400_000, 'no_detection', 'current'],
		[MAX_ANALYSIS_AGE_MS, 'no_detection', 'current'],
		[MAX_ANALYSIS_AGE_MS + 1, 'unknown', 'stale'],
		[MAX_ANALYSIS_AGE_MS + 86_400_000, 'unknown', 'stale'],
		[-1, 'unknown', 'unknown']
	])('usia %i ms', (age, riskLevel, freshness) => {
		const date = new Date(NOW - age).toISOString();
		expect(assessRisk(local(), report({}, { lastAnalysisAt: date }), NOW)).toMatchObject({
			riskLevel,
			freshness,
			lastAnalysisAt: age < 0 ? null : date
		});
	});

	it.each([undefined, null, 'tanggal salah', '2026-12-25T00:00:00', '2026-11-31T00:00:00Z'])(
		'tanggal %s tidak membuktikan usia',
		(lastAnalysisAt) => {
			expect(assessRisk(local(), report({}, { lastAnalysisAt }), NOW)).toMatchObject({
				riskLevel: 'unknown',
				lastAnalysisAt: null,
				freshness: 'unknown'
			});
		}
	);

	it('reputasi tanpa deteksi tidak melewati temuan format', () => {
		expect(assessRisk(unexpectedJpeg, report(), NOW).riskLevel).toBe('informational');
		expect(assessRisk(local('undangan.pdf.apk', identified('apk')), report(), NOW).riskLevel).toBe(
			'informational'
		);
		expect(assessRisk(local('foto.png', identified('zip')), report(), NOW).riskLevel).toBe(
			'unknown'
		);
	});
});

describe('validasi fakta reputasi', () => {
	const valid = { ...report(), status: 'completed' };

	it.each([-1, 0.5, Infinity, NaN, '30', undefined, Number.MAX_SAFE_INTEGER])(
		'menolak jumlah vendor yang tidak sah: %s',
		(undetected) => {
			expect(
				readReputationReport('Mock', {
					...valid,
					statistics: { ...valid.statistics, undetected, harmless: 1 }
				})
			).toBeNull();
		}
	);

	it('membedakan hash tak ditemukan dari payload yang hilang atau rusak', () => {
		expect(readReputationReport('Mock', undefined)).toBeNull();
		expect(readReputationReport('Mock', { ...valid, lastAnalysisAt: 42 })).toBeNull();
		expect(readReputationReport('Mock', { ...valid, detections: [{}] })).toBeNull();
		expect(
			readReputationReport('Mock', { ...valid, reputationRecommendations: ['file_is_safe'] })
		).toBeNull();
		expect(readReputationReport('Mock', { source: 'simulation', status: 'unknown' })).toEqual(
			notFound
		);
		expect(
			readReputationReport('Mock', {
				...valid,
				source: 'live',
				consistentThreatCategory: true
			})
		).toMatchObject({ consistentThreatCategory: false });
	});

	it('TC-019: masukan dan waktu tetap menghasilkan penilaian identik tiga kali', () => {
		const reputation: ReputationInput = report({ malicious: 5 });
		const results: RiskAssessment[] = Array.from({ length: 3 }, () =>
			assessRisk(hiddenApk, reputation, NOW)
		);
		expect(results).toEqual([results[0], results[0], results[0]]);
	});
});
