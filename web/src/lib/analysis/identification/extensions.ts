import type { ExtensionAnalysis, FileIdentification } from './types';

const executable = new Set(['exe', 'elf', 'apk']);
const misleadingSuffix = new Set([...executable, 'scr', 'com', 'bat', 'cmd', 'msi']);
const commonSuffix = new Set([
	'pdf',
	'doc',
	'docx',
	'xls',
	'xlsx',
	'ppt',
	'pptx',
	'jpg',
	'png',
	'gif',
	'webp',
	'txt',
	'zip',
	'rar',
	'7z',
	'epub',
	'mp4',
	'mp3'
]);

export function getFileExtension(name: string): string | null {
	const dot = name.lastIndexOf('.');
	return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1) : null;
}

function normalize(extension: string | null) {
	const lower = extension?.toLowerCase();
	return lower === 'jpeg' ? 'jpg' : (lower ?? null);
}

export function analyzeExtension(
	name: string,
	{ format, status }: FileIdentification
): ExtensionAnalysis {
	const originalExtension = getFileExtension(name);
	const suffix = normalize(originalExtension);
	const previous = normalize(getFileExtension(name.slice(0, name.lastIndexOf('.'))));
	const result: ExtensionAnalysis = {
		originalExtension,
		normalizedExtension: suffix,
		comparison: suffix ? 'not_comparable' : 'no_extension',
		misleadingDoubleExtension:
			misleadingSuffix.has(suffix ?? '') && commonSuffix.has(previous ?? ''),
		finding: null
	};
	if (!suffix || status !== 'identified' || format === 'unknown') return result;
	if (normalize(format) === suffix || (format === 'elf' && ['so', 'o'].includes(suffix))) {
		result.comparison = 'match';
	} else if (format !== 'zip') {
		// MVP §7.3: ZIP biasa tidak membuktikan ketidaksesuaian ekstensi.
		result.comparison = 'mismatch';
		result.finding = executable.has(format) ? 'suspicious' : 'informational';
	}
	return result;
}
