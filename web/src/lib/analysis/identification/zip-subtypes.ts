import { identified, type FileIdentification } from './types';

export function createZipSubtypeCollector() {
	// Simpan penanda saja, terlepas dari jumlah, nama, dan urutan entri.
	let manifest = false,
		dex = false,
		androidResources = false;
	let office = false,
		word = false,
		excel = false,
		powerpoint = false;
	let java = false,
		mimetype = false,
		book = false;

	function addEntry(name: string) {
		if (name.includes('\0') || name.split('/').includes('..')) return;
		manifest ||= name === 'AndroidManifest.xml';
		dex ||= /^classes\d*\.dex$/.test(name);
		androidResources ||=
			name === 'resources.arsc' || name.startsWith('res/') || name.startsWith('lib/');
		office ||= name === '[Content_Types].xml';
		word ||= name.startsWith('word/');
		excel ||= name.startsWith('xl/');
		powerpoint ||= name.startsWith('ppt/');
		java ||= name === 'META-INF/MANIFEST.MF';
		mimetype ||= name === 'mimetype';
		book ||= name === 'META-INF/container.xml' || name.endsWith('.opf');
	}

	function result(): FileIdentification {
		const candidates: FileIdentification[] = [];
		if (manifest && dex) candidates.push(identified('apk'));
		else if (manifest && androidResources)
			candidates.push({ format: 'apk', status: 'probable', evidence: 'android' });
		if (office && word) candidates.push(identified('docx'));
		if (office && excel) candidates.push(identified('xlsx'));
		if (office && powerpoint) candidates.push(identified('pptx'));
		if (mimetype && book) candidates.push(identified('epub'));
		if (candidates.length > 1)
			return { format: 'unknown', status: 'ambiguous', evidence: 'conflict' };
		// APK juga bisa memuat manifes JAR.
		return candidates[0] ?? identified(java ? 'jar' : 'zip');
	}
	return { addEntry, result };
}
