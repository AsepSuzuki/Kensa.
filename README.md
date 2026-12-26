# Kensa.

Kensa adalah proyek web untuk membantu pengguna memeriksa file sebelum membukanya.
Target MVP internal: `v0.1.0-alpha`.

**Status: Phase 05 — Analysis State Management.** Pilih satu file berukuran
1–100.000.000 byte di `/`. Kensa memeriksa format dari isi file, membandingkan
ekstensinya, lalu menghitung SHA-256 secara bertahap di Web Worker. Seluruh
alur pemeriksaan aktual dikelola satu state machine terpusat: file dapat
dibatalkan, dihapus hasilnya, dicoba ulang setelah gagal, dan hasil lama tidak
tercampur dengan pemeriksaan baru. Detail File menampilkan dasar identifikasi
dan hash yang bisa disalin. Isi, metadata, dan hash tetap di perangkat.
Penilaian risiko dan pemeriksaan reputasi online nyata belum tersedia;
lifecycle consent/reputasi diuji dengan mock. Laporan risiko di `/pratinjau`
menggunakan data contoh.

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
- [Audit dependensi dan lisensi](docs/dependency-audit.md)
