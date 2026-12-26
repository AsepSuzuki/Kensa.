import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { identified, type FileIdentification } from '$lib/analysis/identification/types';
import { assessRisk, type ReputationInput } from '$lib/analysis/risk/assess-risk';
import type { Scenario } from '$lib/types';

const UNKNOWN_FORMAT: FileIdentification = {
	format: 'unknown',
	status: 'unknown',
	evidence: 'unknown'
};
const FIXTURE_TIME = Date.parse('2026-12-26T00:00:00Z');

/** Fakta sintetis untuk skenario UI. Tidak menerima hash atau hasil file pengguna. */
export function assessPreviewRisk(scenario: Scenario) {
	const isStale = scenario.id === 'sim-stale' || scenario.id === 'sim-stale-positive';
	const isPdf = scenario.id === 'sim-pdf' || isStale;
	const identification =
		scenario.id === 'sim-apk' ? identified('apk') : isPdf ? identified('pdf') : UNKNOWN_FORMAT;
	const local = {
		identification,
		extensionAnalysis: analyzeExtension(scenario.file.name, identification)
	};
	if (scenario.id === 'sim-apk') {
		return assessRisk(local, { kind: 'not_requested' }, FIXTURE_TIME);
	}

	const source = { provider: 'Contoh simulasi', source: 'simulation' } as const;
	const reputation: ReputationInput =
		scenario.id === 'sim-unknown'
			? { ...source, kind: 'not_found' }
			: {
					...source,
					kind: 'available',
					lastAnalysisAt: isStale ? '2026-10-01T00:00:00Z' : '2026-12-25T00:00:00Z',
					statistics: {
						malicious: scenario.id === 'sim-eicar' || scenario.id === 'sim-stale-positive' ? 5 : 0,
						suspicious: 0,
						undetected: 30,
						harmless: 0,
						unsupported: 0,
						timeout: 0,
						confirmedTimeout: 0,
						failure: 0
					}
				};
	return assessRisk(local, reputation, FIXTURE_TIME);
}
