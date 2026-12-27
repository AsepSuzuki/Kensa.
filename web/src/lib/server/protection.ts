export interface ProtectionOptions {
	perIp: number;
	global: number;
	windowMs: number;
	failures: number;
	cooldownMs: number;
}

// Nilai awal untuk pengujian satu instance. Bukan kuota provider production.
export const defaults: ProtectionOptions = {
	perIp: 10,
	global: 60,
	windowMs: 60_000,
	failures: 3,
	cooldownMs: 30_000
};

export class RateLimit {
	private readonly ips = new Map<string, number>();
	private total = 0;
	private expires = 0;
	constructor(private readonly options: ProtectionOptions) {}

	consume(ip: string, now: number): number | null {
		if (now >= this.expires) {
			this.ips.clear();
			this.total = 0;
			this.expires = now + this.options.windowMs;
		}
		const used = this.ips.get(ip) ?? 0;
		if (used >= this.options.perIp || this.total >= this.options.global) {
			return Math.ceil((this.expires - now) / 1000);
		}
		// Jumlah alamat yang tersimpan tidak pernah melebihi batas global.
		this.ips.set(ip, used + 1);
		this.total++;
		return null;
	}
}

export class CircuitBreaker {
	private failures = 0;
	private until = 0;
	private probing = false;
	private generation = 0;
	constructor(private readonly options: ProtectionOptions) {}

	available(now: number) {
		return !this.probing && now >= this.until;
	}

	begin(now: number) {
		if (!this.available(now)) return null;
		const generation = this.generation;
		this.probing = this.until !== 0;
		return (outcome: 'success' | 'failure' | 'cancel', finished: number) => {
			// Respons dari sebelum sirkuit terbuka tidak dapat menutupnya.
			if (generation !== this.generation) return;
			this.probing = false;
			if (outcome === 'cancel') return;
			if (outcome === 'success') {
				this.failures = this.until = 0;
			} else if (++this.failures >= this.options.failures) {
				this.generation++;
				this.until = finished + this.options.cooldownMs;
			}
		};
	}
}
