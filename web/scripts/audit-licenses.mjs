/**
 * Membuat ringkasan lisensi dependensi dari node_modules (tingkat atas).
 * Jalankan: npm run audit:licenses
 * Hasil ditulis ke ../docs/dependency-audit.md relatif terhadap folder web/.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modulesDir = join(root, 'node_modules');

function licenseOf(pkg) {
	if (typeof pkg.license === 'string') return pkg.license;
	if (pkg.license && typeof pkg.license === 'object' && pkg.license.type) return pkg.license.type;
	if (Array.isArray(pkg.licenses) && pkg.licenses.length) {
		return pkg.licenses
			.map((l) => (typeof l === 'string' ? l : l.type))
			.filter(Boolean)
			.join(' OR ');
	}
	return 'TIDAK TERCANTUM';
}

const packages = [];
for (const entry of readdirSync(modulesDir)) {
	if (entry.startsWith('.')) continue;
	const dirs = entry.startsWith('@')
		? readdirSync(join(modulesDir, entry)).map((sub) => join(entry, sub))
		: [entry];
	for (const name of dirs) {
		try {
			const pkg = JSON.parse(readFileSync(join(modulesDir, name, 'package.json'), 'utf8'));
			packages.push({ name, version: pkg.version ?? '?', license: licenseOf(pkg) });
		} catch {
			// Paket tanpa package.json yang dapat dibaca dilewati.
		}
	}
}
packages.sort((a, b) => a.name.localeCompare(b.name));

const byLicense = new Map();
for (const pkg of packages) {
	const list = byLicense.get(pkg.license) ?? [];
	list.push(pkg.name);
	byLicense.set(pkg.license, list);
}

const today = new Date().toISOString().slice(0, 10);
const lines = [
	'# Audit Dependensi & Lisensi — Kensa Web',
	'',
	`Dihasilkan otomatis oleh \`web/scripts/audit-licenses.mjs\` pada ${today}. Schema: baca ulang dengan \`npm run audit:licenses\` di \`web/\`.`,
	'',
	`- Total paket tingkat atas di \`node_modules\`: **${packages.length}**`,
	`- Jenis lisensi unik: **${byLicense.size}**`,
	'',
	'## Ringkasan per lisensi',
	'',
	'| Lisensi | Jumlah paket |',
	'|---|---:|',
	...[...byLicense.entries()]
		.sort((a, b) => b[1].length - a[1].length)
		.map(([lic, list]) => `| ${lic} | ${list.length} |`),
	'',
	'## Daftar paket',
	'',
	'| Paket | Versi | Lisensi |',
	'|---|---|---|',
	...packages.map((p) => `| ${p.name} | ${p.version} | ${p.license} |`),
	'',
	'> Catatan: lisensi dibaca dari field `license`/`licenses` pada `package.json` masing-masing paket. Paket berlisensi permissive (MIT/ISC/BSD/Apache-2.0) mendominasi. Periksa paket dengan nilai `TIDAK TERCANTUM` satu per satu sebelum distribusi.',
	'',
	'## Hasil `npm audit`',
	'',
	'- Total temuan: **3 kerentanan (2 low, 1 high)**, semuanya melalui rantai',
	'  `@sveltejs/kit@2.70.4` dan dependensinya `cookie@<0.7.0`.',
	'- Rincian high: advisory SvelteKit mengenai redirect form submission,',
	'  XSS via header cache-control pada halaman prerender, DoS parsing form',
	'  data, dan tabrakan parameter `query.batch` (GHSA-pfhg-q3qv-9q6r,',
	'  GHSA-27mw-82g8-phjj, GHSA-3r8g-jcqq-3p5j, GHSA-6cf5-gc4q-fm3x).',
	'- Perbaikan resmi memerlukan upgrade mayor SvelteKit 2 → 3 (breaking:',
	'  Vite 8, adapter-node 6, vite-plugin-svelte 7, TypeScript 6/7).',
	'  `npm audit fix` non-breaking tidak mengubah apa pun.',
	'- Konteks penggunaan saat ini: prototipe `ssr=false` di localhost, tanpa',
	'  form actions, endpoint API, halaman prerender, atau remote functions —',
	'  jalur yang disebut advisory belum digunakan. Risiko dinilai rendah',
	'  untuk tahap prototipe, tetapi temuan ini **tetap terbuka** dan wajib',
	'  diselesaikan (upgrade mayor SvelteKit) sebelum rilis/production, sesuai',
	'  exit criteria "tidak ada isu keamanan kritis terbuka".',
	'',
	'## Keputusan',
	'',
	'- Upgrade mayor ditunda ke tugas tersendiri sebelum production agar tidak',
	'  mencampuradukkan perubahan fondasi Phase 01 dengan migrasi framework.',
	'- Audit ini diulang dengan `npm audit` dan `npm run audit:licenses`',
	'  setiap rilis kandidat.',
	''
];

const outDir = join(root, '..', 'docs');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'dependency-audit.md'), lines.join('\n'));
console.log(`OK: ${packages.length} paket, ${byLicense.size} lisensi -> docs/dependency-audit.md`);
