import { afterEach, describe, expect, it, vi } from 'vitest';
import { assessRisk } from '$lib/analysis/risk/assess-risk';
import { readReputationReport } from '$lib/analysis/risk/reputation';
import { normalizeResponse, providerTag } from '$lib/reputation/contracts';
import { defaults } from '$lib/server/protection';
import { readLiveConfig, type PrivateEnvironment } from '$lib/server/providers/config';
import { MAX_PROVIDER_RESPONSE_BYTES, readProviderPayload } from '$lib/server/providers/http';
import {
	APPROVED_PROVIDERS,
	createConfiguredService,
	resolveProvider
} from '$lib/server/providers/registry';
import { ProviderFailure, type ProviderAdapter } from '$lib/server/reputation';
import {
	MOCK_LIVE_API_KEY,
	MOCK_LIVE_PROVIDER,
	createMockProviderRegistration,
	type MockReply
} from '../fixtures/providers/mock-provider';
import { local, NOW } from '../fixtures/risk-assessment';

const hash = 'cd'.repeat(32);
const target = 'http://localhost/api/v1/reputation';
const tag = providerTag(MOCK_LIVE_PROVIDER);
const activeEnv: PrivateEnvironment = {
	REPUTATION_LIVE_ENABLED: 'true',
	REPUTATION_PROVIDER: MOCK_LIVE_PROVIDER.id,
	REPUTATION_PROVIDER_API_KEY: MOCK_LIVE_API_KEY
};
const statistics = {
	malicious: 5,
	suspicious: 0,
	harmless: 0,
	undetected: 30,
	unsupported: 0,
	timeout: 0,
	confirmedTimeout: 0,
	failure: 0
};
const completed = {
	status: 'completed',
	source: 'live',
	provider: MOCK_LIVE_PROVIDER.id,
	statistics,
	lastAnalysisAt: '2026-12-20T00:00:00Z',
	threatCategory: null,
	detections: [{ vendor: 'Contoh', result: 'Uji', category: 'malicious' }],
	reputationRecommendations: ['verify_source']
};
const unknown = { status: 'unknown', source: 'live', provider: MOCK_LIVE_PROVIDER.id };

function request(init: { body?: string; ifMatch?: string; signal?: AbortSignal } = {}) {
	return new Request(target, {
		method: 'POST',
		body: init.body ?? JSON.stringify({ sha256: hash }),
		signal: init.signal,
		headers: {
			'content-type': 'application/json',
			'if-match': init.ifMatch ?? tag
		}
	});
}

function approved(
	responder:
		| MockReply
		| Response
		| ((
				sha256: string,
				signal: AbortSignal
		  ) => MockReply | Response | Promise<MockReply | Response>),
	options: {
		environment?: 'internal' | 'production';
		protection?: typeof defaults;
		environments?: readonly ('internal' | 'production')[];
	} = {}
) {
	const registration = createMockProviderRegistration(responder, {
		environments: options.environments
	});
	const service = createConfiguredService(activeEnv, {
		registry: [registration],
		environment: options.environment ?? 'internal',
		protection: options.protection ?? defaults
	});
	return { registration, service };
}

