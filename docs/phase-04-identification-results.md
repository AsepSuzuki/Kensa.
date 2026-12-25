# Hasil identifikasi Phase 04

Pada 25 Desember 2026, Chromium 159.0.8154.112 menjalankan build produksi
di localhost. Setelah halaman dan font termuat, Playwright memutus koneksi
browser lalu memilih 120 sampel satu per satu. Semua hasil sesuai dengan
[referensi dan hasil aktual per sampel](phase-04/results.csv), termasuk
SHA-256, status identifikasi, perbandingan ekstensi, penanda ganda dan
kategori temuan lokal.

**Akurasi format menurut MVP §18: 99/99 = 100%** pada sampel valid yang
didukung. Target Phase 04 adalah ≥ 95%. Dari 99 sampel, 96 berstatus
`Identified` dan tiga APK tanpa DEX berstatus `Probable` sesuai aturan
MVP §7.3. Jika hanya menghitung `Identified`, hasilnya 96/99 (96,97%).
Empat kasus memakai salinan yang berganti nama. Jika dihitung per isi
unik, hasilnya 95/95. Sampel sintetis ini belum mencakup semua variasi
file di lapangan. Hasil ini hanya mengukur pengenalan format.

## Rincian

Format referensi, status, ekstensi dan kelayakan masuk penyebut ditentukan
oleh [generator](phase-04/generate.py) sebelum pengujian. Positif palsu
berarti Kensa memilih format itu untuk sampel dari kategori lain. Negatif
palsu berarti Kensa gagal mengenali sampel valid dari kategori tersebut.

| Format | Benar / valid | Positif palsu | Negatif palsu |
|---|---:|---:|---:|
| JPEG | 9/9 | 0 | 0 |
| PNG | 8/8 | 0 | 0 |
| GIF | 7/7 | 0 | 0 |
| WebP | 7/7 | 0 | 0 |
| PDF | 10/10 | 0 | 0 |
| ZIP | 2/2 | 0 | 0 |
| APK | 17/17 | 0 | 0 |
| DOCX | 4/4 | 0 | 0 |
| XLSX | 4/4 | 0 | 0 |
| PPTX | 4/4 | 0 | 0 |
| JAR | 3/3 | 0 | 0 |
| EPUB | 3/3 | 0 | 0 |
| EXE | 6/6 | 0 | 0 |
| ELF | 5/5 | 0 | 0 |
| MP4 | 5/5 | 0 | 0 |
| MP3 | 5/5 | 0 | 0 |

Di luar penyebut ada 10 sampel byte tanpa format, delapan header terpotong,
satu ZIP dengan penanda Office yang bertentangan dan dua file berisi byte nol
(10 MB dan 100 MB). Semuanya menghasilkan format `Unknown`, dengan status
`Unknown` (14), `Corrupted` (6), atau `Ambiguous` (1). SHA-256 yang tampil
cocok dengan `hashlib` pada 120/120 sampel.

## Penelusuran kasus uji

| ID | Bukti | Hasil |
|---|---|---|
| TC-001 | `img00.jpeg` dan uji browser | JPEG dan SHA-256 cocok |
| TC-002 | `android00.apk` | APK dari manifes dan DEX |
| TC-003 | `foto.jpg` | APK, ekstensi tidak sesuai, temuan mencurigakan |
| TC-013 | `other0.bin` hingga `other9.bin` | Unknown dan hash tersedia |
| TC-015 | `word0.docx`, `sheet0.xlsx` | Subtipe Office sesuai |
| TC-016 | `android00.apk`, `zip1.zip` | APK dan ZIP dibedakan |
| TC-017 | `undangan.pdf.apk` | Ekstensi akhir sesuai, penanda ganda aktif |
| TC-022 | `short0.bin`, `zip10000.zip`, uji batas dan pembatalan | Struktur rusak dibatasi; UI tetap merespons |
| TC-027 | `android01.apk` dan `foto.jpg` | Hash sama, temuan ekstensi berbeda |
| TC-031 | `conflict.zip` | Ambigu |
| TC-038 | `android12.apk` hingga `android14.apk` | Kemungkinan APK tanpa DEX |
| TC-045 | `gambar.png` | JPEG, temuan informasional |

[Unit test](../web/tests/unit/file-identification.test.ts) juga menguji
9.999/10.000/10.001 entri dan 8.388.607/8.388.608/8.388.609 byte direktori,
enkripsi dan metadata rusak. [Playwright](../web/tests/e2e/file-identification.spec.ts)
menguji pembatalan saat memeriksa ZIP, penggunaan ulang setelah batal,
aksesibilitas, privasi dan mode offline. Lihat tampilan `foto.jpg` di
[desktop](phase-04/detail-1280.png) dan [layar 320 px](phase-04/detail-320.png).

## Cara mengulang

Untuk membuat sampel di luar repositori, siapkan Python ≥ 3.11 dengan
Pillow, python-docx, openpyxl, python-pptx, serta FFmpeg, Clang, lld-link,
javac dan Java untuk D8. Argumen kedua generator menunjuk ke direktori
berisi `aapt2` (Linux 8.7.3-12006047), `r8.jar` (8.7.18) dan `android.jar`
(4.1.1.4). APK sintetis tidak ditandatangani atau dipasang. Generator
hanya membuat data uji dan tidak menjalankan file hasil.

```sh
# Dari root proyek. Direktori keluaran harus belum ada.
python docs/phase-04/generate.py /tmp/opencode/kensa-samples /path/to/android-tools
cd web
npm ci
npm run build
HOST=127.0.0.1 PORT=4173 npm start
```

Di terminal kedua, dari `web/`, gunakan Chromium Playwright atau atur
`PLAYWRIGHT_CHROMIUM_PATH` ke lokasi Chromium sistem.

```sh
node scripts/measure-identification.mjs /tmp/opencode/kensa-samples
```

Periksa `results.csv` dan kedua tangkapan layar di direktori sampel.
Versi alat dan cap waktu dokumen dapat mengubah hash antarproses pembuatan.
Gunakan `reference.csv` dari proses yang sama sebagai pembanding.
