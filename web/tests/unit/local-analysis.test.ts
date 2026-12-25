import { unknownText } from '../fixtures/identification';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	LocalAnalysisService,
	localAnalysisErrorMessage,
	type AnalysisWorker
} from '$lib/analysis/local-analysis';
import { LocalAnalysisFailure } from '$lib/analysis/sha256';
import { LOCAL_ANALYSIS_TIMEOUT_MS } from '$lib/analysis/constants';
import type {
	HashWorkerRequest,
	LocalAnalysisCallbacks,
	LocalAnalysisError,
	LocalAnalysisProgress,
	LocalAnalysisResult
} from '$lib/analysis/types';

const HASH = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const HASH_2 = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

class FakeWorker implements AnalysisWorker {
	readonly requests: HashWorkerRequest[] = [];
	terminated = 0;
	onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
	onerror: ((event: ErrorEvent) => void) | null = null;
	onmessageerror: ((event: MessageEvent<unknown>) => void) | null = null;

	postMessage(message: HashWorkerRequest): void {
		this.requests.push(message);
	}

	terminate(): void {
		this.terminated += 1;
	}

	emit(data: unknown): void {
		this.onmessage?.({ data } as MessageEvent<unknown>);
	}
}

function makeFile(size = 3, name = 'abc.txt'): File {
	return new File([new Uint8Array(size)], name);
}

function makeService(options: { timeoutMs?: number; workers?: FakeWorker[] } = {}) {
	const workers = options.workers ?? [];
	let now = 0;
	const service = new LocalAnalysisService({
		timeoutMs: options.timeoutMs,
		createWorker: () => {
			const worker = new FakeWorker();
			workers.push(worker);
			return worker;
		},
		now: () => now
	});
	return {
		service,
		workers,
		advance: (ms: number) => {
			now += ms;
		}
	};
}

function collect() {
	const progress: LocalAnalysisProgress[] = [];
	const errors: LocalAnalysisError[] = [];
	const results: LocalAnalysisResult[] = [];
	const callbacks: LocalAnalysisCallbacks = {
		onProgress: (value) => progress.push(value),
		onError: (value) => errors.push(value),
		onComplete: (value) => results.push(value)
	};
	return { progress, errors, results, callbacks };
}

