import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { identified } from '$lib/analysis/identification/types';
import { assessPreviewRisk, simulate } from '$lib/fixtures/risk-preview';
import { getScenario, SIMULATION_IDS } from '$lib/fixtures/scenarios';
import { lookupSimulation, references } from '../fixtures/simulation/table';

const identification = identified('pdf');
const local = { identification, extensionAnalysis: analyzeExtension('uji.pdf', identification) };
const expected = [
	'no_detection',
	'suspicious',
	'high_risk',
	'high_risk',
	'unknown',
	'unknown',
	'unknown',
	'high_risk',
	'unknown',
	'high_risk',
	'suspicious',
	'unknown'
];

it.each(SIMULATION_IDS)('contoh %s sesuai dengan risiko dan cakupan hasil lookup', (id) => {
	const scenario = getScenario(id);
	const result = assessPreviewRisk(scenario);
	expect(result.riskLevel).toBe(scenario.riskStatus);
	expect(result.coverage).toBe(scenario.coverage);
	expect(result.reputation).toEqual(lookupSimulation(scenario.file.hash));
});

it.each(Object.entries(references))(
	'SIM-%s: hash referensi sesuai dan hasil tiga lookup identik',
	(id, hash) => {
		if (id !== '4') {
			const bytes = `%PDF-1.7\nKensa SIM-${id.padStart(3, '0')}\n`;
			expect(createHash('sha256').update(bytes).digest('hex')).toBe(hash);
		}
		const result = simulate(local, hash);
		expect(result.reputation?.source).toBe('simulation');
		expect(result.riskLevel).toBe(expected[Number(id) - 1]);
		expect(simulate(local, hash)).toEqual(result);
		expect(simulate(local, hash.toUpperCase())).toEqual(result);
	}
);

it('TC-041: hash asing tanpa statistik dan bukti lokal tetap berlaku', () => {
	const hash = '0'.repeat(64);
	expect(lookupSimulation(hash)).toEqual({
		kind: 'not_found',
		source: 'simulation',
		provider: 'simulation'
	});
	const apk = identified('apk');
	const result = simulate(
		{ identification: apk, extensionAnalysis: analyzeExtension('uji.pdf', apk) },
		hash
	);
	expect(result.riskLevel).toBe('suspicious');
	expect(result.respondingVendors).toBeNull();
	expect(result.recommendations).toContain('avoid_install');
	expect(() => lookupSimulation('salah')).toThrow();
});
