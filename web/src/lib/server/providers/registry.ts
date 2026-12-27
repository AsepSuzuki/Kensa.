import { createService, type ProviderAdapter } from '../reputation';
import type { ProtectionOptions } from '../protection';
import { readLiveConfig, type DeploymentEnvironment, type PrivateEnvironment } from './config';

export interface ProviderRegistration {
	readonly id: string;
	readonly name: string;
	readonly environments: readonly DeploymentEnvironment[];
	create(apiKey: string): ProviderAdapter;
}

/**
 * Daftar provider yang disetujui Product Owner secara tertulis.
 *
 * Sengaja kosong: DEC-10, DEC-11, persetujuan Product Owner, prosedur
 * penonaktifan, dan definisi bukti RM-002 belum terpenuhi. Jangan menambah
 * entri tanpa bukti keputusan tersebut. Konfigurasi environment saja tidak
 * dapat mengaktifkan Live.
 */
export const APPROVED_PROVIDERS: readonly ProviderRegistration[] = Object.freeze([]);

export interface ProviderSelectionOptions {
	readonly registry?: readonly ProviderRegistration[];
	readonly environment?: DeploymentEnvironment;
}

/**
 * Memilih adapter hanya bila konfigurasi lengkap, provider terdaftar tepat
 * satu kali, lingkungannya diizinkan, dan adapter memiliki identitas yang
 * sama dengan pendaftaran. Semua kegagalan berakhir `null` (nonaktif).
 */
export function resolveProvider(
	env: PrivateEnvironment,
	options: ProviderSelectionOptions = {}
): ProviderAdapter | null {
	const config = readLiveConfig(env);
	if (config.state !== 'configured') return null;

	const registry = options.registry ?? APPROVED_PROVIDERS;
	const environment = options.environment ?? 'production';
	const matches = registry.filter((entry) => entry.id === config.provider);
	if (matches.length !== 1) return null;
	const registration = matches[0];
	if (!registration.environments.includes(environment)) return null;

	try {
		const adapter = registration.create(config.apiKey);
		if (
			!adapter ||
			adapter.provider.id !== registration.id ||
			adapter.provider.name !== registration.name ||
			adapter.source !== 'live' ||
			typeof adapter.lookup !== 'function'
		) {
			return null;
		}
		return adapter;
	} catch {
		return null;
	}
}

export interface ConfiguredServiceOptions extends ProviderSelectionOptions {
	readonly protection?: ProtectionOptions;
}

/** Service runtime: adapter dipilih sekali saat server dimuat; tanpa adapter berarti nonaktif. */
export function createConfiguredService(
	env: PrivateEnvironment,
	options: ConfiguredServiceOptions = {}
) {
	return createService(resolveProvider(env, options), options.protection);
}
