# Minimum Viable Product (MVP)
# Kensa — File Security Analyzer

| Informasi | Keterangan |
|---|---|
| **Document ID** | KENSA-MVP-001 |
| **Versi dokumen** | 1.1.1 |
| **Versi MVP** | `v0.1.0-alpha` |
| **Tanggal** | 24 Desember 2026 |
| **Status** | Disetujui oleh Product Owner — 24 Desember 2026 |
| **Dokumen induk** | PRD KENSA-PRD-001 v1.1.1 (`PRD.md` / `PRD.pdf`) |
| **Platform MVP** | Website (desktop & mobile browser) |
| **Platform jangka panjang** | Android — setelah website tervalidasi |
| **Fase pengembangan** | Phase 02 — MVP Website |
| **Desain UI/UX** | Figma awal tersedia (18 frame); finalisasi Phase 03 setelah validasi MVP |
| **Bahasa UI** | Bahasa Indonesia (P0), English (P1) |
| **Versi sebelumnya** | `archive/MVP-v1.0.0.md`, `archive/MVP-v1.1.0.md` |

> **Dasar penyelarasan:** PRD v1.1.1, daftar koreksi v1.1.1, daftar 22 revisi (`daftar-revisi-prd-mvp-kensa-2026-12-22.md`), dan 12 tambahan hasil evaluasi (REV-23 s.d. REV-34). Seluruh ID (US, FR, SEC, NFR, SCR, TC, DEC) mengikuti PRD v1.1.1 agar bermakna sama di semua dokumen.

---

## Daftar Isi

1. Ringkasan Eksekutif
2. Tujuan dan Sasaran
3. Ruang Lingkup
4. User Stories
5. Alur Pengguna & State Management
6. Kebutuhan Fungsional
7. Sistem Identifikasi File
8. Sistem Penilaian Risiko
9. Analysis Modes
10. Information Architecture & Layar
11. Arsitektur Teknis
12. API Internal
13. Kebutuhan Non-Fungsional
14. Privasi & Keamanan
15. Threat Model
16. Error Handling
17. Rencana Pengujian
18. Metrik Keberhasilan
19. Jadwal & Tahapan Implementasi
20. Exit Criteria MVP
21. Keputusan & Asumsi Awal
22. Risiko & Mitigasi
23. Status Proyek
24. Referensi

---

## 1. Ringkasan Eksekutif

MVP Kensa adalah **website pengujian pertama** yang membuktikan fungsi inti produk sesuai PRD v1.1.1: pengguna memilih file, sistem mengenalinya secara lokal di browser, menghitung SHA-256 secara incremental, mendeteksi ketidaksesuaian ekstensi, memeriksa reputasi hash secara opsional, lalu menampilkan laporan keamanan yang mudah dipahami.

**Website First:** pengembangan dimulai dari website. Android, Kotlin, Jetpack Compose, Rust, dan integrasi Ryoku belum masuk tahap implementasi ini; ketiganya adalah rencana lanjutan setelah website tervalidasi.

File pengguna **tidak diunggah** ke server. Hanya hash SHA-256 yang dikirim ke backend, dan hanya setelah pengguna memberikan persetujuan. Analisis lokal tetap berfungsi ketika koneksi terputus setelah halaman dan aset yang diperlukan selesai dimuat.

MVP menggunakan antarmuka fungsional sederhana. Desain Figma awal (18 frame, SCR-01 s.d. SCR-18) sudah tersedia sebagai acuan tampilan; finalisasi desain visual dikerjakan pada Phase 03 setelah validasi MVP, lalu diimplementasikan pada Phase 04.

### Pertanyaan yang dijawab MVP

1. Apakah sistem dapat membaca file yang dipilih pengguna di browser?
2. Apakah format asli file dapat dikenali dari magic bytes dan struktur kontainer?
3. Apakah SHA-256 dapat dihitung lokal secara incremental tanpa membekukan antarmuka?
4. Apakah ketidaksesuaian ekstensi dan ekstensi ganda dapat dideteksi dengan benar?
5. Apakah reputasi file dapat diperiksa melalui penyedia eksternal yang diizinkan?
6. Apakah pengguna memahami laporan dan rekomendasi yang ditampilkan?
7. Apakah privasi pengguna terjaga selama seluruh proses?

---

## 2. Tujuan dan Sasaran

### 2.1 Product Goals

| ID | Tujuan | Indikator keberhasilan |
|---|---|---|
| G-01 | Mempermudah pemeriksaan file | Maksimal 3 interaksi utama pada alur normal |
| G-02 | Mengenali format file | Akurasi identifikasi minimal 95 persen pada kumpulan uji |
| G-03 | Mendeteksi ketidaksesuaian ekstensi | Peringatan sesuai aturan FR-002 |
| G-04 | Menjaga privasi | Tidak ada pengiriman isi file; hash hanya dengan persetujuan |
| G-05 | Mendukung analisis lokal | Tetap berjalan bila koneksi terputus setelah aset termuat |
| G-06 | Menyediakan laporan transparan | Setiap temuan memiliki bukti, sumber, dan batasan |
| G-07 | Memvalidasi kelayakan produk | Pengujian internal terdokumentasi |
| G-08 | Menyiapkan pengembangan Android | Aturan dan skenario pengujian dapat digunakan kembali |

> Catatan: logika analisis dipisahkan dari antarmuka agar aturan dan skenario pengujian dapat digunakan kembali pada pengembangan Android (G-08).

### 2.2 Non-Goals MVP

- Akun pengguna, login, dan sinkronisasi cloud.
- Pengunggahan isi file ke server mana pun.
- Pemindaian otomatis seluruh penyimpanan perangkat.
- Analisis perilaku (sandbox) dan eksekusi file.
- Deteksi APK mendalam (izin, tracker, sertifikat) — setelah MVP inti (lihat DEC-08).
- Aplikasi Android dan desktop; mesin Rust bersama (bersyarat hasil MVP, DEC-13).
- Desain visual final (menunggu Figma).
- Sistem pembayaran dan machine learning.

---

## 3. Ruang Lingkup

### 3.1 In Scope — P0 (Wajib untuk MVP)

| ID | Fitur | Deskripsi |
|---|---|---|
| FR-001 | File Selection | File picker + drag & drop, satu file, maks. 100 MB |
| FR-002 | File Identification | Magic bytes, struktur kontainer, ekstensi ternormalisasi |
| FR-003 | File Hashing | SHA-256 incremental di Web Worker per potongan |
| FR-004 | File Reputation | Lookup hash ke provider (opsional, dengan persetujuan) |
| FR-005 | Security Report | Status, bukti, cakupan, penjelasan, rekomendasi, sumber |
| FR-006 | Privacy Consent | Dialog persetujuan sebelum pengiriman hash |
| FR-007 | Analysis Cancellation | Batalkan proses yang sedang berjalan |
| FR-009 | Clear Results | Hapus laporan saat ini, hentikan proses aktif |
| — | Offline Analysis | Analisis lokal setelah aset termuat, tanpa internet |
| — | Error Handling | File kosong, terlalu besar, format tak dikenal, API gagal |

### 3.2 In Scope — Pendukung

| Fitur | Keterangan |
|---|---|
| Simulation Provider | Fixture deterministik berlabel `SIMULATION`, untuk pengujian |
| Live Provider Interface | Adapter provider nyata, aktif hanya bila kredensial & lisensi mengizinkan |
| Copy Hash | Salin SHA-256 ke clipboard |
| Responsive Layout | Tampilan mobile dan desktop |
| Session History (FR-008) | P1 — daftar hasil dalam sesi browser saja, tanpa database, tanpa isi file |

### 3.3 Out of Scope

| Fitur | Rencana |
|---|---|
| APK Inspector mendalam sebagai fitur inti MVP | Setelah MVP inti (DEC-08) |
| Image Inspector (EXIF, GPS) | V1.1 |
| URL / Phishing Scanner | V1.1 |
| QR Code Scanner | V1.1 |
| Archive Inspector (ekstraksi isi ZIP/RAR/7Z) | V1.2; MVP hanya membaca entri kontainer tanpa mengekstrak |
| YARA-X Engine | V1.1 (evaluasi) |
| ClamAV Engine | V1.2 |
| PWA / buka ulang offline | Lanjutan (DEC-09) |
| Quarantine, Share to Scan, Real-time Protection | Android/Desktop |
| Aplikasi Android | Setelah website tervalidasi |

---

## 4. User Stories

