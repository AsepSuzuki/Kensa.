# Pemilihan parser Phase 04

Kensa membaca metadata format dengan `Blob.slice`, `DataView` dan
`TextDecoder` dalam Worker Phase 03. Pilihan ini memungkinkan pemeriksaan
batas ZIP sebelum alokasi direktori. Tidak ada dependensi produksi baru.

## Perbandingan 25 Desember 2026

Kami membundel satu ekspor per kandidat di luar proyek dengan esbuild 0.28.2,
`platform: browser`, ESM ES2022, minifikasi, lalu `gzipSync` Node 26.15.0.
Ukuran dalam byte mencakup dependensi yang terpakai.

| Paket, ekspor | Lisensi | JS / gzip | Pertimbangan |
|---|---|---:|---|
| `file-type@22.4.0`, `fileTypeFromBlob` | MIT | 74.987 / 22.037 | Detektor ZIP internal di `source/detectors/zip.js` membaca isi penanda tertentu, termasuk teks terkompresi, dan membatasi pemeriksaan hingga 1.024 entri. Empat dependensi langsung. |
| `@zip.js/zip.js@2.28.2`, `ZipReader` | BSD-3-Clause | 168.129 / 73.041 | Bisa mendaftar entri tanpa ekstraksi. Pembaca memuat direktori sebelum menyerahkan entri, sehingga aplikasi tetap perlu memeriksa batas ukuran terlebih dahulu. |
| `fflate@0.8.4`, `Unzip` | MIT | 4.479 / 2.173 | Pembacaan aliran mengikuti header lokal. Validasi direktori pusat dan pembatasan ukurannya tetap memerlukan kode tambahan. |

Ketiganya dapat dibundel untuk browser tanpa CDN. Dua paket ZIP tidak
memiliki dependensi langsung. Kami membandingkan API dan kode sumber ketiga
kandidat. Pengujian integrasi SvelteKit/Vite, penggunaan memori dan kasus
arsip bermasalah berfokus pada implementasi yang dipilih.

Jumlah ukuran berkas `.js` dalam `build/client/_app/immutable/chunks/`
bertambah dari 175.843 menjadi 188.773 byte (+12.930). Setelah kompresi
gzip per berkas, totalnya berubah dari 64.214 menjadi 69.652 (+5.438).
Angka tersebut mencakup perubahan tampilan dan Worker inline. Lihat
[pengukuran di kedua browser](phase-04-benchmark.md).

## Cara membaca hasil

- Worker membaca 64 byte pertama atau seluruh header yang tersedia jika
  file lebih pendek. Untuk EXE, Worker memeriksa penanda PE pada offset
  yang ditunjuk MZ. Untuk MP3 dengan ID3, Worker mencari header frame
  Layer III setelah tag. Kedua pemeriksaan tambahan hanya membaca 4 byte.
  Kensa tidak mendekode media atau memvalidasi seluruh isi dokumen.
- Untuk ZIP, Worker mencari penanda akhir pada maksimal 65.557 byte terakhir.
  Sebelum membaca direktori, Worker memeriksa posisi, ukuran (≤ 8 MiB) dan
  jumlah entri (≤ 10.000). Worker mencocokkan nama, posisi dan panjang
  dengan header lokal melalui jendela baca hingga 65.566 byte. Worker
  tidak mendekompresi entri, memverifikasi CRC isi, atau membuka arsip lain.
  Kerusakan yang hanya memengaruhi isi entri dapat luput.
- ZIP rusak, terenkripsi, atau melewati batas menghasilkan `Unknown`.
  ZIP64 dan multi-disk menghasilkan format `Unknown` dengan status
  `Unsupported`. Arsip kosong yang valid tetap ZIP. Nama penanda
  mengikuti kapitalisasi standar dan pemisah `/`.
- Manifes Android bersama DEX menunjukkan APK. Jika ada manifes dan
  `resources.arsc`, `res/` atau `lib/` tanpa DEX, hasilnya `Probable APK`.
  Office perlu `[Content_Types].xml` bersama `word/`, `xl/` atau `ppt/`.
  EPUB perlu `mimetype` bersama `META-INF/container.xml` atau berkas `.opf`.
  Konflik antarkombinasi ini menghasilkan `Ambiguous`. Manifes JAR hanya
  menentukan format jika tak ada kombinasi yang lebih spesifik.
- Ekstensi dan MIME browser tidak menentukan format. Perbandingan memakai
  huruf kecil, menyamakan JPEG/JPG dan menerima `.o` serta `.so` untuk ELF.
  Hanya hasil `Identified` yang bisa memicu mismatch. ZIP tanpa subtipe
  tidak memicu peringatan. Tanpa ekstensi, Kensa tetap memeriksa isinya.
- Ketidaksesuaian menuju EXE, ELF atau APK tergolong mencurigakan.
  Untuk format lain Kensa memberi informasi tambahan. Penanda ekstensi
  ganda berdiri sendiri: misalnya `.pdf.apk` tetap ditandai walau isi APK.
  Daftar kombinasi ada di [extensions.ts](../web/src/lib/analysis/identification/extensions.ts).
  Temuan lokal ini belum menentukan risiko akhir.

Lihat [uji akurasi dan kasus batas](phase-04-identification-results.md).
