import type { Coverage, RiskStatus, Scenario, ScenarioId, StatusTone } from '$lib/types';

const CERT_FINGERPRINT =
	'3A:7F:19:C4:88:2B:E0:5D:61:A9:04:F7:3C:92:6E:B8:15:DA:47:90:2F:C3:6B:58:E1:0A:94:D6:73:BE:29:9C';

const HASH_SUSPICIOUS = '2873a33785d61dfe417c42b9631ed842f2643f9c545967d9b9c95730e865f2d0';
const HASH_HIGH = '435e2855d12153826273733122f18b31ad2d8db06620645706bb69de69806dfb';
const HASH_CLEAN = '00a86dcf99500d25202046d0a08bb2a164b56c95badfbba951c16ee2570a8ee5';
const HASH_UNKNOWN = 'a490e2bfefb2f3a4daeaf2bc28ae4fa01e3e80c43f61fc4f847f1e2a7693619d';
const HASH_INFO = '62552dac19af134bbe91410064d73e3ca11850502d95f397dd385f4c2af73ce1';
const HASH_PARTIAL = 'ea85715e988bb38bcd46d2e47abba6235e0cc8270f6ac30aa2474785c52a169c';
const HASH_EICAR = '8a83d1fb140e7f58da787b4f9a57bd763109be2aae990504f3bbb40cc58bf06f';
const HASH_FOREIGN = '563e62598f5c15dcf490f69f0ffe53dc510aa8070887b460450c2448a17c31d4';
const HASH_STALE_POSITIVE = 'a333e1fe535eb8209ff48f84ada0c601b709695ed9c5d39d542f025187be51df';

const APK_PREVIEW_DATA = {
	packageName: 'com.undangan.pernikahan',
	versionName: '1.0.2',
	versionCode: '12',
	manifestNote: 'Terbaca penuh (batas baca 4 MiB, maks. 500 izin)',
	permissions: [
		{
			name: 'READ_SMS',
			description: 'Membaca pesan SMS masuk',
			sensitive: true,
			category: 'Pesan dan panggilan'
		},
		{
			name: 'BIND_ACCESSIBILITY_SERVICE',
			description: 'Mengamati dan mengendalikan layar lewat layanan aksesibilitas',
			sensitive: true,
			category: 'Aksesibilitas dan administrasi'
		},
		{ name: 'INTERNET', description: 'Akses jaringan penuh', sensitive: false },
		{ name: 'ACCESS_NETWORK_STATE', description: 'Melihat status koneksi', sensitive: false }
	],
	certificateFingerprint: CERT_FINGERPRINT
};

const BASE_SCENARIOS: Record<
	'suspicious' | 'high-risk' | 'no-detection' | 'unknown' | 'informational' | 'partial',
	Scenario
