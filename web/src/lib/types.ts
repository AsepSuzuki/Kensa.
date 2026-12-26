export type RiskStatus =
	'no_detection' | 'informational' | 'suspicious' | 'high_risk' | 'unknown' | 'partial';

export type StatusTone = 'ok' | 'susp' | 'high' | 'unknown' | 'info';
export type PillTone = 'ok' | 'susp' | 'high' | 'info' | 'gray' | 'sim';
export type FindingTone = 'high' | 'susp' | 'ok' | 'info' | 'muted';
export type Coverage = 'local_only' | 'local_and_reputation' | 'partial';

export type IconName = 'shield' | 'upload' | 'alert' | 'check' | 'info' | 'lock' | 'x' | 'eye';

export type ScenarioId =
	| 'suspicious'
	| 'high-risk'
	| 'no-detection'
	| 'unknown'
	| 'informational'
	| 'partial'
	| 'sim-eicar'
	| 'sim-apk'
	| 'sim-pdf'
	| 'sim-stale'
	| 'sim-stale-positive'
	| 'sim-unknown';

export type Screen =
	| 'scanner'
	| 'selected'
	| 'progress'
	| 'report'
	| 'consent'
	| 'details'
	| 'detection'
	| 'error'
	| 'cancelled'
	| 'privacy'
	| 'simulation'
	| 'partial'
	| 'empty';

export type PreviewScreen = Exclude<Screen, 'consent'> | 'consent';

export interface FileIdentity {
	name: string;
	sizeBytes: number;
	formatCode: string;
	formatName: string;
	formatShort: string;
	extension: string;
	identificationStatus: string;
	mismatch?: string;
	mismatchPill?: string;
	mismatchTone?: PillTone;
	hash: string;
}

export interface Finding {
	title?: string;
	text: string;
	tone: FindingTone;
}

export interface SummaryRow {
	label: string;
	value: string;
}

export interface VendorRow {
	name: string;
	label: string;
	tone: PillTone;
	detail: string;
	mono?: boolean;
}

export interface ApkPermission {
	name: string;
	description: string;
	sensitive: boolean;
	category?: string;
}

export interface ApkInspectorData {
	packageName: string;
	versionName: string;
	versionCode: string;
	manifestNote: string;
	permissions: ApkPermission[];
	certificateFingerprint: string;
}

export interface Scenario {
	id: ScenarioId;
	label: string;
	riskStatus: RiskStatus;
	tone: StatusTone;
	statusTitle: string;
	statusDescription: string;
	coverage: Coverage;
	modeLabel: string;
	file: FileIdentity;
	findingsTitle?: string;
	findings: Finding[];
	summaryTitle?: string;
	summary?: SummaryRow[];
	recommendation?: string;
	detectionSummary?: string;
	vendors?: VendorRow[];
	vendorNote?: string;
	simulation?: boolean;
	apkPreview?: ApkInspectorData;
}

export interface SelectedFile {
	name: string;
	sizeBytes: number;
	declaredType: string;
}

export type FileSelection =
	| {
			source: 'local';
			file: File | null;
			metadata: SelectedFile;
	  }
	| {
			source: 'fixture';
			scenarioId: ScenarioId;
			metadata: SelectedFile;
	  };

export type ModeBadgeState = 'local' | 'local-reputation' | 'simulation' | 'offline';

export interface ToastState {
	id: number;
	message: string;
	kind: 'success' | 'error';
}