const send = (service: ReturnType<typeof createConfiguredService>, ip = 'test') =>
	service.post(request(), ip);

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe('A. Konfigurasi provider (LP-001–LP-008)', () => {
	it('LP-001: tanpa konfigurasi Live nonaktif dan POST valid 503', async () => {
		expect(readLiveConfig({})).toEqual({ state: 'disabled', reason: 'not_enabled' });
		const service = createConfiguredService({});
		expect((await service.status()).status).toBe(200);
		expect(await service.status().json()).toEqual({
			available: false,
			provider: null,
			reason: 'disabled'
		});
		expect((await send(service)).status).toBe(503);
	});

	it('LP-002: API key tersedia tanpa aktivasi tidak membuat adapter', async () => {
		const env = {
			REPUTATION_PROVIDER: MOCK_LIVE_PROVIDER.id,
			REPUTATION_PROVIDER_API_KEY: MOCK_LIVE_API_KEY
		};
		expect(readLiveConfig(env)).toEqual({ state: 'disabled', reason: 'not_enabled' });
		const registration = createMockProviderRegistration({ body: unknown });
		expect(resolveProvider(env, { registry: [registration], environment: 'internal' })).toBeNull();
		expect(registration.keys).toEqual([]);
		const service = createConfiguredService(env, {
			registry: [registration],
			environment: 'internal'
		});
		expect((await service.status().json()).available).toBe(false);
		expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(0);
	});

	it('LP-003: provider tidak dikenal atau format salah ditolak', () => {
		const registration = createMockProviderRegistration({ body: unknown });
		const unknownProvider = { ...activeEnv, REPUTATION_PROVIDER: 'tidak-dikenal' };
		expect(
			resolveProvider(unknownProvider, { registry: [registration], environment: 'internal' })
		).toBeNull();
		expect(registration.keys).toEqual([]);
		for (const provider of ['../evil', 'Mock_Live', 'a', 'x'.repeat(33), 'mock live']) {
			expect(readLiveConfig({ ...activeEnv, REPUTATION_PROVIDER: provider })).toEqual({
				state: 'incomplete',
				reason: 'invalid_provider'
			});
		}
	});

	it('LP-004: API key kosong membuat konfigurasi tidak lengkap', () => {
		for (const key of ['', '   ']) {
			const env = { ...activeEnv, REPUTATION_PROVIDER_API_KEY: key };
			expect(readLiveConfig(env)).toEqual({
				state: 'incomplete',
				reason: 'missing_api_key'
			});
			expect(
				resolveProvider(env, { registry: [createMockProviderRegistration({ body: unknown })] })
			).toBeNull();
		}
	});

	it('LP-005: konfigurasi tidak lengkap atau rusak tidak crash dan tetap nonaktif', async () => {
		const cases: [PrivateEnvironment, ReturnType<typeof readLiveConfig>][] = [
			[{ REPUTATION_LIVE_ENABLED: 'true' }, { state: 'incomplete', reason: 'missing_provider' }],
			[
				{ ...activeEnv, REPUTATION_PROVIDER_API_KEY: undefined },
				{ state: 'incomplete', reason: 'missing_api_key' }
			],
			[
				{ ...activeEnv, REPUTATION_PROVIDER_API_KEY: 'kunci dengan spasi' },
				{ state: 'incomplete', reason: 'invalid_api_key' }
			],
			[
				{ ...activeEnv, REPUTATION_LIVE_ENABLED: 'yes' },
				{ state: 'disabled', reason: 'invalid_activation' }
			],
			[
				{ ...activeEnv, REPUTATION_LIVE_ENABLED: 'TRUE' },
				{ state: 'disabled', reason: 'invalid_activation' }
			]
		];
		for (const [env, expected] of cases) {
			expect(readLiveConfig(env)).toEqual(expected);
			const service = createConfiguredService(env);
			expect((await service.status().json()).available).toBe(false);
			expect((await send(service)).status).toBe(503);
		}
		expect(
			readLiveConfig({
				...activeEnv,
				REPUTATION_PROVIDER: ' mock-live ',
				REPUTATION_PROVIDER_API_KEY: ' kunci '
			})
		).toEqual({ state: 'configured', provider: 'mock-live', apiKey: 'kunci' });
	});

	it('LP-006: provider belum disetujui tidak pernah membuat lookup eksternal', async () => {
		const registration = createMockProviderRegistration({ body: unknown });
		expect(APPROVED_PROVIDERS.some((entry) => entry.id === MOCK_LIVE_PROVIDER.id)).toBe(false);
		expect(resolveProvider(activeEnv)).toBeNull();
		const service = createConfiguredService(activeEnv);
		expect(await service.status().json()).toEqual({
			available: false,
			provider: null,
			reason: 'disabled'
		});
		expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(0);
	});

	it('LP-007: status mengandung identitas tanpa API key; environment publik diabaikan', async () => {
		const { registration, service } = approved({ body: unknown });
		expect(registration.keys).toEqual([MOCK_LIVE_API_KEY]);
		const response = await service.status();
		const text = await response.text();
		expect(JSON.parse(text)).toEqual({
			available: true,
			provider: MOCK_LIVE_PROVIDER
		});
		expect(response.headers.get('etag')).toBe(tag);
		expect(response.headers.get('cache-control')).toBe('no-store');
		for (const value of [text, JSON.stringify([...response.headers]), tag]) {
			expect(value).not.toContain(MOCK_LIVE_API_KEY);
		}
		const publicOnly = {
			PUBLIC_REPUTATION_LIVE_ENABLED: 'true',
			PUBLIC_REPUTATION_PROVIDER: MOCK_LIVE_PROVIDER.id,
			PUBLIC_REPUTATION_PROVIDER_API_KEY: MOCK_LIVE_API_KEY
		};
		expect(readLiveConfig(publicOnly)).toEqual({ state: 'disabled', reason: 'not_enabled' });
		expect(resolveProvider(publicOnly, { registry: [registration] })).toBeNull();
		expect(registration.keys).toHaveLength(1);
	});

	it('LP-008: provider hanya aktif pada lingkungan yang disetujui dan bisa dinonaktifkan', async () => {
		const registration = createMockProviderRegistration(
			{ body: unknown },
			{ environments: ['internal'] }
		);
		const internal = createConfiguredService(activeEnv, {
			registry: [registration],
			environment: 'internal'
		});
		expect((await send(internal)).status).toBe(200);
		const production = createConfiguredService(activeEnv, {
			registry: [registration],
			environment: 'production'
		});
		expect((await production.status().json()).available).toBe(false);
		expect((await send(production)).status).toBe(503);
		expect(registration.calls).toHaveLength(1);
		const disabled = createConfiguredService(
			{ ...activeEnv, REPUTATION_LIVE_ENABLED: 'false' },
			{ registry: [registration], environment: 'internal' }
		);
		expect((await disabled.status().json()).available).toBe(false);
		expect((await send(disabled)).status).toBe(503);
		expect(registration.calls).toHaveLength(1);
	});

	it('LP-019: adapter dengan identitas atau sumber berbeda ditolak registry', () => {
		const base = {
			id: MOCK_LIVE_PROVIDER.id,
			name: MOCK_LIVE_PROVIDER.name,
			environments: ['internal', 'production'] as const,
			create: (): ProviderAdapter => ({
				provider: { ...MOCK_LIVE_PROVIDER },
				source: 'simulation',
				lookup: async () => unknown
			})
		};
		expect(resolveProvider(activeEnv, { registry: [base], environment: 'internal' })).toBeNull();
		const wrongName: ProviderAdapter = {
			provider: { id: MOCK_LIVE_PROVIDER.id, name: 'Nama lain' },
			source: 'live',
			lookup: async () => unknown
		};
		expect(
			resolveProvider(activeEnv, {
				registry: [{ ...base, create: () => wrongName }],
				environment: 'internal'
			})
		).toBeNull();
		expect(
			resolveProvider(activeEnv, {
				registry: [base, { ...base, create: () => wrongName }],
				environment: 'internal'
			})
		).toBeNull();
		expect(
			resolveProvider(activeEnv, {
				registry: [
					{
						...base,
						create: () => {
							throw new Error(MOCK_LIVE_API_KEY);
						}
					}
				],
				environment: 'internal'
			})
		).toBeNull();
	});
});

