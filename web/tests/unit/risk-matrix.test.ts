import { describe, expect, it } from 'vitest';
import { identified } from '$lib/analysis/identification/types';
import {
	assessRisk,
	MAX_ANALYSIS_AGE_MS,
	type ReputationInput,
	type RiskAssessment
} from '$lib/analysis/risk/assess-risk';
import { readReputationReport, recommendationLabels } from '$lib/analysis/risk/reputation';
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

	it.each([1, 2])('RM-005: %i suspicious mengungguli temuan format informasional', (suspicious) => {
		const result = assessRisk(unexpectedJpeg, report({ suspicious }), NOW);
		expect(result).toMatchObject({
			riskLevel: 'suspicious',
			localReasons: ['format_mismatch'],
			reputationReasons: ['few_suspicious_reports'],
			recommendations: ['check_extension', 'verify_source']
		});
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

	it('menerjemahkan ketujuh kode rekomendasi laporan sesuai FR-005', () => {
		expect(recommendationLabels).toEqual({
			verify_source: 'Pastikan sumber file dapat dipercaya.',
			avoid_install: 'Jangan instal aplikasi ini.',
			do_not_open: 'Jangan buka file ini.',
			delete_file: 'Hapus file dari perangkat.',
			check_extension: 'Periksa ketidaksesuaian ekstensi file.',
			rescan_later: 'Periksa ulang di lain waktu.',
			no_action_needed: 'Tidak ada tindakan khusus. Tetap berhati-hati.'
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
				freshness: 'unknown',
				reputationReasons: ['unknown_date'],
				recommendations: ['rescan_later', 'verify_source']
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

describe('deteksi positif dengan usia lama atau tidak diketahui', () => {
	const staleDate = new Date(NOW - MAX_ANALYSIS_AGE_MS - 1).toISOString();

	it.each([
		[5, 0, false, 'high_risk', 'many_malicious'],
		[2, 0, true, 'high_risk', 'consistent_malicious'],
		[2, 0, false, 'suspicious', 'malicious_reports'],
		[0, 3, false, 'suspicious', 'suspicious_reports'],
		[0, 1, false, 'suspicious', 'few_suspicious_reports']
	] as const)(
		'%i malicious dan %i suspicious dengan cakupan kurang tetap dinilai saat laporan lama',
		(malicious, suspicious, consistentThreatCategory, riskLevel, reason) => {
			const reputation = report(
				{ malicious, suspicious, undetected: 0 },
				{ lastAnalysisAt: staleDate, consistentThreatCategory }
			);
			const result = assessRisk(local(), reputation, NOW);
			expect(result).toMatchObject({
				riskLevel,
				coverage: 'local_and_reputation',
				lastAnalysisAt: staleDate,
				freshness: 'stale',
				respondingVendors: malicious + suspicious,
				reputationReasons: ['insufficient_vendors', 'stale', reason]
			});
			expect(result.recommendations).toEqual(
				riskLevel === 'high_risk'
					? ['do_not_open', 'rescan_later', 'verify_source']
					: ['rescan_later', 'verify_source']
			);
		}
	);

	it('laporan lama berisiko tinggi mempertahankan bukti dan saran APK tersamar', () => {
		const reputation = report(
			{ malicious: 5 },
			{
				lastAnalysisAt: '2026-10-01T07:00:00+07:00',
				reputationRecommendations: ['verify_source', 'rescan_later', 'no_action_needed']
			}
		);
		expect(assessRisk(hiddenApk, reputation, NOW)).toMatchObject({
			riskLevel: 'high_risk',
			lastAnalysisAt: '2026-10-01T07:00:00+07:00',
			freshness: 'stale',
			localReasons: ['executable_mismatch'],
			reputationReasons: ['stale', 'many_malicious'],
			recommendations: [
				'avoid_install',
				'check_extension',
				'do_not_open',
				'rescan_later',
				'verify_source'
			]
		});
	});

	it.each([
		[undefined, { malicious: 5 }, 'high_risk', 'many_malicious'],
		['tanggal salah', { malicious: 2 }, 'suspicious', 'malicious_reports'],
		[new Date(NOW + 1).toISOString(), { suspicious: 1 }, 'suspicious', 'few_suspicious_reports']
	] as const)(
		'tanggal %s tidak menghapus deteksi positif',
		(lastAnalysisAt, counts, riskLevel, reason) => {
			const result = assessRisk(local(), report(counts, { lastAnalysisAt }), NOW);
			expect(result).toMatchObject({
				riskLevel,
				freshness: 'unknown',
				lastAnalysisAt: null,
				reputationReasons: ['unknown_date', reason]
			});
			expect(result.recommendations).toEqual(
				riskLevel === 'high_risk'
					? ['do_not_open', 'rescan_later', 'verify_source']
					: ['rescan_later', 'verify_source']
			);
		}
	);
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
		expect(readReputationReport('Mock', { ...valid, detections: [{}] })).toBeNull();
		expect(
			readReputationReport('Mock', { ...valid, reputationRecommendations: ['file_is_safe'] })
		).toBeNull();
		expect(readReputationReport('Mock', { source: 'simulation', status: 'unknown' })).toEqual(
			notFound
		);
	});

	it.each([
		[2, {}, 'suspicious', 'malicious_reports'],
		[2, { consistentThreatCategory: false }, 'suspicious', 'malicious_reports'],
		[2, { threatCategory: 'contoh' }, 'suspicious', 'malicious_reports'],
		[
			2,
			{
				detections: [
					{ vendor: 'A', result: 'Contoh.Kategori.A', category: 'malicious' },
					{ vendor: 'B', result: 'Contoh.Kategori.B', category: 'malicious' }
				]
			},
			'suspicious',
			'malicious_reports'
		],
		[1, { consistentThreatCategory: true }, 'suspicious', 'malicious_reports'],
		[2, { consistentThreatCategory: true }, 'high_risk', 'consistent_malicious'],
		[5, {}, 'high_risk', 'many_malicious']
	] as const)('RM-002: %i malicious, bukti %j', (malicious, extra, riskLevel, reason) => {
		const reputation = readReputationReport('Mock', {
			...report({ malicious }),
			status: 'completed',
			...extra
		});
		expect(reputation).not.toBeNull();
		if (!reputation) throw new Error('Fakta reputasi seharusnya valid.');
		const result = assessRisk(local(), reputation, NOW);
		expect(result.riskLevel).toBe(riskLevel);
		expect(result.reputationReasons).toEqual([reason]);
	});

	it('RM-002 tidak menerima bukti konsistensi dari sumber Live', () => {
		const live = report({ malicious: 2 }, { source: 'live', consistentThreatCategory: true });
		expect(readReputationReport('Mock', { ...live, status: 'completed' })).toMatchObject({
			consistentThreatCategory: false
		});
		expect(assessRisk(local(), live, NOW)).toMatchObject({
			riskLevel: 'suspicious',
			reputationReasons: ['malicious_reports']
		});
	});

	it('TC-019: masukan dan waktu tetap menghasilkan penilaian identik tiga kali', () => {
		const reputation: ReputationInput = report({ malicious: 5 });
		const results: RiskAssessment[] = Array.from({ length: 3 }, () =>
			assessRisk(hiddenApk, reputation, NOW)
		);
		expect(results).toEqual([results[0], results[0], results[0]]);
	});
});
