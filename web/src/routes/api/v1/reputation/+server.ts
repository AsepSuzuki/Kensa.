import { internalError } from '$lib/server/reputation';
import { service } from '$lib/server/providers/runtime';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	try {
		return await service.post(request, getClientAddress());
	} catch {
		return internalError();
	}
};
