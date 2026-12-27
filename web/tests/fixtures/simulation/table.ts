import { readReputationReport, type VendorStatistics } from '$lib/analysis/risk/reputation';
import { normalizeResponse, readRequest, type ReputationResponse } from '$lib/reputation/contracts';

export const referenceTime = Date.parse('2026-12-26T00:00:00Z');
export const apkReference = '2873a33785d61dfe417c42b9631ed842f2643f9c545967d9b9c95730e865f2d0';
export const references = {
	1: '0d787cefe0395c980ab561db31f311186800efe80221264a513e6d684617c109',
	2: '408cd006d12afd7389300f4edb2554c16b46e49355d52a354672c41501d87c78',
	3: '5c5b77b4a39a0ae72db4c5f619c0dba66d294f94fd86f0af28f0904eb9a9a717',
	4: '275a021bbfb6489e54d471899f7db9d1663fc695ec2fe2a2c4538aabf651fd0f',
	5: '5854058d73af895d96ec14c56d56fe6c6d706756bfd08f1b03d95b74a24bc32a',
	6: '1913a4ca828a03913292ac648633cba9fe03c06d2fdbd748db38b738edb5b74a',
	7: '9efb7937d1cee3631acd1e39ebbf7019adaa52d131f315f6c421ea42a5e2dc7a',
	8: '1c814a5815e96d7484b1dd6d53076dfdf44e3f55c785f8964c97122cf303a713',
	9: 'ccdfc082ae19286db2a4452cbda70bd297dbeed25812576828d3b3d0b6dba94f',
	10: 'dd486fd60bdfd7c20dcbd6ec3bec2778d32686cf47aed7a0aa0ea650f6ff4d4a',
	11: '1d217822ea6e96776aa28cccc8469f50b666d48ae52b9a15f61a4e4e0455546a',
	12: '0ff26b54143d151e74043096bb6f525f8f3e9cec0edce466dffda3fca299050d'
};

const source = { source: 'simulation', provider: 'simulation' } as const;
const unknown = { ...source, status: 'unknown' } as const;
function completed(
	stats: Partial<VendorStatistics>,
	stale = false
): Extract<ReputationResponse, { status: 'completed' }> {
	const statistics = {
		malicious: 0,
		suspicious: 0,
		undetected: 30,
		harmless: 0,
		unsupported: 0,
		timeout: 0,
		confirmedTimeout: 0,
		failure: 0,
		...stats
	};
	return {
		...source,
		status: 'completed',
		statistics,
		lastAnalysisAt: stale ? '2026-10-01T00:00:00Z' : '2026-12-25T00:00:00Z',
		detections: Array.from(
			{ length: statistics.malicious + statistics.suspicious },
			(_, index) => ({
				vendor: `Vendor contoh ${index + 1}`,
				result: 'Contoh uji',
				category: index < statistics.malicious ? 'malicious' : 'suspicious'
			})
		)
	};
}

const table = new Map<string, ReputationResponse>([
	[apkReference, completed({ malicious: 1 })],
	[references[1], completed({})],
	[references[2], completed({ malicious: 1 })],
	[references[3], completed({ malicious: 5 })],
	[references[4], completed({ malicious: 5 })],
	[references[5], unknown],
	[references[6], completed({ undetected: 29 })],
	[references[7], completed({}, true)],
	[references[8], completed({ malicious: 5 }, true)],
	[references[9], completed({ undetected: 0, unsupported: 28, failure: 2 })],
	[references[10], { ...completed({ malicious: 2 }), consistentThreatCategory: true }],
	[references[11], completed({ suspicious: 2 })]
]);

export function lookupSimulation(sha256: string) {
	const request = readRequest({ sha256 });
	if (!request) throw new Error('SHA-256 tidak valid.');
	const data = normalizeResponse(
		table.get(request.sha256) ?? unknown,
		source.provider,
		source.source
	);
	const report = readReputationReport(source.provider, data);
	if (!report) throw new Error('Data simulasi tidak valid.');
	return report;
}
