import { SHA256_HEX_PATTERN } from '$lib/analysis/constants';
import { readReputationReport, type ReputationReport } from '$lib/analysis/risk/reputation';
import type { ReputationProvider } from '$lib/state/analysis/reputation';

export type HealthResponse = { status: 'ok' };
export type VersionResponse = { version: string };
export type ProviderStatus =
	| { available: false; provider: null; reason: 'disabled' | 'unavailable' }
	| { available: true; provider: ReputationProvider };
export type ReputationRequest = { sha256: string };
type Facts = Omit<Extract<ReputationReport, { kind: 'available' }>, 'kind'>;
export type ReputationResponse =
	(Pick<Facts, 'provider' | 'source'> & { status: 'unknown' }) | (Facts & { status: 'completed' });

export const apiErrors = {
	400: ['invalid_hash', 'Masukkan SHA-256 yang valid.'],
	429: ['rate_limited', 'Batas permintaan tercapai. Coba lagi nanti.'],
	500: ['internal_error', 'Pemeriksaan belum dapat diselesaikan.'],
	502: ['provider_unavailable', 'Penyedia tidak memberikan hasil yang valid.'],
	503: ['provider_unavailable', 'Penyedia reputasi belum tersedia.'],
	504: ['provider_timeout', 'Penyedia reputasi melewati batas waktu.']
} as const;
export type ErrorStatus = keyof typeof apiErrors;
export type ApiError = {
	status: 'error';
	error: {
		code: (typeof apiErrors)[ErrorStatus][0];
		message: string;
		retryAfterSeconds?: number;
	};
};

export function record(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readRequest(value: unknown): ReputationRequest | null {
	if (!record(value) || Object.keys(value).length !== 1 || !Object.hasOwn(value, 'sha256'))
		return null;
	const hash = value.sha256;
	if (typeof hash !== 'string' || hash.length !== 64) return null;
	const sha256 = hash.toLowerCase();
	return SHA256_HEX_PATTERN.test(sha256) ? { sha256 } : null;
}

// Identitas tujuan yang disetujui terikat ke POST tanpa menambah field pada body.
export function providerTag(provider: ReputationProvider): string {
	return `"${encodeURIComponent(JSON.stringify([provider.id, provider.name]))}"`;
}

export function readProvider(value: unknown): ReputationProvider | null {
	if (!record(value) || value.available !== true || !record(value.provider)) return null;
	const { id, name } = value.provider;
	if (typeof id !== 'string' || !id.trim() || typeof name !== 'string' || !name.trim()) return null;
	return { id: id.trim(), name: name.trim() };
}

/** Hanya teruskan field kontrak, termasuk pada objek statistik dan deteksi. */
export function normalizeResponse(
	value: unknown,
	provider: string,
	source: ReputationResponse['source']
): ReputationResponse | null {
	if (!record(value) || !provider.trim() || value.provider !== provider || value.source !== source)
		return null;
	const report = readReputationReport(provider, value);
	if (!report) return null;
	if (report.kind === 'not_found') {
		if (value.statistics != null || value.detections != null) return null;
		return { status: 'unknown', provider, source };
	}
	const {
		malicious,
		suspicious,
		undetected,
		harmless,
		unsupported,
		timeout,
		confirmedTimeout,
		failure
	} = report.statistics;
	const detections = report.detections?.map(({ vendor, result, category }) => ({
		vendor,
		result,
		category
	}));
	// Detail boleh sebagian, tetapi tidak boleh bertentangan dengan statistik.
	const remaining = { ...report.statistics };
	const vendors = new Set<string>();
	for (const { vendor, result, category } of detections ?? []) {
		const name = vendor.trim();
		if (!name || !result.trim() || vendors.has(name) || --remaining[category] < 0) return null;
		vendors.add(name);
	}
	return {
		status: 'completed',
		provider,
		source,
		statistics: {
			malicious,
			suspicious,
			undetected,
			harmless,
			unsupported,
			timeout,
			confirmedTimeout,
			failure
		},
		lastAnalysisAt: report.lastAnalysisAt ?? null,
		threatCategory: report.threatCategory ?? null,
		detections,
		reputationRecommendations: report.reputationRecommendations,
		...(source === 'simulation' && report.consistentThreatCategory
			? { consistentThreatCategory: true }
			: {})
	};
}