| ID | Sebagai pengguna, saya ingin… | Prioritas |
|---|---|---|
| US-01 | …memilih file dan memeriksa keamanannya. | P0 |
| US-02 | …mengetahui format asli suatu file. | P0 |
| US-03 | …mengetahui apakah antivirus pernah mendeteksi file tersebut. | P0 |
| US-04 | …memahami alasan file dianggap mencurigakan. | P0 |
| US-05 | …memeriksa file tanpa mengunggah isinya. | P0 |
| US-06 | …melihat riwayat pemeriksaan dalam sesi ini. | P1 |
| US-07 | …memeriksa izin aplikasi APK. | P1 |
| US-08 | …memeriksa tautan phishing. | P1 |
| US-09 | …mengetahui informasi pribadi dalam gambar. | P1 |
| US-10 | …memeriksa file langsung melalui menu Bagikan Android. | P1 (Android) |
| US-11 | …mengisolasi file berbahaya. | P2 |
| US-12 | …menjadwalkan pemeriksaan otomatis. | P2 |
| US-13 | …membatalkan pemeriksaan. | P0 |
| US-14 | …menyalin SHA-256. | P0 |
| US-15 | …mengetahui keterbatasan hasil pemeriksaan. | P0 |
| US-16 | …menghapus hasil pemeriksaan. | P0 |
| US-17 | …mengetahui data yang dikirim ke server. | P0 |
| US-18 | …memeriksa file lain setelah selesai. | P0 |

---

## 5. Alur Pengguna & State Management

```text
1. Buka halaman Scanner
        │
2. Pilih file (file picker / drag & drop)
        │
3. Validasi
        ├── File kosong / > 100 MB / banyak file ──► pesan error, berhenti
        └── Valid ──► lanjut
        │
4. Analisis lokal (background worker)
        ├── SHA-256 incremental
        ├── Magic bytes + struktur kontainer → detected type
        └── Extension check → match / mismatch / ganda
        │
5. Laporan lokal tampil
        │
6. Pengguna memilih Periksa Reputasi Online?
        ├── Tidak ──► selesai dengan cakupan local_only
        └── Ya ──► Dialog Privacy Consent
                      ├── Tolak ──► selesai (local_only)
                      └── Setuju ──► kirim SHA-256 ke backend
                                          │
                                ┌─────────┴─────────┐
                                │ Ditemukan / Tidak │
                                │ API error / Limit │
                                └─────────┬─────────┘
        │
7. Security Report (status, bukti, rekomendasi, batasan)
        │
8. Scan Another File / Clear Results ──► kembali ke langkah 2
```

### Analysis State Machine

| State | Deskripsi |
|---|---|
| Idle | Menunggu file |
| Selected | File dipilih |
| Validating | Memvalidasi file |
| Analyzing | Analisis lokal berjalan |
| Local Ready | Hasil lokal tersedia |
| Awaiting Consent | Menunggu persetujuan |
| Checking Reputation | Lookup reputasi berjalan |
| Completed | Pemeriksaan selesai penuh |
| Partial | Sebagian hasil belum tersedia |
| Failed | Gagal total |
| Cancelled | Dibatalkan pengguna |

Setiap pemeriksaan memiliki identitas proses unik. Respons API yang terlambat atau pemilihan file baru tidak boleh mencampur hasil pemeriksaan sebelumnya (REV-25, SEC-18). Pembatalan (FR-007) dapat dilakukan pada langkah 4 dan 6.

---

## 6. Kebutuhan Fungsional

### FR-001 — File Selection (P0)

- Pengguna memilih satu file melalui file picker atau drag & drop.
- Sistem menampilkan nama, ukuran, dan tipe yang dideklarasikan browser.
- File kosong (0 byte) ditolak dengan pesan yang jelas.
- File lebih dari **100 MB** (100.000.000 byte) ditolak; file tepat pada batas diterima.
- Beberapa file sekaligus menghasilkan pesan validasi.
- File tidak diunggah otomatis saat dipilih.

**Acceptance criteria:**

- [ ] Satu file dapat dipilih via picker dan drag & drop.
- [ ] Nama dan ukuran tampil sebelum analisis.
- [ ] File kosong, > 100 MB, dan banyak file ditolak dengan pesan spesifik.
- [ ] Tidak ada permintaan jaringan yang berisi file.

### FR-002 — File Identification (P0)

Sistem mengidentifikasi format berdasarkan magic bytes dan struktur format, lalu membandingkannya dengan ekstensi ternormalisasi. MIME type browser adalah sinyal lemah.

| Aspek | Contoh |
|---|---|
| Extension | `.jpg` |
| MIME type (browser) | `image/jpeg` |
| Detected type | Android APK (indikator kontainer terpenuhi) |
| Status | Extension Mismatch |

Lihat Bagian 7 untuk aturan kontainer ZIP dan status identifikasi.

**Acceptance criteria:**

- [ ] Format umum terdeteksi: JPG, PNG, GIF, WEBP, PDF, ZIP, APK, EXE (MZ), ELF, MP4, MP3.
- [ ] Subtipe ZIP (APK/DOCX/XLSX/PPTX/JAR/EPUB) dibedakan dari entri penanda.
- [ ] Ketidaksesuaian ekstensi terdeteksi dan ditandai; ekstensi ganda ditandai khusus.
- [ ] Normalisasi: `jpg`=`jpeg`, huruf besar-kecil diabaikan, tanpa ekstensi dinilai dari isi.
- [ ] Format tak dikenal ditampilkan sebagai `Unknown`, bukan error.
- [ ] File tidak pernah dieksekusi.
- [ ] Mismatch tidak otomatis dilabeli malware.

### FR-003 — Incremental File Hashing (P0)

- SHA-256 dihitung lokal secara **incremental per potongan** di Web Worker menggunakan library hash berbasis WASM/JavaScript murni. Web Crypto `subtle.digest()` tidak mendukung streaming input, sehingga hanya menjadi cadangan untuk file kecil bila library gagal dimuat.
- File dibaca berurutan dengan `file.stream()` atau `file.slice()`; ukuran chunk awal 1–4 MB (usulan awal 2 MiB, divalidasi saat pengujian).
- Progres hashing ditampilkan dalam persen; tombol batal menghentikan Worker.
- Kandidat library dievaluasi beserta lisensinya: mendukung update bertahap, tidak mengirim data ke jaringan, ukuran bundle wajar. Kandidat awal: hash-wasm, @noble/hashes.

**Acceptance criteria:**

- [ ] File sama menghasilkan hash yang selalu sama dan sama dengan referensi perkakas desktop.
- [ ] UI tetap responsif selama hashing file 100 MB; progres tampil.
- [ ] Pembatalan di tengah hashing benar-benar menghentikan proses.
- [ ] Hash dapat disalin ke clipboard.
- [ ] Isi file tetap di perangkat pengguna.

### FR-004 — File Reputation (P0)

- Hanya SHA-256 (64 karakter heksadesimal) yang dikirim ke backend Kensa, **hanya setelah persetujuan** (FR-006).
- API key penyedia eksternal tersimpan di server, tidak di client.
- Backend menormalkan respons provider menjadi format internal (Bagian 12).

Informasi yang ditampilkan: statistik per vendor (malicious, suspicious, undetected, harmless, unsupported, timeout, confirmed-timeout, failure), kategori ancaman jika tersedia, waktu analisis terakhir, daftar deteksi per vendor bila provider menyediakannya, dan sumber laporan.

**Acceptance criteria:**

- [ ] Pengguna menyetujui sebelum hash dikirim; nama provider disebut pada dialog consent.
- [ ] API key tidak ada di kode client / bundle.
- [ ] Hash tak dikenal menghasilkan reputasi `Unknown`, bukan aman.
- [ ] Batas permintaan API (429) ditampilkan sebagai pesan dengan petunjuk coba lagi bila tersedia.
- [ ] Kegagalan API menghasilkan laporan parsial (lokal tetap tersedia); tidak beralih diam-diam ke simulasi.
- [ ] Tanpa persetujuan, tidak ada pengiriman hash sama sekali.

### FR-005 — Security Report (P0)

Laporan menyusun hasil analisis lokal dan reputasi online menjadi satu tampilan, dengan komponen terpisah: ringkasan risiko, cakupan analisis, informasi file, temuan lokal, analisis reputasi, detail deteksi, rekomendasi, dan batasan.

```text
File Security Report
─────────────────────────────────
File          : application.apk
Size          : 48.2 MB
File Type     : Android Package
SHA-256       : 9f2a…c41b (dapat disalin)
Coverage      : local_and_reputation

REPUTATION  (sumber: SIMULATION)
Malicious     : 12
Suspicious    : 3
Undetected    : 48
Unsupported   : 2

LOCAL ANALYSIS
File Format   : Valid
Extension     : Match

ASSESSMENT    : High Risk
RECOMMENDATION: avoid_install, verify_source (diterjemahkan client)
```

