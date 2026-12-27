import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { identified, type FileIdentification } from '$lib/analysis/identification/types';
import { assessRisk } from '$lib/analysis/risk/assess-risk';
import type { Scenario } from '$lib/types';
import { qa } from './scenarios';

const UNKNOWN_FORMAT: FileIdentification = {
	format: 'unknown',
	status: 'unknown',
	evidence: 'unknown'
};
export function simulate(local: Parameters<typeof assessRisk>[0], sha256: string) {
	if (!qa) throw new Error('Simulasi hanya tersedia untuk pengujian.');
	return assessRisk(local, qa.lookupSimulation(sha256), qa.referenceTime);
}

/** Hanya identifikasi lokal contoh yang berasal dari skenario. */
export function assessPreviewRisk(scenario: Scenario) {
	const identification =
		scenario.file.formatCode === 'APK'
			? identified('apk')
			: scenario.file.formatCode === 'PDF'
				? identified('pdf')
				: UNKNOWN_FORMAT;
	const local = {
		identification,
		extensionAnalysis: analyzeExtension(scenario.file.name, identification)
	};
	return simulate(local, scenario.file.hash);
}
