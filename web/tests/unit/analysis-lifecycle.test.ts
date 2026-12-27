import { afterEach, describe, expect, it, vi } from 'vitest';
import { KensaController } from '$lib/state/kensa.svelte';
import { LocalAnalysisService } from '$lib/analysis/local-analysis';
import { LocalAnalysisFailure } from '$lib/analysis/sha256';
import { FakeWorker, HASH_A, HASH_B, completeMessage } from '../fixtures/fake-worker';

function setup(options: { preview?: boolean; timeoutMs?: number } = {}) {
	const workers: FakeWorker[] = [];
	const service = new LocalAnalysisService({
		timeoutMs: options.timeoutMs,
		createWorker: () => {
			const worker = new FakeWorker();
			workers.push(worker);
			return worker;
		}
	});
	const controller = new KensaController(options.preview ?? false, { analysisService: service });
	return { controller, workers };
}

function makeFile(content = 'abc', name = 'dokumen.txt'): File {
	return new File([content], name, { type: 'text/plain' });
}

function startLocal(controller: KensaController, file = makeFile()) {
	controller.acceptFiles([file]);
	controller.startAnalysis();
}

function emitComplete(worker: FakeWorker, sha256 = HASH_A) {
	const request = worker.requests[worker.requests.length - 1];
	const totalBytes = request?.file.size ?? 3;
	worker.emit(completeMessage(worker.latestJobId(), sha256, totalBytes));
}

afterEach(() => {
	vi.useRealTimers();
});