**Acceptance criteria:**

- [ ] Setiap temuan menampilkan sumber dan bukti.
- [ ] Status disertai alasan dan rekomendasi tindakan (sebagai kode, diterjemahkan client).
- [ ] Cakupan pemeriksaan ditampilkan; data lama disertai tanggal analisis.
- [ ] Data simulasi diberi label `SIMULATION` di ringkasan, detail, dan riwayat.
- [ ] Sistem tidak menampilkan klaim "100% aman".
- [ ] Pengguna dapat langsung memeriksa file lain.

### FR-006 — Privacy Consent (P0)

Dialog consent menyebut: nama provider tujuan hash, data yang dikirim hanya SHA-256, isi file tetap di perangkat, penyedia dapat mengenali file yang sudah tercatat, dan akibat menolak (laporan terbatas pada analisis lokal). Pilihan: `Lanjutkan pemeriksaan online` / `Gunakan hasil lokal saja` / `Batalkan`. Persetujuan berlaku untuk pemeriksaan yang sedang berjalan.

### FR-007 — Analysis Cancellation (P0)

Pengguna dapat membatalkan saat membaca file, hashing, pemeriksaan struktur, dan menunggu reputasi. Pembatalan menghentikan Worker lokal dan mengabaikan respons yang terlambat. Permintaan yang sudah diterima provider tidak dapat ditarik kembali.

### FR-008 — Session History (P1)

Data sesi yang boleh disimpan: nama file, ukuran, SHA-256, status, sumber, waktu — **tanpa isi file**. Riwayat bersifat sementara di memori halaman; perilaku saat refresh wajib dinyatakan di UI sesuai hasil pengujian browser. Tersedia tombol hapus riwayat sesi dan hapus hasil saat ini. IndexedDB adalah tahap lanjut dengan kebijakan retensi tersendiri.

### FR-009 — Clear Results (P0)

Pengguna dapat menghapus laporan saat ini dan kembali ke halaman awal. Sistem menghentikan proses aktif, melepaskan referensi file, dan membersihkan data antarmuka.

---

## 7. Sistem Identifikasi File

### 7.1 Format yang Didukung

| Kategori | Format | Tahap |
|---|---|---|
| Image | JPG, JPEG, PNG, GIF, WEBP | MVP |
| Android | APK | MVP (identifikasi struktur) |
| Document | PDF | MVP |
| Archive | ZIP | MVP (kontainer) |
| Executable | EXE, ELF | MVP |
| Multimedia | MP4, MP3 | MVP (identifikasi dasar) |
| Office | DOCX, XLSX, PPTX | MVP (identifikasi subtipe kontainer saja) |
| Java | JAR | MVP (identifikasi subtipe kontainer saja) |
| E-book | EPUB | MVP (identifikasi subtipe kontainer saja) |
| Android Bundle | XAPK, APKS | V1.1 |
| Vector | SVG | V1.1 |
| Archive | RAR, 7Z, TAR | V1.2 |
| Multimedia | MKV | V1.2 |
| Script | JS, PY, SH, BAT, PS1 | V1.2 |

Identifikasi subtipe kontainer pada MVP hanya menentukan jenis format dari entri penanda. Analisis isi dokumen Office, JAR, dan EPUB berada di luar MVP.

Semua file ≤ 100 MB dapat di-hash. Kedalaman analisis isi per format bergantung pada parser yang tersedia dan lolos evaluasi.

### 7.2 Status Identifikasi

| Status | Arti |
|---|---|
| Identified | Format berhasil dikenali |
| Probable | Struktur mengarah pada format tertentu |
| Ambiguous | Beberapa kemungkinan format |
| Corrupted | Struktur yang diperiksa tidak valid |
| Unsupported | Format belum didukung parser |
| Unknown | Format belum dapat ditentukan |

Status identifikasi disimpan terpisah dari tingkat risiko.

### 7.3 Identifikasi Kontainer ZIP

APK, ZIP, DOCX, XLSX, PPTX, JAR, dan EPUB semuanya diawali `PK\x03\x04`; magic bytes hanya mengenali kontainer ZIP. Sistem membaca daftar entri (central directory) **tanpa mengekstrak isi**, lalu menentukan subtipe dari entri penanda:

| Format | Indikator struktur |
|---|---|
| APK | `AndroidManifest.xml`, `classes*.dex`, struktur pendukung Android |
| DOCX | `[Content_Types].xml` + direktori `word/` |
| XLSX | `[Content_Types].xml` + direktori `xl/` |
| PPTX | `[Content_Types].xml` + direktori `ppt/` |
| JAR | `META-INF/MANIFEST.MF` |
| EPUB | `mimetype` + struktur EPUB |

Aturan bertingkat:

| Hasil | Perlakuan |
|---|---|
| Subtipe pasti | Klasifikasi sesuai subtipe |
| ZIP, subtipe tidak dikenal | ZIP Archive; tidak memicu peringatan mismatch |
| Bukan ZIP | Lanjutkan deteksi format lain |
| APK tanpa `classes.dex` | Tidak otomatis rusak (mis. configuration APK); hasil `Probable APK` bila indikator lain cukup |

Batas keamanan: jumlah entri maksimum dan ukuran central directory maksimum (usulan awal: 10.000 entri, 8 MiB — DEC-15); arsip rusak/terenkripsi → `Unknown`, bukan crash. Isi arsip tidak diekstrak dan tidak dieksekusi pada MVP.

### 7.4 Normalisasi Ekstensi

| Nama file | Perlakuan |
|---|---|
| `gambar.JPG` | Normalisasi menjadi JPG |
| `gambar.jpeg` | Setara dengan JPG |
| `dokumen.pdf.exe` | Penanda ekstensi ganda |
| `file` (tanpa ekstensi) | Dinilai dari format terdeteksi |
| `gambar.png` berisi JPG | Informational |
| `undangan.jpg` berisi APK | Suspicious (sesuai matriks Bagian 8) |
| `laporan.final.pdf` | Tidak otomatis dianggap berbahaya |

---

## 8. Sistem Penilaian Risiko

### 8.1 Komponen Penilaian

| Komponen | Fungsi |
|---|---|
| Risk Level | Tingkat risiko berdasarkan temuan |
| Analysis Coverage | `local_only`, `local_and_reputation`, atau `partial` |
| Evidence | Bukti yang mendukung hasil |
| Data Freshness | Usia informasi reputasi |

Analisis lokal dan reputasi disimpan sebagai bagian laporan yang terpisah. Dua file dengan isi identik (SHA-256 sama) dapat memiliki hasil analisis ekstensi berbeda; reputasi melekat pada hash, analisis nama/ekstensi dijalankan ulang per file pemilihan.

### 8.2 Klasifikasi Hasil

| Status | Label Indonesia | Kondisi |
|---|---|---|
| 🟢 No Detection | Tidak ada deteksi | Pemeriksaan reputasi memadai & terkini tidak menemukan indikasi ancaman, tanpa temuan lokal |
| 🔵 Informational | Informasi tambahan | Temuan format/metadata/privasi tanpa indikasi ancaman |
| 🟡 Suspicious | Mencurigakan | Terdapat indikasi risiko |
| 🔴 High Risk | Risiko tinggi | Bukti kuat yang mendukung peringatan |
| ⚪ Unknown | Belum diketahui | Informasi belum memadai |

Label Bahasa Indonesia di atas adalah usulan baku untuk divalidasi pada usability testing.

### 8.3 Matriks Risiko Awal

> Aturan awal untuk diuji, bukan klaim akurasi deteksi malware. Setiap baris wajib memiliki minimal satu test case.

| Kondisi | Status usulan |
|---|---|
| Malicious ≥ 5 vendor | High Risk |
| Malicious ≥ 2 dengan kategori ancaman konsisten | High Risk |
| Malicious 1–4 | Suspicious |
| Suspicious ≥ 3 | Suspicious |
| Suspicious 1–2, malicious 0, tanpa temuan lokal lain | Suspicious (dengan penjelasan kemungkinan false positive) |
| Extension mismatch ke executable/APK | Suspicious |
| Extension mismatch antar format non-executable | Informational |
| Malicious 0, suspicious 0, vendor yang memberi hasil minimal 30, analisis terakhir maksimal 30 hari, format cocok | No Detection |
| Malicious 0, suspicious 0, tetapi vendor yang memberi hasil kurang dari 30 atau analisis terakhir lebih dari 30 hari | Unknown dengan penjelasan cakupan atau usia data |
| Hash tidak ditemukan / consent ditolak / API gagal | Unknown dengan label cakupan |
| Seluruh vendor unsupported, timeout, atau failure | Unknown (bukan No Detection) |
| Temuan privasi/format saja tanpa indikasi ancaman | Informational |

