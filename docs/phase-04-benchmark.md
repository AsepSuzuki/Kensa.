# Waktu pemeriksaan lokal Phase 04

Pada 25 Desember 2026, median pemeriksaan 100 MB mencapai **1.922,3 ms
di Chromium** dan **2.326 ms di Firefox**. Ketiga pengukuran pada setiap
browser memenuhi batas 15 detik. Untuk 10 MB semua hasil di bawah 3 detik.
Batas waktu penghentian Worker tetap 30 detik untuk seluruh pemeriksaan.
Performa Chrome di ponsel Android acuan **belum terverifikasi**.

## Metode

- Laptop pengembangan Intel Core i5-6300U 2,40 GHz (4 thread), RAM 7,6 GiB,
  Linux 7.4.0-3-cachyos x86_64. Chromium 159.0.8154.112 dan Firefox 162.0.2
  berjalan tanpa jendela, dengan Puppeteer Core 26.3.0 di luar proyek.
- Build produksi di localhost, `hash-wasm` 4.13.0, potongan 2 MiB.
  Pilih sampel dari [korpus sintetis](phase-04-identification-results.md).
  Ulangi setiap sampel tiga kali pada halaman yang sama. Hapus hasil setiap
  selesai. Dua sampel terbesar berisi byte nol.
- Ukur total dengan `performance.now()` dari klik **Mulai analisis lokal**
  sampai `MutationObserver` melihat `.hash-field code`. Untuk kolom identifikasi,
  catat selang penerimaan pesan Worker `identifying` hingga `hashing`
  (termasuk pemeriksaan ekstensi). Untuk SHA-256, ukur dari `hashing` hingga
  `complete`. Selang ini mencakup penjadwalan pesan. Total juga mencakup
  pembuatan Worker dan pembaruan tampilan.
- Kolom tahap berisi median masing-masing tahap. Semua durasi dalam milidetik.
  Pengukuran Phase 03 memakai halaman baru per ulangan sehingga selisih dengan
  [hasil lama](phase-03-benchmark.md) tidak mengukur biaya parser secara langsung.

## Chromium

| Sampel | Byte | Entri / byte direktori | Identifikasi | SHA-256 | Total 1 / 2 / 3 | Median total |
|---|---:|---:|---:|---:|---|---:|
| JPEG | 539 | | 9,9 | 22,5 | 98,2 / 114 / 172,5 | 114 |
| PDF | 1.627 | | 29 | 45 | 140,3 / 174,9 / 226,5 | 174,9 |
| APK | 1.705 | 3 / 182 | 68,4 | 52,5 | 218,3 / 95,6 / 324,2 | 218,3 |
| DOCX | 36.306 | 17 / 1.121 | 16 | 31 | 123,4 / 209,1 / 84,1 | 123,4 |
| XLSX | 4.821 | 9 / 574 | 11,1 | 8,9 | 45,1 / 53 / 47,9 | 47,9 |
| PPTX | 28.345 | 38 / 2.979 | 11,9 | 16,8 | 54,1 / 62,8 / 58,9 | 58,9 |
| ZIP kecil | 114 | 1 / 52 | 14,9 | 10,7 | 63,2 / 46,9 / 76,7 | 63,2 |
| ZIP besar | 977.802 | 10.000 / 548.890 | 86,7 | 42,3 | 176,8 / 156,2 / 147,6 | 156,2 |
| 10 MB | 10.000.000 | | 3,7 | 201,1 | 213,2 / 234,4 / 229,6 | 229,6 |
| 100 MB | 100.000.000 | | 3,4 | 1.894,2 | 2.331,6 / 1.922,3 / 1.762,4 | 1.922,3 |

## Firefox

Sampel, ukuran, dan urutan sama dengan pengukuran Chromium.

| Sampel | Identifikasi | SHA-256 | Total 1 / 2 / 3 | Median total |
|---|---:|---:|---|---:|
| JPEG | 6 | 9 | 97 / 49 / 39 | 49 |
| PDF | 5 | 10 | 51 / 46 / 48 | 48 |
| APK | 13 | 7 | 53 / 44 / 42 | 44 |
| DOCX | 15 | 9 | 41 / 56 / 54 | 54 |
| XLSX | 13 | 10 | 47 / 43 / 35 | 43 |
| PPTX | 14 | 7 | 50 / 35 / 71 | 50 |
| ZIP kecil | 6 | 8 | 37 / 84 / 34 | 37 |
| ZIP besar | 74 | 29 | 146 / 99 / 123 | 123 |
| 10 MB | 6 | 248 | 256 / 280 / 277 | 277 |
| 100 MB | 3 | 2.299 | 2.830 / 2.326 / 2.091 | 2.326 |

## Respons antarmuka dan memori

Selama pengujian 100 MB, `requestAnimationFrame` berjalan 106–140 kali
di Chromium dan 124–157 kali di Firefox. Penghitung Worker aktif kembali ke
nol setiap kali hash tampil. Playwright juga menguji pembatalan dari UI
saat memeriksa ZIP dan saat menghitung hash.

Dalam pengukuran terpisah di Chromium, kami mengambil sampel
`Runtime.getHeapUsage` setiap 20 ms melalui DevTools. Nilai tertinggi
`usedSize + backingStorageSize` yang teramati:

| Sampel | Halaman (byte) | Worker (byte) |
|---|---:|---:|
| ZIP 10.000 entri | 3.355.336 | 4.874.661 |
| 100 MB | 3.499.581 | 65.745.240 |

Angka ini hanya mencakup memori yang dilaporkan runtime. Waktu pengumpulan
sampah memengaruhi hasil, dan lonjakan di antara sampel bisa terlewat.
