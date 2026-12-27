import { invalidStatusQuery } from '$lib/server/reputation';
import { service } from '$lib/server/providers/runtime';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	url.search ? invalidStatusQuery() : service.status();
