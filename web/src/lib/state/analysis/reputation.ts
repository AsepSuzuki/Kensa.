export const DEFAULT_REPUTATION_TIMEOUT_MS = 20_000;

export type ReputationFailureCode =
	| 'unavailable'
	| 'network'
	| 'timeout'
	| 'invalid_response'
	| 'provider'
	| 'rate_limited'
	| 'invalid_hash';

export interface ReputationFailure {
	code: ReputationFailureCode;
	message: string;
	retryAfterSeconds?: number;
}

export interface ReputationResult {
	/** Nama penyedia yang sudah dicocokkan dengan identitas tujuan. */
	provider: string;
	checkedAt?: string;
	data?: unknown;
}

export interface ReputationProvider {
	id: string;
	name: string;
}

export interface ReputationClient {
	/** Tujuan yang diketahui sebelum lookup; null jika jalur tidak tersedia. */
	readonly provider: ReputationProvider | null;
	lookup(sha256: string, signal: AbortSignal): Promise<ReputationResult>;
}

const FAILURE_MESSAGES: Record<ReputationFailureCode, string> = {
	invalid_hash: 'SHA-256 tidak valid. Pilih kembali file dan ulangi analisis lokal.',
	unavailable:
		'Pemeriksaan reputasi online belum dapat diselesaikan. Hasil pemeriksaan lokal tetap tersedia.',
	network: 'Koneksi ke layanan reputasi terputus. Hasil pemeriksaan lokal tetap tersedia.',
	timeout: 'Pemeriksaan reputasi melebihi batas waktu. Hasil pemeriksaan lokal tetap tersedia.',
	invalid_response:
		'Respons pemeriksaan reputasi tidak valid. Hasil pemeriksaan lokal tetap tersedia.',
	provider: 'Layanan reputasi sedang bermasalah. Hasil pemeriksaan lokal tetap tersedia.',
	rate_limited:
		'Batas permintaan layanan reputasi tercapai. Hasil pemeriksaan lokal tetap tersedia.'
};

export function reputationFailureMessage(code: ReputationFailureCode): string {
	return FAILURE_MESSAGES[code];
}

export function createReputationFailure(
	code: ReputationFailureCode,
	retryAfterSeconds?: number
): ReputationFailure {
	return {
		code,
		message: FAILURE_MESSAGES[code],
		...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds })
	};
}

export function isReputationResult(value: unknown): value is ReputationResult {
	if (typeof value !== 'object' || value === null) return false;
	const candidate = value as Record<string, unknown>;
	return typeof candidate.provider === 'string' && candidate.provider.trim().length > 0;
}

function isReputationFailureCode(value: unknown): value is ReputationFailureCode {
	return typeof value === 'string' && Object.hasOwn(FAILURE_MESSAGES, value);
}

/**
 * Menormalkan error dari client reputasi menjadi ReputationFailure tanpa
 * membocorkan detail internal ke pengguna.
 */
export function reputationFailureFromError(error: unknown): ReputationFailure {
	if (typeof error === 'object' && error !== null) {
		const { code, retryAfterSeconds } = error as Record<string, unknown>;
		if (isReputationFailureCode(code)) {
			const retryAfter =
				typeof retryAfterSeconds === 'number' &&
				Number.isFinite(retryAfterSeconds) &&
				retryAfterSeconds > 0
					? Math.ceil(retryAfterSeconds)
					: undefined;
			return createReputationFailure(code, retryAfter);
		}
	}
	return createReputationFailure('unavailable');
}
