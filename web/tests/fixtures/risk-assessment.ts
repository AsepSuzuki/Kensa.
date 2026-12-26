import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { identified, type FileIdentification } from '$lib/analysis/identification/types';
import type { ReputationReport, VendorStatistics } from '$lib/analysis/risk/reputation';

export const NOW = Date.parse('2026-12-26T00:00:00Z');

export function local(name = 'contoh.pdf', identification: FileIdentification = identified('pdf')) {
	return { identification, extensionAnalysis: analyzeExtension(name, identification) };
}

export function report(
	counts: Partial<VendorStatistics> = {},
	extra: Partial<Extract<ReputationReport, { kind: 'available' }>> = {}
): Extract<ReputationReport, { kind: 'available' }> {
	return {
		kind: 'available',
		provider: 'Mock',
		source: 'simulation',
		lastAnalysisAt: new Date(NOW).toISOString(),
		statistics: {
			malicious: 0,
			suspicious: 0,
			undetected: 30,
			harmless: 0,
			unsupported: 0,
			timeout: 0,
			confirmedTimeout: 0,
			failure: 0,
			...counts
		},
		...extra
	};
}
