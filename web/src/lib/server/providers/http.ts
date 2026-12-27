import { ProviderFailure } from '../reputation';

/** Batas respons mentah provider sebelum diterjemahkan adapter. */
export const MAX_PROVIDER_RESPONSE_BYTES = 256 * 1024;

/** Retry-After hanya diteruskan bila berupa bilangan bulat positif yang aman. */
export function readRetryAfterSeconds(response: Response): number | undefined {
	const raw = response.headers.get('retry-after')?.trim();
	if (!raw) return undefined;
	const seconds = Number(raw);
	return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined;
}

/**
 * Membaca respons JSON provider dengan batas ukuran dan tanpa meneruskan body
 * mentah ke pemanggil. Kondisi kuota/autentikasi diterjemahkan menjadi
 * `ProviderFailure`; respons rusak atau jenis lain menghasilkan `null`.
 */
export async function readProviderPayload(
	response: Response,
	signal: AbortSignal
): Promise<unknown | null> {
	if (response.status === 429) {
		throw new ProviderFailure('rate_limited', readRetryAfterSeconds(response));
	}
	if (response.status === 401 || response.status === 403 || response.status >= 500) {
		throw new ProviderFailure('unavailable');
	}
	if (response.status !== 200) return null;

	const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	if (type !== 'application/json' && !type?.endsWith('+json')) return null;

	const declared = Number(response.headers.get('content-length'));
	if (Number.isFinite(declared) && declared > MAX_PROVIDER_RESPONSE_BYTES) return null;
	if (!response.body) return null;

	const reader = response.body.getReader();
	const cancel = () => void reader.cancel().catch(() => {});
	signal.addEventListener('abort', cancel, { once: true });
	const chunks: Uint8Array[] = [];
	let total = 0;
	try {
		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			if (!value) continue;
			total += value.byteLength;
			if (total > MAX_PROVIDER_RESPONSE_BYTES) {
				cancel();
				return null;
			}
			chunks.push(value);
		}
		if (signal.aborted) return null;
		const bytes = new Uint8Array(total);
		let offset = 0;
		for (const chunk of chunks) {
			bytes.set(chunk, offset);
			offset += chunk.byteLength;
		}
		return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
	} catch {
		return null;
	} finally {
		signal.removeEventListener('abort', cancel);
		reader.releaseLock();
	}
}
