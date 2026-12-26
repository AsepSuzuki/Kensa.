# Hasil pengujian Privacy & Consent (Phase 07)

**Issue:** [#12](https://github.com/AsepSuzuki/Kensa./issues/12).
Lingkungan: Linux x86_64, Node.js 22.24.0, Chromium 159.0.8154.112,
Playwright 1.66.1 dan Vitest 5.1.2. Baseline di `main` setelah PR #11 (`3a2c3ac`):
221 tes Vitest dan 37 Playwright. Svelte Check, lint, dan format lulus.

| Pemeriksaan | Hasil Phase 07 |
|---|---|
| Svelte Check | 0 error, 0 warning |
| Lint, format, dan `git diff --check` | Lulus |
| Vitest | 235/235 tes (14 tambahan) |
| Playwright/Chromium | 41/41 tes (4 tambahan) |
| Build produksi | Lulus; peringatan deprecation `{@const}` berasal dari berkas buatan SvelteKit |
| Audit dependensi | 1 high dan 2 low, sama dengan baseline |
| Audit lisensi | 202 paket, 7 jenis lisensi |

Manifest dan lockfile tidak berubah.

## Pemetaan TC resmi

| ID | Bukti |
|---|---|
| TC-010 | `privacy-consent.spec.ts`: menolak lewat keyboard mempertahankan SHA-256 lokal, cakupan Hanya lokal, peringatan APK tersamar dan saran untuk tidak menginstalnya. Unit: mock tidak dipanggil. |
| TC-018 | Playwright dan DevTools Protocol: nol request sejak dialog dibuka hingga opsi lokal, Batalkan, atau Escape dipilih. Playwright juga menguji klik di luar dialog. |
| TC-024 | Playwright: fokus awal aman, Tab/Shift+Tab, Escape, fokus kembali, nama dan deskripsi dialog, serta status dalam teks. Axe-core: tidak ada temuan serious/critical. Uji Orca dicatat terpisah di bawah. |
| TC-040 | Playwright pada build produksi dan DevTools Protocol: hanya permintaan aset lokal; tidak ada isi, nama, atau hash yang keluar. Rute fixture mengembalikan 404 pada build produksi. |
| TC-042 | Pratinjau Simulation: label bertahan sampai Detail file, tanpa dialog consent, request reputasi, atau SHA-256 pada URL, header, dan body request. |

## Pemetaan skenario PC

| Skenario | Tes dan pengamatan |
|---|---|
| PC-001, PC-002 | `unit/reputation-lifecycle.test.ts`: tidak ada pemanggilan mock setelah Worker selesai atau dialog dibuka. |
| PC-003, PC-008 | Tes lifecycle: setuju memakai hash aktif dan `AbortSignal`. Pengulangan tindakan yang sama hanya menghasilkan satu panggilan. E2E memakai Worker aktual dan menampilkan cakupan Lokal dan reputasi setelah menyetujui. |
| PC-004–PC-007 | `e2e/privacy-consent.spec.ts`: hasil tetap ada setelah menolak, Batalkan, Escape, atau backdrop; fokus pulih dan tidak ada request. |
| PC-009, PC-010 | Tes lifecycle: tanpa client, provider kosong/tidak tersedia, hash kosong, panjang salah, spasi, nonheksadesimal, `null` dan `undefined` tidak membuka lookup. |
| PC-011, PC-012, PC-019 | Tes lifecycle: tindakan dari dialog A tidak bisa menyetujui B, meski hash sama. Respons A yang tiba setelah pergantian file atau pembatalan diabaikan. E2E mengulang hash yang sama dengan ekstensi lain. |
| PC-013 | Tes lifecycle: timeout membatalkan request, hasil parsial bertahan, retry menunggu persetujuan baru dan memakai `requestId` baru. |
| PC-014 | `analysis-state.spec.ts`: Batalkan lalu Hapus hasil memulihkan Scanner. Tes lifecycle juga menguji Hapus hasil saat lookup aktif dan respons tiba terlambat. |
| PC-015, PC-016 | `kensa.spec.ts`: analisis lokal selesai saat offline setelah aset termuat. `privacy-consent.spec.ts`: koneksi diputus lalu dipulihkan tanpa lookup otomatis. |
| PC-017 | `privacy-consent.spec.ts` dan `risk-assessment.spec.ts`: Simulation tidak membuka consent dan tidak mengirim hash. |
| PC-018 | Tes lifecycle: tujuan dihapus atau ID/nama berubah; dialog lama tidak bisa digunakan dan tujuan baru perlu persetujuan baru. |
| PC-020 | `privacy-consent.spec.ts`: refresh saat dialog terbuka mengembalikan Scanner tanpa persetujuan atau hasil lama. |

## Inspeksi jaringan dan data

Playwright memeriksa tujuan, metode, URL/query, header dan body, serta
mengecek console dan penyimpanan browser. Untuk jalur penolakan, pengamatan
dimulai setelah Worker dan aset siap; tidak ada request baru sampai semua
tindakan penutupan diuji. Unit/integrasi memverifikasi parameter yang masuk
ke mock tanpa menganggapnya sebagai pengiriman jaringan.

Pemeriksaan terpisah melalui panel Network pada Chromium DevTools Protocol:

| Jalur | 1280 px | 320 px |
|---|---:|---:|
| Buka lalu tolak/Batalkan/Escape setelah aset siap | 0 request | 0 request |
| Pemeriksaan Local setelah aset halaman siap | 2 GET aset | 3 GET aset |
| Pemuatan halaman Simulation | 25 GET aset | 25 GET aset |

Semua GET yang tercatat memakai origin aplikasi, tanpa request reputasi,
body, atau data pemeriksaan. Pemeriksaan Local dan jalur consent tidak
menulis ke `localStorage`, `sessionStorage`, IndexedDB, atau Cache Storage.
Pesan kesalahan yang mengandung nama atau hash sintetis diganti dengan
pesan lokal berdasarkan kode kegagalan. Tidak ada client online, API key,
atau transport baru pada build ini. Ketentuan HTTPS dan transport Live
diverifikasi pada fase yang menambahkan backend/provider.

## Pembaca layar dan tampilan

Uji pembaca layar di luar Playwright/axe: Orca 51.2 + Chromium melalui AT-SPI
pada sesi X11 virtual. Tombol dijalankan dengan input keyboard X11. Log
keluaran Orca mencatat nama dialog **Periksa reputasi file ini secara online?**,
deskripsi **Hasil lokal sudah tersedia. Langkah ini opsional.**, serta nama
ketiga tombol. Escape menutup dialog dan tombol **Gunakan hasil lokal saja**
mempertahankan hasil lokal dalam alur yang sama. Bukti berupa ucapan yang
dicatat di log Orca saat memakai modul dummy Speech Dispatcher, tanpa
penilaian kualitas audio.

Di Playwright, hash, nama provider, dan tombol tidak meluber pada 320, 375,
768, dan 1280 px. Untuk mengulang inspeksi: buka DevTools → Network, tunggu
aset awal, bersihkan daftar, lalu jalankan skenario dengan file sintetis.
Gunakan fixture di bawah untuk jalur consent.

Tangkapan layar: SCR-03 dengan provider mock dan hash sintetis
[desktop](phase-07/consent-desktop-1280.png) ·
[320 px](phase-07/consent-mobile-320.png),
serta SCR-17 pada build produksi
[desktop](phase-07/privacy-desktop-1280.png) ·
[320 px](phase-07/privacy-mobile-320.png).

## Cara mengulang

Dari `web/` dengan Node.js 22:

```sh
npm ci
npm run check
npm run lint
npm run format:check
npm run test:unit
npx playwright install chromium
npm run test:e2e
npm run build
npm audit
npm run audit:licenses
git diff --check
```

Untuk Chromium sistem, jalankan
`PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` tanpa instalasi
Chromium Playwright. Suite mempertahankan tes Phase 02–06, termasuk hashing
100 MB, parser ZIP, offline, retry Worker, Hapus hasil, dan matriks risiko.
Tes consent terisolasi dapat dijalankan dengan
`npm run test:e2e -- tests/e2e/privacy-consent.spec.ts`.

Untuk inspeksi interaktif dengan Worker nyata dan mock lokal:

```sh
npm exec -- vite --config tests/fixtures/consent/vite.config.ts --host 127.0.0.1 --port 4174 --strictPort
```

Buka `http://127.0.0.1:4174/tests/fixtures/consent/index.html`. Pilih file
sintetis, mulai analisis lokal, lalu pilih **Periksa reputasi online**. Untuk
uji produksi atau Simulation, gunakan server build produksi Playwright di port
4173 (`/` atau `/pratinjau?layar=simulation&sim=sim-stale-positive`).
