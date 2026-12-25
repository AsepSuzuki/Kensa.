# Kensa Web — Prototipe Front-End (fixture)

Prototipe SvelteKit + TypeScript + Tailwind CSS untuk Kensa, berdasarkan
`Desain Figma Kensa.html` v1.2.0 dan PRD/MVP v1.1.1 (disetujui 24 Des 2026).

> **Penting:** ini adalah lapisan UI dengan data fixture/test saja.
> Tidak ada engine analisis nyata (tidak ada SHA-256 sungguhan, identifikasi
> format, atau pembacaan APK), tidak ada backend, dan tidak ada penyedia
> reputasi yang dihubungi. Semua tombol yang pada produk nyata akan memanggil
> engine/backend hanya menunjukkan keadaan UI pada prototipe ini.

## Menjalankan

Persyaratan: Node.js ≥ 20.19 (`.nvmrc` merekomendasikan 22; pengembangan
terakhir terverifikasi pada Node v26), npm ≥ 10.

```bash
npm install
npm run dev        # pengembangan → http://127.0.0.1:5173
npm run build      # build produksi (adapter-node)
npm run start      # menjalankan build produksi
npm run check      # svelte-check (tipe + Svelte) — 0 error, 0 warning
npm run lint       # ESLint (flat config, Svelte + TypeScript)
npm run format     # Prettier --write
npm run format:check
npm run audit:licenses  # perbarui ../docs/dependency-audit.md
npm run test:unit  # Vitest (util format/validasi + fixture)
npm run test:e2e   # Playwright + axe-core (Chromium)
```

Untuk E2E dengan Chromium sistem (tanpa unduh browser Playwright):

```bash
PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

## Rute

| Rute         | Isi                                                                                   |
| ------------ | ------------------------------------------------------------------------------------- |
| `/`          | Alur utama: Scanner → File terpilih → Progres → Laporan (semua dari fixture/data uji) |
| `/pratinjau` | Halaman QA: bilah kontrol layar/kasus + semua keadaan P0                              |

### Mode pratinjau (`/pratinjau`)

Parameter query (dapat juga diubah lewat bilah kontrol; terpilih otomatis
tersimpan di URL):

- `?layar=<layar>` — `scanner` (SCR-01), `selected` (SCR-02), `consent`
  (SCR-03), `progress` (SCR-04), `report` (SCR-05/06/07/08/14),
  `details` (SCR-09), `detection` (SCR-10), `error` (SCR-11),
  `cancelled` (SCR-16), `privacy` (SCR-17), `simulation` (SCR-18),
  `partial` (SCR-15), `empty` (keadaan kosong FR-009)
- `?kasus=<kasus>` — `suspicious`, `high-risk`, `no-detection`, `unknown`,
  `informational`, `partial`
- `?sim=<skenario>` — `sim-eicar`, `sim-apk`, `sim-pdf`, `sim-unknown`
  (khusus `layar=simulation`)
- `?apk=1` — tampilkan panel APK Inspector (pratinjau opsional)

Contoh:

```
http://127.0.0.1:5173/pratinjau?layar=report&kasus=suspicious&apk=1
http://127.0.0.1:5173/pratinjau?layar=simulation&sim=sim-eicar
```

## Yang sudah diimplementasikan

- Design tokens dari frame Foundations (warna status, radius 24px kartu /
  8px kontrol, shadow kartu), font lokal **Inter** dan **JetBrains Mono**
  (WOFF2 di `static/fonts/`, tanpa Google Fonts saat runtime; lisensi OFL
  menyertai file font).
- Komponen UI reusable: `Button`, `Card`, `Pill`, `FileRow`, `HashField`,
  `FindingsList`, `Toast`, `Icon` (sprite SVG lokal).
- Satu komponen status (`RiskStatusCard`) untuk No Detection, Suspicious,
  High Risk, Informational, dan Unknown — selalu ikon + teks, tidak pernah
  warna saja.
- Label `SIMULATION` pada mode simulasi (ringkasan, detail, mode badge).
- Panel **APK Inspector** sebagai panel fixture opsional yang terisolasi
  (default tersembunyi; status inti laporan tidak bergantung padanya),
  sesuai keputusan implementasi: PRD/MVP v1.1.1 menempatkannya setelah MVP
  core (DEC-08 B) sedangkan HTML v1.2.0 menggambarnya dalam laporan.
- Dialog consent native `<dialog>` (fokus awal, Escape, backdrop).
- Validasi pemilihan file sesuai FR-001: satu file, maks. 100 MB
  (100.000.000 byte), file 0 byte ditolak.
- Layout mobile-first (320px teruji tanpa overflow horizontal), target
  sentuh ≥44px pada mobile, kontras batas kontrol interaktif ≥3:1,
  `prefers-reduced-motion` mematikan animasi (terverifikasi: spinner berhenti).
- Pemetaan layar mengikuti fungsi PRD (mis. HTML 05 Suspicious → PRD SCR-06).
  Riwayat sesi (SCR-12) dan Pengaturan (SCR-13) adalah P1 pada PRD sehingga
  **tidak** ditampilkan pada navigasi prototipe ini.

## Batasan / langkah berikut (belum dikerjakan)

- Engine lokal nyata: hash SHA-256 bertahap (Web Worker), identifikasi
  magic bytes, dan APK Inspector sungguhan (FR-002, FR-003, DEC-08).
- Backend + provider reputasi (FR-004; DEC-10, DEC-11, DEC-13, DEC-16).
- Riwayat sesi (FR-008, P1) dan Pengaturan (P1).

## Struktur

```text
src/
├── app.css / app.html
├── lib/
│   ├── components/  layout, ui, scanner, report, apk, privacy, screens, preview
│   ├── fixtures/    scenarios.ts (data uji + simulasi), preview.ts
│   ├── state/       kensa.svelte.ts (controller alur + pratinjau QA)
│   ├── styles/      tokens, typography, base, layout, motion, utilities
│   ├── types.ts
│   └── utils/       format.ts (format byte + validasi file)
├── routes/
│   ├── +page.svelte          alur utama
│   └── pratinjau/+page.svelte halaman QA
└── tests/unit, tests/e2e
```

## Konfigurasi lingkungan

Salin `.env.example` ke `.env` bila diperlukan. `.env` tidak pernah
di-commit; provider reputasi masih nonaktif (DEC-10) sehingga variabel
provider sengaja kosong.

## Git & versioning

Repository Git berada di root proyek (`~/kensa/`), branch default `main`.
Versi mengikuti format `v<mayor>.<minor>.<patch>-<tahap>`; target MVP
adalah `v0.1.0-alpha`. Audit dependensi dan lisensi awal tercatat di
`../docs/dependency-audit.md` (termasuk 3 temuan `npm audit` melalui
SvelteKit 2 yang menunggu upgrade mayor ke SvelteKit 3 sebelum production).
