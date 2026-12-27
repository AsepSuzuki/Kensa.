import { env } from '$env/dynamic/private';
import { createConfiguredService } from './registry';

/**
 * Service API reputasi untuk server. Environment dibaca melalui
 * `$env/dynamic/private`; tidak ada nilai privat yang dikirim ke client.
 */
export const service = createConfiguredService(env);
