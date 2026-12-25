import { LocalAnalysisFailure } from '../sha256';
import { EXE_PE_OFFSET_BYTES, MAGIC_HEADER_BYTES } from './constants';
import { identified, type FileIdentification } from './types';

export async function readBlobRange(file: Blob, offset: number, length: number) {
	if (
		!Number.isSafeInteger(offset) ||
		!Number.isSafeInteger(length) ||
		offset < 0 ||
		length < 0 ||
		offset + length > file.size
	)
		throw new LocalAnalysisFailure('file_read', 'Rentang pembacaan tidak valid.');
	try {
		const bytes = new Uint8Array(await file.slice(offset, offset + length).arrayBuffer());
		if (bytes.length === length) return bytes;
	} catch {
		// Jangan teruskan detail atau path dari browser.
	}
	throw new LocalAnalysisFailure('file_read', 'Pilih ulang file untuk melanjutkan.');
}

export function readBlobHeader(file: Blob) {
	return readBlobRange(file, 0, Math.min(file.size, MAGIC_HEADER_BYTES));
}

function ascii(bytes: Uint8Array, start: number, length: number) {
	return String.fromCharCode(...bytes.subarray(start, start + length));
}

export function isZipCandidate(bytes: Uint8Array) {
	return ['PK\x03\x04', 'PK\x05\x06'].includes(ascii(bytes, 0, 4));
}

const damaged: FileIdentification = { format: 'unknown', status: 'corrupted', evidence: 'header' };
const unsupported: FileIdentification = {
	format: 'unknown',
	status: 'unsupported',
	evidence: 'container'
};
const unknown: FileIdentification = { format: 'unknown', status: 'unknown', evidence: 'unknown' };

function mp4(header: Uint8Array, size: number): FileIdentification {
	const length = new DataView(header.buffer, header.byteOffset).getUint32(0);
	if (length < 16 || length > size || length % 4 !== 0) return damaged;
	const major = ascii(header, 8, 4);
	if (/^(avif|avis|heic|heix|mif1|msf1|qt {2}|M4A |3g..)$/.test(major)) return unsupported;
	const brand = /^(isom|iso[2-9]|mp4[12]|avc1|M4V |dash|MSNV|F4V )$/;
	if (brand.test(major)) return identified('mp4');
	// Byte 12–15 adalah nomor versi, bukan brand.
	for (let i = 16; i + 4 <= Math.min(header.length, length); i += 4)
		if (brand.test(ascii(header, i, 4))) return identified('mp4');
	return unsupported;
}

async function mp3(file: Blob, header: Uint8Array): Promise<FileIdentification> {
	let offset = 0;
	const tagged = ascii(header, 0, 3) === 'ID3';
	if (tagged) {
		if (header.length < 10 || header[3] < 2 || header[3] > 4 || header[4] === 255) return damaged;
		for (const byte of header.subarray(6, 10)) {
			if (byte >= 128) return damaged;
			offset = offset * 128 + byte;
		}
		offset += 10 + (header[3] === 4 && header[5] & 16 ? 10 : 0);
		if (offset + 4 > file.size) return damaged;
	}
	const [sync, flags, rate] = tagged ? await readBlobRange(file, offset, 4) : header;
	const version = (flags >> 3) & 3;
	const bitrate = rate >> 4;
	const sample = (rate >> 2) & 3;
	if (
		sync !== 255 ||
		(flags & 0xe6) !== 0xe2 ||
		version === 1 ||
		!bitrate ||
		bitrate === 15 ||
		sample === 3
	)
		return tagged ? unsupported : unknown;
	// MPEG Layer III: panjang frame bergantung pada versi, laju bit dan padding.
	const kbps =
		version === 3
			? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
			: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
	const hz = [44100, 48000, 32000][sample] / (version === 3 ? 1 : version === 2 ? 2 : 4);
	const length =
		Math.floor(((version === 3 ? 144000 : 72000) * kbps[bitrate]) / hz) + ((rate >> 1) & 1);
	if (offset + length > file.size) return damaged;
	return identified('mp3');
}

export async function detectMagicFormat(
	file: Blob,
	bytes: Uint8Array
): Promise<FileIdentification> {
	const start = ascii(bytes, 0, 16);
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	if (start.startsWith('\x89PNG\r\n\x1a\n'))
		return file.size >= 33 &&
			view.getUint32(8) === 13 &&
			start.endsWith('IHDR') &&
			view.getUint32(16) &&
			view.getUint32(20)
			? identified('png')
			: damaged;
	if (start.startsWith('\xff\xd8')) {
		if (bytes.length < 6 || bytes[2] !== 255 || bytes[3] < 0xc0) return damaged;
		const length = view.getUint16(4);
		return length >= 2 && length + 4 <= file.size ? identified('jpeg') : damaged;
	}
	if (start.startsWith('GIF'))
		return /^GIF8[79]a/.test(start) &&
			bytes.length >= 13 &&
			view.getUint16(6, true) &&
			view.getUint16(8, true)
			? identified('gif')
			: damaged;
	if (start.startsWith('RIFF')) {
		if (bytes.length < 12) return damaged;
		if (start.slice(8, 12) !== 'WEBP') return unsupported;
		const size = view.getUint32(4, true) + 8;
		return bytes.length >= 20 &&
			size <= file.size &&
			size >= 20 + view.getUint32(16, true) &&
			/^VP8[ LX]$/.test(start.slice(12))
			? identified('webp')
			: damaged;
	}
	if (start.startsWith('%PDF')) return /^%PDF-\d\.\d/.test(start) ? identified('pdf') : damaged;
	if (start.startsWith('\x7fELF')) {
		return [1, 2].includes(bytes[4]) &&
			[1, 2].includes(bytes[5]) &&
			bytes[6] === 1 &&
			file.size >= (bytes[4] === 1 ? 52 : 64)
			? identified('elf')
			: damaged;
	}
	if (start.startsWith('MZ')) {
		if (bytes.length >= EXE_PE_OFFSET_BYTES + 4) {
			const pe = view.getUint32(EXE_PE_OFFSET_BYTES, true);
			if (
				pe >= 64 &&
				pe + 24 <= file.size &&
				ascii(await readBlobRange(file, pe, 4), 0, 4) === 'PE\0\0'
			)
				return identified('exe');
		}
		return { format: 'exe', status: 'probable', evidence: 'mz' };
	}
	if (start.slice(4, 8) === 'ftyp') return mp4(bytes, file.size);
	if (
		start.length >= 2 &&
		['\x89PNG\r\n\x1a\n', '%PDF-', '\x7fELF', 'GIF', 'RIFF', 'ID3'].some(
			(s) => s.startsWith(start) && s !== start
		)
	)
		return damaged;
	return mp3(file, bytes);
}
