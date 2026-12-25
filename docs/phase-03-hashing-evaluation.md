# Evaluasi Library Hashing Phase 03

Tanggal evaluasi: 2026-12-25. Ruang lingkup: SHA-256 incremental untuk
pemeriksaan lokal di Web Worker, tanpa pengiriman file atau hash.

## Kandidat

| Library | Versi diuji | Lisensi | Ukuran paket `node_modules` |
|---|---|---|---|
| `hash-wasm` | 4.13.0 | MIT | 1.802.642 byte (unpacked, dari npm) |
| `@noble/hashes` | 2.5.1 | MIT | 933.720 byte (unpacked, dari npm) |

Keduanya permissive, tidak memerlukan CDN atau layanan jaringan saat runtime,
dan mendukung update bertahap dengan satu instance hasher per file.

## Hasil perbandingan

| Kriteria | `hash-wasm` 4.13.0 | `@noble/hashes` 2.5.1 |
|---|---|---|
| API incremental | `createSHA256()`, `update(Uint8Array)`, `digest('hex')` | `sha256.create()`, `update(Uint8Array)`, `digest()` (Uint8Array) |
| Web Worker | Berjalan di Worker; WASM tertanam di bundle | Berjalan di Worker; JavaScript murni |
| Kompatibilitas Vite | Berhasil dibundel dengan Worker `?worker&inline` dan build produksi | Dapat dibundel sebagai ESM; tidak dipilih |
| Jaringan runtime | Tidak ada fetch/CDN; WASM dibundel | Tidak ada fetch/CDN |
| Kecepatan sintetis 10 MB (median 3 run) | 103,5 ms | 156,1 ms |
| Kecepatan sintetis 100 MB (median 3 run) | 1.107,9 ms | 1.578,2 ms |
| Kecocokan dengan referensi `node:crypto` | 100% (10 MB dan 100 MB) | 100% (10 MB dan 100 MB) |

Benchmark evaluasi dijalankan di Node.js 26.15.0 pada host pengembangan
x86_64 Intel Core i5-6300U, chunk 2 MiB, data sintetis berulang, tiga run per
ukuran. Angka ini hanya untuk memilih library, bukan klaim benchmark perangkat
acuan pengguna.

## Kontribusi ukuran build

Build produksi Phase 03 menghasilkan chunk JavaScript 121.088 byte
(39.814 byte gzip) yang memuat Worker inline beserta `hash-wasm`. Angka ini
termasuk kode Worker aplikasi, bukan hanya library. Worker inline dipilih agar
analisis lokal tetap berjalan setelah aset halaman termuat meskipun koneksi
terputus (DEC-09), tanpa bergantung pada cache dev server atau CDN.

## Keputusan

Memilih **`hash-wasm` 4.13.0** karena lebih cepat pada kedua ukuran uji,
lisensi MIT, dapat dibundel lokal, dan lolos verifikasi hash terhadap referensi
independen. `@noble/hashes` dicatat sebagai kandidat cadangan bila batasan
ukuran bundle di masa depan lebih penting daripada kecepatan.

Tidak ada fallback `crypto.subtle.digest()` sebagai jalur utama karena tidak
mendukung hashing bertahap. Algoritma SHA-256 tidak ditulis sendiri dan tidak
ada library dari CDN.
