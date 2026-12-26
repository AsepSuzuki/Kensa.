import type { LocalAnalysisResult } from '$lib/analysis/types';
import type { Coverage, RiskStatus } from '$lib/types';
import {
	countRespondingVendors,
	type RecommendationCode,
	type ReputationReport
} from './reputation';

export const MIN_RESPONDING_VENDORS = 30;
export const MAX_ANALYSIS_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type RiskLevel = Exclude<RiskStatus, 'partial'>;
export type LocalRiskInput = Pick<LocalAnalysisResult, 'identification' | 'extensionAnalysis'> & {
	privacyEvidence?: string;
};
export type ReputationInput = ReputationReport | { kind: 'not_requested' | 'declined' | 'failed' };
type Freshness = 'current' | 'stale' | 'unknown';
type LocalReason =
	| 'executable_mismatch'
	| 'format_mismatch'
	| 'double_extension'
	| 'privacy_notice'
	| 'unconfirmed_format';
type ReputationReason =
	| 'not_requested'
	| 'declined'
	| 'failed'
	| 'not_found'
	| 'no_vendor_results'
	| 'insufficient_vendors'
	| 'stale'
	| 'unknown_date'
	| 'many_malicious'
	| 'consistent_malicious'
	| 'malicious_reports'
	| 'suspicious_reports'
	| 'few_suspicious_reports'
	| 'no_detections';

export interface RiskAssessment {
	riskLevel: RiskLevel;
	coverage: Coverage;
	localEvidence: LocalRiskInput;
	localReasons: LocalReason[];
	reputation: ReputationReport | null;
	reputationReasons: ReputationReason[];
	recommendations: RecommendationCode[];
	respondingVendors: number | null;
	lastAnalysisAt: string | null;
	freshness: Freshness;
}

function reportTime(value: string | null | undefined, nowMs: number) {
	// MVP §12.2 memakai timestamp ISO dengan zona waktu eksplisit.
	const match = value?.match(
		/^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/
	);
	if (!value || !match) return { lastAnalysisAt: null, freshness: 'unknown' } as const;
	const date = new Date(`${match[1]}T00:00:00Z`);
	const timestamp = Date.parse(value);
	if (
		!Number.isFinite(date.getTime()) ||
		date.toISOString().slice(0, 10) !== match[1] ||
		!Number.isFinite(timestamp) ||
		timestamp > nowMs ||
		!Number.isFinite(nowMs)
	) {
		return { lastAnalysisAt: null, freshness: 'unknown' } as const;
	}
	const freshness: Freshness = nowMs - timestamp > MAX_ANALYSIS_AGE_MS ? 'stale' : 'current';
	return { lastAnalysisAt: value, freshness };
}

function assessLocal(local: LocalRiskInput) {
	const { extensionAnalysis: extension, identification } = local;
	const reasons: LocalReason[] = [];
	const recommendations: RecommendationCode[] = [];
	let level: RiskLevel = 'unknown';

	if (extension.finding === 'suspicious') {
		level = 'suspicious';
		reasons.push('executable_mismatch');
		recommendations.push(identification.format === 'apk' ? 'avoid_install' : 'do_not_open');
	} else if (extension.finding === 'informational') {
		level = 'informational';
		reasons.push('format_mismatch');
	}

	if (extension.misleadingDoubleExtension) {
		reasons.push('double_extension');
		if (level === 'unknown') level = 'informational';
	}
	if (reasons.length > 0) recommendations.push('check_extension');
	if (local.privacyEvidence?.trim()) {
		reasons.push('privacy_notice');
		if (level === 'unknown') level = 'informational';
	}
	if (extension.comparison !== 'match' && reasons.length === 0) reasons.push('unconfirmed_format');
	return { level, reasons, recommendations };
}

export function assessRisk(
	local: LocalRiskInput,
	input: ReputationInput,
	nowMs: number
): RiskAssessment {
	const localAssessment = assessLocal(local);
	const reasons: ReputationReason[] = [];
	const recommendations = new Set(localAssessment.recommendations);
	let riskLevel: RiskLevel = localAssessment.level;
	let coverage: Coverage = 'local_only';
	let reputation: ReputationReport | null = null;
	let respondingVendors: number | null = null;
	let lastAnalysisAt: string | null = null;
	let freshness: Freshness = 'unknown';

	if (input.kind === 'available') {
		reputation = input;
		coverage = 'local_and_reputation';
		const { statistics } = input;
		const { malicious, suspicious } = statistics;
		respondingVendors = countRespondingVendors(statistics);
		({ lastAnalysisAt, freshness } = reportTime(input.lastAnalysisAt, nowMs));

		if (respondingVendors === 0) reasons.push('no_vendor_results');
		else if (respondingVendors < MIN_RESPONDING_VENDORS) reasons.push('insufficient_vendors');
		if (freshness !== 'current') reasons.push(freshness === 'stale' ? 'stale' : 'unknown_date');

		// Fakta lama/tanpa waktu yang sah tetap terlihat, tetapi tidak menaikkan risiko.
		if (freshness === 'current') {
			if (malicious >= 5 || (malicious >= 2 && input.consistentThreatCategory)) {
				riskLevel = 'high_risk';
				reasons.push(malicious >= 5 ? 'many_malicious' : 'consistent_malicious');
				recommendations.add('do_not_open');
			} else if (malicious > 0 || suspicious >= 3) {
				riskLevel = 'suspicious';
				reasons.push(malicious > 0 ? 'malicious_reports' : 'suspicious_reports');
			} else if (suspicious > 0) {
				reasons.push('few_suspicious_reports');
				// RM-005 menyebut tidak ada temuan lokal lain. Kasus gabungan masih perlu keputusan.
				if (localAssessment.level === 'unknown') riskLevel = 'suspicious';
			} else if (
				respondingVendors >= MIN_RESPONDING_VENDORS &&
				local.extensionAnalysis.comparison === 'match' &&
				localAssessment.reasons.length === 0
			) {
				riskLevel = 'no_detection';
				reasons.push('no_detections');
			}
			for (const code of input.reputationRecommendations ?? []) {
				if (code !== 'no_action_needed') recommendations.add(code);
			}
		}
	} else {
		reasons.push(input.kind);
		if (input.kind === 'not_found') {
			reputation = input;
			coverage = 'local_and_reputation';
		} else if (input.kind === 'failed') {
			coverage = 'partial';
			recommendations.add('rescan_later');
		}
	}

	if (riskLevel === 'no_detection' && recommendations.size === 0) {
		recommendations.add('no_action_needed');
	} else if (riskLevel !== 'no_detection') {
		recommendations.add('verify_source');
	}

	return {
		riskLevel,
		coverage,
		localEvidence: {
			identification: local.identification,
			extensionAnalysis: local.extensionAnalysis,
			privacyEvidence: local.privacyEvidence
		},
		localReasons: localAssessment.reasons,
		reputation,
		reputationReasons: reasons,
		recommendations: [...recommendations],
		respondingVendors,
		lastAnalysisAt,
		freshness
	};
}
