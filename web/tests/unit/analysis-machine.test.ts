import { describe, expect, it } from 'vitest';
import {
	INITIAL_ANALYSIS_STATE,
	activeAnalysisId,
	isAnalysisStatus,
	transition
} from '$lib/state/analysis/machine';
import type { AnalysisEvent } from '$lib/state/analysis/events';
import { ANALYSIS_STATUSES, hasAnalysisFile, type AnalysisState } from '$lib/state/analysis/types';
import type { LocalAnalysisError } from '$lib/analysis/types';
import { HASH_A, HASH_B, makeResult } from '../fixtures/fake-worker';

const FILE = new File(['abc'], 'dokumen.txt', { type: 'text/plain' });
const METADATA = { name: 'dokumen.txt', sizeBytes: 3, declaredType: 'text/plain' };
const RESULT_A = makeResult(HASH_A);
const RESULT_B = makeResult(HASH_B);
const ERROR_READ: LocalAnalysisError = {
	code: 'file_read',
	message: 'Sebagian isi file tidak dapat dibaca.'
};

function selectedState(validated = true, analysisId = 'analysis-001'): AnalysisState {
	const state: AnalysisState = {
		status: 'selected',
		analysisId,
		file: FILE,
		metadata: METADATA,
		validated
	};
	return state;
}

function analyzingState(analysisId = 'analysis-001'): AnalysisState {
	return transition(selectedState(true, analysisId), { type: 'START_ANALYSIS' });
}

function localReadyState(analysisId = 'analysis-001'): AnalysisState {
	return transition(analyzingState(analysisId), {
		type: 'LOCAL_SUCCEEDED',
		analysisId,
		result: RESULT_A
	});
}

function awaitingConsentState(analysisId = 'analysis-001'): AnalysisState {
	return transition(localReadyState(analysisId), { type: 'REQUEST_REPUTATION' });
}

function checkingState(analysisId = 'analysis-001', requestId = 'reputation-001'): AnalysisState {
	return transition(awaitingConsentState(analysisId), {
		type: 'APPROVE_CONSENT',
		requestId
	});
}

const mockReport = { kind: 'not_found', source: 'simulation', provider: 'mock' } as const;

function completedState(analysisId = 'analysis-001', requestId = 'reputation-001'): AnalysisState {
	return transition(checkingState(analysisId, requestId), {
		type: 'REPUTATION_SUCCEEDED',
		analysisId,
		requestId,
		reputation: mockReport
	});
}

function partialState(analysisId = 'analysis-001', requestId = 'reputation-001'): AnalysisState {
	return transition(checkingState(analysisId, requestId), {
		type: 'REPUTATION_FAILED',
		analysisId,
		requestId,
		error: { code: 'provider', message: 'Layanan reputasi gagal.' }
	});
}

function failedState(): AnalysisState {
	return transition(analyzingState(), {
		type: 'LOCAL_FAILED',
		analysisId: 'analysis-001',
		error: ERROR_READ
	});
}

