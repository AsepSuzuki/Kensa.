import { afterEach, describe, expect, it, vi } from 'vitest';
import { KensaController } from '$lib/state/kensa.svelte';
import { LocalAnalysisService } from '$lib/analysis/local-analysis';
import {
	createReputationFailure,
	type ReputationProvider,
	reputationFailureFromError
} from '$lib/state/analysis/reputation';
import { FakeWorker, HASH_A, HASH_B, completeMessage } from '../fixtures/fake-worker';
import { MOCK_PROVIDER, MockReputationClient, notFoundResponse } from '../fixtures/mock-reputation';

async function settle(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

function setup(options: { timeoutMs?: number; client?: MockReputationClient | null } = {}) {
	const workers: FakeWorker[] = [];
	const service = new LocalAnalysisService({
		createWorker: () => {
			const worker = new FakeWorker();
			workers.push(worker);
			return worker;
		}
	});
	const client = options.client === undefined ? new MockReputationClient() : options.client;
	const controller = new KensaController(false, {
		analysisService: service,
		reputationClient: client,
		reputationTimeoutMs: options.timeoutMs ?? 20_000
	});
	return { controller, workers, client };
}

function readyController(
	options: { timeoutMs?: number; client?: MockReputationClient | null } = {}
) {
	const harness = setup(options);
	const { controller, workers } = harness;
	controller.acceptFiles([new File(['abc'], 'dokumen.txt', { type: 'text/plain' })]);
	controller.startAnalysis();
	workers[0].emit(completeMessage(workers[0].latestJobId(), HASH_A));
	expect(controller.analysisState.status).toBe('local_ready');
	return harness;
}

afterEach(() => {
	vi.useRealTimers();
});

describe('Consent dan Reputation Lookup (mock)', () => {
	it('tidak memanggil lookup tanpa persetujuan; tolak dan tutup dialog mempertahankan hasil lokal', () => {
		const { controller, client } = readyController();
		expect(client?.calls).toHaveLength(0);
		controller.requestReputation();
		expect(controller.analysisState.status).toBe('awaiting_consent');
		expect(controller.isAwaitingConsent).toBe(true);
		expect(client?.calls).toHaveLength(0);

		controller.declineConsent();
		expect(controller.analysisState.status).toBe('local_ready');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.screen).toBe('details');
		expect(controller.riskAssessment).toMatchObject({
			coverage: 'local_only',
			reputationReasons: ['declined']
		});
		expect(client?.calls).toHaveLength(0);

		controller.requestReputation();
		controller.dismissConsent();
		expect(controller.analysisState.status).toBe('local_ready');
		expect(controller.screen).toBe('details');
		expect(controller.riskAssessment?.reputationReasons).toEqual(['not_requested']);
		expect(client?.calls).toHaveLength(0);
		controller.destroy();
	});

	it('lookup hanya dipanggil setelah persetujuan, memakai SHA-256 lokal dan AbortSignal', async () => {
		const { controller, client } = readyController();
		controller.requestReputation();
		const consent = controller.pendingConsent;
		expect(consent).toMatchObject({ analysisId: 'analysis-001', provider: MOCK_PROVIDER });
		controller.approveConsent(consent);
		controller.approveConsent(consent);

		expect(controller.analysisState).toMatchObject({
			status: 'checking_reputation',
			analysisId: 'analysis-001',
			requestId: 'reputation-001'
		});
		expect(controller.screen).toBe('progress');
		expect(controller.isCheckingReputation).toBe(true);
		expect(client?.calls).toHaveLength(1);
		expect(client?.calls[0].sha256).toBe(HASH_A);
		expect(client?.calls[0].signal.aborted).toBe(false);

		client?.resolve(0);
		await settle();

		expect(controller.analysisState).toMatchObject({
			status: 'completed',
			result: { sha256: HASH_A },
			reputation: { provider: 'mock' }
		});
		expect(controller.screen).toBe('details');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		controller.destroy();
	});

	it('kegagalan reputasi menghasilkan partial dengan hasil lokal tetap tersedia', async () => {
		const { controller, client } = readyController();
		controller.requestReputation();
		controller.approveConsent();

		client?.reject(0, { code: 'provider', message: 'Layanan reputasi sedang bermasalah.' });
		await settle();

		expect(controller.analysisState).toMatchObject({
			status: 'partial',
			result: { sha256: HASH_A },
			error: { code: 'provider' }
		});
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.localPartial?.error.code).toBe('provider');
		expect(controller.screen).toBe('partial');

		controller.useLocalResult();
		expect(controller.analysisState.status).toBe('local_ready');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.screen).toBe('details');
		controller.destroy();
	});

	it('timeout pemeriksaan reputasi membatalkan request dan menghasilkan partial', async () => {
		vi.useFakeTimers();
		const { controller, client } = readyController({ timeoutMs: 200 });
		controller.requestReputation();
		controller.approveConsent();
		const call = client?.calls[0];
		expect(call?.signal.aborted).toBe(false);

		vi.advanceTimersByTime(200);
		expect(call?.signal.aborted).toBe(true);
		expect(controller.analysisState).toMatchObject({
			status: 'partial',
			error: { code: 'timeout' }
		});
		expect(controller.screen).toBe('partial');

		client?.resolve(0, notFoundResponse('terlambat'));
		await settle();
		expect(controller.analysisState.status).toBe('partial');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		controller.destroy();
	});

	it('membatalkan lookup aktif menghentikan penantian dan mengabaikan respons sukses/gagal', async () => {
		const { controller, client } = readyController();
		controller.requestReputation();
		controller.approveConsent();
		const call = client?.calls[0];
		expect(call?.signal.aborted).toBe(false);

		controller.cancelAnalysis();
		expect(call?.signal.aborted).toBe(true);
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		expect(controller.screen).toBe('cancelled');
		expect(controller.localHash).toBeNull();
		expect(controller.selection).toBeNull();

		client?.resolve(0);
		await settle();
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		expect(controller.localHash).toBeNull();

		controller.cancelAnalysis();
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		controller.destroy();
	});

	it('Clear Results saat lookup aktif membatalkan request dan mengabaikan respons lama', async () => {
		const { controller, client } = readyController();
		controller.requestReputation();
		controller.approveConsent();
		const call = client?.calls[0];

		controller.clearResults();
		expect(call?.signal.aborted).toBe(true);
		expect(controller.analysisState).toEqual({ status: 'idle' });
		expect(controller.screen).toBe('scanner');
		expect(controller.localHash).toBeNull();
		expect(controller.toast?.message).toBe('Hasil pemeriksaan dihapus dari sesi ini.');

		client?.resolve(0);
		await settle();
		expect(controller.analysisState).toEqual({ status: 'idle' });
		expect(controller.localHash).toBeNull();

		controller.clearResults();
		expect(controller.analysisState).toEqual({ status: 'idle' });
		controller.destroy();
	});

	it('respons gagal setelah pembatalan tidak mengubah state Cancelled', async () => {
		const { controller, client } = readyController();
		controller.requestReputation();
		controller.approveConsent();
		const call = client?.calls[0];
		controller.cancelAnalysis();
		expect(call?.signal.aborted).toBe(true);
		expect(controller.analysisState).toEqual({ status: 'cancelled' });

		client?.reject(0, { code: 'network', message: 'Koneksi terputus.' });
		await settle();
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		expect(controller.localHash).toBeNull();
		expect(controller.screen).toBe('cancelled');
		controller.destroy();
	});

	it('retry reputasi meminta persetujuan baru, memakai requestId baru, dan mengabaikan respons lama', async () => {
		vi.useFakeTimers();
		const { controller, client } = readyController({ timeoutMs: 100 });
		controller.requestReputation();
		controller.approveConsent();
		const analysisId =
			controller.analysisState.status === 'checking_reputation'
				? controller.analysisState.analysisId
				: '';
		const firstRequestId =
			controller.analysisState.status === 'checking_reputation'
				? controller.analysisState.requestId
				: '';
		expect(client?.calls).toHaveLength(1);

		vi.advanceTimersByTime(100);
		expect(controller.analysisState.status).toBe('partial');

		controller.retryReputation();
		expect(controller.analysisState.status).toBe('awaiting_consent');
		expect(controller.analysisState).toMatchObject({ analysisId });
		expect(controller.isAwaitingConsent).toBe(true);
		expect(client?.calls).toHaveLength(1);

		controller.approveConsent();
		expect(controller.analysisState).toMatchObject({
			status: 'checking_reputation',
			analysisId
		});
		const secondRequestId =
			controller.analysisState.status === 'checking_reputation'
				? controller.analysisState.requestId
				: '';
		expect(secondRequestId).not.toBe(firstRequestId);
		expect(client?.calls).toHaveLength(2);
		expect(client?.calls[1].sha256).toBe(HASH_A);

		client?.resolve(0, notFoundResponse('lama'));
		await settle();
		expect(controller.analysisState.status).toBe('checking_reputation');

		client?.resolve(1, notFoundResponse('baru'));
		await settle();
		expect(controller.analysisState).toMatchObject({
			status: 'completed',
			reputation: { provider: 'baru' }
		});
		expect(controller.screen).toBe('details');
		controller.destroy();
	});

	it.each([HASH_A, HASH_B])(
		'respons A tidak berlaku untuk file B dengan hash %s',
		async (hashB) => {
			const { controller, workers, client } = readyController();
			controller.requestReputation();
			const consentA = controller.pendingConsent;
			controller.approveConsent(consentA);
			const callA = client?.calls[0];

			controller.acceptFiles([new File([hashB === HASH_A ? 'abc' : 'hello'], 'kedua.txt')]);
			expect(callA?.signal.aborted).toBe(true);
			expect(controller.analysisState).toMatchObject({
				status: 'selected',
				metadata: { name: 'kedua.txt' }
			});
			controller.approveConsent();
			expect(controller.screen).not.toBe('progress');
			expect(client?.calls).toHaveLength(1);

			controller.startAnalysis();
			const size = hashB === HASH_A ? 3 : 5;
			workers[1].emit(completeMessage(workers[1].latestJobId(), hashB, size));
			expect(controller.localHash?.sha256).toBe(hashB);

			client?.resolve(0, notFoundResponse('mock-A'));
			await settle();
			expect(controller.analysisState.status).toBe('local_ready');
			expect(controller.localHash?.sha256).toBe(hashB);
			expect('reputation' in controller.analysisState).toBe(false);

			controller.requestReputation();
			controller.approveConsent(consentA);
			expect(controller.analysisState.status).toBe('awaiting_consent');
			expect(client?.calls).toHaveLength(1);
			controller.approveConsent(controller.pendingConsent);
			expect(client?.calls).toHaveLength(2);
			expect(client?.calls[1].sha256).toBe(hashB);
			client?.resolve(1, notFoundResponse('mock-B'));
			await settle();
			expect(controller.analysisState).toMatchObject({
				status: 'completed',
				result: { sha256: hashB },
				reputation: { provider: 'mock-B' }
			});
			controller.destroy();
		}
	);

	it('tanpa client, hasil lokal tetap tersedia tanpa membuka dialog', () => {
		const { controller } = readyController({ client: null });
		controller.requestReputation();
		expect(controller.pendingConsent).toBeNull();
		controller.approveConsent();
		expect(controller.analysisState.status).toBe('local_ready');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.screen).toBe('details');
		expect(controller.toast?.message).toBe('Pemeriksaan reputasi online belum tersedia.');
		controller.destroy();
	});

	it.each([null, { id: ' ', name: 'Penyedia' }, { id: 'mock', name: ' ' }])(
		'tujuan tidak tersedia atau tidak valid: %j',
		(provider) => {
			const client = new MockReputationClient();
			client.provider = provider;
			const { controller } = readyController({ client });
			controller.requestReputation();
			expect(controller.pendingConsent).toBeNull();
			expect(controller.riskAssessment?.coverage).toBe('local_only');
			expect(client.calls).toHaveLength(0);
			controller.destroy();
		}
	);

	it.each([
		null,
		{ id: 'lain', name: 'Penyedia pengujian' },
		{ id: 'mock', name: 'Nama berbeda' }
	] satisfies Array<ReputationProvider | null>)(
		'perubahan tujuan %j memerlukan dialog dan persetujuan baru',
		(provider) => {
			const client = new MockReputationClient();
			const { controller } = readyController({ client });
			controller.requestReputation();
			const oldConsent = controller.pendingConsent;
			client.provider = provider;
			expect(oldConsent?.provider).toEqual(MOCK_PROVIDER);
			controller.approveConsent(oldConsent);
			expect(controller.pendingConsent).toBeNull();
			expect(client.calls).toHaveLength(0);

			client.provider = provider ?? { id: 'baru', name: 'Penyedia baru' };
			controller.requestReputation();
			expect(controller.pendingConsent?.provider).toEqual(client.provider);
			controller.approveConsent(oldConsent);
			expect(client.calls).toHaveLength(0);
			controller.approveConsent(controller.pendingConsent);
			expect(client.calls).toHaveLength(1);
			controller.destroy();
		}
	);

	it.each(['', 'a'.repeat(63), 'a'.repeat(65), ` ${HASH_A}`, 'z'.repeat(64), null, undefined])(
		'hasil dengan SHA-256 tidak valid (%s) tidak dapat memulai lookup',
		(sha256) => {
			const { controller, client } = readyController();
			const state = controller.analysisState;
			if (state.status !== 'local_ready') throw new Error('Hasil lokal belum tersedia.');
			Object.assign(state.result, { sha256 });
			controller.requestReputation();
			controller.approveConsent();
			expect(controller.pendingConsent).toBeNull();
			expect(client?.calls).toHaveLength(0);
			controller.destroy();
		}
	);

	it('respons tidak valid dan error sinkron dari client menjadi partial', async () => {
		const invalid = readyController();
		invalid.controller.requestReputation();
		invalid.controller.approveConsent();
		invalid.client?.resolve(0, {} as never);
		await settle();
		expect(invalid.controller.analysisState).toMatchObject({
			status: 'partial',
			error: { code: 'invalid_response' }
		});
		invalid.controller.destroy();

		const workers: FakeWorker[] = [];
		const service = new LocalAnalysisService({
			createWorker: () => {
				const worker = new FakeWorker();
				workers.push(worker);
				return worker;
			}
		});
		const throwingClient = {
			provider: MOCK_PROVIDER,
			lookup(): Promise<never> {
				throw new Error('jaringan putus');
			}
		};
		const controller = new KensaController(false, {
			analysisService: service,
			reputationClient: throwingClient
		});
		controller.acceptFiles([new File(['abc'], 'dokumen.txt')]);
		controller.startAnalysis();
		workers[0].emit(completeMessage(workers[0].latestJobId(), HASH_A));
		controller.requestReputation();
		controller.approveConsent();
		expect(controller.analysisState).toMatchObject({
			status: 'partial',
			error: { code: 'unavailable' }
		});
		expect(controller.screen).toBe('partial');
		controller.destroy();
	});

	it('menormalkan kode kegagalan reputasi tanpa detail internal', () => {
		expect(reputationFailureFromError({ code: 'rate_limited', retryAfterSeconds: 2.4 })).toEqual({
			code: 'rate_limited',
			message: createReputationFailure('rate_limited').message,
			retryAfterSeconds: 3
		});
		expect(reputationFailureFromError(new Error('stack internal'))).toEqual({
			code: 'unavailable',
			message: createReputationFailure('unavailable').message
		});
		expect(
			reputationFailureFromError({ code: 'network', message: `dokumen.txt ${HASH_A}` })
		).toEqual(createReputationFailure('network'));
		expect(reputationFailureFromError({ code: 'toString', message: HASH_A })).toEqual(
			createReputationFailure('unavailable')
		);
		expect(createReputationFailure('invalid_response').message).toContain(
			'Respons pemeriksaan reputasi tidak valid'
		);
	});
});
