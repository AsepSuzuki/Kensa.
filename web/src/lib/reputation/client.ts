import {
	createReputationFailure,
	type ReputationClient,
	type ReputationFailureCode
} from '$lib/state/analysis/reputation';
import {
	apiErrors,
	normalizeResponse,
	providerTag,
	readProvider,
	readRequest,
	record,
	type ApiError,
	type ErrorStatus
} from './contracts';

const codes: Record<ApiError['error']['code'], ReputationFailureCode> = {
	invalid_hash: 'invalid_hash',
	rate_limited: 'rate_limited',
	provider_timeout: 'timeout',
	provider_unavailable: 'provider',
	internal_error: 'unavailable'
};

async function send(fetcher: typeof fetch, path: string, init: RequestInit) {
	try {
		return await fetcher(`/api/v1/${path}`, {
			cache: 'no-store',
			credentials: 'omit',
			redirect: 'error',
			...init
		});
	} catch {
		throw createReputationFailure('network');
	}
}

/** Dipanggil hanya pada jalur online yang diizinkan. Tidak menerima data file. */
export async function discoverClient(
	fetcher: typeof fetch,
	signal: AbortSignal
): Promise<ReputationClient | null> {
	const status = await send(fetcher, 'providers/status', { signal }).catch(() => null);
	if (status?.status !== 200) return null;
	const provider = readProvider(await status.json().catch(() => null));
	if (!provider || signal.aborted) return null;
	const tag = providerTag(provider);
	if (status.headers.get('etag') !== tag) return null;
	return {
		provider: Object.freeze(provider),
		async lookup(sha256, signal) {
			const input = readRequest({ sha256 });
			if (!input) throw createReputationFailure('invalid_hash');
			const response = await send(fetcher, 'reputation', {
				method: 'POST',
				signal,
				headers: { 'Content-Type': 'application/json', 'If-Match': tag },
				body: JSON.stringify(input)
			});
			const body: unknown = await response.json().catch(() => null);
			const expected = apiErrors[response.status as ErrorStatus]?.[0];
			if (
				expected &&
				record(body) &&
				body.status === 'error' &&
				record(body.error) &&
				body.error.code === expected
			) {
				const seconds = body.error.retryAfterSeconds ?? Number(response.headers.get('Retry-After'));
				throw createReputationFailure(
					codes[expected],
					expected === 'rate_limited' &&
						typeof seconds === 'number' &&
						Number.isSafeInteger(seconds) &&
						seconds > 0
						? seconds
						: undefined
				);
			}
			const data = response.status === 200 && normalizeResponse(body, provider.id, 'live');
			if (!data) throw createReputationFailure('invalid_response');
			return { provider: provider.name, data };
		}
	};
}
