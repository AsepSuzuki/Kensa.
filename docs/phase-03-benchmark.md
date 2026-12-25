# Benchmark Analisis Lokal Phase 03

Tanggal pengukuran: 2026-12-25. Data sintetis saja; tidak ada nama file
pribadi, isi file pribadi, atau nilai hash yang dicatat di laporan ini.

## Lingkungan

| Komponen | Nilai |
|---|---|
| Kelas perangkat | Desktop/laptop pengembangan (bukan ponsel acuan) |
| CPU | Intel Core i5-6300U @ 2,40 GHz, 4 thread |
| RAM | 7,6 GiB |
| OS | Linux 7.4.0-3-cachyos x86_64 |
| Browser | Chromium 159.0.8154.112 (headless, binary sistem) |
| Build | Produksi (`npm run build`, `node build`), localhost |
| Library | `hash-wasm` 4.13.0 |
| Ukuran chunk | 2.097.152 byte (2 MiB) |
| Worker | Web Worker inline; dihentikan setelah selesai |
| File uji | File sintetis berisi byte nol; hanya ukuran yang dicatat |
| Titik ukur | Klik "Mulai analisis lokal" sampai heading Detail file dan hash tampil |
| Prosedur | Halaman baru tiap run, 3 run berurutan per ukuran |

## Hasil

| Ukuran file | Run 1 | Run 2 | Run 3 | Median | Target NFR | Status desktop |
|---:|---:|---:|---:|---:|---:|---|
| 10.000.000 byte (10 MB) | 573,5 ms | 393,8 ms | 453,0 ms | **453,0 ms** | ≤ 3.000 ms | Memenuhi |
| 100.000.000 byte (100 MB) | 3.467,3 ms | 4.057,2 ms | 2.427,2 ms | **3.467,3 ms** | ≤ 15.000 ms | Memenuhi |

Timeout analisis lokal tetap 30 detik dan diuji terpisah dengan unit test;
timeout bukan target performa.

## Verifikasi kebenaran

- Unit test membandingkan SHA-256 untuk ukuran 1, 2.097.151, 2.097.152,
  2.097.153, 4.194.304, 4.194.305, 10.000.000, dan 100.000.000 byte terhadap
  `node:crypto`.
- E2E test memverifikasi file 10 MB dan 100 MB di Chromium terhadap hash
  referensi independen.
- Vektor standar `abc` juga dicocokkan dengan `sha256sum`.

## Keterbatasan

- Perangkat mobile Android acuan (Chrome Android) **belum diverifikasi**;
  emulasi ukuran layar bukan bukti performa.
- Firefox stabil terakhir belum diukur pada Phase 03 ini.
- Angka dapat berbeda tergantung penyimpanan perangkat, cache, dan beban CPU.
- Benchmark ini tidak membuktikan target pada perangkat kelas menengah bawah;
  bila target mobile tidak tercapai, batas dan pesan pengguna ditinjau tanpa
  melonggarkan target secara diam-diam (DEC-15).