describe('LocalAnalysisService', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('menjalankan satu job, meneruskan progres, dan menutup Worker setelah selesai', () => {
		const { service, workers, advance } = makeService();
		const { progress, errors, results, callbacks } = collect();
		const file = makeFile(10);

		expect(service.start(file, callbacks)).toBe(true);
		expect(service.isActive).toBe(true);
		const worker = workers[0];
		expect(worker.requests).toHaveLength(1);
		const jobId = worker.requests[0].jobId;
		expect(worker.requests[0]).toEqual({ type: 'start', jobId, file });

		worker.emit({ type: 'progress', jobId, bytesProcessed: 5, totalBytes: 10 });
		worker.emit({ type: 'progress', jobId, bytesProcessed: 2, totalBytes: 10 });
		worker.emit({ type: 'progress', jobId, bytesProcessed: 10, totalBytes: 10 });
		advance(12);
		worker.emit({
			...unknownText,
			type: 'complete',
			jobId,
			sha256: HASH,
			bytesProcessed: 10,
			totalBytes: 10
		});

		expect(progress.map((item) => [item.bytesProcessed, item.percent])).toEqual([
			[5, 50],
			[5, 50],
			[10, 100]
		]);
		expect(results).toEqual([
			{ ...unknownText, sha256: HASH, bytesProcessed: 10, totalBytes: 10, durationMs: 12 }
		]);
		expect(errors).toEqual([]);
		expect(service.isActive).toBe(false);
		expect(worker.terminated).toBe(1);
		expect(worker.onmessage).toBeNull();

		worker.emit({ type: 'complete', jobId, sha256: HASH_2, bytesProcessed: 10, totalBytes: 10 });
		expect(results).toHaveLength(1);
	});

	it('menolak job kedua selama job pertama masih aktif', () => {
		const { service, workers } = makeService();
		const first = collect();
		const second = collect();

		expect(service.start(makeFile(3), first.callbacks)).toBe(true);
		expect(service.start(makeFile(4), second.callbacks)).toBe(false);
		expect(workers).toHaveLength(1);
		expect(workers[0].requests).toHaveLength(1);
		expect(second.errors).toEqual([]);
	});

	it('timeout 30 detik menghentikan Worker dan tidak menerima hasil terlambat', () => {
		const { service, workers } = makeService();
		const { errors, results, callbacks } = collect();
		expect(LOCAL_ANALYSIS_TIMEOUT_MS).toBe(30_000);

		service.start(makeFile(5), callbacks);
		const worker = workers[0];
		const jobId = worker.requests[0].jobId;

		vi.advanceTimersByTime(29_999);
		worker.emit({ type: 'stage', jobId, stage: 'hashing' });
		expect(errors).toEqual([]);
		vi.advanceTimersByTime(1);

		expect(errors).toHaveLength(1);
		expect(errors[0].code).toBe('timeout');
		expect(errors[0].message).toBe(localAnalysisErrorMessage('timeout'));
		expect(workers[0].terminated).toBe(1);
		expect(service.isActive).toBe(false);

		worker.emit({ type: 'complete', jobId, sha256: HASH, bytesProcessed: 5, totalBytes: 5 });
		expect(results).toEqual([]);
	});

	it('pembatalan menghentikan Worker tanpa callback dan job baru memakai jobId baru', () => {
		const { service, workers } = makeService();
		const first = collect();
		const second = collect();

		service.start(makeFile(3), first.callbacks);
		service.cancel();
		service.cancel();

		expect(workers[0].terminated).toBe(1);
		expect(service.isActive).toBe(false);
		expect(first.errors).toEqual([]);
		expect(first.results).toEqual([]);

		service.start(makeFile(3), second.callbacks);
		expect(workers).toHaveLength(2);
		expect(workers[1].requests[0].jobId).not.toBe(workers[0].requests[0].jobId);
	});

	it('menolak hash tidak valid atau byte yang tidak lengkap', () => {
		const { service, workers } = makeService();
		const { errors, results, callbacks } = collect();
		service.start(makeFile(4), callbacks);
		const worker = workers[0];
		const jobId = worker.requests[0].jobId;

		worker.emit({
			...unknownText,
			type: 'complete',
			jobId,
			sha256: 'bukan-hash',
			bytesProcessed: 4,
			totalBytes: 4
		});
		expect(results).toEqual([]);
		expect(errors[0].code).toBe('invalid_result');
		expect(worker.terminated).toBe(1);

		const second = collect();
		service.start(makeFile(4), second.callbacks);
		const jobId2 = workers[1].requests[0].jobId;
		workers[1].emit({
			...unknownText,
			type: 'complete',
			jobId: jobId2,
			sha256: HASH,
			bytesProcessed: 3,
			totalBytes: 4
		});
		expect(second.errors[0].code).toBe('invalid_result');
	});

	it.each([
		{ identification: null },
		{ identification: { format: 'apk', status: 'identified', evidence: 'jpeg' } },
		{ identification: { format: 'html', status: 'identified', evidence: 'html' } },
		{ extensionAnalysis: { ...unknownText.extensionAnalysis, finding: 'suspicious' } },
		{ extensionAnalysis: { ...unknownText.extensionAnalysis, originalExtension: 'apk' } }
	])('menolak hasil identifikasi atau ekstensi yang tidak konsisten: %o', (invalid) => {
		const { service, workers } = makeService();
		const { callbacks, errors, results } = collect();
		service.start(makeFile(), callbacks);
		workers[0].emit({
			...unknownText,
			...invalid,
			type: 'complete',
			jobId: workers[0].requests[0].jobId,
			sha256: HASH,
			bytesProcessed: 3,
			totalBytes: 3
		});
		expect(results).toEqual([]);
		expect(errors[0].code).toBe('invalid_result');
	});

	it('mengabaikan pesan dengan jobId lama dan pesan rusak', () => {
		const { service, workers } = makeService();
		const { progress, errors, results, callbacks } = collect();
		service.start(makeFile(4), callbacks);
		const worker = workers[0];
		const jobId = worker.requests[0].jobId;

		worker.emit({ type: 'progress', jobId: 'job-lama', bytesProcessed: 4, totalBytes: 4 });
		worker.emit({
			type: 'complete',
			jobId: 'job-lama',
			sha256: HASH,
			bytesProcessed: 4,
			totalBytes: 4
		});
		worker.emit({ type: 'progress', jobId, bytesProcessed: -2, totalBytes: 4 });
		worker.emit(null);

		expect(progress).toEqual([]);
		expect(results).toEqual([]);
		expect(errors).toEqual([]);
		expect(service.isActive).toBe(true);
	});

	it('menangani kegagalan Worker dan error dari Worker', () => {
		const { service, workers } = makeService();
		const runtime = collect();
		service.start(makeFile(4), runtime.callbacks);
		workers[0].onerror?.({} as ErrorEvent);
		expect(runtime.errors[0].code).toBe('worker_runtime');
		expect(workers[0].terminated).toBe(1);

		const workerError = collect();
		service.start(makeFile(4), workerError.callbacks);
		const worker = workers[1];
		const jobId = worker.requests[0].jobId;
		worker.emit({ type: 'error', jobId, code: 'file_read', message: 'gagal' });
		expect(workerError.errors[0].code).toBe('file_read');
		expect(worker.terminated).toBe(1);
	});

	it('melaporkan Worker tidak didukung atau gagal dibuat', () => {
		const unsupported = new LocalAnalysisService({
			createWorker: () => {
				throw new LocalAnalysisFailure('unsupported', 'tidak didukung');
			}
		});
		const errors: LocalAnalysisError[] = [];
		expect(unsupported.start(makeFile(1), { onError: (error) => errors.push(error) })).toBe(false);
		expect(errors[0].code).toBe('unsupported');
		expect(unsupported.isActive).toBe(false);

		const broken = new LocalAnalysisService({
			createWorker: () => {
				throw new Error('boom');
			}
		});
		const brokenErrors: LocalAnalysisError[] = [];
		expect(broken.start(makeFile(1), { onError: (error) => brokenErrors.push(error) })).toBe(false);
		expect(brokenErrors[0].code).toBe('worker_start');
	});

	it('destroy membatalkan job aktif dan menolak job baru', () => {
		const { service, workers } = makeService();
		const { callbacks } = collect();
		service.start(makeFile(2), callbacks);
		service.destroy();
		expect(workers[0].terminated).toBe(1);
		expect(service.start(makeFile(2), callbacks)).toBe(false);
		expect(workers).toHaveLength(1);
	});
});
