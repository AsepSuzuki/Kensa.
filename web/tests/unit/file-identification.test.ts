import { describe, expect, it, vi } from 'vitest';
import { identifyFile } from '$lib/analysis/identification/identify-file';
import { analyzeExtension } from '$lib/analysis/identification/extensions';
import { identified, isFileIdentification } from '$lib/analysis/identification/types';
import { archive } from '../fixtures/identification';
import { hashBlobIncremental } from '$lib/analysis/sha256';

const identify = (bytes: Uint8Array) => identifyFile(new Blob([Uint8Array.from(bytes)]));
const jpeg = Buffer.from('ffd8ffe000044a46', 'hex');
const apk = ['AndroidManifest.xml', 'classes.dex', 'classes2.dex', 'META-INF/MANIFEST.MF'];

describe('Identifikasi dasar berdasarkan isi', () => {
	const pe = Buffer.alloc(120);
	pe.write('MZ');
	pe.writeUInt32LE(64, 60);
	pe.write('PE', 64);
	const elf = Buffer.alloc(64);
	elf.write('\x7fELF\x02\x01\x01');
	const frame = Buffer.concat([Buffer.from('fffb9000', 'hex'), Buffer.alloc(413)]);
	it.each([
		['jpeg', jpeg],
		[
			'png',
			Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489', 'hex')
		],
		['gif', Buffer.from('GIF87a\x01\0\x01\0\0\0\0')],
		['gif', Buffer.from('GIF89a\x01\0\x01\0\0\0\0')],
		['webp', Buffer.from('RIFF\x10\0\0\0WEBPVP8L\x04\0\0\0abcd')],
		['pdf', Buffer.from('%PDF-1.7')],
		['exe', pe],
		['elf', elf],
		['mp4', Buffer.from('\0\0\0\x14ftypisom\0\0\0\0mp42')],
		['mp3', frame],
		['mp3', Buffer.concat([Buffer.from('ID3\x04\0\0\0\0\0\x02ab'), frame])]
	] as const)('TC-001: %s walau nama dan MIME berbeda', async (format, bytes) => {
		const result = await identifyFile(new File([bytes], 'contoh.apk', { type: 'application/zip' }));
		expect(result).toEqual(identified(format));
		expect(isFileIdentification(result)).toBe(true);
	});
	it.each([
		'',
		'abc',
		'GIF89',
		'%PDF-',
		'RIFF',
		'ID3',
		'\x7fELF',
		'\0\0\0\x20ftypmp42',
		'\0\0\0\x10ftypavifisom',
		'\0\0\0\x10ftypabcdmp42',
		'\xff\xfb\x90\0',
		'\xff\xfd\x90\0',
		'\x89PNG\r\n\x1a\n'
	])('TC-013: header pendek atau tidak didukung (%j)', async (data) => {
		const result = await identify(Buffer.from(data, 'latin1'));
		expect(result.format).toBe('unknown');
		expect(isFileIdentification(result)).toBe(true);
	});
	it('MZ saja belum cukup, kesalahan baca tetap diteruskan', async () => {
		expect(await identify(Buffer.from('MZ'))).toMatchObject({ status: 'probable', format: 'exe' });
		const file = new Blob(['abc']);
		vi.spyOn(file, 'slice').mockImplementation(() => {
			throw Error('gagal');
		});
		await expect(identifyFile(file)).rejects.toMatchObject({ code: 'file_read' });
	});
});

