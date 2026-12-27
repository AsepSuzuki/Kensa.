import { json } from '@sveltejs/kit';
import { version } from '../../../../../package.json';
import type { VersionResponse } from '$lib/reputation/contracts';

export const GET = () => json({ version } satisfies VersionResponse);
