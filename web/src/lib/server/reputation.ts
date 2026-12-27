import { json } from '@sveltejs/kit';
import {
	apiErrors,
	normalizeResponse,
	providerTag,
	readRequest,
	type ApiError,
	type ErrorStatus,
	type ProviderStatus,
	type ReputationResponse
} from '$lib/reputation/contracts';
import {
	DEFAULT_REPUTATION_TIMEOUT_MS,
	type ReputationProvider
} from '$lib/state/analysis/reputation';
import { CircuitBreaker, defaults, RateLimit, type ProtectionOptions } from './protection';

export interface ProviderAdapter {
	readonly provider: ReputationProvider;
	readonly source: ReputationResponse['source'];
	lookup(sha256: string, signal: AbortSignal): Promise<unknown>;
}

/** Kegagalan terklasifikasi dari adapter; pesan mentah provider tidak pernah diteruskan. */
export class ProviderFailure extends Error {
	constructor(
		readonly code: 'rate_limited' | 'unavailable',
		readonly retryAfterSeconds?: number
	) {
		super(code);
		this.name = 'ProviderFailure';
	}
}

const noStore = { 'Cache-Control': 'no-store' };
function failure(
	status: ErrorStatus,
	retryAfterSeconds?: number,
	message: string = apiErrors[status][1]
) {
	const [code] = apiErrors[status];
	return json(
		{
			status: 'error',
			error: { code, message, retryAfterSeconds }
		} satisfies ApiError,
		{
			status,
			headers: {
				...noStore,
				...(retryAfterSeconds ? { 'Retry-After': String(retryAfterSeconds) } : {})
			}
		}
	);
}

// Periksa juga jumlah byte aktual untuk permintaan tanpa Content-Length.
async function readBody(request: Request, signal: AbortSignal) {
	const limit = 1024;
	if (
		request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !==
			'application/json' ||
		Number(request.headers.get('content-length')) > limit ||
		!request.body
	)
		return null;
	const reader = request.body.getReader();
	const cancel = () => void reader.cancel().catch(() => {});
	signal.addEventListener('abort', cancel, { once: true });
	const bytes = new Uint8Array(limit);
	let offset = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			if (offset + value.length > limit) {
				cancel();
				return null;
			}
			bytes.set(value, offset);
			offset += value.length;
		}
		return readRequest(
			JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, offset)))
		);
	} catch {
		return null;
	} finally {
		signal.removeEventListener('abort', cancel);
		reader.releaseLock();
	}
}

export function createService(
	adapter: ProviderAdapter | null,
	options: ProtectionOptions = defaults
) {
	const rate = new RateLimit(options);
	const circuit = new CircuitBreaker(options);

	function status(): Response {
		if (!adapter || !circuit.available(Date.now())) {
			return json(
				{
					available: false,
					provider: null,
					reason: adapter ? 'unavailable' : 'disabled'
				} satisfies ProviderStatus,
				{ headers: noStore }
			);
		}
		const { id, name } = adapter.provider;
		return json({ available: true, provider: { id, name } } satisfies ProviderStatus, {
			headers: { ...noStore, ETag: providerTag({ id, name }) }
		});
	}

	async function post(request: Request, ip: string) {
		const retry = rate.consume(ip, Date.now());
		if (retry) return failure(429, retry);
		if (new URL(request.url).search) return failure(400);
		if (request.signal.aborted) return failure(503);
		const controller = new AbortController();
		const stop = () => controller.abort();
		const timeout = setTimeout(stop, DEFAULT_REPUTATION_TIMEOUT_MS);
		request.signal.addEventListener('abort', stop, { once: true });
		let finish: ReturnType<CircuitBreaker['begin']> = null;
		try {
			const input = await readBody(request, controller.signal);
			if (controller.signal.aborted) return failure(request.signal.aborted ? 503 : 504);
			if (!input) return failure(400);
			if (!adapter || request.headers.get('if-match') !== providerTag(adapter.provider)) {
				return failure(503);
			}
			finish = circuit.begin(Date.now());
			if (!finish) return failure(503);
			const aborted = new Promise<never>((_, reject) => {
				controller.signal.addEventListener('abort', () => reject(new Error()), { once: true });
			});
			const raw = await Promise.race([adapter.lookup(input.sha256, controller.signal), aborted]);
			const result = normalizeResponse(raw, adapter.provider.id, adapter.source);
			finish(result ? 'success' : 'failure', Date.now());
			return result ? json(result, { headers: noStore }) : failure(502);
		} catch (error) {
			if (!finish) return failure(500);
			finish(request.signal.aborted ? 'cancel' : 'failure', Date.now());
			if (request.signal.aborted) return failure(503);
			if (controller.signal.aborted) return failure(504);
			if (error instanceof ProviderFailure) {
				const retry =
					typeof error.retryAfterSeconds === 'number' &&
					Number.isSafeInteger(error.retryAfterSeconds) &&
					error.retryAfterSeconds > 0
						? error.retryAfterSeconds
						: undefined;
				if (error.code === 'rate_limited') return failure(429, retry);
				return failure(503);
			}
			return failure(502);
		} finally {
			clearTimeout(timeout);
			request.signal.removeEventListener('abort', stop);
		}
	}
	return { status, post };
}

// DEC-10/11: produksi tetap tanpa provider. Wiring runtime ada di
// providers/runtime.ts dan hanya memilih adapter yang terdaftar/disetujui.
export const internalError = () => failure(500);
export const invalidStatusQuery = () =>
	failure(400, undefined, 'Status penyedia tidak menerima parameter.');
