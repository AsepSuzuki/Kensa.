export const formatLabels = {
	jpeg: 'JPEG',
	png: 'PNG',
	gif: 'GIF',
	webp: 'WebP',
	pdf: 'PDF',
	zip: 'ZIP Archive',
	apk: 'Android Package (APK)',
	docx: 'Microsoft Word (DOCX)',
	xlsx: 'Microsoft Excel (XLSX)',
	pptx: 'Microsoft PowerPoint (PPTX)',
	jar: 'Java Archive (JAR)',
	epub: 'EPUB',
	exe: 'Windows Executable (EXE)',
	elf: 'ELF',
	mp4: 'MP4',
	mp3: 'MP3',
	unknown: 'Tidak dikenal (Unknown)'
};

export const statusLabels = {
	identified: 'Teridentifikasi',
	probable: 'Kemungkinan',
	ambiguous: 'Ambigu',
	corrupted: 'Struktur rusak',
	unsupported: 'Belum didukung',
	unknown: 'Tidak dikenal'
};

export type DetectedFormat = keyof typeof formatLabels;
export type IdentificationStatus = keyof typeof statusLabels;

// Hanya kirim kode bukti yang dikenal. Nama entri pengguna tetap di Worker.
export const evidenceLabels = {
	jpeg: 'Penanda awal JPEG dan segmen gambar ditemukan.',
	png: 'Tanda tangan PNG dan blok ukuran gambar (IHDR) ditemukan.',
	gif: 'Header GIF87a atau GIF89a memuat ukuran gambar.',
	webp: 'Header RIFF memuat penanda WebP dan blok gambar.',
	pdf: 'Header PDF memuat nomor versi.',
	exe: 'Header MZ menunjuk ke tanda tangan PE.',
	elf: 'Header ELF memuat kelas dan urutan byte yang dikenal.',
	mp4: 'Kotak ftyp memuat penanda format MP4.',
	mp3: 'Ditemukan frame audio MPEG Layer III.',
	apk: 'Arsip memuat manifes Android dan berkas DEX.',
	docx: 'Daftar tipe konten dan struktur word/ ditemukan.',
	xlsx: 'Daftar tipe konten dan struktur xl/ ditemukan.',
	pptx: 'Daftar tipe konten dan struktur ppt/ ditemukan.',
	jar: 'Arsip memuat manifes Java tanpa penanda format yang lebih spesifik.',
	epub: 'Arsip memuat mimetype dan struktur buku EPUB.',
	zip: 'Direktori ZIP dapat dibaca. Subtipe arsip belum dikenali.',
	unknown: 'Pola awal file tidak cocok dengan format yang didukung.',
	mz: 'Ada penanda MZ, tetapi struktur PE belum dapat dipastikan.',
	android: 'Ada manifes dan struktur Android tanpa DEX. File ini mungkin APK konfigurasi.',
	conflict: 'Beberapa struktur format ditemukan dalam satu arsip.',
	header: 'Header file tidak lengkap atau tidak konsisten.',
	container: 'Jenis kontainer ini belum didukung.',
	corrupted: 'Struktur ZIP tidak lengkap atau tidak konsisten.',
	encrypted: 'Arsip ZIP terenkripsi. Kensa tidak membuka isinya.',
	too_many_entries: 'Jumlah entri ZIP melebihi batas 10.000.',
	directory_too_large: 'Ukuran direktori ZIP melebihi batas 8 MiB.',
	unsupported: 'Struktur ZIP64 atau arsip multi-disk belum didukung.'
};

export interface FileIdentification {
	format: DetectedFormat;
	status: IdentificationStatus;
	evidence: keyof typeof evidenceLabels;
}

export function identified(format: Exclude<DetectedFormat, 'unknown'>): FileIdentification {
	return { format, status: 'identified', evidence: format };
}

export function isFileIdentification(value: unknown): value is FileIdentification {
	if (!value || typeof value !== 'object') return false;
	const { format, status, evidence } = value as Record<string, unknown>;
	if (
		typeof format !== 'string' ||
		!Object.hasOwn(formatLabels, format) ||
		typeof evidence !== 'string' ||
		!Object.hasOwn(evidenceLabels, evidence)
	)
		return false;
	if (status === 'identified') return format !== 'unknown' && evidence === format;
	if (status === 'probable')
		return (format === 'exe' && evidence === 'mz') || (format === 'apk' && evidence === 'android');
	if (format !== 'unknown') return false;
	switch (status) {
		case 'ambiguous':
			return evidence === 'conflict';
		case 'corrupted':
			return evidence === 'header';
		case 'unsupported':
			return evidence === 'container' || evidence === 'unsupported';
		case 'unknown':
			return [
				'unknown',
				'corrupted',
				'encrypted',
				'too_many_entries',
				'directory_too_large'
			].includes(evidence);
		default:
			return false;
	}
}

export interface ExtensionAnalysis {
	originalExtension: string | null;
	normalizedExtension: string | null;
	comparison: 'match' | 'mismatch' | 'no_extension' | 'not_comparable';
	misleadingDoubleExtension: boolean;
	finding: 'informational' | 'suspicious' | null;
}
