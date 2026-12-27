# Verifikasi Backend API & Simulation

[Issue #14](https://github.com/AsepSuzuki/Kensa./issues/14) · Basis `de5629e`
setelah PR #13. Node.js 22.24.0, Linux x86_64, Chromium sistem. Seluruh
permintaan pengujian memakai data sintetis dan server localhost.

## Hasil lokal, 27 Desember 2026

| Pemeriksaan | Sebelum | Phase 08 |
|---|---|---|
| Svelte Check | 0 error, 0 warning | 0 error, 0 warning |
| ESLint dan Prettier | Lulus | Lulus |
| Vitest | 235/235 | 290/290, termasuk kontrak, service, adapter mock dan Simulation |
| Playwright | 41/41 | 45/45, Chromium 159.0.8154.112, dua worker, tanpa retry |
| Build `adapter-node` | Lulus melalui Playwright | Lulus melalui Playwright dan `npm run build` |
| `npm audit` | 1 high, 2 low | 1 high, 2 low |
| Audit lisensi | 202 paket, 7 jenis lisensi | 202 paket, 7 jenis lisensi |

`npm audit` keluar dengan kode 1. Temuan lama terkait `@sveltejs/kit`,
`@sveltejs/adapter-node` dan `cookie` tetap terbuka. Perbaikan otomatis
mengusulkan migrasi mayor ke SvelteKit 3. Tidak ada perubahan dependensi
atau lockfile di fase ini. Build masih menampilkan peringatan `{@const}`
dari `.svelte-kit/generated/root.svelte`.

## Inspeksi privasi dan isolasi

Playwright memeriksa URL, header, metode dan body. Pemeriksaan terpisah
memakai `Network.requestWillBeSent` dari Chromium DevTools Protocol (CDP)
dan menangkap pesan konsol. File uji berupa SIM-003 berukuran 23 byte.

| Jalur | Yang teramati |
|---|---|
| Local di `/` | Nol POST, tidak ada nama file atau hash di URL, header maupun konsol. |
| Simulation di `/pratinjau` | Pada 320 dan 1280 px, CDP mencatat 162 GET lokal hingga hasil Worker tampil. Sejak klik **Simulasikan reputasi** hingga membuka kedua detail dan menghapus hasil, nol request tambahan. |
| Mock HTTP | Setelah penolakan, nol POST. Setelah persetujuan baru, satu POST dengan satu field `sha256` dan `If-Match` untuk tujuan mock. Tidak ada hash di URL atau header. Retry diuji terpisah di E2E. |
| Penyimpanan browser | Sesudah **Hapus hasil** pada ketiga jalur, localStorage, sessionStorage, IndexedDB dan Cache Storage kosong. |
| API produksi | POST dengan metadata menghasilkan 400, sembilan POST valid menghasilkan 503, lalu 429. Semua respons memuat `no-store`. Tidak ada nama file, hash sintetis atau kunci uji di stdout, stderr maupun respons error. |
| Isolasi produksi | `/pratinjau` dan rute fixture menghasilkan 404. Parameter `layar` dan `sim` tidak mengubah `/`. Pencarian atas 16 berkas JS di `build/client` tidak menemukan satu pun dari 18 hash di kedua modul fixture Simulation. |

Build tambahan memakai nama provider mock, kunci palsu dan
`PUBLIC_SIMULATION_ENABLED=true` untuk menguji konfigurasi lama.
Status provider tetap `disabled`. Nilai kunci dan nama variabel kunci
tidak ditemukan dalam berkas JavaScript client. Tidak ada permintaan ke provider eksternal.

## Pemeriksaan antarmuka

| Tampilan | Bukti 320 px | Bukti 1280 px |
|---|---|---|
| Ringkasan SIM-003 | [Ponsel](phase-08/simulation-320.png) | [Desktop](phase-08/simulation-1280.png) |
| Detail lima deteksi | [Ponsel](phase-08/detections-320.png) | [Desktop](phase-08/detections-1280.png) |
| Laporan parsial HTTP 429 | [Ponsel](phase-08/partial-320.png) | Tidak direkam |

Ruang lingkup: perubahan pada komponen pemeriksaan Kensa. Skala visual
ENERGY 1 / RHYTHM 2 / MOTION 1 mengikuti layar yang sudah ada.

| Pemeriksaan | Hasil dan bukti |
|---|---|
| R-02, R-15, R-16 | PASS. **Simulasikan reputasi** menjelaskan tindakan; pesan 429 menyatakan waktu tunggu dalam detik. |
| R-03, R-25 | PASS. Pemeriksaan 320 px pada ringkasan, deteksi dan laporan parsial tidak menunjukkan luapan horizontal atau pelanggaran axe-core tingkat serious/critical. Tombol tindakan memakai tinggi minimum 44 px di ponsel. |
| R-17, R-36, R-38 | PASS. Angka vendor berasal dari tabel uji dengan label `SIMULATION`. Hash asing tidak memiliki statistik. |
| R-24, R-26, R-27, R-35 | PASS. Worker, ringkasan, kedua detail, kembali, hasil kosong, Hapus hasil, percobaan ulang dan pemulihan ke hasil lokal diuji di Chromium. |
| R-32, R-39 | PASS. Tombol HTML bernama dapat diaktifkan dengan Enter. Pengujian dialog mencakup Tab, Escape serta pengembalian fokus. |
| R-05, R-06, R-09, R-14, R-20, R-29, R-31, R-37 | PASS. Warna risiko dan label sumber memisahkan tingkat bahaya dari mode. Inter menjaga keterbacaan teks dan monospace memudahkan pemeriksaan hash. Jarak antarkartu memisahkan bukti dari saran. Kontrol contoh disembunyikan saat ada file aktual agar identitas file tidak tertukar. |
| C-1–C-5 | PASS. Ringkasan mengutamakan risiko, detail menampilkan bukti per vendor, dan hasil lokal tetap tersedia saat API gagal. Bukti visual dan kasus uji tercantum di sini. |

Aturan di luar perubahan komponen ini: tidak berlaku. Tidak ada tema, aset merek,
media eksternal atau animasi baru.

## Cara mengulang

Dari `web/`:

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

Untuk Chromium sistem, ganti instalasi dan perintah E2E dengan
`PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e`.
Untuk mengulang bagian API saja:

```sh
npm run test:unit -- tests/unit/reputation-api.test.ts tests/unit/simulation.test.ts
npm run test:e2e -- tests/e2e/backend.spec.ts
```

## Pemetaan TC

| Kasus | Bukti yang diperiksa |
|---|---|
| TC-007 | `reputation-api.test.ts` menguji 200 `unknown` tanpa statistik. `backend.spec.ts` memeriksa penjelasan di browser. |
| TC-008 | Batas per IP dan global, waktu tersisa, header `Retry-After`, penolakan sebelum provider dan pesan 45 detik. |
| TC-012 | Jam tiruan mencapai 20 detik saat membaca body atau menunggu adapter. Mock HTTP menguji 504 dan hasil lokal yang bertahan. |
| TC-014 | Lima deteksi sintetis, label `SIMULATION`, ringkasan, detail file dan vendor. |
| TC-019 | Tiga penilaian dengan fakta dan waktu tetap untuk setiap referensi di `simulation.test.ts`. Browser mengulangi pemeriksaan Worker tiga kali. |
| TC-034 | Mock HTTP menguji 429, 500, 502, 503, 504, respons rusak dan sumber yang berubah menjadi `simulation`. Semuanya berakhir parsial tanpa mengganti mode. |
| TC-037 | Respons tanpa statistik, bilangan tidak valid, vendor rusak dan rekomendasi asing ditolak. |
| TC-041 | Hash di luar tabel menghasilkan `not_found` tanpa statistik. Temuan APK yang menyamar tetap berlaku. |
| TC-042 | Playwright memeriksa origin, metode, URL, header dan body saat menguji skenario dan hash keluaran Worker. |

## Pemetaan skenario tambahan

| ID | Berkas dan cakupan |
|---|---|
| API-001–010 | `reputation-api.test.ts`, `backend.spec.ts`: batas input, JSON, metadata, multipart, status nonaktif dan empat rute produksi. |
| API-011–015 | `reputation-api.test.ts`: hasil Unknown, validasi dan penyaringan respons. |
| API-016–023 | `reputation-api.test.ts`: batas per IP/global, reset, pembukaan dan pemulihan sirkuit, timeout dan pembatalan. |
| API-024–025 | `reputation-api.test.ts`: respons sukses dan gagal memakai `no-store`, kegagalan internal tidak mengungkap detail. |
| API-026–032 | `simulation.test.ts`, `backend.spec.ts`, `risk-assessment.spec.ts`: 12 kasus SIM, pergantian ekstensi dan isi, navigasi, offline setelah aset siap, Hapus hasil. |
| API-033–035 | `backend.spec.ts`: penolakan rute dan parameter pada produksi, pemeriksaan penanda fixture di bundle, tanpa perpindahan mode otomatis. |
| API-036–039 | `reputation-lifecycle.test.ts`, `reputation-api.test.ts`, `backend.spec.ts`: identitas provider, retry, pesan aman dan penolakan sumber yang salah. |
| API-040 | `kensa.spec.ts`, `privacy-consent.spec.ts`: Scanner tetap lokal tanpa akses layanan reputasi. |

## Batas pengujian

Port 4173 menyajikan build produksi dengan provider nonaktif. Port 4174
menyajikan aplikasi uji persetujuan. Playwright mencegat kedua rute HTTP
pada fixture `?transport` untuk menguji respons terkendali. Vitest menghubungkan
client ke service dengan adapter mock. Port 4175 menjalankan SvelteKit
development untuk `/pratinjau`. Pengujian ini tidak mengukur latensi provider
eksternal, kapasitas deployment publik atau performa Android.

## Pembaruan Issue #16 — kesiapan Live Provider (27 Desember 2026)

Pemeriksaan ulang setelah penambahan konfigurasi server fail-closed, registry
provider kosong, fixture mock, dan pengujian LP-001–LP-048:

| Pemeriksaan | Hasil |
|---|---|
| Svelte Check | 0 error, 0 warning |
| ESLint dan Prettier | Lulus |
| Vitest | **337/337** (290 baseline + 47 tes baru `live-provider-readiness.test.ts`) |
| Playwright | **45/45**; build produksi diuji dengan environment Live sintetis aktif dan tetap nonaktif |
| Build `adapter-node` | Lulus |
| `npm audit` | 1 high, 2 low (temuan lama SvelteKit/cookie; belum diperbaiki) |
| Audit lisensi | 202 paket, 7 jenis lisensi |

Rincian skenario, bukti privasi, dan keterbatasan ada di
[phase-08-live-test-results.md](phase-08-live-test-results.md). Evaluasi provider
dan keputusan yang belum tersedia ada di
[phase-08-provider-evaluation.md](phase-08-provider-evaluation.md) dan
[phase-08-provider-decision.md](phase-08-provider-decision.md). Live Providers
nyata tetap `BLOCKED`; tidak ada provider eksternal yang dipanggil dalam
pengujian.
