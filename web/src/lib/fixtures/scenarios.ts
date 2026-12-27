import type { ScenarioId } from '$lib/types';

// Vite menghapus impor ini sepenuhnya saat membuat build produksi.
export const qa = import.meta.env.DEV
	? await import('../../../tests/fixtures/simulation/scenarios')
	: null;

export const DATA_UJI_IDS = qa?.DATA_UJI_IDS ?? [];
export const SIMULATION_IDS = qa?.SIMULATION_IDS ?? [];
export function getScenario(id: ScenarioId) {
	if (!qa) throw new Error('Pratinjau hanya tersedia untuk pengujian.');
	return qa.SCENARIOS[id];
}
