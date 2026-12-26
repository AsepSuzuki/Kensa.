# Hasil pengujian Phase 06

**Issue:** [#10](https://github.com/AsepSuzuki/Kensa./issues/10). Pengujian
lokal memakai Linux x86_64, Chromium 159.0.8154.112, Playwright 1.66.1 dan
Vitest 5.1.2. Baseline `main` (`ffa7a1c`, Node.js 26.15.0): 146 tes Vitest,
34 E2E, Svelte Check tanpa error atau warning, lint, format, dan build lulus.
Verifikasi perubahan memakai Node.js 22.24.0.

## Hasil

| Pemeriksaan | Hasil |
|---|---|
| Svelte Check | 0 error, 0 warning |
| Lint dan format | Lulus |
| Vitest | 221/221 (10 berkas; 75 tes baru sejak Phase 05) |
| Playwright | 37/37 (3 tes baru) |
| Build produksi | Berhasil; peringatan deprecation `{@const}` berasal dari berkas buatan SvelteKit |
| Audit | 1 high dan 2 low, seperti baseline |
| Audit lisensi | 202 paket, 7 jenis lisensi |

## Cara mengulang

Dari `web/`, gunakan Node.js 22 dan Chromium sistem Linux, atau hilangkan
variabel setelah memasang Chromium Playwright.

```sh
npm ci
npm run check
npm run lint
npm run format:check
npm run test:unit
PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
npm run build
npm audit
npm run audit:licenses
git diff --check
```

## Penelusuran 12 aturan

Berkas `web/tests/unit/risk-matrix.test.ts` menguji aturan berikut dengan
waktu tetap. Angka vendor merupakan input sintetis.

| ID | Kasus yang diuji |
|---|---|
| RM-001 | 5 malicious menghasilkan Risiko tinggi |
| RM-002 | 2 malicious dengan bukti konsistensi eksplisit dari mock mengungguli RM-003. Satu malicious, satu label kategori, kemiripan nama deteksi, atau bukti yang diklaim sumber Live tidak memenuhi RM-002 |
| RM-003 | 1, 2 atau 4 malicious tanpa bukti konsistensi menghasilkan Mencurigakan |
| RM-004 | 3 suspicious menghasilkan Mencurigakan |
| RM-005 | 1 atau 2 suspicious menghasilkan Mencurigakan dan catatan kemungkinan salah deteksi, termasuk bila ada temuan lokal JPEG berekstensi `.png` |
| RM-006 | APK, EXE dan ELF dengan ekstensi gambar menghasilkan Mencurigakan |
| RM-007 | JPEG berekstensi `.png` menghasilkan Informasi tambahan |
| RM-008 | Nol deteksi, 25 undetected + 5 harmless dan format cocok menghasilkan Tidak ada deteksi |
| RM-009 | Nol deteksi dengan 29 vendor atau usia >30 hari menghasilkan Belum diketahui dengan alasan |
| RM-010 | Hash tidak ditemukan, penolakan, tanpa lookup, dan kegagalan dibedakan melalui cakupan dan alasan |
| RM-011 | Semua unsupported, atau campuran timeout, confirmed-timeout dan failure menghasilkan Belum diketahui |
| RM-012 | Penanda ganda dan temuan privasi sintetis tanpa bukti ancaman menghasilkan Informasi tambahan |

## Sepuluh test case Issue #10

Nama berkas berikut relatif terhadap `web/tests/`.

| ID | Bukti |
|---|---|
| TC-007 | `unit/risk-integration.test.ts`: mock hash tak ditemukan mencapai `completed`, tetap Belum diketahui tanpa statistik |
| TC-014 | `unit/risk-matrix.test.ts` RM-001 dan `e2e/risk-assessment.spec.ts`: 5 malicious menghasilkan Risiko tinggi dengan label SIMULATION |
| TC-019 | `unit/risk-integration.test.ts`: tiga pemeriksaan terhadap input dan waktu sama menghasilkan penilaian identik |
| TC-023 | `e2e/risk-assessment.spec.ts`: dua laporan lama menampilkan tanggal 1 Oktober 2026 dan catatan usia; nol deteksi menghasilkan Belum diketahui, lima malicious menghasilkan Risiko tinggi dengan saran periksa ulang dan verifikasi sumber |
| TC-025 | `unit/risk-matrix.test.ts`: semua unsupported, Belum diketahui |
| TC-026 | `unit/risk-matrix.test.ts`: seluruh vendor timeout/failure, Belum diketahui; kegagalan lookup diberi cakupan parsial |
| TC-041 | `unit/risk-integration.test.ts`: hash di luar fixture mock; E2E skenario hash asing tetap berlabel SIMULATION, tanpa statistik atau consent |
| TC-045 | `e2e/risk-assessment.spec.ts`: JPEG berekstensi `.png` menampilkan Informasi tambahan |
| TC-046 | `unit/risk-matrix.test.ts` dan `unit/risk-integration.test.ts`: peringatan dan `avoid_install` untuk APK tersamar bertahan meski reputasi bersih |
| TC-047 | `unit/risk-matrix.test.ts`: cakupan kurang dan usia melebihi ambang diuji terpisah, dengan alasan |

## Nilai batas, kegagalan, dan regresi

- 0/29/30/31 vendor; batas malicious 1/2/4/5 dan suspicious 1/2/3;
  usia 0/29/30 hari, 30 hari + 1 ms, dan 31 hari. Tanggal masa depan,
  hilang, tanpa zona waktu, bukan teks, atau tidak sah secara kalender
  gagal membuktikan kebaruan. Empat kategori vendor tanpa hasil tidak dihitung.
- `unit/risk-matrix.test.ts` menguji deteksi positif pada laporan lama mulai
  dari 30 hari + 1 ms dan laporan dengan tanggal rusak, hilang, atau masa
  depan. Cakupan kurang dari 30 vendor tidak menghapus deteksi. Saran
  `avoid_install` dan bukti APK tersamar tetap tampil bersama saran baru
  tanpa duplikasi. Uji RM-005 memeriksa alasan lokal dan reputasi sekaligus.
- Respons yang hanya memuat nama provider menghasilkan `invalid_response`
  dan cakupan parsial. Statistik negatif, pecahan, string, `NaN`, tak hingga,
  dan jumlah di luar bilangan bulat aman ditolak. Rekomendasi yang tidak
  dikenal tidak lolos validasi. `unit/risk-integration.test.ts` memastikan
  statistik valid dengan tanggal nonteks tetap menghasilkan `completed` dan
  `freshness: unknown`, baik dengan maupun tanpa deteksi.
- Integrasi memakai fake Worker dan mock terkontrol untuk ganti file,
  retry, abort dan Clear Results. Hash yang sama pada `.jpg` dan `.apk`
  tetap menghasilkan temuan berbeda. E2E menguji alur tersebut melalui
  Worker nyata untuk nama file dan penghapusan.
- Suite Phase 02–05 tetap dijalankan. Cakupannya termasuk batas ukuran,
  parser ZIP, hashing 100 MB, pembatalan, penolakan pesan usang, clipboard,
  aksesibilitas dan isolasi pratinjau.

## Privasi, offline dan aksesibilitas

- TC-040: suite E2E memeriksa request, URL, console dan penyimpanan untuk
  jalur file aktual. TC-042: pengujian QA memastikan hanya GET untuk aset,
  tanpa endpoint, hash, badan request, atau dialog consent saat Simulation.
- TC-009: analisis file lokal dan ZIP tetap selesai saat konteks browser
  diputus setelah aset termuat.
- Pada 320 px, ringkasan dan Detail file tidak meluber horizontal. Tes
  axe-core memeriksa pelanggaran serious/critical. Enter pada Hapus hasil
  mengembalikan fokus ke area Scanner.

## Audit dan batas verifikasi

Audit dependensi menghasilkan 1 high dan 2 low, sama dengan baseline.
Audit lisensi menghasilkan 202 paket dan 7 lisensi. Tidak ada perubahan
manifest atau lockfile. Reputasi dan kasus batas diuji dengan mock dan
data QA. Keputusan produk tercatat di
[dokumen arsitektur](phase-06-risk-assessment.md#keputusan-phase-06).
