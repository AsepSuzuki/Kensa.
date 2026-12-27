# Hasil pengujian Phase 09

[Issue #19](https://github.com/AsepSuzuki/Kensa./issues/19) · Baseline `main`:
`a2ad1ae05aaaf6310b0d750724be0bc5dc1b6bb7` (PR #18).

## Lingkungan dan cakupan

- Linux x86-64, Node.js 22.24.0, npm 12.2.3, Chromium 159.0.8154.112.
- Baseline dijalankan ulang dari salinan bersih: 337 Vitest dan 45 Playwright.
  Tes lama dipertahankan;
  jalur yang sebelumnya langsung membuka Detail file disesuaikan dengan
  ringkasan baru. Pengujian baru memeriksa identitas pemeriksaan saat kembali
  dari detail, ketujuh label rekomendasi, dan alur mock yang gagal lalu berhasil.
- `npm ci` dan audit lisensi dijalankan di salinan bersih dengan lockfile yang
  sama. Audit melaporkan 202 paket dan 7 jenis lisensi. `npm audit` keluar dengan
  kode 1: 1 high dan 2 low yang sama dengan Phase 08.1 (`@sveltejs/kit`,
  `@sveltejs/adapter-node`, `cookie`). Perbaikan otomatis menawarkan migrasi
  mayor SvelteKit; perubahan dependensi bukan bagian dari Phase 09.
- Jalur Live diuji dengan mock HTTP. Pengujian provider nyata berstatus
  **BLOCKED** ([#17](https://github.com/AsepSuzuki/Kensa./issues/17)). TC-039
  berstatus **DEFERRED** sampai FR-008. Uji manual dengan pembaca layar
  berstatus **NOT TESTED**; verifikasi menggunakan pohon
  aksesibilitas Chromium, keyboard, dan axe, yang tidak menggantikan uji
  pembaca layar.

## Hasil quality gates

| Pemeriksaan | Hasil |
|---|---|
| `npm ci` | Lulus; lockfile tetap sama. |
| `npm run check` | Lulus; 0 error, 0 warning. |
| `npm run lint`, `npm run format:check` | Lulus. |
| `npm run test:unit` | Lulus, **339/339** (337 baseline + 2). |
| `npm run test:e2e` | Lulus, **46/46** (45 baseline + 1). |
| `npm run build` | Lulus; peringatan deprekasi `{@const}` dari `.svelte-kit/generated/root.svelte` sudah ada di baseline. |
| `npm run audit:licenses` | Lulus, 202 paket dan 7 jenis lisensi. |
| `npm audit` | Temuan terbuka, 1 high dan 2 low; sama dengan baseline. |
| `git diff --check` | Lulus. |

## Skenario resmi terkait

Nama berkas di bawah merujuk ke `web/tests/e2e/` atau `web/tests/unit/`.

| TC | Bukti |
|---|---|
| TC-001/002/003/017/022/027/031/045 | `file-identification.spec.ts`: JPEG, APK, ekstensi ganda dan samaran, arsip rusak/ambigu, berkas identik dengan nama berbeda. `risk-assessment.spec.ts`: data lokal dan penilaian sesuai nama aktif. |
| TC-007/008/012/034/037 | `backend.spec.ts`: hash asing, pembatasan permintaan, timeout, kegagalan, respons rusak, dan ketiadaan fallback. |
| TC-009/040 | `kensa.spec.ts` dan `file-identification.spec.ts`: Local offline setelah aset termuat dan inspeksi jaringan. |
| TC-010/018 | `privacy-consent.spec.ts`: penolakan, penutupan dialog, dan nol POST. |
| TC-013 | `kensa.spec.ts`: teks yang tidak dikenali tetap menghasilkan SHA-256 dan status Belum diketahui. |
| TC-014/019/041/042 | `backend.spec.ts`, `risk-assessment.spec.ts`, `risk-integration.test.ts`: Simulation risiko tinggi, hasil berulang, hash asing, label, dan inspeksi jaringan. |
| TC-021/028/029/044 | `analysis-state.spec.ts`, `analysis-lifecycle.test.ts`, `reputation-lifecycle.test.ts`: batal dan hapus saat aktif, ganti file, abaikan callback lama. |
| TC-023/025/026/046/047 | `risk-matrix.test.ts` dan `risk-assessment.spec.ts`: data lama, vendor tidak memberi hasil, prioritas bukti lokal, dan ambang DEC-14. |
| TC-024 | `analysis-state.spec.ts`, `backend.spec.ts` dan `privacy-consent.spec.ts`: navigasi dan pengembalian fokus, status dalam pohon aksesibilitas, serta axe. Pembaca layar manual belum diuji. |
| TC-030/043 | `kensa.spec.ts` dan `backend.spec.ts`: teks literal untuk metadata dan vendor, hash dapat disalin dan tersedia opsi manual. |

## Pemetaan skenario tambahan

| SR | Bukti |
|---|---|
| SR-001–SR-010 | `analysis-state.spec.ts`, `kensa.spec.ts`, `file-identification.spec.ts`: ringkasan nyata, nama/ukuran/hash, format, status identifikasi, MIME, dan nama yang menyerupai fixture. |
| SR-011–SR-020 | `risk-assessment.spec.ts`, `risk-matrix.test.ts`, `risk-integration.test.ts`: status, ambang, kemungkinan salah deteksi, dan bukti lokal. |
| SR-021–SR-034 | `privacy-consent.spec.ts`, `backend.spec.ts`, `risk-matrix.test.ts`, `risk-assessment.spec.ts`: cakupan, hash asing, tanggal, kasus batas, dan statistik yang tersedia. |
| SR-035–SR-044 | `risk-matrix.test.ts`, `reputation-api.test.ts`, `backend.spec.ts`: tujuh terjemahan, validasi kode asing, deduplikasi, saran lokal, dan `delete_file` tampil sebagai teks. |
| SR-045–SR-050, SR-054 | `analysis-state.spec.ts`, `analysis-lifecycle.test.ts`, `backend.spec.ts`: buka/kembali, fokus, identitas, satu Worker, detail parsial, hanya vendor tervalidasi, tanpa lookup tambahan. |
| SR-051–SR-053 | `analysis-state.spec.ts`, `analysis-lifecycle.test.ts`, `reputation-lifecycle.test.ts`, `risk-integration.test.ts`: hasil baru, hash sama dengan ekstensi berbeda, dan respons lama diabaikan. |
| SR-055–SR-064 | `analysis-state.spec.ts`, `analysis-lifecycle.test.ts`, `reputation-lifecycle.test.ts`, `backend.spec.ts`: tindakan kembali ke Scanner, cleanup saat aktif, dan pemeriksaan baru. |
| SR-065–SR-074 | `backend.spec.ts`, `privacy-consent.spec.ts`, `risk-assessment.spec.ts`: label, data sintetis, offline, consent, dan pemindaian build produksi. |
| SR-075–SR-080 | `backend.spec.ts`, `kensa.spec.ts`, `reputation-lifecycle.test.ts`: pesan aman, timeout, respons rusak, metadata dan vendor sebagai teks. |
| SR-081–SR-086 | Tangkapan layar dan pemeriksaan overflow, `analysis-state.spec.ts`, `kensa.spec.ts`, `backend.spec.ts`: keyboard, axe, semantik status dan penyalinan manual. Batasan tampil tanpa klaim jaminan; screen reader manual belum diuji. |

## Privasi

Playwright memeriksa metode, URL, header, body, konsol, dan penyimpanan browser
pada jalur Local, Simulation dan mock. Local dan Simulation tidak mengirim
permintaan reputasi. Pada mock, tiap persetujuan baru menghasilkan paling
banyak satu POST berisi `{sha256}` dengan `If-Match`. Membuka dan menutup layar
detail tidak menghasilkan POST baru. Build produksi menolak `/pratinjau`, dan
pemindaian JavaScript klien mencakup hash fixture, identitas vendor sintetis,
serta kredensial sintetis Phase 08.1.

## Tangkapan layar

Local berasal dari build produksi; Simulation memakai hasil Worker dan data
reputasi sintetis. Laporan parsial berasal dari jalur pengujian HTTP dengan
mock timeout. Semua nama dan byte contoh bersifat sintetis.

Kedelapan layar diperiksa pada 320, 375, 480, 768, 1280, 1440, dan 1920 px
tanpa luapan horizontal atau error JavaScript di halaman. Di 320 dan 1280 px,
axe tidak melaporkan pelanggaran `serious` atau `critical`. Uji keyboard
memeriksa fokus saat membuka detail dan saat kembali ke tombol pemicu.

| Layar | 320 px | 1280 px |
|---|---|---|
| SCR-05 Tidak ada deteksi | [Mobile](phase-09/screenshots/scr-05-no-detection-320.png) | [Desktop](phase-09/screenshots/scr-05-no-detection-1280.png) |
| SCR-06 Mencurigakan | [Mobile](phase-09/screenshots/scr-06-suspicious-320.png) | [Desktop](phase-09/screenshots/scr-06-suspicious-1280.png) |
| SCR-07 Risiko tinggi | [Mobile](phase-09/screenshots/scr-07-high-risk-320.png) | [Desktop](phase-09/screenshots/scr-07-high-risk-1280.png) |
| SCR-08 Belum diketahui | [Mobile](phase-09/screenshots/scr-08-unknown-320.png) | [Desktop](phase-09/screenshots/scr-08-unknown-1280.png) |
| SCR-09 Detail file | [Mobile](phase-09/screenshots/scr-09-file-320.png) | [Desktop](phase-09/screenshots/scr-09-file-1280.png) |
| SCR-10 Detail deteksi | [Mobile](phase-09/screenshots/scr-10-detection-320.png) | [Desktop](phase-09/screenshots/scr-10-detection-1280.png) |
| SCR-14 Informasi tambahan | [Mobile](phase-09/screenshots/scr-14-informational-320.png) | [Desktop](phase-09/screenshots/scr-14-informational-1280.png) |
| SCR-15 Laporan parsial | [Mobile](phase-09/screenshots/scr-15-partial-320.png) | [Desktop](phase-09/screenshots/scr-15-partial-1280.png) |