> = {
	suspicious: {
		id: 'suspicious',
		label: 'APK undangan — Mencurigakan',
		riskStatus: 'suspicious',
		tone: 'susp',
		statusTitle: 'Mencurigakan',
		statusDescription:
			'File ini menyamar sebagai PDF padahal aplikasi Android. Reputasi online belum diperiksa, jadi status ini berasal dari temuan lokal.',
		coverage: 'local_only',
		modeLabel: 'Local',
		file: {
			name: 'undangan-pernikahan.pdf.apk',
			sizeBytes: 14_891_520,
			formatCode: 'APK',
			formatName: 'Android Package (APK)',
			formatShort: 'Android Package',
			extension: '.pdf.apk',
			identificationStatus: 'Teridentifikasi, ekstensi menyesatkan',
			mismatch:
				'Nama file menyamar sebagai PDF, isi sebenarnya aplikasi Android. Ekstensi ganda .pdf.apk terdeteksi.',
			mismatchPill: 'Ekstensi ganda',
			mismatchTone: 'susp',
			hash: HASH_SUSPICIOUS
		},
		findingsTitle: 'Temuan lokal',
		findings: [
			{
				title: 'Ekstensi ganda menyesatkan.',
				text: 'Nama berakhiran .pdf.apk; format asli APK.',
				tone: 'susp'
			},
			{
				title: 'Format eksekutabel dengan nama menyamar.',
				text: 'APK adalah paket aplikasi yang dapat dipasang; ekstensi .pdf membuatnya tampak seperti dokumen.',
				tone: 'susp'
			},
			{
				text: 'Reputasi hash belum diperiksa. Kamu bisa memeriksanya dengan persetujuan pengiriman SHA-256.',
				tone: 'muted'
			}
		],
		recommendation:
			'Jangan pasang atau buka file ini. Verifikasi pengirim lewat jalur lain, lalu hapus file ini.',
		apkPreview: APK_PREVIEW_DATA
	},
	'high-risk': {
		id: 'high-risk',
		label: 'Executable menyamar — Risiko tinggi',
		riskStatus: 'high_risk',
		tone: 'high',
		statusTitle: 'Risiko tinggi',
		statusDescription:
			'Banyak mesin antivirus mengenali file ini sebagai berbahaya, dan format aslinya tidak sesuai namanya. Jangan buka atau jalankan file ini.',
		coverage: 'local_and_reputation',
		modeLabel: 'Local + reputasi',
		file: {
			name: 'invoice-pembayaran.scr',
			sizeBytes: 2_936_013,
			formatCode: 'EXE',
			formatName: 'Windows executable (SCR)',
			formatShort: 'Windows executable',
			extension: '.scr',
			identificationStatus: 'Teridentifikasi, ekstensi menyesatkan',
			mismatch: 'Ekstensi .scr, isi sebenarnya executable Windows.',
			mismatchPill: 'Format menyamar',
			mismatchTone: 'susp',
			hash: HASH_HIGH
		},
		findingsTitle: 'Bukti',
		findings: [
			{
				title: '38 dari 71 vendor',
				text: 'menandai file ini berbahaya pada pemeriksaan reputasi.',
				tone: 'high'
			},
			{
				title: 'Format menyamar.',
				text: 'Ekstensi .scr, isi sebenarnya executable Windows.',
				tone: 'high'
			}
		],
		recommendation:
			'hapus file ini sekarang. Jika sudah terlanjur dibuka, putuskan koneksi, ganti kata sandi penting dari perangkat lain, dan aktifkan verifikasi dua langkah.',
		detectionSummary: '38 dari 71 vendor menandai berbahaya',
		vendors: [
			{
				name: 'Vendor A',
				label: 'Berbahaya',
				tone: 'high',
				detail: 'Trojan.GenericKD',
				mono: true
			},
			{
				name: 'Vendor B',
				label: 'Berbahaya',
				tone: 'high',
				detail: 'Win32.Trojan.Agent',
				mono: true
			},
			{
				name: 'Vendor C',
				label: 'Mencurigakan',
				tone: 'susp',
				detail: 'Heur.Suspicious',
				mono: true
			},
			{ name: 'Vendor D', label: 'Bersih', tone: 'ok', detail: 'Tidak ada deteksi' },
			{
				name: 'Vendor E',
				label: 'Tidak mendukung',
				tone: 'gray',
				detail: 'Format tidak dianalisis'
			}
		],
		vendorNote:
			'Menampilkan 5 dari 71 vendor. Nama vendor dan label deteksi berasal dari penyedia reputasi; Kensa tidak mengubah label tersebut. Contoh pada layar ini memakai nama samaran.'
	},
	'no-detection': {
		id: 'no-detection',
		label: 'PDF bersih — Tidak terdeteksi',
		riskStatus: 'no_detection',
		tone: 'ok',
		statusTitle: 'Tidak terdeteksi',
		statusDescription:
			'Tidak ada vendor yang menandai file ini, dan formatnya sesuai ekstensi. Ini bukan jaminan file pasti aman — hanya berarti tidak ada deteksi yang dikenal.',
		coverage: 'local_and_reputation',
		modeLabel: 'Local + reputasi',
		file: {
			name: 'modul-sistem-operasi.pdf',
			sizeBytes: 5_347_738,
			formatCode: 'PDF',
			formatName: 'PDF',
			formatShort: 'PDF',
			extension: '.pdf',
			identificationStatus: 'Sesuai ekstensi',
			hash: HASH_CLEAN
		},
		findingsTitle: 'Ringkasan',
		findings: [],
		summaryTitle: 'Ringkasan',
		summary: [
			{ label: 'Deteksi vendor', value: '0 dari 71 vendor' },
			{ label: 'Format', value: 'PDF, sesuai ekstensi .pdf' },
			{ label: 'Temuan lokal', value: 'Tidak ada' },
			{
				label: 'Sumber reputasi',
				value: 'Penyedia reputasi (hash diperiksa atas persetujuanmu)'
			},
			{ label: 'Usia laporan', value: '2 hari (maks. 30 hari untuk pengujian awal)' },
			{
				label: 'Ambang DEC-14',
				value:
					'Terpenuhi: minimal 30 vendor memberi hasil dan laporan tidak lebih tua dari 30 hari (pengujian awal)'
			}
		],
		recommendation:
			'Tidak ada deteksi yang dikenal, tetapi ini bukan jaminan keamanan mutlak. Buka hanya dari sumber tepercaya dan jaga perangkat lunak tetap mutakhir.'
	},
	unknown: {
		id: 'unknown',
		label: 'APK kasir — Tidak dikenal',
		riskStatus: 'unknown',
		tone: 'unknown',
		statusTitle: 'Tidak dikenal',
		statusDescription:
			'Penyedia reputasi belum pernah melihat hash file ini, jadi belum ada data vendor. Tidak dikenal bukan berarti aman, dan bukan pula berarti berbahaya.',
		coverage: 'local_and_reputation',
		modeLabel: 'Local + reputasi',
		file: {
			name: 'aplikasi-kasir-v2.apk',
			sizeBytes: 22_439_526,
			formatCode: 'APK',
			formatName: 'Android Package (APK)',
			formatShort: 'Android Package',
			extension: '.apk',
			identificationStatus: 'Sesuai ekstensi',
			hash: HASH_UNKNOWN
		},
		findingsTitle: 'Yang sudah diketahui dari pemeriksaan lokal',
		findings: [
			{
				text: 'Format APK valid dan sesuai ekstensi, tanpa penyamaran nama.',
				tone: 'ok'
			},
			{
				text: 'Tidak ada ketidaksesuaian lokal yang terdeteksi.',
				tone: 'ok'
			},
			{
				text: 'APK hasil repack umumnya memang tidak dikenal penyedia — karena itu informasi lokal yang tersedia tetap ditampilkan.',
				tone: 'muted'
			}
		],
		recommendation:
			'Pasang hanya jika kamu yakin dengan sumbernya. Verifikasi pengembang dan sumber unduhan lewat jalur resmi sebelum memasang aplikasi.',
		apkPreview: {
			...APK_PREVIEW_DATA,
			permissions: [
				{ name: 'INTERNET', description: 'Akses jaringan penuh', sensitive: false },
				{ name: 'ACCESS_NETWORK_STATE', description: 'Melihat status koneksi', sensitive: false }
			]
		}
	},
	informational: {
		id: 'informational',
		label: 'Poster PNG — Informasi tambahan',
		riskStatus: 'informational',
		tone: 'info',
		statusTitle: 'Informasi tambahan',
		statusDescription:
			'Ekstensi .png tetapi isi file JPEG. Ketidaksesuaian gambar seperti ini umum terjadi saat file diganti nama, dan tidak dengan sendirinya berarti berbahaya.',
		coverage: 'local_only',
		modeLabel: 'Local',
		file: {
			name: 'poster-kegiatan.png',
			sizeBytes: 1_992_294,
			formatCode: 'PNG',
			formatName: 'JPEG (isi sebenarnya)',
			formatShort: 'isi sebenarnya JPEG',
			extension: '.png',
			identificationStatus: 'Format tidak sesuai ekstensi',
			mismatch:
				'Ekstensi .png tetapi isi file JPEG. Ketidaksesuaian gambar seperti ini umum terjadi.',
			mismatchPill: 'Informasional',
			mismatchTone: 'info',
			hash: HASH_INFO
		},
		findingsTitle: 'Temuan lokal',
		findings: [
			{
				text: 'Format terdeteksi JPEG, ekstensi PNG. Status Informasional, bukan Mencurigakan.',
				tone: 'info'
			},
			{
				text: 'Tidak ada konten aktif atau skrip tersembunyi yang terdeteksi pada pemeriksaan lokal.',
				tone: 'ok'
			}
		],
		recommendation:
			'Tidak ada indikasi ancaman dari temuan lokal. Pastikan file berasal dari sumber yang kamu percaya sebelum membukanya.'
	},
	partial: {
		id: 'partial',
		label: 'ZIP tugas — Laporan parsial',
		riskStatus: 'partial',
		tone: 'info',
		statusTitle: 'Sebagian pemeriksaan belum selesai',
		statusDescription:
			'Identifikasi format dan hash selesai, tetapi reputasi tidak terjangkau. Status akhir belum ditetapkan — Kensa tidak mengarang statistik vendor.',
		coverage: 'partial',
		modeLabel: 'Local',
		file: {
			name: 'arsip-tugas.zip',
			sizeBytes: 8_808_038,
			formatCode: 'ZIP',
			formatName: 'ZIP archive',
			formatShort: 'Arsip ZIP',
			extension: '.zip',
			identificationStatus: 'Sesuai ekstensi',
			hash: HASH_PARTIAL
		},
		findings: [
			{
				text: 'Format ZIP valid, sesuai ekstensi, subtipe kontainer teridentifikasi.',
				tone: 'ok'
			},
			{
				text: 'Reputasi hash belum diperoleh. Coba lagi saat koneksi pulih, atau lanjut dengan hasil lokal saja.',
				tone: 'susp'
			}
		],
		recommendation:
			'Hasil lokal tetap berlaku. Ulangi pemeriksaan reputasi saat koneksi tersedia untuk menetapkan status akhir.'
	}
};

