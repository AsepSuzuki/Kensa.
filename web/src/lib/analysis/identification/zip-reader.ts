import { readBlobRange } from './magic-bytes';
import {
	MAX_ZIP_CENTRAL_DIRECTORY_BYTES,
	MAX_ZIP_EOCD,
	MAX_ZIP_EOCD_SEARCH_BYTES,
	MAX_ZIP_ENTRIES,
	ZIP_CENTRAL_HEADER_MIN,
	ZIP_LOCAL_HEADER_MIN
} from './constants';

type Failure =
	'corrupted' | 'encrypted' | 'too_many_entries' | 'directory_too_large' | 'unsupported';
type Inspection = { ok: true } | { ok: false; code: Failure };

function fail(code: Failure): Inspection {
	return { ok: false, code };
}

function fields(bytes: Uint8Array) {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
	return {
		u16: (at: number) => view.getUint16(at, true),
		u32: (at: number) => view.getUint32(at, true)
	};
}

interface Entry {
	offset: number;
	name: Uint8Array;
	flags: number;
	method: number;
	compressed: number;
}

// Cek konsistensi header lokal sebelum memakai satu pun nama sebagai bukti.
// Satu jendela kecil dipakai ulang untuk entri yang berdekatan.
async function checkLocalHeaders(
	file: Blob,
	entries: Entry[],
	directoryOffset: number
): Promise<Inspection> {
	entries.sort((a, b) => a.offset - b.offset);
	let base = 0;
	let window = new Uint8Array(0);
	for (const [i, entry] of entries.entries()) {
		const { offset, name, flags, method, compressed } = entry;
		const next = entries[i + 1]?.offset ?? directoryOffset;
		const headerEnd = offset + ZIP_LOCAL_HEADER_MIN + name.length;
		if (next > directoryOffset || headerEnd + compressed > next) return fail('corrupted');
		if (headerEnd > base + window.length) {
			base = offset;
			window = await readBlobRange(
				file,
				base,
				Math.min(65536 + ZIP_LOCAL_HEADER_MIN, directoryOffset - base)
			);
		}
		const local = window.subarray(offset - base);
		const { u16, u32 } = fields(local);
		if (u32(0) !== 0x04034b50 || u16(26) !== name.length) return fail('corrupted');
		if (u16(6) & 0x2041) return fail('encrypted');
		if (
			flags !== u16(6) ||
			method !== u16(8) ||
			(!(flags & 8) && compressed !== u32(18)) ||
			headerEnd + u16(28) + compressed > next ||
			!name.every((byte, j) => byte === local[ZIP_LOCAL_HEADER_MIN + j])
		)
			return fail('corrupted');
	}
	return { ok: true };
}

export async function inspectZipContainer(
	file: Blob,
	{ onEntryName }: { onEntryName: (name: string) => void }
): Promise<Inspection> {
	// End of central directory (EOCD) beserta komentar maksimal 65.535 byte.
	const length = Math.min(file.size, MAX_ZIP_EOCD_SEARCH_BYTES);
	const start = file.size - length;
	const tail = fields(await readBlobRange(file, start, length));
	let end = length - MAX_ZIP_EOCD;
	for (; end >= 0; end--) {
		if (tail.u32(end) === 0x06054b50 && end + MAX_ZIP_EOCD + tail.u16(end + 20) === length) break;
	}
	if (end < 0) return fail('corrupted');
	const count = tail.u16(end + 10);
	const size = tail.u32(end + 12);
	const offset = tail.u32(end + 16);
	if (
		count === 0xffff ||
		size === 0xffffffff ||
		offset === 0xffffffff ||
		tail.u16(end + 4) ||
		tail.u16(end + 6)
	)
		return fail('unsupported');
	if (count > MAX_ZIP_ENTRIES) return fail('too_many_entries');
	if (size > MAX_ZIP_CENTRAL_DIRECTORY_BYTES) return fail('directory_too_large');
	if (
		offset + size !== start + end ||
		tail.u16(end + 8) !== count ||
		size < count * ZIP_CENTRAL_HEADER_MIN
	)
		return fail('corrupted');
	if (!count) return !size && !offset ? { ok: true } : fail('corrupted');

	const directory = await readBlobRange(file, offset, size);
	const { u16, u32 } = fields(directory);
	const entries: Entry[] = [];
	let pos = 0;
	while (entries.length < count) {
		const nameStart = pos + ZIP_CENTRAL_HEADER_MIN;
		if (nameStart > size || u32(pos) !== 0x02014b50) return fail('corrupted');
		const flags = u16(pos + 8);
		const method = u16(pos + 10);
		if (flags & 0x2041 || method === 99) return fail('encrypted');
		if (u16(pos + 34)) return fail('unsupported');
		const nameLength = u16(pos + 28);
		const next = nameStart + nameLength + u16(pos + 30) + u16(pos + 32);
		if (!nameLength || next > size) return fail('corrupted');
		entries.push({
			offset: u32(pos + 42),
			name: directory.subarray(nameStart, nameStart + nameLength),
			flags,
			method,
			compressed: u32(pos + 20)
		});
		pos = next;
	}
	// Sisa hanya boleh berupa rekaman tanda tangan digital ZIP yang lengkap.
	if (
		pos !== size &&
		(pos + 6 > size || u32(pos) !== 0x05054b50 || pos + 6 + u16(pos + 4) !== size)
	)
		return fail('corrupted');
	const checked = await checkLocalHeaders(file, entries, offset);
	if (!checked.ok) return checked;
	const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
	for (const entry of entries) onEntryName(decoder.decode(entry.name));
	return { ok: true };
}
