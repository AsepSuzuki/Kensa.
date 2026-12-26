import { expect, it } from 'vitest';
import { identified } from '$lib/analysis/identification/types';
import { LocalAnalysisService } from '$lib/analysis/local-analysis';
import { KensaController } from '$lib/state/kensa.svelte';
import { completeMessage, FakeWorker } from '../fixtures/fake-worker';
import { MockReputationClient, notFoundResponse } from '../fixtures/mock-reputation';
import { local, NOW, report } from '../fixtures/risk-assessment';

function setup() {
	const workers: FakeWorker[] = [];
	const client = new MockReputationClient();
	const controller = new KensaController(false, {
		analysisService: new LocalAnalysisService({
			createWorker: () => {
				const worker = new FakeWorker();
				workers.push(worker);
				return worker;
			}
		}),
		reputationClient: client,
		now: () => NOW
	});
	function analyze(name: string) {
		controller.acceptFiles([new File(['abc'], name)]);
		controller.startAnalysis();
		const worker = workers.at(-1);
		if (!worker) throw new Error('Worker belum dibuat.');
		worker.emit({
			...completeMessage(worker.latestJobId()),
			...local(name, identified('apk'))
		});
	}
	function lookup() {
		controller.requestReputation();
		controller.approveConsent();
	}
	return { controller, analyze, lookup, client };
}

it('TC-019/046: tiga pemeriksaan mock menghasilkan penilaian identik; nama lain dengan hash yang sama dinilai ulang', async () => {
	const { controller, analyze, lookup, client } = setup();
	const cleanFacts = report({}, { reputationRecommendations: ['no_action_needed'] });
	const assessments = [];
	for (let run = 0; run < 3; run += 1) {
		analyze('undangan.jpg');
		expect(controller.riskAssessment?.coverage).toBe('local_only');
		lookup();
		client.resolve(run, { provider: 'Mock', data: { ...cleanFacts, status: 'completed' } });
		await Promise.resolve();
		expect(controller.analysisState.status).toBe('completed');
		expect(controller.riskAssessment).toMatchObject({
			riskLevel: 'suspicious',
			coverage: 'local_and_reputation',
			recommendations: ['avoid_install', 'check_extension', 'verify_source']
		});
		assessments.push(controller.riskAssessment);
		controller.clearResults();
		expect(controller.riskAssessment).toBeNull();
	}
	expect(assessments).toEqual([assessments[0], assessments[0], assessments[0]]);
	analyze('undangan.apk');
	lookup();
	const sameHash = client.calls[3].sha256;
	expect(client.calls.every((call) => call.sha256 === sameHash)).toBe(true);
	client.resolve(3, { provider: 'Mock', data: { ...cleanFacts, status: 'completed' } });
	await Promise.resolve();
	expect(controller.riskAssessment?.riskLevel).toBe('no_detection');
	controller.destroy();
});

it.each([
	['payload hilang', undefined],
	['statistik rusak', { ...report({ malicious: -1 }), status: 'completed' }]
])('penolakan, %s, retry, dan respons lama menjaga hasil lokal yang aktif', async (_name, data) => {
	const { controller, analyze, lookup, client } = setup();
	analyze('undangan.jpg');
	controller.requestReputation();
	controller.declineConsent();
	expect(client.calls).toHaveLength(0);
	expect(controller.riskAssessment?.reputationReasons).toEqual(['declined']);
	lookup();
	client.resolve(0, { provider: 'Mock', data });
	await Promise.resolve();
	expect(controller.analysisState).toMatchObject({
		status: 'partial',
		error: { code: 'invalid_response' }
	});
	expect(controller.riskAssessment).toMatchObject({ riskLevel: 'suspicious', coverage: 'partial' });

	controller.retryReputation();
	expect(controller.screen).toBe('details');
	expect(controller.isAwaitingConsent).toBe(true);
	controller.approveConsent();
	analyze('undangan.apk');
	expect(client.calls[1].signal.aborted).toBe(true);
	client.resolve(1, {
		provider: 'Mock',
		data: { ...report({ malicious: 10 }), status: 'completed' }
	});
	await Promise.resolve();
	expect(controller.riskAssessment).toMatchObject({ riskLevel: 'unknown', coverage: 'local_only' });
	lookup();
	controller.cancelAnalysis();
	client.resolve(2);
	await Promise.resolve();
	expect(controller.riskAssessment).toBeNull();
	expect(controller.analysisState.status).toBe('cancelled');
	controller.destroy();
});

it.each([
	[5, 'high_risk', ['unknown_date', 'many_malicious']],
	[0, 'unknown', ['unknown_date']]
] as const)(
	'tanggal nonteks tidak menghapus statistik valid (%i malicious)',
	async (malicious, riskLevel, reputationReasons) => {
		const { controller, analyze, lookup, client } = setup();
		analyze('undangan.apk');
		lookup();
		client.resolve(0, {
			provider: 'Mock',
			data: { ...report({ malicious }), status: 'completed', lastAnalysisAt: 42 }
		});
		await Promise.resolve();
		expect(controller.analysisState.status).toBe('completed');
		expect(controller.riskAssessment).toMatchObject({
			riskLevel,
			coverage: 'local_and_reputation',
			reputationReasons,
			freshness: 'unknown',
			lastAnalysisAt: null,
			reputation: { statistics: { malicious } }
		});
		expect(controller.riskAssessment?.recommendations).toContain('rescan_later');
		controller.destroy();
	}
);

it('TC-007/041: hash di luar fixture mock selesai sebagai Unknown tanpa statistik', async () => {
	const { controller, analyze, lookup, client } = setup();
	const fixtures = new Map([['hash-contoh-lain', { ...report(), status: 'completed' }]]);
	analyze('undangan.apk');
	lookup();
	const data = fixtures.get(client.calls[0].sha256);
	client.resolve(0, data ? { provider: 'Mock', data } : notFoundResponse());
	await Promise.resolve();
	expect(controller.analysisState.status).toBe('completed');
	expect(controller.riskAssessment).toMatchObject({
		riskLevel: 'unknown',
		coverage: 'local_and_reputation',
		reputation: { source: 'simulation', kind: 'not_found' },
		respondingVendors: null,
		reputationReasons: ['not_found']
	});
	expect(controller.riskAssessment?.reputation).not.toHaveProperty('statistics');
	controller.destroy();
});
