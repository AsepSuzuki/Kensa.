import type { DeploymentEnvironment } from '$lib/server/providers/config';
import { readProviderPayload } from '$lib/server/providers/http';
import type { ProviderRegistration } from '$lib/server/providers/registry';
import type { ProviderAdapter } from '$lib/server/reputation';
import type { ReputationProvider } from '$lib/state/analysis/reputation';

export const MOCK_LIVE_PROVIDER: ReputationProvider = {
	id: 'mock-live',
	name: 'Penyedia mock live'
};

/**
 * Kredensial sintetis khusus pengujian. Jangan pernah memakai nilai ini di
 * environment nyata dan pastikan nilai ini tidak muncul di build client.
 */
export const MOCK_LIVE_API_KEY = 'TEST_ONLY_NOT_A_REAL_KEY';

export interface MockReply {
	readonly status?: number;
	readonly headers?: Record<string, string>;
	readonly body?: unknown;
}

export type MockResponder =
	| MockReply
	| Response
	| ((sha256: string, signal: AbortSignal) => MockReply | Response | Promise<MockReply | Response>);

export interface MockCall {
	readonly sha256: string;
	readonly signal: AbortSignal;
}

function toResponse(reply: MockReply | Response): Response {
	if (reply instanceof Response) return reply;
	const status = reply.status ?? 200;
	const headers = new Headers(reply.headers);
	if (typeof reply.body === 'string') {
		return new Response(reply.body, { status, headers });
	}
	if (!headers.has('content-type')) headers.set('content-type', 'application/json');
	return new Response(JSON.stringify(reply.body ?? null), { status, headers });
}

export function createMockProviderAdapter(
	responder: MockResponder,
	options: { provider?: ReputationProvider; calls?: MockCall[] } = {}
) {
	const provider = options.provider ?? { ...MOCK_LIVE_PROVIDER };
	const calls = options.calls ?? [];
	const adapter: ProviderAdapter = {
		provider,
		source: 'live',
		async lookup(sha256, signal) {
			calls.push({ sha256, signal });
			const reply = typeof responder === 'function' ? await responder(sha256, signal) : responder;
			return readProviderPayload(toResponse(reply), signal);
		}
	};
	return { adapter, calls };
}

export interface MockProviderRegistration extends ProviderRegistration {
	readonly keys: string[];
	readonly calls: MockCall[];
}

/**
 * Pendaftaran provider sintetis untuk menguji registry. Parameter `environments`
 * mewakili cakupan persetujuan fiktif di dalam pengujian, bukan persetujuan nyata.
 */
export function createMockProviderRegistration(
	responder: MockResponder,
	options: {
		environments?: readonly DeploymentEnvironment[];
		id?: string;
		name?: string;
	} = {}
): MockProviderRegistration {
	const keys: string[] = [];
	const calls: MockCall[] = [];
	const id = options.id ?? MOCK_LIVE_PROVIDER.id;
	const name = options.name ?? MOCK_LIVE_PROVIDER.name;
	const environments = options.environments ?? ['internal', 'production'];
	return {
		id,
		name,
		environments,
		keys,
		calls,
		create(apiKey) {
			keys.push(apiKey);
			return createMockProviderAdapter(responder, {
				provider: { id, name },
				calls
			}).adapter;
		}
	};
}
