import { internalError, service } from '$lib/server/reputation';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	try {
		return await service.post(request, getClientAddress());
	} catch {
		return internalError();
	}
};