describe('Analysis State Machine', () => {
	it('dimulai dari Idle bersih dan mengenali sebelas status resmi', () => {
		expect(INITIAL_ANALYSIS_STATE).toEqual({ status: 'idle' });
		expect(ANALYSIS_STATUSES).toEqual([
			'idle',
			'selected',
			'validating',
			'analyzing',
			'local_ready',
			'awaiting_consent',
			'checking_reputation',
			'completed',
			'partial',
			'failed',
			'cancelled'
		]);
		for (const status of ANALYSIS_STATUSES) expect(isAnalysisStatus(status)).toBe(true);
		expect(isAnalysisStatus('ready')).toBe(false);
		expect(activeAnalysisId(INITIAL_ANALYSIS_STATE)).toBeNull();
	});

	it('mencapai seluruh sebelas state lewat transisi resmi', () => {
		const states: AnalysisState[] = [
			INITIAL_ANALYSIS_STATE,
			transition(INITIAL_ANALYSIS_STATE, {
				type: 'FILE_SELECTED',
				analysisId: 'analysis-001',
				file: FILE,
				metadata: METADATA
			}),
			transition(selectedState(false), { type: 'VALIDATION_STARTED' }),
			analyzingState(),
			localReadyState(),
			awaitingConsentState(),
			checkingState(),
			completedState(),
			partialState(),
			failedState(),
			transition(analyzingState(), { type: 'CANCEL' })
		];
		expect(states.map((state) => state.status)).toEqual([...ANALYSIS_STATUSES]);
		expect(activeAnalysisId(states[10])).toBeNull();
	});

	it('mengikuti alur validasi dan menolak mulai analisis sebelum validasi selesai', () => {
		const selected = transition(INITIAL_ANALYSIS_STATE, {
			type: 'FILE_SELECTED',
			analysisId: 'analysis-001',
			file: FILE,
			metadata: METADATA
		});
		expect(selected).toMatchObject({ status: 'selected', validated: false });
		expect(transition(selected, { type: 'START_ANALYSIS' })).toBe(selected);

		const validating = transition(selected, { type: 'VALIDATION_STARTED' });
		expect(validating.status).toBe('validating');
		const valid = transition(validating, { type: 'VALIDATION_SUCCEEDED' });
		expect(valid).toMatchObject({ status: 'selected', validated: true });
		expect(transition(valid, { type: 'START_ANALYSIS' }).status).toBe('analyzing');

		expect(
			transition(validating, { type: 'VALIDATION_REJECTED', message: 'File kosong.' })
		).toEqual(INITIAL_ANALYSIS_STATE);
	});

	it('menjaga identitas analisis dan progres monoton selama analyzing', () => {
		const analyzing = analyzingState('analysis-001');
		const staged = transition(analyzing, {
			type: 'STAGE_CHANGED',
			analysisId: 'analysis-001',
			stage: 'inspecting_container'
		});
		expect(staged).toMatchObject({
			status: 'analyzing',
			stage: 'inspecting_container',
			inspectedContainer: true
		});

		const half = transition(staged, {
			type: 'HASH_PROGRESS',
			analysisId: 'analysis-001',
			progress: { bytesProcessed: 2, totalBytes: 3, percent: 66 }
		});
		expect(half).toMatchObject({
			progress: { bytesProcessed: 2, totalBytes: 3, percent: 66 }
		});
		const lower = transition(half, {
			type: 'HASH_PROGRESS',
			analysisId: 'analysis-001',
			progress: { bytesProcessed: 1, totalBytes: 3, percent: 33 }
		});
		expect(lower).toBe(half);
		const full = transition(half, {
			type: 'HASH_PROGRESS',
			analysisId: 'analysis-001',
			progress: { bytesProcessed: 99, totalBytes: 3, percent: 100 }
		});
		expect(full).toMatchObject({
			progress: { bytesProcessed: 3, totalBytes: 3, percent: 100 }
		});
		expect(
			transition(full, {
				type: 'HASH_PROGRESS',
				analysisId: 'analysis-001',
				progress: { bytesProcessed: 3, totalBytes: 3, percent: 100 }
			})
		).toBe(full);
	});

	it('mengabaikan event dengan analysisId lama atau requestId lama', () => {
		const current = analyzingState('analysis-002');
		const staleEvents: AnalysisEvent[] = [
			{ type: 'STAGE_CHANGED', analysisId: 'analysis-001', stage: 'hashing' },
			{
				type: 'HASH_PROGRESS',
				analysisId: 'analysis-001',
				progress: { bytesProcessed: 3, totalBytes: 3, percent: 100 }
			},
			{ type: 'LOCAL_SUCCEEDED', analysisId: 'analysis-001', result: RESULT_A },
			{ type: 'LOCAL_FAILED', analysisId: 'analysis-001', error: ERROR_READ },
			{ type: 'LOCAL_TIMEOUT', analysisId: 'analysis-001' }
		];
		for (const event of staleEvents) expect(transition(current, event)).toBe(current);

		const checking = checkingState('analysis-001', 'reputation-002');
		const staleReputation: AnalysisEvent[] = [
			{
				type: 'REPUTATION_SUCCEEDED',
				analysisId: 'analysis-001',
				requestId: 'reputation-001',
				reputation: mockReport
			},
			{
				type: 'REPUTATION_FAILED',
				analysisId: 'analysis-001',
				requestId: 'reputation-001',
				error: { code: 'provider', message: 'Gagal.' }
			},
			{
				type: 'REPUTATION_TIMEOUT',
				analysisId: 'analysis-001',
				requestId: 'reputation-001'
			},
			{
				type: 'REPUTATION_SUCCEEDED',
				analysisId: 'analysis-002',
				requestId: 'reputation-002',
				reputation: mockReport
			}
		];
		for (const event of staleReputation) expect(transition(checking, event)).toBe(checking);
	});

	it('menangani kegagalan lokal, timeout, serta retry dengan identitas baru', () => {
		const failed = failedState();
		expect(failed).toMatchObject({
			status: 'failed',
			analysisId: 'analysis-001',
			error: ERROR_READ,
			file: FILE
		});

		const timedOut = transition(analyzingState('analysis-002'), {
			type: 'LOCAL_TIMEOUT',
			analysisId: 'analysis-002'
		});
		expect(timedOut).toMatchObject({
			status: 'failed',
			error: { code: 'timeout' }
		});
		expect(hasAnalysisFile(failed)).toBe(true);
		expect(hasAnalysisFile(localReadyState())).toBe(false);
		expect(hasAnalysisFile(analyzingState())).toBe(true);

		const retried = transition(failed, {
			type: 'RETRY_LOCAL',
			analysisId: 'analysis-003'
		});
		expect(retried).toMatchObject({
			status: 'analyzing',
			analysisId: 'analysis-003',
			progress: { bytesProcessed: 0, percent: 0 },
			file: FILE
		});
		expect(retried).not.toBe(failed);

		const withoutFile: AnalysisState = {
			status: 'failed',
			analysisId: 'analysis-004',
			file: null,
			metadata: METADATA,
			error: ERROR_READ,
			stage: 'preparing',
			progress: { bytesProcessed: 0, totalBytes: 3, percent: 0 },
			inspectedContainer: false
		};
		expect(transition(withoutFile, { type: 'RETRY_LOCAL', analysisId: 'analysis-005' })).toBe(
			withoutFile
		);
		expect(transition(withoutFile, { type: 'PICK_ANOTHER_FILE' })).toEqual(INITIAL_ANALYSIS_STATE);
	});

	it('menjalankan lifecycle consent dan reputasi hingga completed atau partial', () => {
		const ready = transition(analyzingState(), {
			type: 'LOCAL_SUCCEEDED',
			analysisId: 'analysis-001',
			result: RESULT_A
		});
		expect(ready).toMatchObject({ status: 'local_ready', result: RESULT_A });
		expect('file' in ready).toBe(false);

		const awaiting = transition(ready, { type: 'REQUEST_REPUTATION' });
		expect(awaiting.status).toBe('awaiting_consent');
		expect(transition(awaiting, { type: 'DECLINE_CONSENT' })).toMatchObject({
			status: 'local_ready',
			analysisId: 'analysis-001'
		});
		expect(transition(awaiting, { type: 'DISMISS_CONSENT' })).toMatchObject({
			status: 'local_ready'
		});
		expect(transition(awaiting, { type: 'APPROVE_CONSENT', requestId: '' })).toBe(awaiting);

		const checking = transition(awaiting, {
			type: 'APPROVE_CONSENT',
			requestId: 'reputation-001'
		});
		expect(checking).toMatchObject({
			status: 'checking_reputation',
			requestId: 'reputation-001'
		});
		const completed = transition(checking, {
			type: 'REPUTATION_SUCCEEDED',
			analysisId: 'analysis-001',
			requestId: 'reputation-001',
			reputation: mockReport
		});
		expect(completed).toMatchObject({
			status: 'completed',
			reputation: { provider: 'mock' },
			result: RESULT_A
		});
		expect(transition(completed, { type: 'REQUEST_REPUTATION' })).toBe(completed);

		const failed = transition(checking, {
			type: 'REPUTATION_TIMEOUT',
			analysisId: 'analysis-001',
			requestId: 'reputation-001'
		});
		expect(failed).toMatchObject({
			status: 'partial',
			error: { code: 'timeout' },
			result: RESULT_A
		});
		const retry = transition(failed, { type: 'RETRY_REPUTATION' });
		expect(retry).toMatchObject({ status: 'awaiting_consent', analysisId: 'analysis-001' });
		expect(transition(failed, { type: 'USE_LOCAL_RESULT' })).toMatchObject({
			status: 'local_ready',
			result: RESULT_A
		});
		expect(transition(partialState(), { type: 'RETRY_LOCAL', analysisId: 'analysis-009' })).toEqual(
			partialState()
		);
	});

	it('mengabaikan transisi tidak valid tanpa merusak state', () => {
		const cases: Array<{ state: AnalysisState; events: AnalysisEvent[] }> = [
			{
				state: INITIAL_ANALYSIS_STATE,
				events: [
					{ type: 'VALIDATION_STARTED' },
					{ type: 'VALIDATION_SUCCEEDED' },
					{ type: 'VALIDATION_REJECTED' },
					{ type: 'START_ANALYSIS' },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'DECLINE_CONSENT' },
					{ type: 'DISMISS_CONSENT' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'CANCEL' }
				]
			},
			{
				state: transition(selectedState(false), { type: 'VALIDATION_STARTED' }),
				events: [
					{ type: 'VALIDATION_STARTED' },
					{ type: 'START_ANALYSIS' },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'CANCEL' }
				]
			},
			{
				state: selectedState(true),
				events: [
					{ type: 'VALIDATION_REJECTED' },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'CANCEL' }
				]
			},
			{
				state: analyzingState(),
				events: [
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'VALIDATION_STARTED' }
				]
			},
			{
				state: localReadyState(),
				events: [
					{ type: 'START_ANALYSIS' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'CANCEL' }
				]
			},
			{
				state: awaitingConsentState(),
				events: [
					{ type: 'START_ANALYSIS' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'CANCEL' },
					{
						type: 'REPUTATION_SUCCEEDED',
						analysisId: 'analysis-001',
						requestId: 'reputation-001',
						reputation: mockReport
					}
				]
			},
			{
				state: checkingState(),
				events: [
					{ type: 'STAGE_CHANGED', analysisId: 'analysis-001', stage: 'hashing' },
					{
						type: 'HASH_PROGRESS',
						analysisId: 'analysis-001',
						progress: { bytesProcessed: 3, totalBytes: 3, percent: 100 }
					},
					{ type: 'LOCAL_SUCCEEDED', analysisId: 'analysis-001', result: RESULT_B },
					{ type: 'LOCAL_FAILED', analysisId: 'analysis-001', error: ERROR_READ },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' }
				]
			},
			{
				state: completedState(),
				events: [
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'START_ANALYSIS' },
					{ type: 'CANCEL' }
				]
			},
			{
				state: partialState(),
				events: [
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'START_ANALYSIS' },
					{ type: 'LOCAL_SUCCEEDED', analysisId: 'analysis-001', result: RESULT_B },
					{ type: 'CANCEL' }
				]
			},
			{
				state: failedState(),
				events: [
					{ type: 'START_ANALYSIS' },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{ type: 'LOCAL_SUCCEEDED', analysisId: 'analysis-001', result: RESULT_B },
					{ type: 'CANCEL' }
				]
			},
			{
				state: transition(analyzingState(), { type: 'CANCEL' }),
				events: [
					{ type: 'START_ANALYSIS' },
					{ type: 'REQUEST_REPUTATION' },
					{ type: 'APPROVE_CONSENT', requestId: 'reputation-009' },
					{ type: 'RETRY_LOCAL', analysisId: 'analysis-009' },
					{ type: 'RETRY_REPUTATION' },
					{ type: 'USE_LOCAL_RESULT' },
					{
						type: 'LOCAL_SUCCEEDED',
						analysisId: 'analysis-001',
						result: RESULT_A
					}
				]
			}
		];
		for (const { state, events } of cases) {
			for (const event of events) {
				expect(transition(state, event)).toBe(state);
			}
		}

		expect(transition(INITIAL_ANALYSIS_STATE, { type: 'START_ANALYSIS' })).toBe(
			INITIAL_ANALYSIS_STATE
		);
		expect(transition(INITIAL_ANALYSIS_STATE, { type: 'CANCEL' })).toBe(INITIAL_ANALYSIS_STATE);
	});

	it('mengabaikan event duplikat dan hasil terminal ganda', () => {
		const ready = localReadyState();
		expect(transition(ready, { type: 'REQUEST_REPUTATION' })).toEqual(awaitingConsentState());
		expect(transition(awaitingConsentState(), { type: 'REQUEST_REPUTATION' })).toEqual(
			awaitingConsentState()
		);

		const completed = completedState();
		expect(
			transition(completed, {
				type: 'REPUTATION_SUCCEEDED',
				analysisId: 'analysis-001',
				requestId: 'reputation-001',
				reputation: mockReport
			})
		).toBe(completed);
		expect(
			transition(completed, {
				type: 'LOCAL_SUCCEEDED',
				analysisId: 'analysis-001',
				result: RESULT_B
			})
		).toBe(completed);

		const partial = partialState();
		expect(
			transition(partial, {
				type: 'REPUTATION_FAILED',
				analysisId: 'analysis-001',
				requestId: 'reputation-001',
				error: { code: 'timeout', message: 'Timeout.' }
			})
		).toBe(partial);
	});

	it('mengosongkan seluruh data pemeriksaan dengan Clear Results dari state mana pun', () => {
		const states: AnalysisState[] = [
			INITIAL_ANALYSIS_STATE,
			selectedState(),
			transition(selectedState(false), { type: 'VALIDATION_STARTED' }),
			analyzingState(),
			localReadyState(),
			awaitingConsentState(),
			checkingState(),
			completedState(),
			partialState(),
			failedState(),
			transition(analyzingState(), { type: 'CANCEL' })
		];
		for (const state of states) {
			expect(transition(state, { type: 'CLEAR_RESULTS' })).toEqual(INITIAL_ANALYSIS_STATE);
		}
		const idle = INITIAL_ANALYSIS_STATE;
		expect(transition(idle, { type: 'CLEAR_RESULTS' })).toBe(idle);
		expect(transition(transition(idle, { type: 'CLEAR_RESULTS' }), { type: 'CLEAR_RESULTS' })).toBe(
			idle
		);
	});

	it('membatalkan hanya dari proses aktif dan aman diulang', () => {
		for (const state of [analyzingState(), checkingState()]) {
			const cancelled = transition(state, { type: 'CANCEL' });
			expect(cancelled).toEqual({ status: 'cancelled' });
			expect(transition(cancelled, { type: 'CANCEL' })).toBe(cancelled);
			expect(transition(cancelled, { type: 'RETURN_TO_SCANNER' })).toEqual(INITIAL_ANALYSIS_STATE);
		}
	});

	it('mempertahankan hasil lokal saat reputasi gagal dan melepas File setelah sukses lokal', () => {
		const ready = localReadyState();
		expect(ready).toMatchObject({ result: RESULT_A });
		expect('file' in ready).toBe(false);

		const partial = partialState();
		expect(partial).toMatchObject({
			status: 'partial',
			result: RESULT_A,
			error: { code: 'provider' }
		});
		expect('file' in partial).toBe(false);
		expect(transition(partial, { type: 'USE_LOCAL_RESULT' })).toMatchObject({
			status: 'local_ready',
			result: RESULT_A
		});
	});
});
