import { json } from '@sveltejs/kit';
import type { HealthResponse } from '$lib/reputation/contracts';

export const GET = () => json({ status: 'ok' } satisfies HealthResponse);