describe('B. Normalisasi dan batas respons provider (LP-009–LP-020)', () => {
	it('LP-009: respons valid dinormalisasi dan field tambahan dibuang', async () => {
		const { service } = approved({
			body: {
				...completed,
				coverage: 'local_only',
				consistentThreatCategory: true,
				statistics: { ...statistics, raw: hash },
				detections: [{ ...completed.detections[0], raw: hash }],
				unknownField: MOCK_LIVE_API_KEY
			}
		});
		const response = await send(service);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('no-store');
		const body = await response.json();
		expect(body).toEqual(completed);
		expect(JSON.stringify(body)).not.toContain(MOCK_LIVE_API_KEY);
		expect(body).not.toHaveProperty('coverage');
		expect(body).not.toHaveProperty('consistentThreatCategory');
	});

	it('LP-010: hash tidak ditemukan menghasilkan 200 Unknown tanpa statistik', async () => {
		const { registration, service } = approved({ body: unknown });
		const response = await send(service);
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual(unknown);
		expect(registration.calls).toHaveLength(1);
	});

	it.each([
		{ malicious: -1 },
		{ malicious: 1.5 },
		{ malicious: Number.MAX_SAFE_INTEGER },
		{ failure: -1 },
		{ timeout: 0.1 }
	])('LP-011: statistik tidak sah %j ditolak', async (change) => {
		const { service } = approved({
			body: { ...completed, statistics: { ...statistics, ...change } }
		});
		const response = await send(service);
		expect(response.status).toBe(502);
		expect(await response.json()).toMatchObject({
			status: 'error',
			error: { code: 'provider_unavailable' }
		});
	});

	it.each([
		{ statistics: undefined },
		{ statistics: {} },
		{ statistics: { ...statistics, failure: undefined } },
		{ statistics: { ...statistics, suspicious: '0' } }
	])('LP-012: statistik tidak lengkap %j tidak diisi nol', async (change) => {
		const { service } = approved({ body: { ...completed, ...change } });
		expect((await send(service)).status).toBe(502);
	});

	it('LP-013: JSON rusak menjadi kegagalan terkontrol tanpa body mentah', async () => {
		const broken = `{"status":"completed","catatan":"${MOCK_LIVE_API_KEY}","sha256":"${hash}"`;
		const { service } = approved({
			status: 200,
			headers: { 'content-type': 'application/json' },
			body: broken
		});
		const log = vi.spyOn(console, 'error');
		const response = await send(service);
		expect(response.status).toBe(502);
		const text = await response.text();
		expect(text).not.toContain(MOCK_LIVE_API_KEY);
		expect(text).not.toContain(hash);
		expect(text).not.toContain(broken);
		expect(log).not.toHaveBeenCalled();
	});

	it('LP-014: respons HTML ditolak meski berisi data menyerupai JSON', async () => {
		const html = `<!doctype html><html><body>${hash} ${MOCK_LIVE_API_KEY}</body></html>`;
		const { service } = approved({
			status: 200,
			headers: { 'content-type': 'text/html; charset=utf-8' },
			body: html
		});
		const response = await send(service);
		expect(response.status).toBe(502);
		const text = await response.text();
		expect(text).not.toContain(hash);
		expect(text).not.toContain(MOCK_LIVE_API_KEY);
	});

	it('LP-015: respons melebihi batas dihentikan sebelum diproses', async () => {
		const oversized = JSON.stringify({
			...completed,
			padding: 'x'.repeat(MAX_PROVIDER_RESPONSE_BYTES)
		});
		const { service } = approved({
			status: 200,
			headers: { 'content-type': 'application/json' },
			body: oversized
		});
		expect((await send(service)).status).toBe(502);

		const stream = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(new Uint8Array(MAX_PROVIDER_RESPONSE_BYTES + 1).fill(120));
				controller.close();
			}
		});
		const response = new Response(stream, {
			status: 200,
			headers: { 'content-type': 'application/json' }
		});
		expect(await readProviderPayload(response, new AbortController().signal)).toBeNull();

		const valid = new Response(JSON.stringify({ ok: true }), {
			headers: { 'content-type': 'application/json' }
		});
		expect(await readProviderPayload(valid, new AbortController().signal)).toEqual({ ok: true });
	});

	it('LP-016: tanggal tidak valid menghasilkan usia unknown tanpa membuang deteksi', () => {
		const raw = normalizeResponse(
			{ ...completed, lastAnalysisAt: 'bukan-tanggal' },
			MOCK_LIVE_PROVIDER.id,
			'live'
		);
		expect(raw?.status).toBe('completed');
		if (raw?.status !== 'completed') throw new Error('Respons harus completed.');
		expect(raw.detections).toHaveLength(1);
		const report = readReputationReport(MOCK_LIVE_PROVIDER.id, raw);
		expect(report?.kind).toBe('available');
		if (!report) throw new Error('Laporan tidak tersedia.');
		const assessment = assessRisk(local(), report, NOW);
		expect(assessment.freshness).toBe('unknown');
		expect(assessment.lastAnalysisAt).toBeNull();
		expect(assessment.riskLevel).toBe('high_risk');
		expect(
			normalizeResponse({ ...completed, lastAnalysisAt: undefined }, MOCK_LIVE_PROVIDER.id, 'live')
		).toHaveProperty('lastAnalysisAt', null);
	});

	it('LP-017: lima malicious pada laporan lama tetap berisiko tinggi', () => {
		const raw = normalizeResponse(
			{ ...completed, lastAnalysisAt: '2020-01-01T00:00:00Z' },
			MOCK_LIVE_PROVIDER.id,
			'live'
		);
		const report = raw ? readReputationReport(MOCK_LIVE_PROVIDER.id, raw) : null;
		if (!report) throw new Error('Laporan tidak tersedia.');
		const assessment = assessRisk(local(), report, NOW);
		expect(assessment.freshness).toBe('stale');
		expect(assessment.riskLevel).toBe('high_risk');
		expect(assessment.reputationReasons).toEqual(
			expect.arrayContaining(['stale', 'many_malicious'])
		);
	});

	it('LP-018: kode rekomendasi asing menolak respons', async () => {
		const { service } = approved({
			body: { ...completed, reputationRecommendations: ['kode_asing'] }
		});
		expect((await send(service)).status).toBe(502);
	});

	it('LP-019: sumber atau provider salah ditolak tanpa fallback Simulation', async () => {
		expect(normalizeResponse(completed, MOCK_LIVE_PROVIDER.id, 'live')).not.toBeNull();
		for (const change of [
			{ source: 'simulation' },
			{ provider: 'lain' },
			{ status: 'unknown', statistics, detections: completed.detections }
		]) {
			const { service } = approved({ body: { ...completed, ...change } });
			expect((await send(service)).status).toBe(502);
		}
		expect(normalizeResponse(completed, MOCK_LIVE_PROVIDER.id, 'simulation')).toBeNull();
	});

	it.each([
		{
			statistics: { ...statistics, malicious: 0, suspicious: 0 },
			detections: [{ vendor: 'A', result: 'X', category: 'malicious' }]
		},
		{
			statistics: { ...statistics, malicious: 1, suspicious: 0 },
			detections: [
				{ vendor: 'A', result: 'X', category: 'malicious' },
				{ vendor: 'B', result: 'Y', category: 'malicious' }
			]
		},
		{
			statistics: { ...statistics, malicious: 1, suspicious: 0 },
			detections: [{ vendor: 'A', result: 'X', category: 'suspicious' }]
		}
	])('LP-020: deteksi bertentangan dengan statistik ditolak %j', async (change) => {
		const { service } = approved({ body: { ...completed, ...change } });
		expect((await send(service)).status).toBe(502);
	});
});

