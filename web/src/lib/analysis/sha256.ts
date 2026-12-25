import { createSHA256 } from 'hash-wasm';
import { HASH_CHUNK_SIZE, SHA256_HEX_PATTERN } from './constants';
import type { LocalAnalysisErrorCode } from './types';

export class LocalAnalysisFailure extends Error {
	readonly code: LocalAnalysisErrorCode;

	constructor(code: LocalAnalysisErrorCode, message: string) {
		super(message);
		this.name = 'LocalAnalysisFailure';
		this.code = code;
	}
}

export function isSha256Hex(value: string): boolean {
	return SHA256_HEX_PATTERN.test(value);
}

export function normalizeSha256(value: string): string {
	return value.trim().toLowerCase();
}

export interface IncrementalHashOptions {
	chunkSize?: number;
	onProgress?: (bytesProcessed: number, totalBytes: number) => void;
}

export interface IncrementalHashResult {
	sha256: string;
	bytesProcessed: number;
	totalBytes: number;
}

export async function hashBlobIncremental(
	blob: Blob,
	options: IncrementalHashOptions = {}
): Promise<IncrementalHashResult> {
	const totalBytes = blob.size;
	const chunkSize = options.chunkSize ?? HASH_CHUNK_SIZE;

	if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
		throw new LocalAnalysisFailure('hash', 'Ukuran chunk hashing tidak valid.');
	}

	let hasher: Awaited<ReturnType<typeof createSha256Hasher>>;
	try {
		hasher = await createSha256Hasher();
	} catch (error) {
		if (error instanceof LocalAnalysisFailure) throw error;
		throw new LocalAnalysisFailure('hash', 'Penghitung SHA-256 gagal disiapkan.');
	}

	let offset = 0;

	while (offset < totalBytes) {
		const end = Math.min(offset + chunkSize, totalBytes);
		let buffer: ArrayBuffer;

		try {
			buffer = await blob.slice(offset, end).arrayBuffer();
		} catch {
			throw new LocalAnalysisFailure('file_read', 'Sebagian file tidak dapat dibaca.');
		}

		const chunk = new Uint8Array(buffer);
		if (chunk.byteLength === 0) {
			throw new LocalAnalysisFailure('file_read', 'File berhenti terbaca sebelum selesai.');
		}

		try {
			hasher.update(chunk);
		} catch {
			throw new LocalAnalysisFailure('hash', 'Penghitungan SHA-256 gagal di tengah proses.');
		}

		offset += chunk.byteLength;
		options.onProgress?.(offset, totalBytes);
	}

	let digest: string;
	try {
		digest = hasher.digest('hex');
	} catch {
		throw new LocalAnalysisFailure('hash', 'Hasil SHA-256 gagal diselesaikan.');
	}

	const sha256 = normalizeSha256(digest);
	if (!isSha256Hex(sha256)) {
		throw new LocalAnalysisFailure(
			'invalid_result',
			'Hasil SHA-256 bukan 64 karakter heksadesimal.'
		);
	}

	return { sha256, bytesProcessed: offset, totalBytes };
}

async function createSha256Hasher() {
	try {
		const hasher = await createSHA256();
		hasher.init();
		return hasher;
	} catch {
		throw new LocalAnalysisFailure('library', 'Library SHA-256 gagal dimuat.');
	}
}
