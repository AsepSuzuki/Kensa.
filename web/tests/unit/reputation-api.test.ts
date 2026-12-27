import { afterEach, describe, expect, it, vi } from 'vitest';
import { discoverClient } from '$lib/reputation/client';
import { normalizeResponse, providerTag, readRequest } from '$lib/reputation/contracts';
import { createService, type ProviderAdapter } from '$lib/server/reputation';
import { defaults } from '$lib/server/protection';
import { MOCK_PROVIDER } from '../fixtures/mock-reputation';
import { POST } from '../../src/routes/api/v1/reputation/+server';

const hash = 'af'.repeat(32);
const target = 'http://localhost/api/v1/reputation';
const tag = providerTag(MOCK_PROVIDER);
const missing = { status: 'unknown', source: 'live', provider: MOCK_PROVIDER.id };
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
const found = { ...missing, status: 'completed', statistics, lastAnalysisAt: 'rusak' };
function request(
	body = JSON.stringify({ sha256: hash }),
	type = 'application/json',
	match = tag,
	signal?: AbortSignal
) {
	return new Request(target, {
		method: 'POST',
		body,
		signal,
		headers: { 'content-type': type, 'if-match': match }
	});
}

function setup(options = defaults) {
	const lookup = vi.fn<ProviderAdapter['lookup']>().mockResolvedValue(missing);
	const service = createService({ provider: MOCK_PROVIDER, source: 'live', lookup }, options);
	const send = (ip = 'test') => service.post(request(), ip);
	return { lookup, service, send };
}

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

it('API-025: kegagalan internal menghasilkan 500 tanpa detail server', async () => {
	const response = await POST({
		request: request(),
		getClientAddress: (): string => {
			throw new Error(hash);
		}
	} as Parameters<typeof POST>[0]);
	expect(response.status).toBe(500);
	expect(response.headers.get('cache-control')).toBe('no-store');
	expect(await response.json()).toEqual({
		status: 'error',
		error: { code: 'internal_error', message: 'Pemeriksaan belum dapat diselesaikan.' }
	});
});

it('waktu membaca body juga memakai batas 20 detik', async () => {
	vi.useFakeTimers();
	const cancel = vi.fn();
	const stream = new ReadableStream({ cancel });
	const input = new Request(target, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: stream,
		duplex: 'half'
	} as RequestInit);
	const { service, lookup } = setup();
	const response = service.post(input, 'test');
	await vi.advanceTimersByTimeAsync(20_000);
	expect((await response).status).toBe(504);
	expect(cancel).toHaveBeenCalledOnce();
	expect(lookup).not.toHaveBeenCalled();
});

describe('API-001–010: validasi sebelum lookup', () => {
	it('menerima 64 hex dan menormalkan huruf kapital', () => {
		expect(readRequest({ sha256: hash.toUpperCase() })).toEqual({ sha256: hash });
	});
	it.each([
		hash.slice(1),
		hash + '0',
		'x' + hash.slice(1),
		' ' + hash,
		hash + ' ',
		hash + '\n',
		null,
		1,
		[],
		{}
	])('menolak nilai %j', async (sha256) => {
		const { service, lookup } = setup();
		const response = await service.post(request(JSON.stringify({ sha256 })), 'test');
		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({
			status: 'error',
			error: { code: 'invalid_hash' }
		});
		expect(lookup).not.toHaveBeenCalled();
	});
	it('menolak metadata, JSON rusak, body besar dan upload', async () => {
		const { service, lookup } = setup();
		for (const input of [
			request(JSON.stringify({ sha256: hash, fileName: 'contoh.pdf' })),
			request('{'),
			request('null'),
			request(' '.repeat(1024) + JSON.stringify({ sha256: hash })),
			request('file', 'multipart/form-data'),
			request('', 'application/octet-stream')
		]) {
			expect((await service.post(input, 'test')).status).toBe(400);
		}
		expect(lookup).not.toHaveBeenCalled();
	});
	it('menolak tujuan yang berubah sebelum provider dipanggil', async () => {
		const { service, lookup } = setup();
		for (const match of [
			'',
			providerTag({ ...MOCK_PROVIDER, name: 'Baru' }),
			providerTag({ ...MOCK_PROVIDER, id: 'lain' })
		]) {
			expect((await service.post(request(undefined, undefined, match), 'test')).status).toBe(503);
		}
		expect(lookup).not.toHaveBeenCalled();
	});
	it('provider nonaktif tidak menghasilkan client', async () => {
		const service = createService(null);
		expect(
			await discoverClient(async () => service.status(), new AbortController().signal)
		).toBeNull();
		expect((await service.post(request(), 'test')).status).toBe(503);
	});
	it('status gagal, identitas kosong atau tag berubah tidak mengaktifkan client', async () => {
		const signal = new AbortController().signal;
		const fetcher = vi.fn<typeof fetch>().mockRejectedValueOnce(new Error('offline'));
		expect(await discoverClient(fetcher, signal)).toBeNull();
		for (const provider of [MOCK_PROVIDER, { id: '', name: 'Penyedia' }]) {
			fetcher.mockResolvedValueOnce(
				Response.json({ available: true, provider }, { headers: { etag: '"lain"' } })
			);
			expect(await discoverClient(fetcher, signal)).toBeNull();
		}
		expect(fetcher.mock.calls.every(([url]) => url === '/api/v1/providers/status')).toBe(true);
	});
});

