/**
 * Konfigurasi Live Provider hanya dibaca dari environment privat server.
 * Semua nilai yang tidak lengkap atau tidak dikenal berakhir nonaktif (fail closed).
 */
export type DeploymentEnvironment = 'internal' | 'production';

export const LIVE_ENV_KEYS = [
	'REPUTATION_LIVE_ENABLED',
	'REPUTATION_PROVIDER',
	'REPUTATION_PROVIDER_API_KEY'
] as const;

export type LiveConfig =
	| {
			readonly state: 'disabled';
			readonly reason: 'not_enabled' | 'invalid_activation';
	  }
	| {
			readonly state: 'incomplete';
			readonly reason:
				'missing_provider' | 'invalid_provider' | 'missing_api_key' | 'invalid_api_key';
	  }
	| {
			readonly state: 'configured';
			readonly provider: string;
			readonly apiKey: string;
	  };

const PROVIDER_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,31}$/;
// API key sintetis pengujian juga memenuhi pola ini; spasi dan karakter kontrol ditolak.
const API_KEY_PATTERN = /^[\x21-\x7e]{1,512}$/;

export type PrivateEnvironment = Readonly<Record<string, string | undefined>>;

/**
 * Hanya membaca tiga variabel privat yang tercantum di `LIVE_ENV_KEYS`.
 * Variabel `PUBLIC_*` tidak pernah dipertimbangkan sebagai rahasia atau sakelar.
 */
export function readLiveConfig(env: PrivateEnvironment): LiveConfig {
	const activation = env.REPUTATION_LIVE_ENABLED;
	if (activation === undefined || activation === '' || activation === 'false') {
		return { state: 'disabled', reason: 'not_enabled' };
	}
	if (activation !== 'true') {
		return { state: 'disabled', reason: 'invalid_activation' };
	}

	const rawProvider = env.REPUTATION_PROVIDER?.trim() ?? '';
	if (!rawProvider) return { state: 'incomplete', reason: 'missing_provider' };
	if (!PROVIDER_ID_PATTERN.test(rawProvider)) {
		return { state: 'incomplete', reason: 'invalid_provider' };
	}

	const rawKey = env.REPUTATION_PROVIDER_API_KEY?.trim() ?? '';
	if (!rawKey) return { state: 'incomplete', reason: 'missing_api_key' };
	if (!API_KEY_PATTERN.test(rawKey)) {
		return { state: 'incomplete', reason: 'invalid_api_key' };
	}

	return { state: 'configured', provider: rawProvider, apiKey: rawKey };
}
