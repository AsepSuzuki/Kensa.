import HashWorker from '../workers/hash.worker.ts?worker&inline';
import { isFileIdentification } from './identification/types';
import { analyzeExtension } from './identification/extensions';
import { stageLabels, type LocalAnalysisStage } from './types';
import { LOCAL_ANALYSIS_TIMEOUT_MS } from './constants';
import { isSha256Hex, LocalAnalysisFailure, normalizeSha256 } from './sha256';
import type {
	HashWorkerRequest,
	LocalAnalysisCallbacks,
	LocalAnalysisError,
	LocalAnalysisErrorCode,
	LocalAnalysisResult
} from './types';

export interface AnalysisWorker {
	postMessage(message: HashWorkerRequest): void;
	terminate(): void;
	onmessage: ((event: MessageEvent<unknown>) => void) | null;
	onerror: ((event: ErrorEvent) => void) | null;
	onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
}

export type AnalysisWorkerFactory = () => AnalysisWorker;

export interface LocalAnalysisServiceOptions {
	createWorker?: AnalysisWorkerFactory;
	timeoutMs?: number;
	now?: () => number;
}

const ERROR_MESSAGES: Record<LocalAnalysisErrorCode, string> = {
	unsupported:
		'Browser ini belum mendukung Web Worker. Gunakan browser modern atau perbarui browser.',
	worker_start:
		'Proses analisis latar gagal dijalankan. Coba lagi, atau pilih ulang file bila tetap gagal.',
	worker_runtime:
		'Proses analisis latar berhenti karena kesalahan. Coba lagi untuk mengulang pemeriksaan.',
	file_read:
		'Sebagian isi file tidak dapat dibaca. Pastikan file masih tersedia, lalu pilih ulang file.',
	library:
		'Komponen SHA-256 gagal dimuat. Periksa koneksi untuk memuat aset situs, lalu coba lagi.',
	hash: 'Penghitungan SHA-256 gagal di tengah proses. Coba lagi atau pilih file lain.',
	invalid_result:
		'Hasil analisis tidak valid sehingga tidak ditampilkan. Coba lagi untuk mengulang pemeriksaan.',
	timeout:
		'Analisis melebihi batas waktu 30 detik dan telah dihentikan. Coba lagi atau pilih file lain.'
};

export function localAnalysisErrorMessage(code: LocalAnalysisErrorCode): string {
	return ERROR_MESSAGES[code];
}

function createBrowserWorker(): AnalysisWorker {
	if (typeof Worker === 'undefined') {
		throw new LocalAnalysisFailure('unsupported', ERROR_MESSAGES.unsupported);
	}

	try {
		return new HashWorker() as unknown as AnalysisWorker;
	} catch {
		throw new LocalAnalysisFailure('worker_start', ERROR_MESSAGES.worker_start);
	}
}

interface ActiveJob {
	jobId: string;
	fileName: string;
	startedAt: number;
	totalBytes: number;
	lastBytes: number;
	timeout: ReturnType<typeof setTimeout>;
	callbacks: LocalAnalysisCallbacks;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function isErrorCode(value: unknown): value is LocalAnalysisErrorCode {
	return typeof value === 'string' && Object.hasOwn(ERROR_MESSAGES, value);
}

export class LocalAnalysisService {
	private readonly createWorker: AnalysisWorkerFactory;
	private readonly timeoutMs: number;
	private readonly now: () => number;
	private active: ActiveJob | null = null;
	private worker: AnalysisWorker | null = null;
	private counter = 0;
	private destroyed = false;

	constructor(options: LocalAnalysisServiceOptions = {}) {
		this.createWorker = options.createWorker ?? createBrowserWorker;
		this.timeoutMs = options.timeoutMs ?? LOCAL_ANALYSIS_TIMEOUT_MS;
		this.now = options.now ?? (() => performance.now());
	}

	get isActive(): boolean {
		return this.active !== null;
	}

