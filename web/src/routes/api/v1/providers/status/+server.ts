import { invalidStatusQuery, service } from '$lib/server/reputation';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ url }) =>
	url.search ? invalidStatusQuery() : service.status();