const SIM_SCENARIOS: Record<
	'sim-eicar' | 'sim-apk' | 'sim-pdf' | 'sim-stale' | 'sim-stale-positive' | 'sim-unknown',
	Scenario
> = {
	'sim-eicar': {
		id: 'sim-eicar',
		label: 'EICAR — Risiko tinggi',
		riskStatus: 'high_risk',
		tone: 'high',
		statusTitle: 'Risiko tinggi',
		statusDescription:
			'Fixture simulasi menandai berkas uji ini sebagai berbahaya. Label SIMULATION tampil di ringkasan, detail, dan riwayat supaya hasil ini tidak pernah disangka reputasi sungguhan.',
		coverage: 'local_and_reputation',
		modeLabel: 'Simulation',
		simulation: true,
		file: {
			name: 'eicar-test-file.txt',
			sizeBytes: 68,
			formatCode: 'BIN',
			formatName: 'Berkas uji EICAR',
			formatShort: 'berkas uji EICAR',
			extension: '.txt',
			identificationStatus: 'Fixture EICAR',
			hash: HASH_EICAR
		},
		findingsTitle: 'Sumber data',
		findings: [
			{
				text: 'Data fixture lokal untuk pengujian internal — bukan reputasi nyata, dan tidak ada permintaan jaringan yang memuat SHA-256.',
				tone: 'info'
			}
		],
		recommendation:
			'Gunakan hanya di lingkungan pengujian antivirus yang terkontrol. Hasil ini berasal dari fixture SIMULATION, bukan reputasi nyata.'
	},
	'sim-apk': {
		id: 'sim-apk',
		label: 'APK undangan — Mencurigakan',
		riskStatus: 'suspicious',
		tone: 'susp',
		statusTitle: 'Mencurigakan',
		statusDescription:
			'Fixture simulasi menandai APK undangan ini sebagai Mencurigakan. Label SIMULATION memastikan hasil ini tidak disangka reputasi nyata.',
		coverage: 'local_only',
		modeLabel: 'Simulation',
		simulation: true,
		file: { ...BASE_SCENARIOS.suspicious.file },
		findings: BASE_SCENARIOS.suspicious.findings,
		recommendation: BASE_SCENARIOS.suspicious.recommendation
	},
	'sim-pdf': {
		id: 'sim-pdf',
		label: 'PDF bersih — Tidak terdeteksi',
		riskStatus: 'no_detection',
		tone: 'ok',
		statusTitle: 'Tidak terdeteksi',
		statusDescription:
			'Fixture simulasi tidak menemukan deteksi pada PDF ini. Ini bukan jaminan file pasti aman; label SIMULATION menandai bahwa data ini bukan reputasi nyata.',
		coverage: 'local_and_reputation',
		modeLabel: 'Simulation',
		simulation: true,
		file: { ...BASE_SCENARIOS['no-detection'].file },
		findings: [],
		recommendation: BASE_SCENARIOS['no-detection'].recommendation
	},
	'sim-stale': {
		id: 'sim-stale',
		label: 'PDF dengan laporan lama',
		riskStatus: 'unknown',
		tone: 'unknown',
		statusTitle: 'Belum diketahui',
		statusDescription: 'Laporan reputasi sintetis melebihi usia yang dipersyaratkan.',
		coverage: 'local_and_reputation',
		modeLabel: 'Simulation',
		simulation: true,
		file: { ...BASE_SCENARIOS['no-detection'].file },
		findings: []
	},
	'sim-stale-positive': {
		id: 'sim-stale-positive',
		label: 'PDF dengan deteksi pada laporan lama',
		riskStatus: 'high_risk',
		tone: 'high',
		statusTitle: 'Risiko tinggi',
		statusDescription:
			'Laporan reputasi sintetis yang berusia lebih dari 30 hari memuat lima deteksi malicious.',
		coverage: 'local_and_reputation',
		modeLabel: 'Simulation',
		simulation: true,
		file: {
			...BASE_SCENARIOS['no-detection'].file,
			name: 'contoh-deteksi-lama.pdf',
			hash: HASH_STALE_POSITIVE
		},
		findings: []
	},
	'sim-unknown': {
		id: 'sim-unknown',
		label: 'Hash asing — Tidak dikenal',
		riskStatus: 'unknown',
		tone: 'unknown',
		statusTitle: 'Tidak dikenal',
		statusDescription:
			'Hash di luar fixture menghasilkan status Tidak dikenal berlabel SIMULATION, tanpa statistik karangan.',
		coverage: 'local_only',
		modeLabel: 'Simulation',
		simulation: true,
		file: {
			name: 'hash-asing.bin',
			sizeBytes: 1_258_291,
			formatCode: 'BIN',
			formatName: 'Berkas biner tanpa data reputasi',
			formatShort: 'berkas biner',
			extension: '.bin',
			identificationStatus: 'Tidak ada data reputasi',
			hash: HASH_FOREIGN
		},
		findings: [
			{
				text: 'Hash di luar fixture menghasilkan status Tidak dikenal berlabel SIMULATION, tanpa statistik karangan.',
				tone: 'muted'
			}
		],
		recommendation:
			'Tidak ada data yang cukup untuk menilai file ini. Jangan menganggapnya aman hanya karena tidak ada deteksi.'
	}
};

export const SCENARIOS: Record<ScenarioId, Scenario> = {
	...BASE_SCENARIOS,
	...SIM_SCENARIOS
};

export const DATA_UJI_IDS: ScenarioId[] = [
	'high-risk',
	'suspicious',
	'no-detection',
	'unknown',
	'informational',
	'partial'
];

export const SIMULATION_IDS: ScenarioId[] = [
	'sim-eicar',
	'sim-apk',
	'sim-pdf',
	'sim-stale',
	'sim-stale-positive',
	'sim-unknown'
];

export const RISK_TONE: Record<RiskStatus, StatusTone> = {
	no_detection: 'ok',
	informational: 'info',
	suspicious: 'susp',
	high_risk: 'high',
	unknown: 'unknown',
	partial: 'info'
};

export const COVERAGE_LABEL: Record<Coverage, string> = {
	local_only: 'lokal',
	local_and_reputation: 'lokal + reputasi',
	partial: 'partial'
};

export function getScenario(id: ScenarioId): Scenario {
	return SCENARIOS[id];
}

export function isSimulationScenario(id: ScenarioId): boolean {
	return Boolean(SCENARIOS[id]?.simulation);
}