	start(file: File, callbacks: LocalAnalysisCallbacks = {}): boolean {
		if (this.destroyed || this.active !== null) return false;

		const jobId = `job-${++this.counter}`;
		let worker: AnalysisWorker;

		try {
			worker = this.createWorker();
		} catch (error) {
			const code = error instanceof LocalAnalysisFailure ? error.code : ('worker_start' as const);
			callbacks.onError?.(this.toError(code));
			return false;
		}

		this.worker = worker;
		const startedAt = this.now();
		const timeout = setTimeout(() => {
			this.fail(jobId, 'timeout');
		}, this.timeoutMs);

		this.active = {
			jobId,
			fileName: file.name,
			startedAt,
			totalBytes: file.size,
			lastBytes: 0,
			timeout,
			callbacks
		};

		worker.onmessage = (event) => this.handleMessage(jobId, event.data);
		worker.onerror = () => this.fail(jobId, 'worker_runtime');
		worker.onmessageerror = () => this.fail(jobId, 'worker_runtime');

		try {
			worker.postMessage({ type: 'start', jobId, file });
		} catch {
			this.fail(jobId, 'worker_start');
			return false;
		}

		return true;
	}

	cancel(): void {
		if (this.active) this.release(this.active.jobId);
	}

	destroy(): void {
		this.destroyed = true;
		this.cancel();
	}

	private toError(code: LocalAnalysisErrorCode): LocalAnalysisError {
		return { code, message: localAnalysisErrorMessage(code) };
	}

	private handleMessage(expectedJobId: string, raw: unknown): void {
		const active = this.active;
		if (!active || active.jobId !== expectedJobId || !isRecord(raw)) return;
		if (raw.jobId !== expectedJobId) return;

		const type = raw.type;
		if (type === 'stage') {
			if (typeof raw.stage === 'string' && Object.hasOwn(stageLabels, raw.stage))
				active.callbacks.onStage?.(raw.stage as LocalAnalysisStage);
			return;
		}

		if (type === 'progress') {
			if (
				typeof raw.bytesProcessed !== 'number' ||
				!Number.isFinite(raw.bytesProcessed) ||
				raw.bytesProcessed < 0
			) {
				return;
			}

			const bytesProcessed = Math.max(
				active.lastBytes,
				Math.min(active.totalBytes, Math.floor(raw.bytesProcessed))
			);
			active.lastBytes = bytesProcessed;
			const percent =
				active.totalBytes > 0 ? Math.floor((bytesProcessed / active.totalBytes) * 100) : 0;

			active.callbacks.onProgress?.({
				bytesProcessed,
				totalBytes: active.totalBytes,
				percent
			});
			return;
		}

		if (type === 'complete') {
			const sha256 = typeof raw.sha256 === 'string' ? normalizeSha256(raw.sha256) : '';
			const valid =
				isSha256Hex(sha256) &&
				raw.bytesProcessed === active.totalBytes &&
				raw.totalBytes === active.totalBytes;

			const { identification, extensionAnalysis } = raw;
			if (!valid || !isFileIdentification(identification) || !isRecord(extensionAnalysis)) {
				this.fail(expectedJobId, 'invalid_result');
				return;
			}

			// Verifikasi juga bahwa temuan Worker sesuai nama file milik job ini.
			const expected = analyzeExtension(active.fileName, identification);
			if (Object.entries(expected).some(([key, value]) => extensionAnalysis[key] !== value)) {
				this.fail(expectedJobId, 'invalid_result');
				return;
			}
			const { format, status, evidence } = identification;
			const result: LocalAnalysisResult = {
				identification: { format, status, evidence },
				extensionAnalysis: expected,
				sha256,
				bytesProcessed: active.totalBytes,
				totalBytes: active.totalBytes,
				durationMs: Math.max(0, Math.round(this.now() - active.startedAt))
			};
			const callbacks = active.callbacks;

			if (!this.release(expectedJobId)) return;
			callbacks.onComplete?.(result);
			return;
		}

		if (type === 'error') {
			const code = isErrorCode(raw.code) ? raw.code : 'hash';
			this.fail(expectedJobId, code);
		}
	}

	private fail(jobId: string, code: LocalAnalysisErrorCode): void {
		const active = this.active;
		if (!active || active.jobId !== jobId) return;

		const callbacks = active.callbacks;
		if (!this.release(jobId)) return;
		callbacks.onError?.(this.toError(code));
	}

	private release(jobId: string): boolean {
		const active = this.active;
		if (!active || active.jobId !== jobId) return false;

		clearTimeout(active.timeout);
		this.active = null;

		const worker = this.worker;
		this.worker = null;
		if (worker) {
			worker.onmessage = null;
			worker.onerror = null;
			worker.onmessageerror = null;
			try {
				worker.terminate();
			} catch {
				// Worker sudah berhenti; cleanup tetap dianggap selesai.
			}
		}

		return true;
	}
}