describe('Analysis lifecycle terintegrasi', () => {
	it('membuat Worker hanya saat dimulai, lalu menghentikannya setelah sukses', () => {
		const { controller, workers } = setup();
		controller.acceptFiles([makeFile()]);
		expect(workers).toHaveLength(0);
		expect(controller.analysisState.status).toBe('selected');

		controller.startAnalysis();
		expect(workers).toHaveLength(1);
		expect(controller.analysisState.status).toBe('analyzing');
		expect(controller.screen).toBe('progress');

		emitComplete(workers[0], HASH_A);
		expect(workers[0].terminated).toBe(1);
		expect(controller.analysisState).toMatchObject({
			status: 'local_ready',
			result: { sha256: HASH_A }
		});
		expect(controller.screen).toBe('report');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.selection?.source).toBe('local');
		if (controller.selection?.source === 'local') expect(controller.selection.file).toBeNull();
		controller.destroy();
	});

	it('membuka detail dan kembali dengan identitas laporan yang sama tanpa Worker baru', () => {
		const { controller, workers } = setup();
		controller.acceptFiles([new File(['abc'], 'catatan.txt')]);
		controller.startAnalysis();
		const worker = workers[0];
		worker.emit(completeMessage(worker.latestJobId(), HASH_A, 3));
		const reportState = controller.analysisState;

		controller.openDetection();
		expect(controller.screen).toBe('report');
		controller.openDetails();
		expect(controller.screen).toBe('details');
		controller.backToReport();
		expect(controller.screen).toBe('report');
		expect(controller.analysisState).toBe(reportState);
		expect(workers).toHaveLength(1);
		controller.destroy();
	});

	it('menghentikan Worker setelah error lokal dan menyediakan retry dengan identitas baru', () => {
		const { controller, workers } = setup();
		const file = makeFile();
		startLocal(controller, file);
		const firstAnalysisId =
			controller.analysisState.status === 'analyzing' ? controller.analysisState.analysisId : '';
		const firstJobId = workers[0].latestJobId();
		workers[0].emit({
			type: 'error',
			jobId: firstJobId,
			code: 'file_read',
			message: 'Sebagian isi file tidak dapat dibaca.'
		});

		expect(workers[0].terminated).toBe(1);
		expect(controller.analysisState).toMatchObject({
			status: 'failed',
			error: { code: 'file_read' }
		});
		if (controller.analysisState.status === 'failed') {
			expect(controller.analysisState.file).toBe(file);
		}
		expect(controller.canRetryLocal).toBe(true);

		controller.retryLocalAnalysis();
		expect(workers).toHaveLength(2);
		const secondAnalysisId =
			controller.analysisState.status === 'analyzing' ? controller.analysisState.analysisId : '';
		expect(secondAnalysisId).not.toBe(firstAnalysisId);
		expect(workers[1].latestJobId()).not.toBe(firstJobId);
		expect(controller.localError).toBeNull();
		expect(controller.progressBytes).toBe(0);

		emitComplete(workers[1], HASH_B);
		expect(controller.localHash?.sha256).toBe(HASH_B);
		expect(controller.screen).toBe('report');
		controller.destroy();
	});

	it('menghentikan Worker saat timeout 30 detik dan membersihkan timer', () => {
		vi.useFakeTimers();
		const { controller, workers } = setup();
		startLocal(controller);
		expect(vi.getTimerCount()).toBe(1);

		vi.advanceTimersByTime(29_999);
		expect(controller.analysisState.status).toBe('analyzing');
		vi.advanceTimersByTime(1);

		expect(workers[0].terminated).toBe(1);
		expect(controller.analysisState).toMatchObject({
			status: 'failed',
			error: { code: 'timeout' }
		});
		expect(vi.getTimerCount()).toBe(0);
		controller.destroy();
	});

	it('membatalkan saat pemeriksaan struktur ZIP dan hashing, lalu mengabaikan hasil terlambat', () => {
		const { controller, workers } = setup();
		startLocal(controller);
		const jobId = workers[0].latestJobId();
		workers[0].emit({ type: 'stage', stage: 'inspecting_container', jobId });
		expect(controller.inspectedContainer).toBe(true);
		expect(controller.localStage).toBe('inspecting_container');

		const lateHandler = workers[0].onmessage;
		controller.cancelAnalysis();
		expect(workers[0].terminated).toBe(1);
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		expect(controller.screen).toBe('cancelled');
		expect(controller.selection).toBeNull();
		expect(controller.localHash).toBeNull();

		lateHandler?.(
			new MessageEvent('message', {
				data: completeMessage(jobId, HASH_A)
			})
		);
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		expect(controller.localHash).toBeNull();
		controller.cancelAnalysis();
		expect(controller.analysisState).toEqual({ status: 'cancelled' });
		controller.destroy();
	});

	it('Clear Results menghentikan proses aktif, membersihkan hasil, dan aman diulang', () => {
		const { controller, workers } = setup();
		startLocal(controller);
		const jobId = workers[0].latestJobId();
		const lateHandler = workers[0].onmessage;

		controller.clearResults();
		expect(workers[0].terminated).toBe(1);
		expect(controller.analysisState).toEqual({ status: 'idle' });
		expect(controller.screen).toBe('scanner');
		expect(controller.selection).toBeNull();
		expect(controller.localHash).toBeNull();
		expect(controller.errorMessage).toBe('');
		expect(controller.toast?.message).toBe('Hasil pemeriksaan dihapus dari sesi ini.');

		lateHandler?.(new MessageEvent('message', { data: completeMessage(jobId, HASH_A) }));
		controller.clearResults();
		controller.clearResults();
		expect(controller.analysisState).toEqual({ status: 'idle' });
		controller.destroy();
	});

	it('mengganti file saat hashing menghentikan Worker lama dan tidak mencampur hasil', () => {
		const { controller, workers } = setup();
		startLocal(controller, makeFile('isi file A', 'a.txt'));
		const workerA = workers[0];
		const analysisA =
			controller.analysisState.status === 'analyzing' ? controller.analysisState.analysisId : '';
		const jobA = workerA.latestJobId();
		const staleHandler = workerA.onmessage;
		workerA.emit({
			type: 'progress',
			jobId: jobA,
			bytesProcessed: 4,
			totalBytes: 10
		});

		controller.acceptFiles([makeFile('isi file B', 'b.txt')]);
		expect(workerA.terminated).toBe(1);
		expect(controller.analysisState).toMatchObject({
			status: 'selected',
			metadata: { name: 'b.txt' }
		});
		const analysisB =
			controller.analysisState.status === 'selected' ? controller.analysisState.analysisId : '';
		expect(analysisB).not.toBe(analysisA);

		controller.startAnalysis();
		expect(workers).toHaveLength(2);
		expect(controller.progress).toBe(0);
		expect(controller.progressBytes).toBe(0);

		staleHandler?.(new MessageEvent('message', { data: completeMessage(jobA, HASH_A) }));
		expect(controller.analysisState.status).toBe('analyzing');
		expect(controller.localHash).toBeNull();
		expect(controller.progressBytes).toBe(0);

		emitComplete(workers[1], HASH_B);
		expect(controller.localHash?.sha256).toBe(HASH_B);
		expect(controller.localHash?.sha256).not.toBe(HASH_A);
		expect(controller.selection?.metadata.name).toBe('b.txt');
		controller.destroy();
	});

	it('error lama setelah pemeriksaan baru berhasil tidak muncul kembali', () => {
		const { controller, workers } = setup();
		startLocal(controller, makeFile('A', 'a.txt'));
		const workerA = workers[0];
		const jobA = workerA.latestJobId();
		const staleHandler = workerA.onmessage;

		controller.cancelAnalysis();
		startLocal(controller, makeFile('B', 'b.txt'));
		emitComplete(workers[1], HASH_B);
		expect(controller.localHash?.sha256).toBe(HASH_B);

		staleHandler?.(
			new MessageEvent('message', {
				data: { type: 'error', jobId: jobA, code: 'file_read', message: 'Error lama.' }
			})
		);
		expect(controller.analysisState.status).toBe('local_ready');
		expect(controller.localHash?.sha256).toBe(HASH_B);
		expect(controller.localError).toBeNull();
		controller.destroy();
	});

	it('timeout percobaan lama setelah retry tidak menghentikan percobaan baru (RC-004)', () => {
		vi.useFakeTimers();
		const { controller, workers } = setup({ timeoutMs: 100 });
		startLocal(controller, makeFile('A', 'a.txt'));
		const firstWorker = workers[0];
		const firstJobId = firstWorker.latestJobId();
		const firstHandler = firstWorker.onmessage;
		firstWorker.emit({
			type: 'error',
			jobId: firstJobId,
			code: 'file_read',
			message: 'Gagal.'
		});
		controller.retryLocalAnalysis();
		expect(workers).toHaveLength(2);
		expect(controller.analysisState.status).toBe('analyzing');

		firstHandler?.(
			new MessageEvent('message', {
				data: { type: 'error', jobId: firstJobId, code: 'timeout', message: 'Lama.' }
			})
		);
		vi.advanceTimersByTime(99);
		expect(controller.analysisState.status).toBe('analyzing');
		emitComplete(workers[1], HASH_B);
		expect(controller.analysisState.status).toBe('local_ready');
		expect(vi.getTimerCount()).toBe(0);
		controller.destroy();
	});

	it('klik ganda Mulai hanya membuat satu Worker (RC-006)', () => {
		const { controller, workers } = setup();
		controller.acceptFiles([makeFile()]);
		controller.startAnalysis();
		controller.startAnalysis();
		controller.startAnalysis();
		expect(workers).toHaveLength(1);
		expect(workers[0].requests).toHaveLength(1);
		controller.destroy();
	});

	it('menghentikan Worker saat file diganti, controller dihancurkan, dan callback lama diabaikan', () => {
		const { controller, workers } = setup();
		controller.acceptFiles([makeFile('A', 'a.txt')]);
		controller.startAnalysis();
		const workerA = workers[0];
		const jobA = workerA.latestJobId();
		const staleHandler = workerA.onmessage;

		controller.acceptFiles([makeFile('B', 'b.txt')]);
		expect(workerA.terminated).toBe(1);

		controller.startAnalysis();
		const workerB = workers[1];
		const jobB = workerB.latestJobId();
		const handlerB = workerB.onmessage;
		controller.destroy();
		expect(workerB.terminated).toBe(1);
		expect(controller.analysisState).toEqual({ status: 'idle' });

		handlerB?.(new MessageEvent('message', { data: completeMessage(jobB, HASH_B) }));
		staleHandler?.(new MessageEvent('message', { data: completeMessage(jobA, HASH_A) }));
		expect(controller.analysisState).toEqual({ status: 'idle' });
		expect(controller.localHash).toBeNull();
	});

	it('memetakan kegagalan browser/Worker ke state failed tanpa fallback fixture', () => {
		const workers: FakeWorker[] = [];
		const unsupported = new LocalAnalysisService({
			createWorker: () => {
				throw new LocalAnalysisFailure('unsupported', 'Browser tidak mendukung Worker.');
			}
		});
		const controller = new KensaController(true, { analysisService: unsupported });
		startLocal(controller);
		expect(controller.analysisState).toMatchObject({
			status: 'failed',
			error: { code: 'unsupported' }
		});
		expect(controller.canRetryLocal).toBe(false);
		expect(controller.screen).toBe('progress');
		expect(controller.selection?.source).toBe('local');
		expect(controller.scenarioId).toBe('suspicious');
		expect(workers).toHaveLength(0);

		controller.clearResults();
		expect(controller.analysisState.status).toBe('idle');
		controller.destroy();
	});

	it('mengabaikan pilihan tidak valid sambil mempertahankan state bersih', () => {
		const { controller, workers } = setup();
		controller.acceptFiles([new File([], 'kosong.txt')]);
		expect(controller.analysisState.status).toBe('idle');
		expect(controller.selection).toBeNull();
		expect(controller.errorMessage).toContain('File kosong');
		expect(workers).toHaveLength(0);

		controller.acceptFiles([makeFile('a'), makeFile('b')]);
		expect(controller.analysisState.status).toBe('idle');
		expect(controller.errorMessage).toContain('satu file');
		controller.destroy();
	});

	it('memakai identitas baru saat file yang sama dipilih kembali setelah Clear Results', () => {
		const { controller, workers } = setup();
		const file = makeFile();
		startLocal(controller, file);
		const firstAnalysis =
			controller.analysisState.status === 'analyzing' ? controller.analysisState.analysisId : '';
		const firstJob = workers[0].latestJobId();
		emitComplete(workers[0], HASH_A);

		controller.clearResults();
		startLocal(controller, file);
		const secondAnalysis =
			controller.analysisState.status === 'analyzing' ? controller.analysisState.analysisId : '';
		expect(secondAnalysis).not.toBe(firstAnalysis);
		expect(workers[1].latestJobId()).not.toBe(firstJob);
		emitComplete(workers[1], HASH_B);
		expect(controller.localHash?.sha256).toBe(HASH_B);
		controller.destroy();
	});

	it('memisahkan timer pratinjau dari Worker aktual dan membersihkan timer saat batal', () => {
		vi.useFakeTimers();
		const { controller, workers } = setup({ preview: true });
		controller.selectFixture('high-risk');
		controller.startAnalysis();
		expect(controller.screen).toBe('progress');
		expect(workers).toHaveLength(0);
		expect(vi.getTimerCount()).toBeGreaterThan(0);

		controller.acceptFiles([makeFile()]);
		expect(vi.getTimerCount()).toBe(0);
		expect(controller.analysisState.status).toBe('selected');
		expect(controller.selection?.source).toBe('local');

		controller.startAnalysis();
		expect(workers).toHaveLength(1);
		emitComplete(workers[0], HASH_A);
		expect(controller.localHash?.sha256).toBe(HASH_A);
		controller.destroy();

		controller.selectFixture('suspicious');
		controller.startAnalysis();
		expect(vi.getTimerCount()).toBeGreaterThan(0);
		controller.cancelAnalysis();
		expect(vi.getTimerCount()).toBe(0);
		expect(controller.screen).toBe('cancelled');
	});
});
