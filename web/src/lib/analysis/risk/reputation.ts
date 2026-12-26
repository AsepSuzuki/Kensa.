const vendorCategories = [
	'malicious',
	'suspicious',
	'undetected',
	'harmless',
	'unsupported',
	'timeout',
	'confirmedTimeout',
	'failure'
] as const;

type VendorCategory = (typeof vendorCategories)[number];
export type VendorStatistics = Record<VendorCategory, number>;

export const recommendationLabels = {
	verify_source: 'Pastikan sumber file dapat dipercaya.',
	avoid_install: 'Jangan instal aplikasi ini.',
	do_not_open: 'Jangan buka file ini.',
	delete_file: 'Hapus file dari perangkat.',
	check_extension: 'Periksa ketidaksesuaian ekstensi file.',
	rescan_later: 'Periksa ulang di lain waktu.',
	no_action_needed: 'Tidak ada tindakan khusus. Tetap berhati-hati.'
};

export type RecommendationCode = keyof typeof recommendationLabels;

interface Detection {
	vendor: string;
	result: string;
	category: VendorCategory;
}

interface ReputationSource {
	provider: string;
	source: 'simulation' | 'live';
}

export type ReputationReport = ReputationSource &
	(
		| { kind: 'not_found' }
		| {
				kind: 'available';
				statistics: VendorStatistics;
				lastAnalysisAt?: string | null;
				threatCategory?: string | null;
				detections?: Detection[];
				reputationRecommendations?: RecommendationCode[];
				// Bukti eksplisit dari mock Phase 06; bukan inferensi dari nama deteksi.
				consistentThreatCategory?: boolean;
		  }
	);

export function countRespondingVendors(stats: VendorStatistics): number {
	return stats.malicious + stats.suspicious + stats.undetected + stats.harmless;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isVendorStatistics(value: unknown): value is VendorStatistics {
	if (!isRecord(value)) return false;
	let total = 0;
	for (const category of vendorCategories) {
		const count = value[category];
		if (typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) return false;
		total += count;
	}
	return Number.isSafeInteger(total);
}

function isDetection(value: unknown): value is Detection {
	return (
		isRecord(value) &&
		typeof value.vendor === 'string' &&
		typeof value.result === 'string' &&
		vendorCategories.some((category) => category === value.category)
	);
}

function isRecommendation(value: unknown): value is RecommendationCode {
	return typeof value === 'string' && Object.hasOwn(recommendationLabels, value);
}

/** Batas antara respons mock Phase 05 dan fakta yang dapat dinilai. */
export function readReputationReport(provider: string, data: unknown): ReputationReport | null {
	if (!isRecord(data) || (data.source !== 'simulation' && data.source !== 'live')) return null;
	const { source, status, statistics, lastAnalysisAt, threatCategory, detections } = data;
	if (status === 'unknown') return { kind: 'not_found', provider, source };
	if (status !== 'completed' || !isVendorStatistics(statistics)) return null;
	if (lastAnalysisAt != null && typeof lastAnalysisAt !== 'string') return null;
	if (threatCategory != null && typeof threatCategory !== 'string') return null;
	if (detections !== undefined && (!Array.isArray(detections) || !detections.every(isDetection))) {
		return null;
	}
	const recommendations = data.reputationRecommendations;
	if (
		recommendations !== undefined &&
		(!Array.isArray(recommendations) || !recommendations.every(isRecommendation))
	) {
		return null;
	}
	return {
		kind: 'available',
		provider,
		source,
		statistics,
		lastAnalysisAt,
		threatCategory,
		detections,
		reputationRecommendations: recommendations,
		consistentThreatCategory: source === 'simulation' && data.consistentThreatCategory === true
	};
}