Aturan prioritas: **High Risk > Suspicious > Informational/Unknown**. `undetected` berarti vendor tidak menemukan deteksi pada analisis terakhirnya, bukan pernyataan file aman. Laporan lama ditampilkan dengan tanggalnya dan tidak menaikkan keyakinan melebihi Unknown bila tidak ada data pendukung. Ambang minimum cakupan vendor dan usia laporan mengikuti DEC-14 yang telah disepakati untuk pengujian awal.

**Definisi pendukung ambang No Detection (DEC-14, disepakati untuk pengujian awal):** vendor yang memberi hasil adalah jumlah malicious, suspicious, undetected, dan harmless. Kategori unsupported, timeout, confirmed-timeout, dan failure tidak dihitung sebagai hasil. Ambang 30 vendor dan 30 hari wajib ditinjau ulang setelah data provider nyata tersedia. DEC-14 telah disahkan untuk pengujian awal. Live Mode tetap tidak diaktifkan untuk pengguna sampai provider memenuhi lisensi yang berlaku (DEC-10).

### 8.3.1 Kepemilikan Penilaian

- Backend hanya mengembalikan fakta reputasi: statistik vendor, deteksi per vendor, kategori ancaman, waktu analisis terakhir, dan nama provider.
- Client menghitung penilaian akhir (Risk Level, Analysis Coverage, rekomendasi akhir) dengan menggabungkan temuan lokal dan fakta reputasi mengikuti matriks risiko.
- Rekomendasi dari backend, bila ada, bersifat saran berbasis reputasi saja (`reputationRecommendations`) dan wajib digabung serta dideduplikasi oleh client dengan rekomendasi berbasis temuan lokal. Rekomendasi temuan lokal yang lebih ketat tidak boleh dilemahkan oleh saran backend.


### 8.4 Status Operasional

Lihat state machine pada Bagian 5. Aturan MVP: kegagalan koneksi/API tidak boleh menghasilkan `No Detection`; laporan `local_only` tanpa temuan lokal berstatus Unknown.

---

## 9. Analysis Modes

| Mode | Fungsi | Pengiriman hash | Bawaan |
|---|---|---|---|
| Local | Analisis lokal nyata di browser (FR-001–FR-003, FR-005) | Tidak ada | **Ya — mode bawaan website** |
| Simulation | Pengujian internal berbasis fixture deterministik | Tidak ke provider nyata | Bukan bawaan; dipilih eksplisit untuk pengujian |
| Live | Reputasi nyata via provider berlisensi | Ya, setelah consent | Bukan bawaan; lingkungan pengujian/production sesuai lisensi |

Ketentuan Simulation (deterministik berbasis fixture):

- Mock hanya menjawab dari tabel fixture hash yang dikenal, misalnya hash file uji EICAR dan beberapa hash contoh untuk tiap status: No Detection, Suspicious, High Risk, Unknown.
- Hash di luar fixture selalu menghasilkan Unknown dari mock, bukan karangan statistik.

- Lookup Simulation pada antarmuka pengguna dijalankan lokal di client dari tabel fixture. Pada mode ini tidak ada permintaan jaringan yang memuat SHA-256, sehingga dialog consent online tidak ditampilkan dan label SIMULATION menjadi penanda utama bahwa hasil bukan reputasi nyata.
- Provider Simulation pada backend, bila dibuat, hanya untuk pengujian kontrak API dengan hash sintetis dan tidak menjadi jalur antarmuka pengguna.
- Setiap respons mock membawa `source: simulation`; UI menampilkan label SIMULATION di ringkasan, detail, dan riwayat sesi.
- Fixture dan hash-nya dicatat di dokumen pengujian (`tests/fixtures/`), terpisah dari kode production.

Ketentuan umum:

- Kegagalan Live tidak boleh diam-diam beralih ke Simulation.
- Hasil simulasi tidak dicampur dengan hasil nyata.
- Production menonaktifkan Simulation secara default (SEC-16).
- Pengguna harus selalu dapat melanjutkan pemeriksaan lokal tanpa layanan online.

---

## 10. Information Architecture & Layar

```text
Kensa (Web)
├── Scanner (Home)
│   ├── Pilih File / Drag & Drop
│   ├── Informasi file terpilih
│   ├── Analysis Progress
│   └── Privacy Consent
├── Security Report
│   ├── Ringkasan risiko & cakupan
│   ├── Detail deteksi (per vendor)
│   ├── Informasi file & temuan lokal
│   └── Rekomendasi & batasan
├── History (P1, sesi browser)
└── Settings (P1, minimal: privasi, bahasa, tentang)
```

### Layar untuk MVP

| Screen ID | Nama | Prioritas |
|---|---|---|
| SCR-01 | Scanner Home | P0 |
| SCR-02 | File Selected | P0 |
| SCR-03 | Privacy Consent | P0 |
| SCR-04 | Analysis Progress | P0 |
| SCR-05 | Result — No Detection | P0 |
| SCR-06 | Result — Suspicious | P0 |
| SCR-07 | Result — High Risk | P0 |
| SCR-08 | Result — Unknown | P0 |
| SCR-09 | File Details | P0 |
| SCR-10 | Detection Details | P0 |
| SCR-11 | Error & Offline State | P0 |
| SCR-12 | Session History | P1 |
| SCR-13 | Settings | P1 |
| SCR-14 | Result — Informational | P0 |
| SCR-15 | Partial Report | P0 |
| SCR-16 | Analysis Cancelled | P0 |
| SCR-17 | Privacy Information | P0 |
| SCR-18 | Simulation State | P0 |

Layar ini menjadi daftar kebutuhan desain Figma pada Phase 03. MVP tidak memerlukan desain final — cukup hierarki informasi yang jelas dan dapat dioperasikan dengan keyboard.

### Komponen yang diperlukan

Dropzone file, kartu informasi file, indikator progres analisis, status risiko, ringkasan deteksi, daftar temuan, penampil hash dan tombol salin, dialog consent, pesan error, empty state, indikator offline, badge SIMULATION, panel rekomendasi.

---

## 11. Arsitektur Teknis

### 11.1 Technology Stack

**Front-End**

| Teknologi | Fungsi |
|---|---|
| SvelteKit | Framework website |
| TypeScript | Bahasa pengembangan |
| Vite | Build system |
| Tailwind CSS | Styling sementara (diganti Figma tokens pada Phase 04) |
| Web Workers | Hashing/analisis tanpa memblokir UI |
| Hash incremental (hash-wasm / @noble/hashes) | SHA-256 bertahap per chunk (FR-003) |
| file-type | Identifikasi format dari magic bytes |
| ZIP central-directory reader | Identifikasi subtipe kontainer tanpa ekstraksi |
| Lucide | Ikon |

**Back-End (SvelteKit Server untuk MVP; FastAPI adalah opsi tahap lanjut)**

| Teknologi | Fungsi |
|---|---|
| SvelteKit Server Endpoints | API internal MVP |
| Fetch API + validasi skema (mis. Zod) | Komunikasi provider & normalisasi |
| Environment variables | API key (server-only) |
| In-memory limiter | Rate limiting MVP satu proses |

**Testing:** Vitest (unit), Playwright (E2E), axe-core (aksesibilitas), ESLint/Prettier.

Pemilihan library hashing dan parser ZIP final dilakukan setelah pengujian kompatibilitas, performa, keamanan, dan lisensi.

### 11.2 Struktur Proyek

```text
kensa/
├── PRD.md / PRD.pdf
├── MVP.md / MVP.pdf          ← dokumen ini
├── archive/                  # PRD & MVP v1.0.0 dan v1.1.0
├── docs/                     # technical/, testing/, design/, revisions/ (bertahap)
└── web/
    ├── src/
    │   ├── lib/
    │   │   ├── components/      # Scanner, Report, Consent, dll.
    │   │   ├── scanner/         # Logika analisis lokal
    │   │   ├── assessment/      # Risk matrix & coverage
    │   │   ├── providers/       # Simulation + Live adapter
    │   │   ├── workers/         # Web Worker hashing incremental
    │   │   ├── schemas/         # Skema API & validasi
    │   │   ├── types/           # Tipe TypeScript bersama
    │   │   └── utils/           # Format ukuran, status, dll.
    │   └── routes/
    │       ├── +page.svelte     # Halaman scanner
    │       └── api/v1/          # health, version, providers/status, reputation
    ├── tests/ (fixtures, unit, e2e)
    ├── static/
    ├── .env.example
    ├── package.json
    └── README.md
```

