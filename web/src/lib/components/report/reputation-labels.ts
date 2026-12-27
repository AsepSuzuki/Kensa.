import type { VendorStatistics } from '$lib/analysis/risk/reputation';

export const vendorCategoryLabels: Record<keyof VendorStatistics, string> = {
	malicious: 'Berbahaya (malicious)',
	suspicious: 'Mencurigakan (suspicious)',
	undetected: 'Tidak terdeteksi',
	harmless: 'Dinilai tidak berbahaya',
	unsupported: 'Tidak didukung',
	timeout: 'Melewati batas waktu',
	confirmedTimeout: 'Batas waktu terkonfirmasi',
	failure: 'Gagal'
};

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
	dateStyle: 'long',
	timeStyle: 'short',
	timeZone: 'UTC'
});

export function formatReputationDate(timestamp: string): string {
	return `${dateFormatter.format(new Date(timestamp))} UTC`;
}