describe('API-011–015, 024–025, 039: batas data', () => {
	it('TC-007: not found tetap 200 tanpa statistik', async () => {
		const { send } = setup();
		const response = await send();
		expect(response.status).toBe(200);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.json()).toEqual(missing);
	});
	it.each([
		{ statistics: { ...statistics, failure: -1 } },
		{ statistics: { ...statistics, malicious: 1.5 } },
		{ statistics: { ...statistics, malicious: Number.MAX_SAFE_INTEGER } },
		{ statistics: undefined },
		{ reputationRecommendations: ['asing'] },
		{ detections: [{}] },
		{ detections: [{ vendor: 'Contoh', result: 'Uji', category: 'suspicious' }] },
		{ detections: Array(2).fill({ vendor: 'Contoh', result: 'Uji', category: 'malicious' }) },
		{ source: 'simulation' },
		{ provider: 'lain' },
		{ status: 'unknown' }
	])('TC-037: menolak respons %j', async (changes) => {
		const { lookup, send } = setup();
		lookup.mockResolvedValueOnce({ ...found, ...changes });
		expect((await send()).status).toBe(502);
	});
	it('normalisasi menyaring field tambahan tanpa membuang deteksi dengan tanggal rusak', async () => {
		const { lookup, send } = setup();
		lookup.mockResolvedValueOnce({
			...found,
			coverage: 'local_only',
			consistentThreatCategory: true,
			statistics: { ...statistics, raw: hash },
			detections: [{ vendor: 'Contoh', result: 'Uji', category: 'malicious', raw: hash }],
			reputationRecommendations: ['avoid_install']
		});
		const response = await send();
		expect(await response.json()).toEqual({
			...found,
			threatCategory: null,
			detections: [{ vendor: 'Contoh', result: 'Uji', category: 'malicious' }],
			reputationRecommendations: ['avoid_install']
		});
		expect(normalizeResponse(null, 'mock', 'live')).toBeNull();
	});
	it('pesan provider tidak masuk log maupun respons', async () => {
		const log = vi.spyOn(console, 'error');
		const { lookup, send } = setup();
		lookup.mockRejectedValueOnce(new Error(hash));
		const response = await send();
		expect(response.status).toBe(502);
		expect(response.headers.get('cache-control')).toBe('no-store');
		expect(await response.text()).not.toContain(hash);
		expect(log).not.toHaveBeenCalled();
	});
});