describe('C. Kegagalan, kuota, timeout, dan pembatalan (LP-021–LP-028)', () => {
	it('LP-021: kuota per menit provider menjadi 429 dengan Retry-After valid', async () => {
		const { service } = approved({
			status: 429,
			headers: { 'retry-after': '60' },
			body: { message: `kuota habis ${MOCK_LIVE_API_KEY} ${hash}` }
		});
		const response = await send(service);
		expect(response.status).toBe(429);
		expect(response.headers.get('retry-after')).toBe('60');
		expect(response.headers.get('cache-control')).toBe('no-store');
		const text = await response.text();
		expect(JSON.parse(text)).toEqual({
			status: 'error',
			error: {
				code: 'rate_limited',
				message: 'Batas permintaan tercapai. Coba lagi nanti.',
				retryAfterSeconds: 60
			}
		});
		expect(text).not.toContain(MOCK_LIVE_API_KEY);
		expect(text).not.toContain(hash);
	});

	it('LP-021: rate limiter Kensa menolak sebelum adapter dipanggil', async () => {
		const { registration, service } = approved(
			{ body: unknown },
			{ protection: { ...defaults, perIp: 1, global: 10 } }
		);
		expect((await send(service, 'a')).status).toBe(200);
		const limited = await send(service, 'a');
		expect(limited.status).toBe(429);
		expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
		expect(registration.calls).toHaveLength(1);
	});

	it('LP-022: kuota harian 429 diteruskan; Retry-After tidak sah diabaikan', async () => {
		for (const [retryAfter, expected] of [
			['86400', 86400],
			['abc', undefined],
			['0', undefined],
			['-5', undefined],
			['1.5', undefined]
		] as const) {
			const { service } = approved({ status: 429, headers: { 'retry-after': retryAfter } });
			const response = await send(service);
			expect(response.status).toBe(429);
			const body = await response.json();
			expect(body.error.code).toBe('rate_limited');
			expect(body.error.retryAfterSeconds).toBe(expected);
			expect(response.headers.get('retry-after')).toBe(
				expected === undefined ? null : String(expected)
			);
		}
	});

	it('LP-023: kegagalan autentikasi/provider menjadi 503 aman tanpa credential di log', async () => {
		for (const status of [401, 403, 500, 502, 503]) {
			const { service } = approved({
				status,
				body: { error: `credential ${MOCK_LIVE_API_KEY} ditolak untuk ${hash}` }
			});
			const spies = [
				vi.spyOn(console, 'log'),
				vi.spyOn(console, 'warn'),
				vi.spyOn(console, 'error')
			];
			const response = await send(service);
			expect(response.status).toBe(503);
			const text = await response.text();
			expect(JSON.parse(text)).toMatchObject({
				status: 'error',
				error: { code: 'provider_unavailable' }
			});
			expect(text).not.toContain(MOCK_LIVE_API_KEY);
			expect(text).not.toContain(hash);
			expect(spies.every((spy) => spy.mock.calls.length === 0)).toBe(true);
			spies.forEach((spy) => spy.mockRestore());
		}
	});

	it('LP-024: kegagalan berulang membuka circuit breaker dan menghentikan lookup', async () => {
		const { registration, service } = approved(
			{ status: 500 },
			{ protection: { ...defaults, failures: 3 } }
		);
		for (let i = 0; i < 3; i++) expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(3);
		expect(await service.status().json()).toEqual({
			available: false,
			provider: null,
			reason: 'unavailable'
		});
		expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(3);
	});

	it('LP-024: 429 berulang juga dihitung kegagalan circuit breaker', async () => {
		const { registration, service } = approved(
			{ status: 429, headers: { 'retry-after': '30' } },
			{ protection: { ...defaults, failures: 3 } }
		);
		for (let i = 0; i < 3; i++) expect((await send(service)).status).toBe(429);
		expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(3);
	});

	it('LP-025: circuit breaker kembali normal setelah cooldown dan lookup sukses', async () => {
		vi.useFakeTimers();
		let attempt = 0;
		const { registration, service } = approved(
			() => {
				attempt++;
				return attempt <= 2 ? { status: 500 } : { body: unknown };
			},
			{ protection: { ...defaults, failures: 2, cooldownMs: 30_000 } }
		);
		expect((await send(service)).status).toBe(503);
		expect((await send(service)).status).toBe(503);
		expect((await service.status().json()).available).toBe(false);
		expect((await send(service)).status).toBe(503);
		expect(registration.calls).toHaveLength(2);
		vi.advanceTimersByTime(30_000);
		expect((await service.status().json()).available).toBe(true);
		expect((await send(service)).status).toBe(200);
		expect((await service.status().json()).available).toBe(true);
		expect((await send(service)).status).toBe(200);
		expect(registration.calls).toHaveLength(4);
	});

	it('LP-026: timeout keseluruhan tetap 20 detik dan membatalkan lookup', async () => {
		vi.useFakeTimers();
		const { registration, service } = approved(() => new Promise<MockReply>(() => {}));
		const pending = send(service);
		await vi.advanceTimersByTimeAsync(19_999);
		expect(registration.calls[0]?.signal.aborted).toBe(false);
		await vi.advanceTimersByTimeAsync(1);
		const response = await pending;
		expect(response.status).toBe(504);
		expect(await response.json()).toMatchObject({
			status: 'error',
			error: { code: 'provider_timeout' }
		});
		expect(registration.calls[0]?.signal.aborted).toBe(true);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('LP-027: pembatalan pengguna tidak memulai lookup baru dan tidak membuka circuit', async () => {
		let attempt = 0;
		const { registration, service } = approved(
			() => {
				attempt++;
				return attempt === 1 ? new Promise<MockReply>(() => {}) : { body: unknown };
			},
			{ protection: { ...defaults, failures: 1 } }
		);
		const controller = new AbortController();
		const pending = service.post(request({ signal: controller.signal }), 'test');
		await vi.waitFor(() => expect(registration.calls).toHaveLength(1));
		controller.abort();
		expect((await pending).status).toBe(503);
		expect(registration.calls[0].signal.aborted).toBe(true);
		expect((await send(service)).status).toBe(200);
		expect(registration.calls).toHaveLength(2);
	});

	it('LP-028: respons adapter yang terlambat tidak mengubah respons yang sudah dibatalkan', async () => {
		let release!: (value: MockReply) => void;
		const { registration, service } = approved(
			() =>
				new Promise<MockReply>((resolve) => {
					release = resolve;
				})
		);
		const controller = new AbortController();
		const pending = service.post(request({ signal: controller.signal }), 'test');
		await vi.waitFor(() => expect(registration.calls).toHaveLength(1));
		controller.abort();
		expect((await pending).status).toBe(503);
		release({ body: completed });
		await Promise.resolve();
		expect((await service.status().json()).available).toBe(true);
		expect(await service.status().json()).not.toHaveProperty('result');
	});
});

describe('D. Kontrak request dan protokol aman (LP-037–LP-039, LP-047)', () => {
	it('LP-037: body hanya boleh berisi sha256 dan tanpa query/metadata', async () => {
		const { registration, service } = approved({ body: unknown });
		for (const req of [
			new Request(target, {
				method: 'POST',
				body: JSON.stringify({ sha256: hash, fileName: 'privat.pdf' }),
				headers: { 'content-type': 'application/json', 'if-match': tag }
			}),
			new Request(`${target}?sha256=${hash}`, {
				method: 'POST',
				body: JSON.stringify({ sha256: hash }),
				headers: { 'content-type': 'application/json', 'if-match': tag }
			}),
			new Request(target, {
				method: 'POST',
				body: 'isi-file',
				headers: { 'content-type': 'multipart/form-data', 'if-match': tag }
			})
		]) {
			expect((await service.post(req, 'test')).status).toBe(400);
		}
		expect(registration.calls).toHaveLength(0);
	});

	it('LP-039: pesan mentah provider dan credential tidak masuk log maupun respons', async () => {
		const spies = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error')];
		const { service } = approved(() => {
			throw new Error(`gagal ${MOCK_LIVE_API_KEY} ${hash} private.pdf`);
		});
		const response = await send(service);
		expect(response.status).toBe(502);
		const text = await response.text();
		for (const value of [MOCK_LIVE_API_KEY, hash, 'private.pdf']) {
			expect(text).not.toContain(value);
		}
		expect(spies.every((spy) => spy.mock.calls.length === 0)).toBe(true);
	});

	it('LP-047: cache reputasi nonaktif/default lewat no-store pada status dan respons', async () => {
		const { service } = approved({ body: unknown });
		expect((await service.status()).headers.get('cache-control')).toBe('no-store');
		expect((await send(service)).headers.get('cache-control')).toBe('no-store');
		const disabled = createConfiguredService({});
		expect((await disabled.status()).headers.get('cache-control')).toBe('no-store');
		expect((await send(disabled)).headers.get('cache-control')).toBe('no-store');
	});

	it('ProviderFailure/http: kuota dan autentikasi diterjemahkan dengan aman', async () => {
		const signal = new AbortController().signal;
		await expect(
			readProviderPayload(
				new Response('{}', { status: 429, headers: { 'retry-after': '120' } }),
				signal
			)
		).rejects.toMatchObject({ code: 'rate_limited', retryAfterSeconds: 120 });
		for (const status of [401, 403, 500]) {
			await expect(
				readProviderPayload(new Response(hash, { status }), signal)
			).rejects.toMatchObject({ code: 'unavailable' });
		}
		expect(await readProviderPayload(new Response('x', { status: 404 }), signal)).toBeNull();
		expect(
			await readProviderPayload(
				new Response('{"status":', { headers: { 'content-type': 'application/json' } }),
				signal
			)
		).toBeNull();
		expect(new ProviderFailure('rate_limited', 5).message).toBe('rate_limited');
	});
});

describe('E. Regresi mode dan penonaktifan (LP-041, LP-043, LP-048)', () => {
	it('LP-041: Local tetap berjalan tanpa service reputasi', () => {
		const assessment = assessRisk(local(), { kind: 'not_requested' }, NOW);
		expect(assessment.coverage).toBe('local_only');
		expect(assessment.riskLevel).toBe('unknown');
	});

	it('LP-043: kegagalan Live tidak beralih ke Simulation', async () => {
		const { service } = approved({ status: 500 });
		const response = await send(service);
		expect(response.status).toBe(503);
		expect(await response.text()).not.toContain('simulation');
	});

	it('LP-048: provider dinonaktifkan saat operasi berjalan tidak memulai lookup baru', async () => {
		vi.useFakeTimers();
		let release!: (value: MockReply) => void;
		const { registration, service } = approved(
			() =>
				new Promise<MockReply>((resolve) => {
					release = resolve;
				})
		);
		const pending = send(service);
		await vi.advanceTimersByTimeAsync(0);
		expect(registration.calls).toHaveLength(1);
		const disabled = createConfiguredService(
			{ ...activeEnv, REPUTATION_LIVE_ENABLED: 'false' },
			{ registry: [registration], environment: 'internal' }
		);
		expect((await send(disabled)).status).toBe(503);
		expect(registration.calls).toHaveLength(1);
		release({ body: unknown });
		expect((await pending).status).toBe(200);
		expect(registration.calls).toHaveLength(1);
	});
});
