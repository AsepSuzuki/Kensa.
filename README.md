# Kensa.

Kensa adalah proyek web untuk membantu pengguna memeriksa file sebelum membukanya.
Target MVP internal: `v0.1.0-alpha`.

**Status: Phase 09, integrasi laporan keamanan.** Pilih satu file berukuran
1–100.000.000 byte di `/`. Kensa memeriksa format dan ekstensi file, lalu
menghitung SHA-256 di Web Worker. Ringkasan laporan menampilkan penilaian risiko,
cakupan, bukti lokal, saran, dan hash yang bisa disalin. **Detail file** menunjukkan
metadata dan dasar identifikasi dari pemeriksaan yang sama. Pengguna bisa
membatalkan pemeriksaan, mencoba ulang setelah gagal, atau menghapus hasil
dari sesi. Isi, metadata, dan hash tetap di perangkat.

Pemeriksaan reputasi online nyata belum tersedia. API internal menyediakan
health, versi, status penyedia, dan validasi permintaan reputasi. Di server
pengembangan, `/pratinjau` menyediakan simulasi berdasarkan SHA-256 di browser.
Build produksi menutup rute ini dan tidak menyertakan tabel data uji.
Server memiliki konfigurasi Live fail-closed yang hanya membaca environment
privat, tetapi registry provider yang disetujui kosong sehingga Live tetap
nonaktif. Evaluasi provider dan keputusan DEC-10/DEC-11 masih `PENDING`/
`BLOCKED`. Matriks tetap memperhitungkan deteksi positif pada laporan lama. Status
**Tidak ada deteksi** memerlukan laporan terkini dengan cakupan memadai.
Halaman **Privasi** menjelaskan data yang tetap di perangkat. Dialog
persetujuan diuji dengan penyedia mock; persetujuan hanya berlaku untuk satu
pemeriksaan dan satu tujuan.

## Menjalankan di localhost

Gunakan Node.js 22 terbaru dan npm. Jalankan dari root repositori:

```sh
cd web
npm ci
npm run dev -- --host 127.0.0.1
```

Buka [Scanner](http://127.0.0.1:5173/) atau
[pratinjau layar QA](http://127.0.0.1:5173/pratinjau).
Tidak diperlukan API key. Simpan konfigurasi lokal di `.env` jika diperlukan.

## Pemeriksaan

Antarmuka menggunakan SvelteKit, TypeScript, dan Tailwind CSS.
Jalankan perintah berikut di `web/`:

```sh
npm run check
npm run lint
npm run format:check
npm run test:unit
npx playwright install --with-deps chromium
npm run test:e2e
npm run build
```

Untuk build lokal, jalankan `HOST=127.0.0.1 PORT=4173 npm start`.
CI menjalankan pemeriksaan pada push dan pull request menuju `main`.

## Dokumentasi

- [Persyaratan produk](PRD.md) dan [ruang lingkup MVP](MVP.md)
- [Progres dan daftar pekerjaan](TODO.md)
- [Panduan web dan skenario QA](web/README.md)
- [Evaluasi library hashing Phase 03](docs/phase-03-hashing-evaluation.md)
- [Benchmark analisis lokal Phase 03](docs/phase-03-benchmark.md)
- [Pilihan parser dan batas ZIP](docs/phase-04-parser-evaluation.md)
- [Pengujian 16 format](docs/phase-04-identification-results.md)
- [Performa Phase 04](docs/phase-04-benchmark.md)
- [Arsitektur state management Phase 05](docs/phase-05-state-management.md)
- [Hasil pengujian Phase 05](docs/phase-05-test-results.md)
- [Matriks dan arsitektur penilaian risiko Phase 06](docs/phase-06-risk-assessment.md)
- [Hasil pengujian Phase 06](docs/phase-06-test-results.md)
- [Arsitektur persetujuan dan privasi Phase 07](docs/phase-07-privacy-consent.md)
- [Hasil pengujian Phase 07](docs/phase-07-test-results.md)
- [Kontrak API dan batas layanan Phase 08](docs/phase-08-backend-api.md)
- [Evaluasi provider dan biaya Phase 08](docs/phase-08-provider-evaluation.md)
- [Keputusan Product Owner (PENDING)](docs/phase-08-provider-decision.md)
- [Konfigurasi server Live dan prosedur penonaktifan](docs/phase-08-live-configuration.md)
- [Cara menguji Simulation berdasarkan hash](docs/phase-08-simulation.md)
- [Hasil pengujian Phase 08](docs/phase-08-test-results.md)
- [Hasil pengujian kesiapan Live/mock](docs/phase-08-live-test-results.md)
- [Integrasi laporan keamanan Phase 09](docs/phase-09-security-report.md)
- [Hasil pengujian Phase 09](docs/phase-09-test-results.md)
- [Audit dependensi dan lisensi](docs/dependency-audit.md)