describe('API-016–023: proteksi satu instance', () => {
	it('TC-008: batas per IP, global dan kedaluwarsa', async () => {
		vi.useFakeTimers();
		const { send, lookup } = setup({ ...defaults, perIp: 1, global: 2 });
		expect((await send('a')).status).toBe(200);
		vi.advanceTimersByTime(15500);
		const blocked = await send('a');
		expect(blocked.status).toBe(429);
		expect(blocked.headers.get('retry-after')).toBe('45');
		expect(await blocked.json()).toMatchObject({
			error: { code: 'rate_limited', retryAfterSeconds: 45 }
		});
		expect((await send('b')).status).toBe(200);
		expect((await send('c')).status).toBe(429);
		expect(lookup).toHaveBeenCalledTimes(2);
		vi.advanceTimersByTime(44500);
		expect((await send('a')).status).toBe(200);
	});
	it('membatasi satu probe, membuka ulang saat gagal dan pulih pada Unknown', async () => {
		vi.useFakeTimers();
		const { lookup, service, send } = setup({ ...defaults, failures: 2 });
		lookup.mockRejectedValue(new Error('gagal'));
		expect((await send()).status).toBe(502);
		expect((await service.post(request('{}'), 'test')).status).toBe(400);
		expect((await send()).status).toBe(502);
		expect((await send()).status).toBe(503);
		expect(await service.status().json()).toMatchObject({ available: false });
		expect(lookup).toHaveBeenCalledTimes(2);
		vi.advanceTimersByTime(defaults.cooldownMs);
		expect((await send()).status).toBe(502);
		expect((await send()).status).toBe(503);
		vi.advanceTimersByTime(defaults.cooldownMs);
		let release!: (value: unknown) => void;
		lookup.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					release = resolve;
				})
		);
		const probe = send();
		await vi.advanceTimersByTimeAsync(0);
		expect((await send()).status).toBe(503);
		release(missing);
		expect((await probe).status).toBe(200);
		expect(await service.status().json()).toMatchObject({ available: true });
	});
	it('TC-012: batas 20 detik meski adapter mengabaikan pembatalan', async () => {
		vi.useFakeTimers();
		const { lookup, send } = setup();
		lookup.mockImplementationOnce(() => new Promise(() => {}));
		const pending = send();
		await vi.advanceTimersByTimeAsync(19999);
		const signal = lookup.mock.calls[0][1];
		expect(signal.aborted).toBe(false);
		await vi.advanceTimersByTimeAsync(1);
		expect((await pending).status).toBe(504);
		expect(signal.aborted).toBe(true);
		expect(vi.getTimerCount()).toBe(0);
	});
	it('pembatalan diteruskan dan tidak membuka circuit breaker', async () => {
		const { lookup, service, send } = setup({ ...defaults, failures: 1 });
		const controller = new AbortController();
		lookup.mockImplementationOnce(() => new Promise(() => controller.abort()));
		await service.post(request(undefined, undefined, tag, controller.signal), 'test');
		expect(lookup.mock.calls[0][1].aborted).toBe(true);
		expect((await send()).status).toBe(200);
	});
});

it('client dan service memakai identitas yang sama, menolak perubahan tujuan atau sumber', async () => {
	const { lookup, service } = setup();
	const signal = new AbortController().signal;
	const fetcher = vi.fn<typeof fetch>(async (path, init) =>
		String(path).endsWith('/status')
			? service.status()
			: service.post(new Request(new URL(String(path), target), init), 'test')
	);
	const client = await discoverClient(fetcher, signal);
	expect(client?.provider).toEqual(MOCK_PROVIDER);
	expect(await client?.lookup(hash, signal)).toEqual({
		provider: MOCK_PROVIDER.name,
		data: missing
	});
	expect(lookup).toHaveBeenCalledWith(hash, expect.any(AbortSignal));
	lookup.mockResolvedValueOnce(found);
	expect(await client?.lookup(hash, signal)).toMatchObject({
		provider: MOCK_PROVIDER.name,
		data: found
	});
	await expect(client?.lookup('abc', signal)).rejects.toMatchObject({ code: 'invalid_hash' });
	for (const change of [{ source: 'simulation' }, { provider: 'lain' }]) {
		fetcher.mockResolvedValueOnce(Response.json({ ...missing, ...change }));
		await expect(client?.lookup(hash, signal)).rejects.toMatchObject({ code: 'invalid_response' });
	}
	fetcher.mockRejectedValueOnce(new Error(hash));
	await expect(client?.lookup(hash, signal)).rejects.toMatchObject({ code: 'network' });
});
