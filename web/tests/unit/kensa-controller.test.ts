import { unknownText } from '../fixtures/identification';
import { describe, expect, it, vi } from 'vitest';
import { KensaController } from '$lib/state/kensa.svelte';
import { LocalAnalysisService, type AnalysisWorker } from '$lib/analysis/local-analysis';
import type { HashWorkerRequest } from '$lib/analysis/types';

const HASH_A = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const HASH_B = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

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

function createControllerWithWorker(preview = false) {
	const workers: FakeWorker[] = [];
	const service = new LocalAnalysisService({
		createWorker: () => {
			const worker = new FakeWorker();
			workers.push(worker);
			return worker;
		}
	});
	return { controller: new KensaController(preview, { analysisService: service }), workers };
}

describe('KensaController pemilihan file', () => {
	it('menyimpan referensi objek File asli beserta metadata', () => {
		const controller = new KensaController(false);
		const file = new File(['isi aman'], 'laporan akhir.pdf', { type: 'application/pdf' });

		controller.acceptFiles([file]);

		expect(controller.screen).toBe('selected');
		expect(controller.errorMessage).toBe('');
		expect(controller.selection?.source).toBe('local');
		if (controller.selection?.source === 'local') {
			expect(controller.selection.file).toBe(file);
		}
		expect(controller.selectedFile).toEqual({
			name: 'laporan akhir.pdf',
			sizeBytes: file.size,
			declaredType: 'application/pdf'
		});
	});

	it('menolak input tidak valid tanpa menyimpan pilihan', () => {
		const controller = new KensaController(false);

		controller.acceptFiles([new File([], 'kosong.txt')]);
		expect(controller.screen).toBe('scanner');
		expect(controller.selection).toBeNull();
		expect(controller.errorMessage).toContain('File kosong');

		controller.acceptFiles([new File(['a'], 'a.txt'), new File(['b'], 'b.txt')]);
		expect(controller.screen).toBe('scanner');
		expect(controller.selection).toBeNull();
		expect(controller.errorMessage).toContain('satu file');
	});

	it('melepaskan referensi saat ganti file, batal, simulasi, dan destroy', () => {
		const controller = new KensaController(false);
		const file = new File(['isi'], 'dokumen.txt', { type: 'text/plain' });

		controller.acceptFiles([file]);
		controller.goScanner();
		expect(controller.selection).toBeNull();
		expect(controller.screen).toBe('scanner');

		controller.acceptFiles([file]);
		controller.cancelAnalysis();
		expect(controller.selection).toBeNull();
		expect(controller.screen).toBe('cancelled');

		controller.acceptFiles([file]);
		controller.openSimulation();
		expect(controller.selection).toBeNull();
		expect(controller.screen).toBe('simulation');

		controller.goScanner();
		controller.acceptFiles([file]);
		controller.destroy();
		expect(controller.selection).toBeNull();
	});

	it('memulai analisis lokal, menampilkan progres byte aktual, lalu hash aktual di Detail File', () => {
		const { controller, workers } = createControllerWithWorker();
		const file = new File(['abc'], 'dokumen.txt', { type: 'text/plain' });

		controller.acceptFiles([file]);
		controller.startAnalysis();

		expect(controller.screen).toBe('progress');
		expect(controller.progressPhase).toBe('running');
		expect(controller.isAnalyzing).toBe(true);
		expect(workers).toHaveLength(1);
		const jobId = workers[0].requests[0].jobId;
		expect(workers[0].requests[0].file).toBe(file);

		workers[0].emit({ type: 'progress', jobId, bytesProcessed: 3, totalBytes: 3 });
		expect(controller.progress).toBe(100);
		expect(controller.progressBytes).toBe(3);
		expect(controller.progressTotalBytes).toBe(3);

		workers[0].emit({
			...unknownText,
			type: 'complete',
			jobId,
			sha256: HASH_A,
			bytesProcessed: 3,
			totalBytes: 3
		});

		expect(controller.screen).toBe('details');
		expect(controller.progressPhase).toBe('done');
		expect(controller.localHash?.sha256).toBe(HASH_A);
		expect(controller.selection?.source).toBe('local');
		expect(controller.selection?.metadata.name).toBe('dokumen.txt');
		if (controller.selection?.source === 'local') {
			expect(controller.selection.file).toBeNull();
		}
		expect(workers[0].terminated).toBe(1);
		controller.destroy();
	});

	it('mencegah dua proses aktif saat Mulai diklik dua kali', () => {
		const { controller, workers } = createControllerWithWorker();
		controller.acceptFiles([new File(['abc'], 'dokumen.txt')]);

		controller.startAnalysis();
		controller.startAnalysis();

		expect(workers).toHaveLength(1);
		expect(workers[0].requests).toHaveLength(1);
		controller.destroy();
	});

	it('membatalkan analisis lokal total dan mengabaikan hasil terlambat', () => {
		const { controller, workers } = createControllerWithWorker();
		const file = new File(['isi panjang'], 'panjang.txt');
		controller.acceptFiles([file]);
		controller.startAnalysis();
		const jobId = workers[0].requests[0].jobId;
		workers[0].emit({ type: 'progress', jobId, bytesProcessed: 4, totalBytes: 11 });

		controller.cancelAnalysis();

		expect(controller.screen).toBe('cancelled');
		expect(controller.selection).toBeNull();
		expect(controller.localHash).toBeNull();
		expect(controller.progress).toBe(0);
		expect(controller.progressPhase).toBe('idle');
		expect(workers[0].terminated).toBe(1);

		workers[0].emit({
			type: 'complete',
			jobId,
			sha256: HASH_A,
			bytesProcessed: 11,
			totalBytes: 11
		});
		expect(controller.localHash).toBeNull();
		expect(controller.screen).toBe('cancelled');
		controller.destroy();
	});

	it('menangani kegagalan Worker, mempertahankan retry, lalu berhasil dengan jobId baru', () => {
		const { controller, workers } = createControllerWithWorker();
		const file = new File(['abc'], 'dokumen.txt');
		controller.acceptFiles([file]);
		controller.startAnalysis();
		const firstJobId = workers[0].requests[0].jobId;

		workers[0].emit({ type: 'progress', jobId: firstJobId, bytesProcessed: 1, totalBytes: 3 });
		workers[0].emit({
			type: 'error',
			jobId: firstJobId,
			code: 'file_read',
			message: 'Sebagian file tidak dapat dibaca.'
		});

		expect(controller.screen).toBe('progress');
		expect(controller.progressPhase).toBe('error');
		expect(controller.localError?.code).toBe('file_read');
		expect(controller.canRetryLocal).toBe(true);
		expect(controller.selection?.source).toBe('local');
		if (controller.selection?.source === 'local') {
			expect(controller.selection.file).toBe(file);
		}

		controller.retryLocalAnalysis();

		expect(controller.progressPhase).toBe('running');
		expect(workers).toHaveLength(2);
		const secondJobId = workers[1].requests[0].jobId;
		expect(secondJobId).not.toBe(firstJobId);
		expect(controller.localError).toBeNull();

		workers[1].emit({
			...unknownText,
			type: 'complete',
			jobId: secondJobId,
			sha256: HASH_B,
			bytesProcessed: 3,
			totalBytes: 3
		});
		expect(controller.screen).toBe('details');
		expect(controller.localHash?.sha256).toBe(HASH_B);
		controller.destroy();
	});

	it('memilih file baru atau menghapus hasil membuang hash dan referensi lama', () => {
		const { controller, workers } = createControllerWithWorker();
		controller.acceptFiles([new File(['abc'], 'satu.txt')]);
		controller.startAnalysis();
		const jobId = workers[0].requests[0].jobId;
		workers[0].emit({
			...unknownText,
			type: 'complete',
			jobId,
			sha256: HASH_A,
			bytesProcessed: 3,
			totalBytes: 3
		});
		expect(controller.localHash?.sha256).toBe(HASH_A);

		controller.clearResults();
		expect(controller.screen).toBe('scanner');
		expect(controller.selection).toBeNull();
		expect(controller.localHash).toBeNull();

		controller.acceptFiles([new File(['isi baru'], 'dua.txt')]);
		expect(controller.toast).toBeNull();
		expect(controller.localHash).toBeNull();
		expect(controller.screen).toBe('selected');
		controller.destroy();
	});

	it('TC-044: hapus saat memeriksa ZIP menghentikan Worker dan membersihkan tahap', () => {
		const { controller, workers } = createControllerWithWorker();
		controller.acceptFiles([new File(['abc'], 'satu.txt')]);
		controller.startAnalysis();
		const jobId = workers[0].requests[0].jobId;
		const late = workers[0].onmessage;
		workers[0].emit({ type: 'stage', stage: 'inspecting_container', jobId });
		expect(controller.inspectedContainer).toBe(true);
		controller.clearResults();
		expect(workers[0].terminated).toBe(1);
		expect(controller.selection).toBeNull();
		controller.acceptFiles([new File(['abc'], 'dua.txt')]);
		controller.startAnalysis();
		late?.(
			new MessageEvent('message', {
				data: {
					...unknownText,
					type: 'complete',
					jobId,
					sha256: HASH_A,
					bytesProcessed: 3,
					totalBytes: 3
				}
			})
		);
		expect(controller.localStage).toBe('preparing');
		expect(controller.inspectedContainer).toBe(false);
		expect(controller.localHash).toBeNull();
		controller.destroy();
	});

	it('jalur fixture pratinjau tetap memakai simulasi progres sampai laporan', () => {
		vi.useFakeTimers();
		try {
			const { controller } = createControllerWithWorker(true);
			controller.selectFixture('high-risk');
			controller.startAnalysis();
			expect(controller.screen).toBe('progress');
			expect(controller.progressPhase).toBe('running');
			vi.advanceTimersByTime(2500);
			expect(controller.screen).toBe('report');
			expect(controller.progress).toBe(100);
			controller.destroy();
		} finally {
			vi.useRealTimers();
		}
	});

	it('tidak memetakan nama file ke skenario fixture', () => {
		const controller = new KensaController(true);
		controller.previewSetScenario('no-detection');
		const file = new File(['isi aman'], 'invoice-pembayaran.scr');

		controller.acceptFiles([file]);

		expect(controller.selection?.source).toBe('local');
		expect(controller.scenarioId).toBe('no-detection');
		expect(controller.screen).toBe('selected');
	});

	it('hanya memilih fixture dari pratinjau QA', () => {
		const regular = new KensaController(false);
		regular.selectFixture('high-risk');
		expect(regular.selection).toBeNull();
		expect(regular.screen).toBe('scanner');

		const preview = new KensaController(true);
		preview.selectFixture('high-risk');
		expect(preview.selection?.source).toBe('fixture');
		expect(preview.screen).toBe('selected');

		preview.selectFixture('sim-eicar');
		expect(preview.selection?.source).toBe('fixture');
		expect(preview.scenarioId).toBe('high-risk');
	});
});