### 11.3 Arsitektur Sistem

```text
┌────────────────────────────────────────┐
│  Web Client (SvelteKit + TypeScript)   │
│  File picker, drag & drop              │
│  Web Worker: SHA-256 incremental        │
│  Magic bytes + struktur kontainer       │
│  File tidak pernah meninggalkan perangkat│
└──────────────────┬─────────────────────┘
                   │ hanya SHA-256 (setelah persetujuan)
                   ▼
┌────────────────────────────────────────┐
│  Backend API (SvelteKit Server)        │
│  Validasi input, rate limiting          │
│  Circuit breaker, normalisasi laporan    │
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│  Reputation Providers                  │
│  • Simulation lokal di client (fixture)     │
│  • Live / VirusTotal (opsional, berlisensi)│
└────────────────────────────────────────┘
```

### 11.4 Batas Sumber Daya (usulan awal)

| Parameter | Batas |
|---|---|
| Ukuran file maksimum | 100 MB |
| Chunk hashing | 2 MiB |
| Pemeriksaan bersamaan | 1 file |
| Timeout analisis lokal | 30 detik |
| Timeout API | 20 detik |
| Entri ZIP maksimum | 10.000 |
| Central directory maksimum | 8 MiB |

Nilai divalidasi pada perangkat acuan sebelum dianggap final (DEC-15).

---

## 12. API Internal

### 12.1 Endpoints (daftar tunggal PRD & MVP)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/v1/health` | Status layanan |
| GET | `/api/v1/version` | Versi aplikasi |
| GET | `/api/v1/providers/status` | Status ketersediaan provider |
| POST | `/api/v1/reputation` | Lookup reputasi berdasarkan hash |

Backend MVP **tidak** memiliki endpoint upload file. Kontrak ditulis sebagai skema TypeScript bersama atau dokumen OpenAPI sederhana sebelum backend ditulis.

### 12.2 Request & Response

Request:

```json
{ "sha256": "64-karakter-heksadesimal" }
```

Backend wajib menerima tepat 64 karakter heksadesimal.

Response (contoh simulasi):

```json
{
  "status": "completed",
  "source": "simulation",
  "provider": "simulation",
  "statistics": {
    "malicious": 2,
    "suspicious": 3,
    "undetected": 58,
    "harmless": 0,
    "unsupported": 2,
    "timeout": 0,
    "confirmedTimeout": 0,
    "failure": 0
  },
  "lastAnalysisAt": "2026-12-22T10:00:00Z",
  "threatCategory": null,
  "detections": [
    { "vendor": "ExampleVendor", "result": "Trojan.Example", "category": "malicious" }
  ],
  "reputationRecommendations": ["verify_source", "avoid_install"]
}
```

Field `coverage` tidak dikirim backend. Nilai `local_only`, `local_and_reputation`, dan `partial` ditentukan client berdasarkan tahap pemeriksaan yang benar-benar selesai pada perangkat pengguna.

Rekomendasi dikirim sebagai kode dan diterjemahkan client sesuai bahasa UI. Daftar deteksi per vendor wajib tersedia bila provider menyediakannya untuk merender SCR-10.

### 12.3 Error Mapping

| Kondisi | HTTP | Perilaku client |
|---|---:|---|
| Hash tidak valid | 400 | Pesan validasi |
| Hash tidak ditemukan | 200, status Unknown | Laporan terbatas (bukan error server) |
| Rate limit | 429 | Petunjuk waktu coba lagi |
| Provider tidak tersedia | 502/503 | Laporan parsial |
| Timeout provider | 504 | Laporan parsial |
| Internal error | 500 | Laporan parsial + pesan umum |

#### Skema Error API

```json
{
  "status": "error",
  "error": {
    "code": "rate_limited",
    "message": "Batas permintaan tercapai. Coba lagi nanti.",
    "retryAfterSeconds": 60
  }
}
```

- Field `code` adalah nilai yang dibaca client. `message` hanya untuk tampilan cadangan dan tidak boleh memuat hash, nama file, atau detail internal server.
- `retryAfterSeconds` hanya ada bila waktu coba lagi diketahui.
- Kode error awal: `invalid_hash`, `rate_limited`, `provider_unavailable`, `provider_timeout`, `internal_error`.
- Hash tidak ditemukan bukan error: tetap HTTP 200 dengan status Unknown.

#### Kode Rekomendasi Awal

Kode berikut wajib diterjemahkan client ke Bahasa Indonesia:

| Kode | Arti untuk pengguna |
|---|---|
| `verify_source` | Pastikan sumber file dapat dipercaya |
| `avoid_install` | Jangan instal aplikasi ini |
| `do_not_open` | Jangan buka file ini |
| `delete_file` | Hapus file dari perangkat |
| `check_extension` | Periksa ketidaksesuaian ekstensi file |
| `rescan_later` | Periksa ulang di lain waktu |
| `no_action_needed` | Tidak ada tindakan khusus, tetap berhati-hati |

### 12.4 Perlindungan Endpoint

- Batas per IP **dan** batas global; penolakan ramah saat kuota provider habis.
- Circuit breaker saat provider gagal beruntun.
- Deployment MVP adalah localhost atau satu instance server untuk penguji internal; rate limit dan cache in-memory hanya sah pada bentuk deployment ini dan tidak konsisten pada hosting serverless multi-instance, yang memerlukan keputusan tersendiri sebelum production.
- Pertimbangkan anti-bot ringan sebelum production bila endpoint dibuka publik.

### 12.5 Ketentuan VirusTotal

