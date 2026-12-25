# Kensa.

Kensa adalah proyek web untuk membantu pengguna memeriksa file sebelum membukanya.
Target MVP internal: `v0.1.0-alpha`.

**Status: Phase 02 — File Selection & Validation.** Halaman utama `/` menerima
satu file asli dari perangkat melalui picker atau drag & drop, memvalidasi ukuran
1–100.000.000 byte, dan menampilkan metadata aktual tanpa mengunggah file.
Referensi objek `File` disimpan sementara di memori. Analisis isi file belum
tersedia; tombol "Mulai analisis lokal" untuk file asli masih nonaktif. Progres,
laporan, dan data contoh hanya tersedia di `/pratinjau` sebagai fixture.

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
- [Audit dependensi dan lisensi](docs/dependency-audit.md)
