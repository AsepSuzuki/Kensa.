import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { HASH_CHUNK_SIZE } from '$lib/analysis/constants';
import { hashBlobIncremental, isSha256Hex, normalizeSha256 } from '$lib/analysis/sha256';

const REFERENCE = {
	empty: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
	abc: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
	hello: '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
} as const;

function referenceSha256(bytes: Uint8Array): string {
	return createHash('sha256').update(bytes).digest('hex');
}

function makeBytes(size: number): Uint8Array<ArrayBuffer> {
	const pattern = Uint8Array.from({ length: 4096 }, (_, index) => (index * 37 + 11) & 0xff);
	const bytes = new Uint8Array(new ArrayBuffer(size));
	for (let offset = 0; offset < size; offset += pattern.length) {
		bytes.set(pattern.subarray(0, Math.min(pattern.length, size - offset)), offset);
	}
	return bytes;
}

async function digestOf(size: number) {
	const bytes = makeBytes(size);
	const result = await hashBlobIncremental(new Blob([bytes]));
	return { bytes, result };
}

describe('hashBlobIncremental', () => {
	it('cocok dengan vektor referensi SHA-256 standar', async () => {
		expect((await hashBlobIncremental(new Blob([]))).sha256).toBe(REFERENCE.empty);
		expect((await hashBlobIncremental(new Blob(['abc']))).sha256).toBe(REFERENCE.abc);
		expect((await hashBlobIncremental(new Blob(['hello']))).sha256).toBe(REFERENCE.hello);
	});

	it('memakai chunk awal 2 MiB dan melaporkan progres byte aktual', async () => {
		expect(HASH_CHUNK_SIZE).toBe(2_097_152);
		const bytes = makeBytes(2_097_153);
		const progress: Array<[number, number]> = [];
		const result = await hashBlobIncremental(new Blob([bytes]), {
			onProgress: (processed, total) => progress.push([processed, total])
		});

		expect(progress).toEqual([
			[2_097_152, 2_097_153],
			[2_097_153, 2_097_153]
		]);
		expect(result.bytesProcessed).toBe(2_097_153);
		expect(result.totalBytes).toBe(2_097_153);
		expect(result.sha256).toBe(referenceSha256(bytes));
	});

	it.each([1, 2_097_151, 2_097_152, 2_097_153, 4_194_304, 4_194_305, 10_000_000, 100_000_000])(
		'cocok dengan referensi independen pada ukuran %i byte',
		// Termasuk pembuatan sampel 100 MB dan perhitungan kedua dengan node:crypto.
		{ timeout: 30_000 },
		async (size) => {
			const { bytes, result } = await digestOf(size);
			expect(result.sha256).toBe(referenceSha256(bytes));
			expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
			expect(result.bytesProcessed).toBe(size);
			expect(result.totalBytes).toBe(size);
		}
	);

	it('tidak bergantung pada nama file dan berubah bila isi berbeda', async () => {
		const a = new File(['isi yang sama'], 'pertama.txt');
		const b = new File(['isi yang sama'], 'kedua.bin');
		const c = new File(['isi yang beda'], 'pertama.txt');

		const hashA = (await hashBlobIncremental(a)).sha256;
		const hashB = (await hashBlobIncremental(b)).sha256;
		const hashC = (await hashBlobIncremental(c)).sha256;

		expect(hashA).toBe(hashB);
		expect(hashA).not.toBe(hashC);
		expect(hashA).toMatch(/^[a-f0-9]{64}$/);
	});

	it('menghasilkan hash sama dengan ukuran chunk lebih kecil', async () => {
		const bytes = makeBytes(10_000);
		const normal = await hashBlobIncremental(new Blob([bytes]));
		const small = await hashBlobIncremental(new Blob([bytes]), { chunkSize: 1024 });
		expect(small.sha256).toBe(normal.sha256);
		expect(small.sha256).toBe(referenceSha256(bytes));
	});
});

describe('validasi SHA-256', () => {
	it('menormalkan huruf besar dan spasi', () => {
		expect(normalizeSha256(`  ${REFERENCE.abc.toUpperCase()}\n`)).toBe(REFERENCE.abc);
	});

	it('menolak bentuk yang bukan 64 heksadesimal huruf kecil', () => {
		expect(isSha256Hex(REFERENCE.abc)).toBe(true);
		expect(isSha256Hex(REFERENCE.abc.toUpperCase())).toBe(false);
		expect(isSha256Hex(REFERENCE.abc.slice(1))).toBe(false);
		expect(isSha256Hex(`${REFERENCE.abc} `)).toBe(false);
		expect(isSha256Hex('z'.repeat(64))).toBe(false);
	});
});
