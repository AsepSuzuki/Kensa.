import { describe, expect, it } from 'vitest';
import { KensaController } from '$lib/state/kensa.svelte';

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

	it('tidak memulai analisis demo untuk pilihan file asli', () => {
		const controller = new KensaController(false);
		controller.acceptFiles([new File(['isi'], 'dokumen.txt')]);

		controller.startAnalysis();

		expect(controller.screen).toBe('selected');
		expect(controller.progressPhase).toBe('idle');
		expect(controller.progress).toBe(0);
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