Berdasarkan [dokumentasi resmi](https://docs.virustotal.com/reference/public-vs-premium-api):

| Batasan Public API | Nilai |
|---|---|
| Request per menit | 4 |
| Request per hari | 500 |
| Penggunaan komersial | Tidak diizinkan |
| Alur bisnis tanpa kontribusi file baru | Tidak diizinkan |

Keputusan MVP: mode bawaan adalah Local. Simulation adalah mode pengujian. Live hanya diaktifkan untuk pengujian internal non-komersial yang memenuhi ketentuan, atau menggunakan lisensi yang sesuai sebelum production. Jalur provider production adalah keputusan terbuka (DEC-10).

---

## 13. Kebutuhan Non-Fungsional

### 13.1 Performa (target awal, divalidasi pada perangkat acuan)

| ID | Requirement | Target |
|---|---|---|
| NFR-01 | Initial page load | ≤ 3 detik |
| NFR-02 | Analisis lokal file 10 MB | ≤ 3 detik |
| NFR-03 | Analisis lokal file 100 MB | ≤ 15 detik |
| NFR-04 | Respons reputasi online | ≤ 10 detik (kondisi normal) |
| NFR-05 | Timeout API | 20 detik |
| NFR-06 | Batas ukuran file MVP | 100 MB |

#### 13.1.1 Perangkat Acuan dan Kondisi Pengukuran (DEC-15, Disepakati)

| Kelas | Perangkat acuan usulan | Browser acuan |
|---|---|---|
| Desktop | Laptop pengembangan pemilik produk | Chromium dan Firefox versi stabil terakhir |
| Mobile | Ponsel Android kelas menengah bawah milik penguji | Chrome Android versi stabil terakhir |

- Target initial page load diukur pada koneksi dan kondisi cache yang dicatat pada laporan pengujian, bukan angka tanpa konteks.
- Target analisis lokal 10 MB dan 100 MB diukur terpisah pada perangkat desktop dan mobile acuan. Bila target mobile tidak tercapai, batas dan pesan ke pengguna ditinjau, bukan targetnya diam-diam dilonggarkan.
- Deployment MVP adalah localhost atau satu instance server untuk penguji internal. Rate limit in-memory hanya sah pada bentuk deployment ini. Hosting publik multi-instance memerlukan penyimpanan bersama untuk rate limit dan keputusan tersendiri sebelum production.

### 13.2 Kompatibilitas

Chrome, Firefox, Edge, Chrome Android, browser berbasis Chromium (P0). Safari setelah pengujian kompatibilitas Web Worker dan Web Crypto (P1).

### 13.3 Offline

Analisis lokal tetap berjalan bila koneksi terputus **setelah halaman dan aset yang diperlukan selesai dimuat**. Membuka ulang website tanpa internet belum menjadi persyaratan MVP; dukungan tersebut memerlukan PWA/service worker sebagai pekerjaan lanjutan (DEC-09, rekomendasi: persempit klaim untuk MVP).

### 13.4 Aksesibilitas

Target WCAG 2.2 AA dengan kriteria penerimaan per layar P0: urutan fokus, label kontrol, pengumuman progres dan hasil untuk screen reader, kontras, dukungan `prefers-reduced-motion`. Warna tidak pernah menjadi satu-satunya pembeda status; navigasi keyboard didukung.

### 13.5 Lokalisasi

| Bahasa | Prioritas |
|---|---|
| Bahasa Indonesia | P0 |
| English | P1 |

Label status Bahasa Indonesia mengikuti Bagian 8.2 dan divalidasi pada usability testing.

---

## 14. Privasi & Keamanan

| ID | Requirement |
|---|---|
| SEC-01 | Isi file tetap di perangkat selama analisis lokal |
| SEC-02 | Pengiriman hash memerlukan persetujuan eksplisit |
| SEC-03 | API key hanya di server (environment variable), tidak dalam client bundle |
| SEC-04 | Komunikasi online memakai HTTPS (pengecualian localhost untuk pengembangan) |
| SEC-05 | File tidak pernah dieksekusi oleh sistem |
| SEC-06 | Log standar tidak mencatat nama file, isi file, atau hash. Cache reputasi (bila ada) diatur terpisah per Bagian 12.4/19 PRD |
| SEC-07 | Backend memvalidasi seluruh input (hash = 64 karakter heksadesimal) |
| SEC-08 | Rate limiting per IP dan batas global + circuit breaker provider |
| SEC-09 | Pengguna dapat menghapus laporan dan riwayat sesi |
| SEC-10 | Sistem menyampaikan keterbatasan hasil pemeriksaan |
| SEC-11 | Batas memori/waktu pemrosesan file diterapkan |
| SEC-12 | Hasil API eksternal divalidasi sebelum ditampilkan |
| SEC-13 | Content Security Policy diterapkan; aset utama lokal sebisa mungkin |
| SEC-14 | Nama/metadata file dirender sebagai teks, tidak sebagai HTML aktif |
| SEC-15 | Dependensi diaudit berkala (npm audit, lisensi, SBOM) |
| SEC-16 | Mode Simulation dinonaktifkan pada production secara default |
| SEC-17 | Koneksi eksternal dibatasi ke domain yang diperlukan |
| SEC-18 | Respons terlambat tidak boleh mengubah laporan pemeriksaan lain |

### Kebijakan data MVP

| Data | Kebijakan |
|---|---|
| Isi file | Tidak dikirim, tidak disimpan |
| Nama file | Hanya di memori sesi browser |
| SHA-256 | Diproses sementara; dikirim hanya setelah persetujuan |
| Riwayat | Hanya sesi browser (P1), tanpa isi file |
| Akun | Tidak ada |
| Analytics | Nonaktif secara default |
| API key | Server environment |
| Cache reputasi server | Nonaktif secara default pada MVP; respons memakai `no-store` sejauh didukung |

Catatan privasi: hash dari file yang sudah dikenal penyedia dapat dikaitkan dengan sampel yang telah tercatat. Karena itu persetujuan pengguna wajib dan dijelaskan pada dialog consent (FR-006).

---

## 15. Threat Model

### Aset yang dilindungi

Privasi file pengguna; API key dan kuota provider; integritas hasil pemeriksaan; ketersediaan layanan; integritas antarmuka.

| Ancaman | Perlindungan |
|---|---|
| File raksasa / arsip ekstrem | Batas 100 MB, batas entri & central directory |
| Struktur file rusak | Parser defensif, timeout, hasil Unknown |
| Nama file berisi markup berbahaya | Render sebagai teks (SEC-14) |
| Respons API tidak valid | Validasi skema (SEC-12) |
| Penyalahgunaan endpoint | Rate limit IP + global, circuit breaker |
| Parser menggantung | Timeout analisis lokal, penghentian Worker |
| Kebocoran kredensial | Server-only env, audit bundle di CI |
| Hasil simulasi dianggap nyata | Pemisahan mode + label di semua permukaan UI |

---

## 16. Error Handling

| Kondisi | Perilaku |
|---|---|
| File kosong / > 100 MB / banyak file | Pesan validasi spesifik, proses berhenti |
| Worker gagal | Pesan kegagalan + opsi mencoba kembali |
| File tidak dapat dibaca | Minta pengguna memilih ulang |
| Internet terputus | Hasil lokal dipertahankan, status parsial |
| API timeout / provider tidak tersedia | Laporan parsial; tidak beralih otomatis ke simulasi |
| Clipboard gagal | Opsi salin manual |
| Browser tidak mendukung fitur | Penjelasan keterbatasan kompatibilitas |
| Respons masuk setelah pembatalan / file baru dipilih | Respons diabaikan berdasarkan identitas proses |
| Koneksi kembali tersedia | Tawarkan pemeriksaan ulang dengan persetujuan baru |

---

## 17. Rencana Pengujian

### 17.1 Functional Test Cases (47)

| ID | Skenario | Hasil Diharapkan |
|---|---|---|
| TC-001 | Memilih JPG normal | Format terdeteksi, hash terhitung |
| TC-002 | Memilih APK valid | Struktur APK dikenali |
| TC-003 | File `.jpg` berisi APK | Peringatan Extension Mismatch |
| TC-004 | File kosong | Pesan validasi |
| TC-005 | File > 100 MB | Pesan batas ukuran |
| TC-006 | File sama dipilih dua kali | SHA-256 konsisten |
| TC-007 | Hash tidak ditemukan provider | Status Unknown / laporan terbatas |
| TC-008 | Rate limit API tercapai | Pesan ramah, tanpa crash |
| TC-009 | Internet terputus setelah aset termuat | Analisis lokal tetap selesai |
| TC-010 | Pengguna menolak pemeriksaan online | Tidak ada pengiriman hash (perilaku UI)|
| TC-011 | Pengguna membatalkan di tengah proses | Proses berhenti, kembali ke scanner |
| TC-012 | API timeout/gagal | Laporan parsial (lokal tersedia) |
| TC-013 | Format tidak dikenal | Detected Type = Unknown |
| TC-014 | Data simulasi berisiko tinggi | Label SIMULATION + peringatan sesuai |
| TC-015 | DOCX dan XLSX valid | Tidak ditandai mismatch |
| TC-016 | APK valid vs ZIP biasa | Terbedakan melalui entri penanda |
| TC-017 | Ekstensi ganda `undangan.pdf.apk` | Penanda khusus |
| TC-018 | Consent ditolak | local_only sesuai matriks, tanpa request jaringan berisi hash (verifikasi jaringan)|
| TC-019 | File sama diperiksa 3× (mock) | Status dan laporan mock identik |
| TC-020 | Hashing 100 MB perangkat acuan | Berhasil dalam target NFR-03 pada perangkat acuan; kegagalan ditangani tanpa crash dan tidak dihitung lulus fungsional |
| TC-021 | Batal saat hashing & lookup | Proses berhenti, state dibersihkan |
| TC-022 | ZIP rusak / entri sangat banyak | Unknown tanpa membekukan UI |
| TC-023 | Laporan reputasi lama | Tanggal tampil, tidak diklaim terkini |
| TC-024 | Keyboard & screen reader | Alur utama selesai; status bukan warna saja |
| TC-025 | Semua vendor unsupported | Unknown |
| TC-026 | Semua vendor timeout/failure | Unknown / Partial |
| TC-027 | Isi identik, nama berbeda | Hash sama; analisis ekstensi berbeda |
| TC-028 | File baru saat proses berjalan | Hasil lama tidak tercampur |
| TC-029 | Respons API setelah pembatalan | Respons diabaikan |
| TC-030 | Nama file berisi markup | Ditampilkan sebagai teks |
| TC-031 | Struktur ambigu | Ambiguous |
| TC-032 | Browser tidak kompatibel | Pesan kompatibilitas |
| TC-033 | Worker gagal | Dapat mencoba kembali |
| TC-034 | API nyata gagal | Tidak beralih otomatis ke simulasi |
| TC-035 | File tepat 100 MB | Diterima |
| TC-036 | File 100 MB + 1 byte | Ditolak |
| TC-037 | Respons provider tidak valid | Laporan parsial |
| TC-038 | APK konfigurasi tanpa DEX | Tidak otomatis dianggap rusak |
| TC-039 | Hapus riwayat sesi | Data sesi terhapus (berlaku saat FR-008/P1 tersedia) |
| TC-040 | Inspeksi jaringan mode lokal | Tidak ada isi file/hash terkirim |
| TC-041 | Hash di luar fixture pada mode Simulation | Unknown, label SIMULATION tampil, tidak ada statistik karangan |
| TC-042 | Mode Simulation diperiksa jaringannya | Tidak ada permintaan jaringan yang memuat SHA-256 |
| TC-043 | Salin SHA-256 dan clipboard gagal | Hash tersalin, atau opsi salin manual tampil |
| TC-044 | Hapus hasil saat proses berjalan | Proses berhenti, laporan bersih, kembali ke scanner |
| TC-045 | Hasil Informational, misalnya PNG berisi JPG | Status Informasi tambahan, bukan Mencurigakan |
| TC-046 | Temuan lokal Suspicious tetapi reputasi bersih | Status akhir tetap Mencurigakan, rekomendasi lokal tidak dilemahkan |
| TC-047 | Laporan reputasi di bawah ambang DEC-14 | Unknown dengan penjelasan cakupan atau usia data |

### 17.2 Test Corpus

Usulan kumpulan uji awal (120 file):

| Kategori | Jumlah |
|---|---:|
| Gambar valid | 30 |
| PDF | 10 |
| APK (termasuk tanpa DEX) | 15 |
| ZIP & turunannya (DOCX/XLSX/JAR) | 20 |
| Executable (EXE/ELF) | 10 |
| Multimedia | 10 |
| Format tak dikenal | 10 |
| Rusak/terpotong, ekstensi ganda, polyglot, batas 100 MB | 15 |
| **Total** | **120** |

Setiap file uji memiliki ID, format referensi, ukuran, hasil diharapkan, dan sumber. Gunakan hanya sampel aman (EICAR untuk skenario deteksi); malware aktif tidak dipakai di pengujian rutin. Rumus metrik, perangkat/browser acuan, dan penilai pemahaman laporan ditetapkan sebelum pengukuran.

### 17.3 Security Testing

- Verifikasi tidak ada API key di bundle client.
- Inspeksi network: pastikan tidak ada upload isi file; mode lokal tidak mengirim hash.
- Validasi input hash di backend (panjang & format), uji rate limit global.
- Uji file rusak / header tidak valid; uji batas memori pada file 100 MB.
- Audit dependensi (`npm audit`, lisensi).
- Pengujian dengan sampel standar aman EICAR (https://www.eicar.org/), bukan malware aktif.

### 17.4 Usability Testing

Target: 5–10 peserta (catat bias bila hanya internal). Pertanyaan evaluasi:

- Apakah pengguna dapat memilih file tanpa bantuan?
- Apakah pengguna memahami hasil, status, dan cakupan pemeriksaan?
- Apakah pengguna sadar data apa yang dikirim ke server?
- Apakah perbedaan `Unknown` vs `No Detection` dipahami?
- Apakah rekomendasi tindakan cukup jelas?

### 17.5 Traceability Matrix (intisari)

| User Story | Requirement | Screen | Test Case |
|---|---|---|---|
| US-01 | FR-001 | SCR-01, SCR-02 | TC-001, TC-004, TC-005 |
| US-02 | FR-002 | SCR-09 | TC-002, TC-003, TC-015–017 |
| US-03 | FR-004 | SCR-10 | TC-007, TC-008, TC-012 |
| US-04 | FR-005 | SCR-05–08 | TC-014, TC-025–027 |
| US-05 | FR-003, FR-006 | SCR-03 | TC-010, TC-018, TC-040 |
| US-06 | FR-008 | SCR-12 | TC-039 |
| US-07 | FR-002 (identifikasi APK) / APK Inspector lanjutan | SCR-09 | TC-002, TC-016, TC-038 |
| US-13 | FR-007 | SCR-16 | TC-011, TC-021 (TC-011 perilaku UI; TC-021 verifikasi state) |
| US-14 | FR-003 | SCR-09 | TC-043 |
| US-15 | FR-005 | SCR-15 | TC-018, TC-023 |
| US-16 | FR-009 | SCR-01 | TC-039, TC-044 |
| US-17 | FR-006 | SCR-03, SCR-17 | TC-010, TC-018, TC-040 |
| US-18 | FR-005 | SCR-05–08 | TC-001, TC-028 |

Matriks lengkap mencakup seluruh persyaratan P0 sebelum pengujian dinyatakan selesai. ID yang sama wajib bermakna sama di PRD, MVP, Figma, dan test case.

---

## 18. Metrik Keberhasilan

| Metric | Target |
|---|---:|
| Keberhasilan pemeriksaan file valid yang didukung | ≥ 95% |
| Konsistensi hasil SHA-256 | 100% |
| Akurasi identifikasi format pada corpus uji | ≥ 95% |
| Penyelesaian alur oleh pengguna uji | ≥ 90% |
| Pengguna memahami hasil laporan | ≥ 85% |
| Pengiriman isi file tanpa izin | 0 |
| Pengiriman hash tanpa izin | 0 |
| Kebocoran API key | 0 |
| Hasil simulasi tanpa label | 0 |
| Critical bug saat rilis MVP | 0 |

Definisi:

```text
Akurasi identifikasi = file teridentifikasi benar / file valid yang didukung × 100%
Task completion     = peserta menyelesaikan tugas / seluruh peserta × 100%
Pemahaman laporan   = peserta menjawab arti status, cakupan, data terkirim,
                       dan rekomendasi dengan benar / seluruh peserta × 100%
```

False positive dan false negative dilaporkan per kategori format. Akurasi deteksi malware memerlukan evaluasi dataset terpisah dan tidak diklaim pada MVP.

---

## 19. Jadwal & Tahapan Implementasi

| Langkah | Pekerjaan | Hasil / FR | Ukuran relatif usulan | Penanggung jawab |
|---|---|---|---|---|
| 1 | Inisialisasi proyek SvelteKit + TypeScript + Tailwind di `~/kensa/web/` | Kerangka aplikasi berjalan | S | Belum ditetapkan |
| 2 | Halaman scanner: file picker + drag & drop + validasi (kosong, >100 MB, banyak file) | FR-001 | S | Belum ditetapkan |
| 3 | Worker: hash incremental SHA-256 + progres + cancellation | FR-003, FR-007 | M | Belum ditetapkan |
| 4 | Identifikasi magic bytes + struktur kontainer ZIP + extension check | FR-002 | L | Belum ditetapkan |
| 5 | State machine analisis + dialog privacy consent + kondisi offline/error | FR-006, error handling | M | Belum ditetapkan |
| 6 | Risk assessment matrix + coverage (`local_only`/`partial`) | FR-005 (bagian penilaian) | M | Belum ditetapkan |
| 7 | Backend `/api/v1/reputation` + Simulation lokal berbasis fixture di client | FR-004 (simulasi) | M | Belum ditetapkan |
| 8 | Antarmuka Live provider (adapter + aktivasi via env, sesuai lisensi) | FR-004 (nyata, opsional) | M | Belum ditetapkan |
| 9 | Security Report lengkap: status, bukti, rekomendasi kode, sumber, batasan | FR-005, FR-009 | M | Belum ditetapkan |
| 10 | Session history (P1, bila kapasitas memungkinkan) + clear results | FR-008, FR-009 | S | Belum ditetapkan |
| 11 | Unit test + E2E test + security & accessibility check | Test suite hijau | L | Belum ditetapkan |
| 12 | Build production + jalankan di localhost + README (cara menjalankan, env, batasan) | MVP dapat diakses (`v0.1.0-alpha`) | S | Belum ditetapkan |

Estimasi di atas adalah ukuran relatif usulan perencanaan (S/M/L), bukan janji tanggal. Estimasi hari-orang diisi pemilik produk setelah spike hash incremental (langkah 3) dan parser kontainer ZIP (langkah 4) selesai, karena keduanya penentu risiko teknis terbesar. Langkah 8 (adapter Live) dikerjakan paling akhir dan hanya diaktifkan bila lisensi provider mengizinkan; MVP dinyatakan dapat divalidasi dari langkah 1–7 dan 9 tanpa menunggu Live.

Urutan mengikuti dependensi: fondasi → analisis lokal → privasi → backend → laporan → pengujian → validasi. Estimasi waktu dan penanggung jawab per langkah ditetapkan pemilik produk saat kickoff implementasi (belum ditetapkan di dokumen ini).

Setelah MVP website tervalidasi: Phase 03 Figma → Phase 04 Front-End → Phase 05 Development & Integration → Phase 06 Internal Testing → keputusan production website → Android.

---

## 20. Exit Criteria MVP

MVP dinyatakan selesai apabila:

- [ ] Seluruh acceptance criteria persyaratan **P0** (FR-001 s.d. FR-007, FR-009) terpenuhi. FR-008 (P1) bukan syarat exit MVP kecuali dinyatakan lain oleh pemilik produk.
- [ ] Test case yang berlaku untuk MVP (TC-001 s.d. TC-038, TC-040, dan TC-041 s.d. TC-047; TC-039 bila FR-008 tersedia) lulus.
- [ ] Corpus uji dan rumus metrik tercatat; hasil pengujian dapat diulang.
- [ ] Tidak ada isi file yang terkirim ke jaringan (terverifikasi, TC-040).
- [ ] Tidak ada hash yang terkirim tanpa persetujuan (TC-010, TC-018).
- [ ] Tidak ada API key di client bundle.
- [ ] Analisis lokal berfungsi setelah aset termuat tanpa internet (TC-009).
- [ ] Data simulasi selalu berlabel `SIMULATION`; tidak ada jalur UI tanpa label.
- [ ] Website berjalan di `localhost` dan dapat diuji pengguna internal.
- [ ] Daftar kekurangan untuk Phase 03 (Figma) tercatat.

---

## 21. Keputusan & Asumsi Awal

### Keputusan

| ID (PRD DEC) | Keputusan | Pilihan MVP |
|---|---|---|
| DEC-01 | Nama produk | Kensa (sementara) (**Disepakati untuk MVP**) |
| DEC-02 | Platform awal | **Website** |
| DEC-03 | Platform jangka panjang | Android |
| DEC-04 | Desain | Sementara; final di Figma (Phase 03) |
| DEC-05 | Framework | SvelteKit + TypeScript (**Disepakati**) |
| DEC-06 | Hashing | Incremental per chunk di Worker (**Disepakati**) |
| DEC-07 | Database & autentikasi | Tidak diperlukan (**Disepakati**) |
| DEC-08 | APK Inspector minimal di MVP? | Setelah MVP inti (PRD Pilihan B) (**Disepakati**) |
| DEC-09 | Klaim offline / PWA | Persempit klaim — setelah aset termuat; PWA lanjutan (**Disepakati**) |
| DEC-10 | Provider production | **PERLU KEPUTUSAN** sebelum Phase 05 |
| DEC-11 | Model distribusi & biaya | **PERLU KEPUTUSAN** sebelum provider berbayar |
| DEC-12 | Cache reputasi server | Nonaktif secara default pada MVP (**Disepakati**) |
| DEC-13 | Rust engine | Bersyarat hasil MVP |
| DEC-14 | Ambang risk matrix & cakupan vendor | 30 vendor / 30 hari untuk pengujian awal (**Disepakati**) |
| DEC-15 | Batas sumber daya | Batas Bagian 11.4 + perangkat acuan Bagian 13.1.1 (**Disepakati**) |
| DEC-16 | Ryoku scope | Gagasan lanjutan, bukan komitmen MVP |

> **Persetujuan Product Owner (24 Desember 2026):** pemilik produk menyetujui seluruh rekomendasi untuk MVP website. DEC-08 Pilihan B, DEC-09 Pilihan A, DEC-14 disahkan untuk pengujian awal, DEC-15 disepakati. DEC-10, DEC-11, DEC-13, dan DEC-16 tetap keputusan tahap lanjutan. Implementasi website belum dimulai dan menunggu konfirmasi eksplisit pemilik produk.

Lainnya: file upload ke server dinonaktifkan permanen untuk MVP; batas file 100 MB; mode bawaan **Local**; Simulation adalah mode pengujian; Live hanya bila lisensi mengizinkan; bahasa UI Indonesia (P0), English (P1); target akhir Android.

> **Catatan DEC-08:** bila rekomendasi disetujui, APK Inspector minimal — nama paket, versi, izin sensitif, dan sidik jari sertifikat — dijadwalkan segera setelah MVP inti, karena hash APK hasil repack umumnya tidak dikenal provider sehingga laporan Unknown saja memberi nilai terbatas pada kasus utama Kensa.

### Asumsi

1. Pengguna MVP adalah tim internal / penguji terpilih, bukan publik.
2. Browser target mendukung Web Workers dan File API; file besar diproses incremental, bukan dimuat sekaligus.
3. API key Live (jika dipakai) adalah milik tim dan penggunaannya memenuhi ketentuan Public/Premium API.
4. Nama produk, branding, dan desain final dapat berubah tanpa memengaruhi logika analisis.
5. Provider production belum dipilih; klaim publik dibatasi pada analisis lokal dan simulasi berlabel sampai DEC-10 diputuskan.

---

## 22. Risiko & Mitigasi

| Risiko | Severity | Mitigasi |
|---|---|---|
| Public API VirusTotal tidak mengizinkan penggunaan komersial | Tinggi | Default Local; Simulation untuk pengujian; lisensi Premium / provider lain / mesin lokal sebelum production |
| File besar membebani memori browser | Tinggi | Hash incremental per chunk via Worker, batas 100 MB, timeout, pesan jelas |
| Salah identifikasi subtipe ZIP (APK vs Office) | Tinggi | Baca entri penanda; subtipe tak dikenal tidak memicu mismatch |
| Matriks risiko menyesatkan (semua vendor gagal dikira aman) | Tinggi | Komponen coverage; semua-gagal → Unknown |
| Pengguna salah memahami Unknown sebagai aman | Tinggi | Penjelasan eksplisit + rekomendasi pada setiap status |
| Kuota provider habis oleh satu klien | Sedang | Limit per IP + global, circuit breaker |
| Kebocoran API key dari client | Tinggi | Server-only env, audit bundle di CI |
| Website dibuka ulang offline tanpa PWA | Sedang | Persempit klaim offline (DEC-09) |

---

## 23. Status Proyek

```text
Kensa Development
PRD v1.1.1            ◉ Disetujui oleh Product Owner (24 Des 2026)
MVP v1.1.1            ◉ Disetujui oleh Product Owner (24 Des 2026)
MVP Website           ○ Berikutnya — v0.1.0-alpha
UI/UX Figma           ◉ Desain awal tersedia (18 frame, SCR-01 s.d. SCR-18),
                        menunggu validasi MVP untuk finalisasi
Front-End (Figma)     ○ Menunggu desain final
Development           ○ Menunggu front-end
Internal Testing      ○ Menunggu integrasi
Production            ○ Menunggu pengujian lulus
Android               ○ Setelah website tervalidasi
```

Dokumen ini telah disetujui pemilik produk (24 Desember 2026). Tahap berikutnya: implementasi MVP Website `v0.1.0-alpha` di `~/kensa/web/` — **belum dimulai**, menunggu konfirmasi eksplisit pemilik produk untuk mulai coding — dilanjutkan pengujian internal, lalu hasilnya menjadi bahan finalisasi desain Figma pada Phase 03.

---

## 24. Referensi

- PRD Kensa v1.1.1: `./PRD.md` / `./PRD.pdf`; arsip v1.0.0 dan v1.1.0: `./archive/`
- Daftar revisi: `~/daftar-revisi-prd-mvp-kensa-2026-12-22.md`
- Daftar koreksi v1.1.1: `daftar-koreksi-prd-mvp-kensa-v1.1.1-2026-12-24.md` (KOR-01 s.d. KOR-14)
- VirusTotal: https://www.virustotal.com/
- VirusTotal API Documentation: https://docs.virustotal.com/
- Public vs Premium API: https://docs.virustotal.com/reference/public-vs-premium-api
- SvelteKit: https://svelte.dev/docs/kit
- SubtleCrypto.digest (MDN): https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest
- Android App Bundle Format: https://developer.android.com/guide/app-bundle/app-bundle-format
- EICAR Test File: https://www.eicar.org/
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/
- OWASP Threat Modeling: https://owasp.org/www-community/Threat_Modeling

---

## Revision History

| Version | Date | Description |
|---|---|---|
| 1.0.0 | 22 Desember 2026 | MVP awal (FR-001–005, TC-001–014, Web Crypto API) |
| 1.1.0 | 24 Desember 2026 | Penyelarasan penuh dengan PRD v1.1.0 & prinsip Website First: FR-001–009, hash incremental, identifikasi kontainer ZIP, risk matrix + coverage, mode Local/Simulation/Live, threat model, API contract, TC-001–040, corpus 120 file, traceability, koreksi ID SEC/US dan mode bawaan Local |
| 1.1.1 | 24 Desember 2026 | Koreksi penyelarasan PRD dan MVP: mode bawaan Local, exit criteria P0, penyamaan ID tujuan, status proyek sesuai kondisi nyata, kepemilikan penilaian akhir di client, jalur Simulation lokal, alur consent, tahap JAR/EPUB/Office, ambang No Detection, skema error API, traceability, perangkat acuan, dan estimasi langkah |