describe('TC-002/015/016/031/038: struktur ZIP', () => {
	it.each([
		['apk', 'identified', apk],
		['apk', 'identified', [...apk].reverse()],
		['apk', 'probable', ['AndroidManifest.xml', 'resources.arsc']],
		['docx', 'identified', ['[Content_Types].xml', 'word/document.xml']],
		['xlsx', 'identified', ['[Content_Types].xml', 'xl/workbook.xml']],
		['pptx', 'identified', ['[Content_Types].xml', 'ppt/presentation.xml']],
		['jar', 'identified', ['META-INF/MANIFEST.MF']],
		['epub', 'identified', ['mimetype', 'META-INF/container.xml']],
		['zip', 'identified', []],
		['zip', 'identified', ['AndroidManifest.xml']],
		['zip', 'identified', ['x.apk', 'foo/AndroidManifest.xml', 'foo/classes.dex']],
		['unknown', 'ambiguous', [...apk, '[Content_Types].xml', 'word/a']],
		['unknown', 'ambiguous', ['[Content_Types].xml', 'word/a', 'xl/b']]
	] as const)('%s %s (%j)', async (format, status, names) => {
		const id = await identify(archive([...names]));
		expect(id).toMatchObject({ format, status });
		expect(isFileIdentification(id)).toBe(true);
		if (status === 'identified')
			expect(analyzeExtension(`uji.${format}`, id).comparison).toBe('match');
		else expect(analyzeExtension('uji.jpg', id).finding).toBeNull();
	});
	it('TC-022: periksa batas alamat sebelum membaca header lokal', async () => {
		const bytes = archive(['a', 'b']);
		const dir = bytes.readUInt32LE(bytes.length - 6);
		bytes.writeUInt32LE(0xffffff00, dir + 42);
		bytes.writeUInt32LE(0xffffff80, dir + 47 + 42);
		expect(await identify(bytes)).toMatchObject({ status: 'unknown', evidence: 'corrupted' });
	});

	it('TC-022: arsip terenkripsi dan ZIP64 mendapat alasan berbeda', async () => {
		const bytes = archive(apk);
		const dir = bytes.readUInt32LE(bytes.length - 6);
		bytes.writeUInt16LE(1, dir + 8);
		expect(await identify(bytes)).toMatchObject({ status: 'unknown', evidence: 'encrypted' });
		bytes.writeUInt32LE(0xffffffff, bytes.length - 6);
		expect(await identify(bytes)).toMatchObject({ format: 'unknown', status: 'unsupported' });
	});

	it.each([9999, 10000, 10001])('TC-022: %i entri', async (n) => {
		const id = await identify(archive(Array.from({ length: n }, (_, i) => String(i))));
		expect(id.evidence).toBe(n <= 10000 ? 'zip' : 'too_many_entries');
	});
	it.each([8388607, 8388608, 8388609])('TC-022: direktori %i byte', async (size) => {
		const blob = new Blob([
			archive(
				Array.from({ length: 130 }, (_, i) => String(i)),
				size
			)
		]);
		const slice = vi.spyOn(blob, 'slice');
		const id = await identifyFile(blob);
		expect(id.evidence).toBe(size <= 8388608 ? 'zip' : 'directory_too_large');
		if (size > 8388608) expect(slice).toHaveBeenCalledTimes(2);
	});
	it('TC-022: menolak metadata yang rusak dan enkripsi tanpa memakai bukti sebagian', async () => {
		const bytes = archive(apk);
		const end = bytes.length - 22;
		const directory = bytes.readUInt32LE(end + 16);
		for (const at of [
			end + 16,
			end + 12,
			end + 10,
			directory,
			directory + 28,
			directory + 42,
			directory + 20,
			30,
			6,
			directory + 8
		]) {
			const edited = Buffer.from(bytes);
			edited[at] ^= 1;
			expect(await identify(edited), `byte ${at}`).toMatchObject({
				format: 'unknown',
				status: 'unknown'
			});
		}
		expect((await identify(bytes.subarray(0, end))).evidence).toBe('corrupted');
	});
});

describe('Pemeriksaan nama file', () => {
	it.each([
		['写真.JpEg', 'jpg', 'match'],
		['laporan.final.JPG', 'jpg', 'match'],
		['README', null, 'no_extension'],
		['.gitignore', null, 'no_extension'],
		['file.', null, 'no_extension'],
		['x'.repeat(250) + '.png', 'png', 'mismatch']
	])('%s', (name, normalizedExtension, comparison) => {
		expect(analyzeExtension(String(name), identified('jpeg'))).toMatchObject({
			normalizedExtension,
			comparison,
			misleadingDoubleExtension: false
		});
	});
	it('TC-003/045: kategori ditentukan format tujuan dan bukti', () => {
		for (const format of ['apk', 'exe', 'elf'] as const)
			expect(analyzeExtension('uji.jpg', identified(format)).finding).toBe('suspicious');
		expect(analyzeExtension('a.png', identified('jpeg')).finding).toBe('informational');
		for (const name of ['a.jpg', 'a.docx', 'a.apk'])
			expect(analyzeExtension(name, identified('zip')).comparison).toBe('not_comparable');
	});
	it('TC-017/027: nama mengubah temuan, hash tetap sama', async () => {
		const a = new File([archive(apk)], 'UNDANGAN.PDF.APK');
		const b = new File([a], 'undangan.jpg');
		expect(analyzeExtension(a.name, await identifyFile(a))).toMatchObject({
			comparison: 'match',
			misleadingDoubleExtension: true
		});
		expect(analyzeExtension(b.name, await identifyFile(b))).toMatchObject({
			comparison: 'mismatch',
			misleadingDoubleExtension: false
		});
		expect((await hashBlobIncremental(a)).sha256).toBe((await hashBlobIncremental(b)).sha256);
	});
});
