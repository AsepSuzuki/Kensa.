# Product Requirements Document (PRD)
# Kensa — File Security & Threat Analysis Platform

| Informasi | Keterangan |
|---|---|
| **Document ID** | KENSA-PRD-001 |
| **Versi dokumen** | 1.1.1 |
| **Versi produk** | `v0.1.0-alpha` |
| **Tanggal** | 24 Desember 2026 |
| **Status** | Disetujui oleh Product Owner — 24 Desember 2026 |
| **Kategori** | Cybersecurity, File Analysis |
| **Platform utama (saat ini)** | Website (browser) |
| **Platform utama jangka panjang** | Android |
| **Platform lanjutan** | Desktop / Ryoku (opsional) |
| **Bahasa utama** | Bahasa Indonesia |
| **Product Owner** | Yuusa |
| **Desain UI/UX** | Figma, disiapkan pemilik produk (Phase 03) |
| **Referensi utama** | [VirusTotal](https://www.virustotal.com/) |
| **Dokumen induk versi sebelumnya** | `archive/PRD-v1.0.0.md`, `archive/PRD-v1.1.0.md` |

> **Dasar revisi:** PRD v1.0.0, MVP v1.0.0, daftar 22 revisi, dan daftar koreksi v1.1.1 (KOR-01 s.d. KOR-14, 24 Desember 2026) (`daftar-revisi-prd-mvp-kensa-2026-12-22.md`), dan 12 tambahan hasil evaluasi (REV-23 s.d. REV-34). Keputusan yang belum disetujui ditandai sebagai usulan/terbuka.

---

## Daftar Isi

1. Executive Summary
2. Product Vision
3. Problem Statement
4. Product Goals & Non-Goals
5. Target Audience
6. Product Principles
7. Product Development Lifecycle
8. Product Scope
9. User Stories
10. Functional Requirements
11. File Identification System
12. Security Assessment System
13. Analysis Modes
14. User Flow & State Management
15. Information Architecture
16. UI/UX Requirements
17. Technical Architecture
18. API Requirements
19. Data Management
20. Privacy & Security
21. Threat Model
22. Non-Functional Requirements
23. Error Handling
24. Testing Strategy
25. Success Metrics
26. Development Roadmap
27. Release Criteria
28. Risks & Mitigations
29. Future Development
30. Decision Log
31. References
32. Revision History

---

## 1. Executive Summary

Kensa adalah aplikasi berbasis website yang membantu pengguna memeriksa keamanan file sebelum membuka, menginstal, atau membagikannya.

Pengguna dapat memeriksa gambar, aplikasi Android, dokumen, arsip, multimedia, dan file executable melalui browser.

Sistem menggabungkan:

- Identifikasi format file.
- Pemeriksaan ketidaksesuaian ekstensi.
- Analisis struktur KONTAINER file.
- Penghitungan SHA-256 incremental secara lokal.
- Pemeriksaan reputasi file secara opsional.
- Penyusunan laporan risiko yang transparan.

Kensa memprioritaskan pemrosesan lokal. Isi file tetap berada di perangkat selama pemeriksaan MVP. Hanya SHA-256 yang dikirim ke backend, dan hanya setelah pengguna memberikan persetujuan.

Website menjadi platform pertama untuk memvalidasi kemampuan teknis, pengalaman pengguna, dan kelayakan produk sebelum pengembangan Android.

### Pertanyaan yang dijawab MVP

1. Apakah sistem dapat membaca file yang dipilih pengguna di browser?
2. Apakah format asli file dapat dikenali dari magic bytes dan struktur?
3. Apakah SHA-256 dapat dihitung lokal secara incremental tanpa membekukan antarmuka?
4. Apakah ketidaksesuaian ekstensi dan ekstensi ganda dapat dideteksi?
5. Apakah reputasi file dapat diperiksa melalui penyedia yang diizinkan lisensinya?
6. Apakah pengguna memahami laporan dan rekomendasi?
7. Apakah privasi pengguna terjaga selama seluruh proses?

---

## 2. Product Vision

### 2.1 Vision Statement

Memungkinkan setiap pengguna memeriksa keamanan file secara mandiri dengan hasil yang jelas, transparan, dan menjaga privasi.

### 2.2 Mission

- Mempermudah pemeriksaan file mencurigakan.
- Membantu pengguna memahami risiko keamanan digital.
- Mengurangi risiko membuka file dengan format yang disamarkan.
- Menyediakan informasi keamanan yang dapat dipahami pengguna umum.
- Mendukung pemeriksaan lokal dengan ketergantungan minimal pada layanan eksternal.

### 2.3 Positioning & Referensi Produk

| Produk | Aspek yang menjadi referensi |
|---|---|
| [VirusTotal](https://www.virustotal.com/) | File reputation, multi-engine report |
| [MetaDefender](https://metadefender.opswat.com/) | File analysis |
| [Exodus Privacy](https://exodus-privacy.eu.org/) | Privacy inspection, tracker detection |
| [MobSF](https://github.com/MobSF/Mobile-Security-Framework-MobSF) | Android application analysis |
| [App Manager](https://github.com/MuntashirAkon/AppManager) | Informasi aplikasi Android |
| [Hybrid Analysis](https://www.hybrid-analysis.com/) | Penyajian laporan keamanan |

Pengembangan awal berfokus pada file yang dipilih pengguna. Fitur perlindungan perangkat secara menyeluruh berada di luar MVP.

---

## 3. Problem Statement

Pengguna sering menerima file melalui WhatsApp, Telegram, email, Google Drive, website unduhan, media sosial, dan penyimpanan eksternal. Sebagian pengguna tidak memiliki pengetahuan teknis untuk menilai risiko file.

| Kasus | Risiko |
|---|---|
| `undangan.jpg` berisi APK | Penyamaran format |
| `invoice.pdf.exe` | Ekstensi ganda menyesatkan |
| APK dari sumber tidak dikenal | Aplikasi berisiko |
| Dokumen dengan struktur tidak wajar | Potensi konten berbahaya |
| Gambar mengandung lokasi GPS | Risiko privasi |
| Arsip dengan struktur rusak | Risiko kegagalan pemrosesan |
| File belum memiliki laporan reputasi | Ketidakpastian keamanan |

Pertanyaan pengguna yang ingin dijawab Kensa:

1. Apa format sebenarnya file ini?
2. Apakah ekstensi sesuai dengan isinya?
3. Apakah layanan keamanan pernah mendeteksi file ini?
4. Apa saja indikasi yang ditemukan?
5. Seberapa lengkap pemeriksaan yang dilakukan?
6. Apa tindakan yang sebaiknya diambil?

---

## 4. Product Goals & Non-Goals

### 4.1 Product Goals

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

### 4.2 Non-Goals MVP

- Antivirus real-time dan pemindaian seluruh penyimpanan perangkat.
- Penghapusan malware otomatis dan karantina.
- Eksekusi file dalam sandbox.
- Pengunggahan isi file ke server mana pun.
- Akun pengguna, login, sinkronisasi cloud.
- Sistem pembayaran.
- Machine learning untuk deteksi malware.
- Analisis mendalam APK (izin, tracker, sertifikat) — masuk setelah MVP inti (lihat DEC-08).
- Aplikasi Android native dan integrasi desktop Ryoku pada fase ini.
- Desain visual final (Phase 03 Figma).

---

## 5. Target Audience

### 5.1 Primary Audience

| Persona | Karakteristik | Kebutuhan |
|---|---|---|
| General User | Pengetahuan teknis terbatas | Pemeriksaan sederhana |
| Android User | Sering mengunduh APK | Pemeriksaan sebelum instalasi |
| Student | Sering menerima dokumen | Pemeriksaan file tugas |
| Office Worker | Menerima lampiran email | Identifikasi file mencurigakan |
| Social Media User | Sering menerima file kiriman | Pemeriksaan cepat |

### 5.2 Secondary Audience

Developer, IT support, system administrator, pengguna Linux, peneliti keamanan, pengguna ekosistem Ryoku.

### 5.3 Pengujian Awal

Target 5–10 penguji internal/terpilih dengan tingkat pemahaman teknologi beragam. Bias internal dicatat pada laporan pengujian (REV-12).

---

## 6. Product Principles

### 6.1 Privacy First

- Isi file diproses secara lokal.
- Hash dikirim hanya setelah persetujuan eksplisit.
- Tidak memerlukan akun.
- Analytics nonaktif secara default.
- Pengguna dapat menghapus hasil pemeriksaan.

### 6.2 Transparency

Setiap hasil menunjukkan: metode pemeriksaan, sumber informasi, temuan, keterbatasan, waktu analisis, dan rekomendasi tindakan.

### 6.3 Honest Security Reporting

Kensa tidak menggunakan klaim `100% Safe`, `Guaranteed Safe`, `Virus Free`, atau `Completely Secure`. Kegagalan koneksi/API tidak boleh menghasilkan `No Detection`.

### 6.4 Local First

Mode pemeriksaan lokal adalah mode bawaan. Pemeriksaan reputasi online bersifat opsional.

### 6.5 Simplicity

Alur dasar maksimal tiga interaksi utama: **Pilih File → Mulai Pemeriksaan → Lihat Hasil**. Pemeriksaan online memerlukan persetujuan tambahan.

---

## 7. Product Development Lifecycle

```text
01 PRD → 02 MVP Website → Validasi MVP → 03 UI/UX Figma
→ 04 Front-End → 05 Development & Integration
→ 06 Internal Testing → 07 Production → 08 Maintenance
```

| Phase | Deliverable |
|---|---|
| 01 | PRD dan keputusan produk |
| 02 | Website MVP yang berfungsi (`v0.1.0-alpha`) |
| 03 | Figma, design system, prototype (`Design v1.0`) |
| 04 | Implementasi antarmuka (`v0.2.0-alpha`) |
| 05 | Integrasi fitur dan backend (`v0.5.0-beta`) |
| 06 | Laporan QA dan perbaikan (`v0.9.0-rc.1`) |
| 07 | Rilis produk (`v1.0.0`) |
| 08 | Pemeliharaan dan pengembangan lanjutan |

Validasi MVP dilakukan sebelum finalisasi desain Figma untuk memastikan fungsi utama layak dikembangkan.

> **Catatan pelaksanaan:** desain Figma awal dikerjakan lebih dulu sebagai acuan tampilan dan cakupan layar (SCR-01 s.d. SCR-18). Finalisasi desain (Design v1.0) tetap menunggu hasil validasi MVP, terutama temuan usability pada label status dan alur consent, agar perubahan perilaku tidak mengunci desain terlalu dini.

---

## 8. Product Scope

### 8.1 Priority Definitions

| Priority | Definisi |
|---|---|
| P0 | Wajib tersedia untuk MVP |
| P1 | Setelah fungsi inti stabil |
| P2 | Pengembangan lanjutan |
| P3 | Eksplorasi jangka panjang |

### 8.2 Feature Matrix

| Fitur | MVP Web | Web Lanjutan | Android |
|---|:---:|:---:|:---:|
| File Picker | ✓ | ✓ | ✓ |
| Drag & Drop | ✓ | ✓ | — |
| File Validation | ✓ | ✓ | ✓ |
| SHA-256 incremental | ✓ | ✓ | ✓ |
| File Identification | ✓ | ✓ | ✓ |
| Extension Mismatch | ✓ | ✓ | ✓ |
| Double Extension Detection | ✓ | ✓ | ✓ |
| ZIP Container Identification | ✓ | ✓ | ✓ |
| Basic APK Identification | ✓ | ✓ | ✓ |
| Local Analysis | ✓ | ✓ | ✓ |
| Reputation Lookup | Opsional | ✓ | ✓ |
| Simulation Mode | ✓ | Internal | Internal |
| Security Report | ✓ | ✓ | ✓ |
| Privacy Consent | ✓ | ✓ | ✓ |
| Cancel Analysis | ✓ | ✓ | ✓ |
| Session History | P1 | ✓ | ✓ |
| APK Inspector | — | ✓ | ✓ |
| Image Privacy Inspector | — | ✓ | ✓ |
| URL Scanner | — | ✓ | ✓ |
| QR Scanner | — | ✓ | ✓ |
| Archive Inspector | — | ✓ | ✓ |
| YARA-X Engine | — | Evaluasi | Evaluasi |
| PWA | — | Evaluasi | — |
| Share to Scan | — | — | ✓ |
| Quarantine | — | — | Evaluasi |

---

## 9. User Stories

| ID | User Story | Prioritas |
|---|---|---|
| US-01 | Saya ingin memilih file untuk diperiksa. | P0 |
| US-02 | Saya ingin mengetahui format asli file. | P0 |
| US-03 | Saya ingin mengetahui reputasi keamanan file. | P0 |
| US-04 | Saya ingin memahami alasan file dianggap mencurigakan. | P0 |
| US-05 | Saya ingin memeriksa file tanpa mengunggah isinya. | P0 |
| US-06 | Saya ingin melihat riwayat pemeriksaan sementara. | P1 |
| US-07 | Saya ingin memeriksa izin aplikasi APK. | P1 |
| US-08 | Saya ingin memeriksa tautan phishing. | P1 |
| US-09 | Saya ingin mengetahui informasi pribadi dalam gambar. | P1 |
| US-10 | Saya ingin memeriksa file melalui menu Bagikan Android. | P1 |
| US-11 | Saya ingin mengisolasi file mencurigakan. | P2 |
| US-12 | Saya ingin menjadwalkan pemeriksaan. | P2 |
| US-13 | Saya ingin membatalkan pemeriksaan. | P0 |
| US-14 | Saya ingin menyalin SHA-256. | P0 |
| US-15 | Saya ingin mengetahui keterbatasan hasil pemeriksaan. | P0 |
| US-16 | Saya ingin menghapus hasil pemeriksaan. | P0 |
| US-17 | Saya ingin mengetahui data yang dikirim ke server. | P0 |
| US-18 | Saya ingin memeriksa file lain setelah selesai. | P0 |

> Catatan REV-08/REV-31: ID US-07 pada PRD v1.0.0 adalah pemeriksaan izin APK; pada MVP v1.0.0 US-07 adalah Share to Scan. Versi ini menyelaraskannya (US-07 = izin APK, US-10 = Share to Scan) dan ID wajib konsisten di semua dokumen berikutnya.

---

## 10. Functional Requirements

### FR-001 — File Selection (P0)

Pengguna memilih satu file melalui file picker atau drag & drop. Sistem menampilkan nama, ukuran, dan tipe yang dideklarasikan browser.

**Acceptance criteria**

- [ ] Satu file dapat dipilih via picker dan drag & drop.
- [ ] Nama dan ukuran tampil sebelum analisis.
- [ ] File kosong (0 byte) ditolak dengan pesan spesifik.
- [ ] Batas **100 MB** (100.000.000 byte); file tepat pada batas diterima.
- [ ] Beberapa file sekaligus menghasilkan pesan validasi.
- [ ] File tidak diunggah otomatis.

### FR-002 — File Identification (P0)

Sistem mengenali file berdasarkan magic bytes, struktur format, ekstensi, dan MIME type sebagai sinyal lemah (umumnya diturunkan dari ekstensi, bukan bukti format asli).

**Acceptance criteria**

- [ ] Format didukung terdeteksi (Bagian 11).
- [ ] Ketidaksesuaian ekstensi terdeteksi dan ditandai.
- [ ] Ekstensi ganda menyesatkan, misalnya `undangan.pdf.apk`, ditandai khusus.
- [ ] Normalisasi ekstensi: `jpg`=`jpeg`, huruf besar-kecil diabaikan, file tanpa ekstensi dinilai dari isi.
- [ ] Format tak dikenal → `Unknown`, bukan error dan bukan label malware.
- [ ] File tidak pernah dieksekusi.

### FR-003 — Incremental File Hashing (P0) — REV-01

SHA-256 dihitung **bertahap per potongan** di Web Worker menggunakan library hash incremental (WASM/JavaScript murni). Web Crypto `subtle.digest()` hanya cadangan untuk file kecil bila library gagal dimuat, karena API tersebut tidak mendukung streaming input (referensi MDN).

| Parameter | Spesifikasi awal |
|---|---|
| Algoritma | SHA-256 |
| Metode | Incremental, per chunk |
| Lokasi | Web Worker |
| Ukuran chunk awal | 1–4 MB (usulan awal 2 MiB, divalidasi saat pengujian) |
| Sumber chunk | `file.stream()` atau `file.slice()` berurutan |
| Output | 64 karakter heksadesimal |
| Progress | 0–100% berdasarkan byte terproses |
| Pembatalan | Worker dihentikan, state dibersihkan |

Kandidat library yang dievaluasi (termasuk lisensinya): [hash-wasm](https://github.com/Daninet/hash-wasm), [@noble/hashes](https://github.com/paulmillr/noble-hashes). Syarat: mendukung update bertahap, tidak mengirim data ke jaringan, ukuran bundle wajar.

**Acceptance criteria**

- [ ] Hash identik dengan referensi independen (perkakas desktop).
- [ ] File sama menghasilkan hash selalu sama.
- [ ] UI tetap responsif; progres tampil.
- [ ] Pembatalan di tengah hashing menghentikan proses.
- [ ] Hash dapat disalin.
- [ ] Isi file tetap di perangkat.

### FR-004 — File Reputation (P0)

Sistem memeriksa reputasi berdasarkan SHA-256 melalui provider eksternal. Hanya hash yang dikirim, hanya setelah persetujuan.

Informasi yang dinormalisasi backend: statistik per vendor (malicious, suspicious, undetected, harmless, unsupported, timeout, confirmed-timeout, failure), kategori ancaman jika tersedia, waktu analisis terakhir, dan sumber laporan.

**Acceptance criteria**

- [ ] Pengguna menyetujui sebelum hash dikirim; nama provider disebut pada dialog consent.
- [ ] API key hanya di server.
- [ ] Hash tidak ditemukan → reputasi `Unknown`, bukan aman.
- [ ] Rate limit (429) ditampilkan sebagai pesan dengan petunjuk coba lagi bila tersedia.
- [ ] Kegagalan API → laporan parsial; hasil lokal tetap tersedia.
- [ ] Tanpa persetujuan, tidak ada pengiriman hash.
- [ ] Tidak ada perpindahan diam-diam dari Live ke Simulation.

### FR-005 — Security Report (P0)

```text
Security Report
├── Risk Summary
├── Analysis Coverage
├── File Information
├── Local Findings
├── Reputation Analysis
├── Detection Details
├── Recommendations
└── Analysis Limitations
```

**Acceptance criteria**

- [ ] Setiap temuan menampilkan sumber dan bukti.
- [ ] Status disertai alasan dan rekomendasi (sebagai kode, diterjemahkan client — REV-07).
- [ ] Cakupan pemeriksaan (`local_only`/`local_and_reputation`/`partial`) ditampilkan.
- [ ] Data lama disertai tanggal analisis.
- [ ] Data simulasi berlabel `SIMULATION` di ringkasan, detail, dan riwayat.
- [ ] Tidak ada klaim jaminan keamanan mutlak.
- [ ] Pengguna dapat memeriksa file lain.

### FR-006 — Privacy Consent (P0) — REV-04

Dialog consent menyebut: nama provider tujuan hash, data yang dikirim hanya SHA-256, isi file tetap di perangkat, penyedia dapat mengenali file yang sudah tercatat, dan akibat menolak (laporan terbatas pada analisis lokal).

Tindakan: `Lanjutkan pemeriksaan online` / `Gunakan hasil lokal saja` / `Batalkan`. Persetujuan berlaku untuk pemeriksaan yang sedang berjalan.

### FR-007 — Analysis Cancellation (P0)

Pengguna dapat membatalkan saat membaca file, hashing, pemeriksaan struktur, dan menunggu reputasi. Pembatalan menghentikan Worker lokal dan mengabaikan respons yang terlambat. Permintaan yang sudah diterima provider tidak dapat ditarik kembali.

### FR-008 — Session History (P1) — REV-15

Data sesi yang boleh disimpan: nama file, ukuran, SHA-256, status, sumber, waktu. **Tanpa isi file.** Riwayat bersifat sementara di memori halaman; perilaku hilang-tidak-hilang saat refresh wajib dinyatakan di UI sesuai hasil pengujian browser. Tersedia tombol hapus riwayat sesi dan hapus hasil saat ini. IndexedDB adalah tahap lanjut dengan kebijakan retensi tersendiri.

### FR-009 — Clear Results (P0)

Pengguna dapat menghapus laporan saat ini dan kembali ke awal. Sistem menghentikan proses aktif, melepaskan referensi file, dan membersihkan data antarmuka.

---

## 11. File Identification System

### 11.1 Supported File Types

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

Semua file ≤ 100 MB dapat di-hash. Kedalaman analisis isi per format bergantung pada parser.

Identifikasi subtipe kontainer pada MVP hanya menentukan jenis format dari entri penanda. Analisis isi dokumen Office, JAR, dan EPUB berada di luar MVP.

### 11.2 Identification Status (REV-27)

| Status | Arti |
|---|---|
| Identified | Format berhasil dikenali |
| Probable | Struktur mengarah pada format tertentu |
| Ambiguous | Beberapa kemungkinan format |
| Corrupted | Struktur yang diperiksa tidak valid |
| Unsupported | Format belum didukung parser |
| Unknown | Format belum dapat ditentukan |

Status identifikasi format disimpan terpisah dari tingkat risiko.

### 11.3 ZIP Container Analysis (REV-02)

APK, ZIP, DOCX, XLSX, PPTX, JAR, EPUB semuanya diawali `PK\x03\x04`; magic bytes saja hanya mengenali kontainer ZIP. Sistem membaca daftar entri (central directory) **tanpa mengekstrak isi**, lalu menentukan subtipe dari entri penanda:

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
| ZIP, subtipe tidak dikenal | ZIP Archive; **tidak** memicu peringatan mismatch |
| Bukan ZIP | Lanjutkan deteksi format lain |
| APK tanpa `classes.dex` | Tidak otomatis rusak (mis. configuration APK) — hasil `Probable APK` bila indikator lain cukup |

Batas keamanan membaca arsip: jumlah entri maksimum dan ukuran central directory maksimum (usulan awal REV-28: 10.000 entri, 8 MiB); arsip rusak/terenkripsi → `Unknown`, bukan crash. Isi arsip tidak diekstrak dan tidak dieksekusi pada MVP.

### 11.4 Extension Normalization

| Nama file | Perlakuan |
|---|---|
| `gambar.JPG` | Normalisasi menjadi JPG |
| `gambar.jpeg` | Setara dengan JPG |
| `dokumen.pdf.exe` | Penanda ekstensi ganda |
| `file` (tanpa ekstensi) | Dinilai dari format terdeteksi |
| `gambar.png` berisi JPG | Informational |
| `undangan.jpg` berisi APK | Suspicious (lihat matriks) |
| `laporan.final.pdf` | Tidak otomatis dianggap berbahaya |

---

## 12. Security Assessment System

### 12.1 Assessment Components (REV-03/REV-24)

Penilaian terdiri atas empat komponen terpisah:

| Komponen | Fungsi |
|---|---|
| Risk Level | Tingkat risiko berdasarkan temuan |
| Analysis Coverage | Cakupan pemeriksaan (`local_only`, `local_and_reputation`, `partial`) |
| Evidence | Bukti yang mendukung hasil |
| Data Freshness | Usia informasi reputasi |

Analisis lokal dan reputasi disimpan sebagai bagian laporan yang terpisah. Dua file dengan isi identik (SHA-256 sama) dapat memiliki hasil analisis ekstensi berbeda; reputasi melekat pada hash, analisis nama/ekstensi dijalankan ulang per file.

### 12.2 Risk Classification

| Status | Label Indonesia | Definisi |
|---|---|---|
| 🟢 No Detection | Tidak ada deteksi | Pemeriksaan reputasi memadai & terkini tidak menemukan indikasi ancaman, tanpa temuan lokal |
| 🔵 Informational | Informasi tambahan | Temuan format/metadata/privasi tanpa indikasi ancaman |
| 🟡 Suspicious | Mencurigakan | Terdapat indikasi risiko |
| 🔴 High Risk | Risiko tinggi | Bukti kuat yang mendukung peringatan |
| ⚪ Unknown | Belum diketahui | Informasi belum memadai |

Label Bahasa Indonesia di atas adalah usulan baku untuk divalidasi pada usability testing (REV-14).

### 12.3 Initial Risk Matrix (REV-03)

> Matriks ini adalah **aturan awal untuk diuji**, bukan klaim akurasi deteksi malware. Setiap baris wajib memiliki minimal satu test case.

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

Aturan prioritas: **High Risk > Suspicious > Informational/Unknown**.
**Definisi pendukung ambang No Detection (DEC-14, disepakati untuk pengujian awal):** vendor yang memberi hasil adalah jumlah malicious, suspicious, undetected, dan harmless. Kategori unsupported, timeout, confirmed-timeout, dan failure tidak dihitung sebagai hasil. Ambang 30 vendor dan 30 hari wajib ditinjau ulang setelah data provider nyata tersedia. DEC-14 telah disahkan untuk pengujian awal. Live Mode tetap tidak diaktifkan untuk pengguna sampai provider memenuhi lisensi yang berlaku (DEC-10).

### 12.3.1 Kepemilikan Penilaian

- Backend hanya mengembalikan fakta reputasi: statistik vendor, deteksi per vendor, kategori ancaman, waktu analisis terakhir, dan nama provider.
- Client menghitung penilaian akhir (Risk Level, Analysis Coverage, rekomendasi akhir) dengan menggabungkan temuan lokal dan fakta reputasi mengikuti matriks risiko.
- Rekomendasi dari backend, bila ada, bersifat saran berbasis reputasi saja (`reputationRecommendations`) dan wajib digabung serta dideduplikasi oleh client dengan rekomendasi berbasis temuan lokal. Rekomendasi temuan lokal yang lebih ketat tidak boleh dilemahkan oleh saran backend.
`undetected` berarti vendor tidak menemukan deteksi pada analisis terakhirnya, bukan pernyataan file aman. Laporan lama ditampilkan dengan tanggalnya dan tidak menaikkan keyakinan melebihi Unknown bila tidak ada data pendukung.

### 12.4 Prinsip Penilaian

- Satu deteksi dapat merupakan kesalahan deteksi.
- File belum dikenal → `Unknown`.
- Kegagalan koneksi/API tidak menghasilkan status aman.
- Hasil lama wajib disertai tanggal analisis.
- Pemeriksaan lokal wajib menjelaskan keterbatasannya.
- Skor persentase keamanan tidak digunakan pada MVP sampai metode penilaian tervalidasi.

### 12.5 Contoh Laporan

Data berikut simulasi:

```text
File Security Report
File          : application.apk
Size          : 48.2 MB
File Type     : Android Package
SHA-256       : 9f2a…c41b (dapat disalin)

REPUTATION            (sumber: SIMULATION)
Malicious       : 12
Suspicious      : 3
Undetected      : 48
Unsupported     : 2

LOCAL ANALYSIS
File Format     : Valid
Extension       : Match
Coverage        : local_and_reputation

ASSESSMENT      : High Risk
RECOMMENDATION  : avoid_install, verify_source (diterjemahkan client)
```

---

## 13. Analysis Modes (REV-26)

| Mode | Fungsi | Pengiriman hash | Label |
|---|---|---|---|
| Local | Analisis lokal bawaan (FR-001–FR-003, FR-005) | Tidak ada | — |
| Simulation | Pengujian internal berbasis fixture | Tidak ke provider nyata | `SIMULATION` di mana-mana |
| Live | Reputasi nyata via provider berlisensi | Ya, setelah consent | Nama provider |

Ketentuan:

- Simulation bersifat deterministik berbasis fixture (REV-05): hash fixture untuk tiap status (No Detection, Suspicious, High Risk, Unknown, termasuk EICAR); hash di luar fixture → Unknown. Tidak ada statistik karangan.
- Lookup Simulation pada antarmuka pengguna dijalankan lokal di client dari tabel fixture. Pada mode ini tidak ada permintaan jaringan yang memuat SHA-256, sehingga dialog consent online tidak ditampilkan dan label SIMULATION menjadi penanda utama bahwa hasil bukan reputasi nyata.
- Provider Simulation pada backend, bila dibuat, hanya untuk pengujian kontrak API dengan hash sintetis dan tidak menjadi jalur antarmuka pengguna.

- Kegagalan Live tidak boleh diam-diam beralih ke Simulation.
- Hasil simulasi tidak dicampur dengan hasil nyata.
- Production menonaktifkan Simulation secara default (SEC-16).

---

## 14. User Flow & State Management

```text
Buka Kensa → Pilih File → Validasi
  ├── Invalid → Error Message
  ▼
Analisis Lokal (identifikasi, hash incremental, extension check)
  ▼
Laporan Lokal tampil (cakupan local_only)
  ▼
Pengguna memilih Periksa Reputasi Online?
  ├── Tidak → Selesai dengan laporan local_only
  └── Ya → Dialog Privacy Consent
        ├── Tolak → Selesai dengan laporan local_only
        └── Setuju → Lookup Reputasi
        ├── Found → Laporan gabungan
        ├── Unknown → Laporan terbatas
        └── API Error → Laporan partial
              ▼
        Rekomendasi → Scan Another File
```

### Analysis State Machine (REV-25)

| State | Deskripsi |
|---|---|
| Idle | Menunggu file |
| Selected | File dipilih |
| Validating | Memvalidasi file |
| Analyzing | Analisis lokal berjalan |
| Local Ready | Hasil lokal tersedia |
| Awaiting Consent | Menunggu persetujuan |
| Checking Reputation | Lookup berjalan |
| Completed | Selesai penuh |
| Partial | Sebagian tersedia |
| Failed | Gagal total |
| Cancelled | Dibatalkan pengguna |

Setiap pemeriksaan memiliki identitas proses unik; respons terlambat atau pemilihan file baru tidak boleh mencampur hasil pemeriksaan sebelumnya. Laporan `local_only` tanpa temuan lokal berstatus Unknown (REV-04), bukan No Detection; dengan mismatch executable tetap Suspicious sesuai matriks.

---

## 15. Information Architecture

```text
Kensa
├── Scanner (Home)
│   ├── Select File / Drag & Drop
│   ├── File Information
│   └── Cancel Analysis
├── Security Report
│   ├── Overview (ringkasan risiko + cakupan)
│   ├── Detection Details (per vendor)
│   ├── File Details
│   ├── Local Findings
│   ├── Recommendations
│   └── Limitations
├── History [P1] — sesi browser
├── Tools [Future] — APK/Image/URL/QR Inspector
└── Settings [P1] — Privacy, Language, About
```

---

## 16. UI/UX Requirements

Desain visual final oleh pemilik produk di Figma (Phase 03). PRD menetapkan kebutuhan perilaku, informasi, dan kondisi; warna/font/bentuk komponen adalah ranah desain.

### 16.1 Screen Requirements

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

### 16.2 Responsive

| Perangkat | Rentang acuan |
|---|---|
| Small Mobile | 320–375 px |
| Mobile | 376–480 px |
| Tablet | 768–1024 px |
| Desktop | 1280–1440 px |
| Large Desktop | ≥ 1920 px |

### 16.3 Accessibility (REV-14)

Target WCAG 2.2 AA dengan kriteria penerimaan per layar P0: urutan fokus, label kontrol, pengumuman progres/hasil untuk screen reader, kontras, `prefers-reduced-motion`, dan warna tidak pernah menjadi satu-satunya pembeda status. Navigasi keyboard dan dukungan screen reader wajib.

### 16.4 Component Requirements

Dropzone, kartu informasi file, indikator progres, status risiko, ringkasan deteksi, daftar temuan, penampil hash + tombol salin, dialog consent, pesan error, empty state, indikator offline, badge SIMULATION, panel rekomendasi.

---

## 17. Technical Architecture

### 17.1 Technology Stack

**Front-End**

| Teknologi | Fungsi |
|---|---|
| SvelteKit + TypeScript + Vite | Framework, bahasa, build |
| Tailwind CSS | Styling sementara (diganti Figma tokens pada Phase 04) |
| Web Workers | Hashing/analisis latar belakang |
| Hash incremental (hash-wasm / @noble/hashes) | SHA-256 bertahap (REV-01) |
| file-type | Identifikasi magic bytes |
| Uji parser ZIP | Subtipe kontainer (REV-02) |
| Lucide | Ikon |

**Backend (SvelteKit Server untuk MVP; FastAPI adalah opsi tahap lanjut — REV-08)**

| Teknologi | Fungsi |
|---|---|
| SvelteKit Server Endpoints | API internal |
| Fetch + validasi skema (mis. Zod) | Komunikasi provider & normalisasi |
| Environment variables | API key server-only |
| In-memory limiter | Rate limiting MVP satu proses |

**Testing:** Vitest (unit), Playwright (E2E), axe-core (aksesibilitas), ESLint/Prettier.

Pemilihan library final dilakukan setelah pengujian kompatibilitas, performa, keamanan, dan lisensi.

### 17.2 System Architecture

```text
┌──────────────────────────────────────────┐
│ Web Client (SvelteKit + TypeScript)      │
│ File picker, drag & drop                 │
│ Web Worker: SHA-256 incremental          │
│ Magic bytes + struktur kontainer         │
│ Isi file tidak pernah meninggalkan perangkat│
└──────────────────┬───────────────────────┘
                   │ hanya SHA-256, setelah consent
                   ▼
┌──────────────────────────────────────────┐
│ Backend API (SvelteKit Server)           │
│ Validasi, rate limiting, circuit breaker │
│ Provider adapter, normalisasi laporan    │
└──────────────────┬───────────────────────┘
                   ▼
┌──────────────────────────────────────────┐
│ Reputation Providers                     │
│ • Local (mode bawaan, tanpa pengiriman hash) │
│ • Simulation lokal di client (fixture, berlabel) │
│ • VirusTotal (opsional, sesuai lisensi)       │
└──────────────────────────────────────────┘
```

### 17.3 Proposed Project Structure

```text
kensa/
├── PRD.md / PRD.pdf
├── MVP.md / MVP.pdf
├── archive/                 # PRD & MVP v1.0.0 dan v1.1.0
├── docs/                    # technical/, testing/, design/, revisions/ (bertahap)
└── web/
    ├── src/
    │   ├── lib/
    │   │   ├── components/  scanner/  assessment/  providers/
    │   │   ├── workers/     types/    schemas/     utils/
    │   │   └── server/
    │   └── routes/
    │       ├── +page.svelte
    │       └── api/v1/ (health, reputation, providers/status, version)
    ├── tests/ (fixtures, unit, e2e)
    ├── .env.example
    └── README.md
```

### 17.4 Security Engine Roadmap

| Teknologi | Kegunaan | Tahap |
|---|---|---|
| Hash incremental | SHA-256 lokal | MVP |
| file-type + parser ZIP terbatas | Identifikasi format | MVP |
| VirusTotal API | Reputasi | MVP opsional, sesuai lisensi |
| YARA-X | Deteksi berbasis aturan | V1.1 (evaluasi) |
| ClamAV | Antivirus engine | V1.2 |
| Androguard / MobSF | Analisis APK mendalam | V1.2–V2.0 |
| Rust + UniFFI | Mesin bersama Android/desktop | Bersyarat hasil MVP (REV-22) |

---

## 18. API Requirements (REV-07)

### 18.1 Endpoints (daftar tunggal untuk PRD & MVP)

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/v1/health` | Status layanan |
| GET | `/api/v1/version` | Versi aplikasi |
| GET | `/api/v1/providers/status` | Status ketersediaan provider |
| POST | `/api/v1/reputation` | Pemeriksaan reputasi hash |

Backend MVP tidak memiliki endpoint upload file. Kontrak ditulis sebagai skema TypeScript bersama atau OpenAPI sederhana sebelum backend ditulis.

### 18.2 Request & Response Schema

Request:

```json
{ "sha256": "64-karakter-heksadesimal" }
```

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

Rekomendasi dikirim sebagai **kode** (`verify_source`, `avoid_install`, dst.) dan diterjemahkan client sesuai bahasa UI — menyelesaikan contoh rekomendasi berbahasa Inggris pada UI Indonesia P0. Daftar deteksi per vendor wajib tersedia bila provider menyediakannya, untuk merender SCR-10.

### 18.3 Error Mapping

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

### 18.4 Ketentuan VirusTotal

Berdasarkan [dokumentasi resmi](https://docs.virustotal.com/reference/public-vs-premium-api):

| Ketentuan | Public API |
|---|---|
| Request per menit | 4 |
| Request per hari | 500 |
| Produk komersial | Tidak diizinkan |
| Alur bisnis tanpa kontribusi file baru | Tidak diizinkan |

Keputusan MVP: mode bawaan adalah Local. Simulation adalah mode pengujian internal yang dipilih secara eksplisit dan selalu berlabel. Live hanya untuk pengujian internal nonkomersial yang memenuhi ketentuan, atau lisensi yang sesuai sebelum production. Jalur provider production adalah keputusan terbuka (DEC-10).

---

## 19. Data Management

| Data | Kebijakan |
|---|---|
| Isi file | Tidak dikirim, tidak disimpan server |
| Nama file | Hanya memori sesi browser |
| SHA-256 | Diproses sementara; dikirim hanya setelah consent |
| Riwayat | Sesi browser saja (P1), tanpa isi file |
| Akun pengguna | Belum diperlukan |
| Analytics | Dinonaktifkan secara default |
| API key | Server environment |

### Cache Policy (REV-10)

Keputusan eksplisit untuk MVP: **cache server dinonaktifkan secara default**. Respons laporan memakai `no-store` sejauh didukung platform; hasil lokal dihitung ulang per file agar analisis ekstensi tidak tercampur. Apabila cache reputasi diaktifkan nanti, kunci berupa hash, isi berupa hasil reputasi, masa simpan maksimum ditetapkan, dan dibedakan dari log (penyesuaian SEC-06).

---

## 20. Privacy & Security

| ID | Requirement |
|---|---|
| SEC-01 | Isi file tetap di perangkat selama analisis lokal |
| SEC-02 | Pengiriman hash memerlukan persetujuan eksplisit |
| SEC-03 | API key hanya di server (environment variable), tidak dalam client bundle |
| SEC-04 | Komunikasi online memakai HTTPS (pengecualian localhost untuk pengembangan) |
| SEC-05 | File tidak pernah dieksekusi |
| SEC-06 | Log standar tidak mencatat nama file, isi file, atau hash. Cache reputasi (bila ada) diatur terpisah per Bagian 19 |
| SEC-07 | Backend memvalidasi seluruh input (hash = 64 karakter heksadesimal) |
| SEC-08 | Rate limiting per IP **dan** batas global + circuit breaker provider |
| SEC-09 | Pengguna dapat menghapus laporan dan riwayat sesi |
| SEC-10 | Sistem menyampaikan keterbatasan hasil pemeriksaan |
| SEC-11 | Batas memori/waktu pemrosesan file diterapkan |
| SEC-12 | Hasil API eksternal divalidasi sebelum ditampilkan |
| SEC-13 | Content Security Policy diterapkan; aset utama lokal sebisa mungkin |
| SEC-14 | Nama/metadata file dirender sebagai teks, tidak sebagai HTML aktif |
| SEC-15 | Dependensi diaudit berkala (npm audit, lisensi, SBOM — REV-33) |
| SEC-16 | Mode Simulation dinonaktifkan pada production secara default |
| SEC-17 | Koneksi eksternal dibatasi ke domain yang diperlukan |
| SEC-18 | Respons terlambat tidak boleh mengubah laporan pemeriksaan lain |

Catatan: hash file yang sudah tercatat dapat dikenali provider; karena itu consent wajib dan dijelaskan containment-nya pada dialog (FR-006).

---

## 21. Threat Model (REV-23)

### Protected Assets

Privasi file pengguna; API key dan kuota provider; integritas hasil; ketersediaan layanan; integritas antarmuka.

| Ancaman | Perlindungan |
|---|---|
| File raksasa / arsip ekstrem | Batas 100 MB, batas entri & central directory |
| Struktur file rusak | Parser defensif, timeout, hasil Unknown |
| Nama file berisi markup | Render sebagai teks (SEC-14) |
| Respons API tidak valid | Validasi skema (SEC-12) |
| Penyalahgunaan endpoint | Rate limit IP + global, circuit breaker |
| Parser menggantung | Timeout analisis lokal, penghentian Worker |
| Kebocoran kredensial | Server-only env, audit bundle CI |

### Resource Limits (usulan awal, divalidasi pada perangkat acuan)

| Parameter | Batas |
|---|---:|
| Ukuran file | 100 MB |
| Chunk hashing | 2 MiB |
| Pemeriksaan bersamaan | 1 file |
| Timeout analisis lokal | 30 detik |
| Timeout API | 20 detik |
| Entri ZIP maksimum | 10.000 |
| Central directory maksimum | 8 MiB |

---

## 22. Non-Functional Requirements

### 22.1 Performance (target awal, divalidasi pada perangkat acuan)

| ID | Requirement | Target |
|---|---|---:|
| NFR-01 | Initial page load | ≤ 3 detik |
| NFR-02 | Analisis lokal file 10 MB | ≤ 3 detik |
| NFR-03 | Analisis lokal file 100 MB | ≤ 15 detik |
| NFR-04 | Respons reputasi online | ≤ 10 detik (kondisi normal) |
| NFR-05 | API timeout | 20 detik |
| NFR-06 | Batas ukuran file MVP | 100 MB |

#### 22.1.1 Perangkat Acuan dan Kondisi Pengukuran (DEC-15, Disepakati)

| Kelas | Perangkat acuan usulan | Browser acuan |
|---|---|---|
| Desktop | Laptop pengembangan pemilik produk | Chromium dan Firefox versi stabil terakhir |
| Mobile | Ponsel Android kelas menengah bawah milik penguji | Chrome Android versi stabil terakhir |

- Target initial page load diukur pada koneksi dan kondisi cache yang dicatat pada laporan pengujian, bukan angka tanpa konteks.
- Target analisis lokal 10 MB dan 100 MB diukur terpisah pada perangkat desktop dan mobile acuan. Bila target mobile tidak tercapai, batas dan pesan ke pengguna ditinjau, bukan targetnya diam-diam dilonggarkan.
- Deployment MVP adalah localhost atau satu instance server untuk penguji internal. Rate limit in-memory hanya sah pada bentuk deployment ini. Hosting publik multi-instance memerlukan penyimpanan bersama untuk rate limit dan keputusan tersendiri sebelum production.

### 22.2 Compatibility

Chrome, Firefox, Edge, Chrome Android, browser berbasis Chromium (P0). Safari setelah pengujian Web Worker/Web Crypto (P1).

### 22.3 Offline (REV-09 — keputusan diperlukan)

Usulan rekomendasi: persempit klaim menjadi *analisis lokal tetap berjalan bila koneksi terputus setelah halaman dan aset termuat*. Membuka ulang situs saat offline memerlukan PWA/service worker sebagai pekerjaan lanjutan. Pilihan dicatat pada DEC-09.

### 22.4 Accessibility & Localization

WCAG 2.2 AA per REV-14. Bahasa Indonesia P0, English P1.

---

## 23. Error Handling (REV-30)

| Kondisi | Perilaku |
|---|---|
| File kosong / > 100 MB | Pesan validasi spesifik, proses berhenti |
| Worker gagal | Pesan kegagalan + opsi mencoba kembali |
| File tidak dapat dibaca | Minta pengguna memilih ulang |
| Internet terputus | Hasil lokal dipertahankan, status parsial |
| API timeout / provider down | Laporan parsial, tidak beralih ke simulasi |
| Clipboard gagal | Opsi salin manual |
| Browser tidak mendukung fitur | Penjelasan kompatibilitas |
| Resmi lintas pemeriksaan | Identitas proses unik mencegah pencampuran |
| Koneksi kembali | Tawarkan pemeriksaan ulang **dengan persetujuan baru** |

---

## 24. Testing Strategy

### 24.1 Functional Test Cases (47)

| ID | Skenario | Expected Result |
|---|---|---|
| TC-001 | JPG normal | Format dikenali, hash terhitung |
| TC-002 | APK valid | Struktur APK dikenali |
| TC-003 | `.jpg` berisi APK | Extension Mismatch |
| TC-004 | File kosong | Pesan validasi |
| TC-005 | File > 100 MB | Pesan batas ukuran |
| TC-006 | File sama dipilih dua kali | Hash konsisten |
| TC-007 | Hash tidak ditemukan | Unknown / laporan terbatas |
| TC-008 | Rate limit API | Pesan ramah, tanpa crash |
| TC-009 | Internet terputus setelah aset termuat | Analisis lokal selesai |
| TC-010 | Consent ditolak | Tidak ada pengiriman hash (perilaku UI)|
| TC-011 | Pembatalan di tengah proses | Proses berhenti |
| TC-012 | API gagal/timeout | Laporan parsial |
| TC-013 | Format tidak dikenal | Unknown |
| TC-014 | Simulasi risiko tinggi | Label SIMULATION + peringatan |
| TC-015 | DOCX/XLSX valid | Tidak ditandai mismatch |
| TC-016 | APK vs ZIP biasa | Terbedakan via entri penanda |
| TC-017 | Ekstensi ganda `undangan.pdf.apk` | Penanda khusus |
| TC-018 | Consent ditolak | local_only sesuai matriks, tanpa request jaringan berisi hash (verifikasi jaringan)|
| TC-019 | File sama diperiksa 3× (mock) | Laporan identik |
| TC-020 | Hashing 100 MB perangkat acuan | Berhasil dalam target NFR-03 pada perangkat acuan; kegagalan ditangani tanpa crash dan tidak dihitung lulus fungsional |
| TC-021 | Batal saat hashing & lookup | Proses berhenti, state bersih |
| TC-022 | ZIP rusak / entri sangat banyak | Unknown tanpa UI membeku |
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
| TC-039 | Hapus riwayat sesi | Data sesi terhapus (berlaku saat P1 tersedia) |
| TC-040 | Inspeksi jaringan mode lokal | Tidak ada isi file/hash terkirim |
| TC-041 | Hash di luar fixture pada mode Simulation | Unknown, label SIMULATION tampil, tidak ada statistik karangan |
| TC-042 | Mode Simulation diperiksa jaringannya | Tidak ada permintaan jaringan yang memuat SHA-256 |
| TC-043 | Salin SHA-256 dan clipboard gagal | Hash tersalin, atau opsi salin manual tampil |
| TC-044 | Hapus hasil saat proses berjalan | Proses berhenti, laporan bersih, kembali ke scanner |
| TC-045 | Hasil Informational, misalnya PNG berisi JPG | Status Informasi tambahan, bukan Mencurigakan |
| TC-046 | Temuan lokal Suspicious tetapi reputasi bersih | Status akhir tetap Mencurigakan, rekomendasi lokal tidak dilemahkan |
| TC-047 | Laporan reputasi di bawah ambang DEC-14 | Unknown dengan penjelasan cakupan atau usia data |

### 24.2 Test Corpus (REV-12)

| Kategori | Jumlah usulan |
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

Setiap file uji: ID, format referensi, ukuran, hasil diharapkan, sumber (hanya sampel aman; EICAR untuk skenario deteksi — [eicar.org](https://www.eicar.org/)).

Rumus metrik tercatat di Bagian 25; perangkat & browser acuan ditetapkan sebelum pengukuran.

### 24.3 Security & Usability Testing

- Verifikasi API key tidak ada di bundle; inspeksi jaringan tidak ada upload isi file.
- Validasi input backend; uji file rusak; uji batas memori 100 MB; `npm audit`.
- Usability: 5–10 peserta (Catat bias internal). Evaluasi: kemudahan memilih file, pemahaman hasil & beda `Unknown` vs `No Detection`, kesadaran data yang dikirim, kejelasan rekomendasi.

### 24.4 Requirements Traceability Matrix (REV-31)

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

ID yang sama wajib bermakna sama di PRD, MVP, Figma, dan test case (perbaiki US-07, SEC-09, SEC-10 pada v1.0.0 per REV-08).

---

## 25. Success Metrics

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
| Critical bug sebelum rilis | 0 |

### Definisi metrik (REV-12)

```text
Akurasi identifikasi = file teridentifikasi benar / file valid yang didukung × 100%
Task completion     = peserta menyelesaikan tugas / seluruh peserta × 100%
Pemahaman laporan   = peserta menjawab arti status, cakupan, data terkirim,
                       dan rekomendasi dengan benar / seluruh peserta × 100%
```

False positive (file normal dianggap berbahaya) dan false negative (ancaman tidak teridentifikasi) dilaporkan per kategori format. Akurasi deteksi malware memerlukan evaluasi dataset terpisah dan tidak diklaim pada MVP.

---

## 26. Development Roadmap

### Phase 01 — PRD (Versi 1.1.1)

- [x] Product overview, problem, audience, user stories.
- [x] Feature & non-functional requirements.
- [x] MVP scope, technical & testing requirements.
- [x] Review 34 usulan revisi (22 + 12).
- [x] Persetujuan Product Owner atas seluruh rekomendasi MVP website (DEC-08 Pilihan B, DEC-09 Pilihan A, DEC-14, DEC-15) — 24 Desember 2026.
- [x] Penyelarasan MVP ke v1.1.0.

### Phase 02 — MVP Website (`v0.1.0-alpha`)

Inisialisasi proyek; file picker & drag & drop; validasi; **hash incremental**; identifikasi magic bytes **dan subtipe kontainer ZIP**; extension check; consent; Simulation deterministik; provider interface (Live opsional sesuai lisensi); security report; error handling; pengujian TC-001 s.d. TC-047.

**Exit criteria:** alur pilih file → laporan lokal (+ reputasi opsional) berjalan, sumber hasil jelas, tanpa upload isi file.

### Phase 03 — UI/UX & Figma (`Design v1.0`) — oleh pemilik produk

Branding, user flow final, wireframe, color, typography, component library, iconography, responsive, interaction states, prototype interaktif, handoff.

**Exit criteria:** seluruh layar P0 beserta loading/kosong/offline/error tersedia.

### Phase 04 — Front-End Implementation (`v0.2.0-alpha`)

Implementasi Figma, design tokens, komponen, responsive, motion, accessibility, integrasi data simulasi lalu mesin MVP, visual regression. Logika scanner MVP dipertahankan bila lulus pengujian; UI sementara dapat diganti.

### Phase 05 — Development & Integration (`v0.5.0-beta`)

Integrasi mesin analisis, backend, provider (keputusan REV-11 selesai), cache/rate-limit final, security assessment, privacy consent, optimasi performa, dokumentasi API.

### Phase 06 — Internal Testing (`v0.9.0-rc.1`)

Functional, security, performance, browser & mobile, privacy audit, UAT, bug fixing, release-candidate review.

### Phase 07 — Production (`v1.0.0`)

Hosting produksi, domain & HTTPS, CI/CD, monitoring agregat tanpa data sensitif (REV-21), privacy policy, terms, verifikasi lisensi, dependency audit, rollback, rilis publik.

---

## 27. Release Criteria

### MVP Exit Criteria

- [ ] Acceptance criteria persyaratan P0 (FR-001 s.d. FR-007 dan FR-009) terpenuhi. FR-008 (P1) bukan syarat exit MVP kecuali dinyatakan lain oleh pemilik produk.
- [ ] Test case yang berlaku untuk MVP (TC-001 s.d. TC-038, TC-040, dan TC-041 s.d. TC-047; TC-039 bila FR-008 tersedia) lulus.
- [ ] Corpus uji dan rumus metrik tercatat; hasil dapat diulang.
- [ ] Tidak ada isi file terkirim; tidak ada hash terkirim tanpa consent.
- [ ] Tidak ada API key di client bundle.
- [ ] Analisis lokal berfungsi setelah aset termuat tanpa internet.
- [ ] Seluruh hasil simulasi berlabel; tidak ada jalur UI tanpa label.
- [ ] Website berjalan di `localhost` untuk penguji internal.
- [ ] Daftar kekurangan untuk Phase 03 (Figma) tercatat.

### Production Exit Criteria

- [ ] Tidak ada isu keamanan kritis terbuka.
- [ ] Lisensi provider sah untuk penggunaan produk.
- [ ] Privacy policy & terms selaras dengan perilaku UI dan cache (REV-20).
- [ ] Monitoring hanya metrik agregat yang diizinkan (tanpa nama file/hash).
- [ ] Prosedur rollback dan penonaktifan provider cepat tersedia.
- [ ] Persetujuan pemilik produk.

---

## 28. Risks & Mitigations

| Risiko | Severity | Mitigasi |
|---|---|---|
| VirusTotal Public API tidak untuk penggunaan komersial | Tinggi | Local bawaan; Simulation untuk pengujian; lisensi Premium / provider lain / mesin lokal sebelum production (REV-11) |
| File besar membebani memori browser | Tinggi | Hash incremental per chunk, batas 100 MB, timeout, pesan jelas |
| Salah identifikasi subtipe ZIP (APK vs Office) | Tinggi | Baca entri penanda; subtipe tak dikenal tidak memicu mismatch |
| Matriks risiko menyesatkan (semua unsupported dikira aman) | Tinggi | Komponen coverage; semua-gagal → Unknown |
| Pengguna salah memahami Unknown sebagai aman | Tinggi | Penjelasan per status + rekomendasi |
| Kuota provider habis oleh satu klien | Sedang | Limit IP + global, circuit breaker, antrean ramah |
| Kebocoran API key | Tinggi | Server-only env, audit bundle di CI |
| Website dibuka ulang offline tanpa PWA | Sedang | Persempit klaim offline (REV-09) atau tambah PWA |

---

## 29. Future Development

### 29.1 Web Lanjutan

APK Inspector (paket, versi, izin sensitif, sidik jari sertifikat), Image Inspector (EXIF/GPS), URL/Phishing Scanner, QR Scanner, Archive Inspector, export report JSON/PDF, PWA, local threat database, YARA-X.

### 29.2 Android (DEC-03)

| Layer | Teknologi |
|---|---|
| Language / UI | Kotlin / Jetpack Compose |
| Architecture | MVVM |
| Database | Room |
| Background | WorkManager |
| Network / DI | Ktor / Hilt |
| Analysis Engine | Rust + UniFFI — **bersyarat**: hanya bila logika perlu dipakai ulang persis; alternatifnya tulis ulang inti dalam Kotlin dengan corpus uji bersama (REV-22) |

Fitur: Share to Scan, APK Inspector, tracker detection, local threat database, quarantine, scheduled scan, pemeriksaan folder seizin pengguna.

### 29.3 Ryoku Integration (REV-17)

Ryoku adalah lingkungan desktop Linux pengguna. Integrasi lanjutan yang mungkin: pemeriksaan melalui file manager/menu konteks, notifikasi hasil, pemeriksaan unduhan. Statusnya gagasan jangka panjang, bukan komitmen rilis, sampai didefinisikan lebih lanjut.

---

## 30. Decision Log

| ID | Keputusan | Rekomendasi | Status | Menghalangi |
|---|---|---|---|---|
| DEC-01 | Nama produk | Kensa (sementara) | Disepakati untuk MVP | Branding final (REV-18) |
| DEC-02 | Platform awal | Website | Disepakati | — |
| DEC-03 | Platform jangka panjang | Android | Disepakati | — |
| DEC-04 | Desain | Figma oleh pemilik produk | Disepakati | Phase 03 |
| DEC-05 | Framework | SvelteKit + TypeScript | Disepakati | Coding |
| DEC-06 | Hashing | Incremental (REV-01) | Disepakati | Coding |
| DEC-07 | DB & auth MVP | Tidak diperlukan | Disepakati | — |
| DEC-08 | APK Inspector minimal di MVP? | Setelah MVP inti (Pilihan B) | Disepakati (Pilihan B) | Ruang lingkup & metrik |
| DEC-09 | Klaim offline / PWA | Persempit klaim; PWA lanjutan | Disepakati (Pilihan A) | G-05, TC-009 |
| DEC-10 | Provider production | Evaluasi lisensi & biaya sebelum Phase 05 | **PERLU KEPUTUSAN** | Rilis publik |
| DEC-11 | Model distribusi & biaya | Tetapkan sebelum memilih provider berbayar | **PERLU KEPUTUSAN** | Keberlanjutan |
| DEC-12 | Cache reputasi server | Nonaktif default MVP | Disepakati | REV-10 |
| DEC-13 | Rust engine | Bersyarat hasil MVP | Usulan | Android |
| DEC-14 | Ambang risk matrix & cakupan vendor | 30 vendor / 30 hari untuk pengujian awal | Disepakati (pengujian awal) | FR-005 akurat |
| DEC-15 | Batas sumber daya | Batas Bagian 21 + perangkat acuan Bagian 22.1.1 | Disepakati | Pengujian |
| DEC-16 | Ryoku scope | Gagasan lanjutan | Terbuka | Komunikasi produk |

> **Persetujuan Product Owner (24 Desember 2026):** pemilik produk menyetujui seluruh rekomendasi untuk MVP website. DEC-08 Pilihan B, DEC-09 Pilihan A, DEC-14 disahkan untuk pengujian awal, DEC-15 disepakati. DEC-10, DEC-11, DEC-13, dan DEC-16 tetap keputusan tahap lanjutan. Implementasi website belum dimulai dan menunggu konfirmasi eksplisit pemilik produk.

Estimasi waktu & penanggung jawab per langkah dicantumkan pada MVP Bagian 19 sebagai ukuran relatif dan penanggung jawab yang belum ditetapkan (REV-16).

> **Catatan DEC-08:** bila rekomendasi disetujui, APK Inspector minimal — nama paket, versi, izin sensitif, dan sidik jari sertifikat — dijadwalkan segera setelah MVP inti, karena hash APK hasil repack umumnya tidak dikenal provider sehingga laporan Unknown saja memberi nilai terbatas pada kasus utama Kensa.

---

## 31. References

- Dokumen ini: `PRD.md` / `PRD.pdf` (v1.1.1); arsip v1.0.0 dan v1.1.0 di `archive/`. Daftar koreksi: `daftar-koreksi-prd-mvp-kensa-v1.1.1-2026-12-24.md` (di home).
- Daftar revisi: `daftar-revisi-prd-mvp-kensa-2026-12-22.md` (di home).
- [VirusTotal](https://www.virustotal.com/) & [VirusTotal API](https://docs.virustotal.com/)
- [Public vs Premium API](https://docs.virustotal.com/reference/public-vs-premium-api)
- [SvelteKit](https://svelte.dev/docs/kit)
- [Web Crypto API / SubtleCrypto.digest (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/digest)
- [Android App Bundle Format](https://developer.android.com/guide/app-bundle/app-bundle-format)
- [EICAR](https://www.eicar.org/)
- [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Threat Modeling](https://owasp.org/www-community/Threat_Modeling)

---

## 32. Revision History

| Version | Date | Description |
|---|---|---|
| 1.0.0 | 22 Desember 2026 | PRD awal (20 bagian, FR-001–005, TC-001–014) |
| 1.1.0 | 22 Desember 2026 | Penyempurnaan berdasarkan 34 usulan revisi: hash incremental, identifikasi kontainer ZIP, risk matrix + coverage, mode Local/Simulation/Live, threat model, API contract, TC-001–040, decision log, traceability. Status: Draft — Pending Approval |
| 1.1.1 | 24 Desember 2026 | Koreksi penyelarasan PRD dan MVP: mode bawaan Local, exit criteria P0, penyamaan ID tujuan, status proyek sesuai kondisi nyata, kepemilikan penilaian akhir di client, jalur Simulation lokal, alur consent, tahap JAR/EPUB/Office, ambang No Detection, skema error API, traceability, perangkat acuan, dan estimasi langkah |

### Perubahan utama 1.0.0 → 1.1.0

| Aspek | v1.0.0 | v1.1.0 |
|---|---|---|
| Bagian dokumen | 20 | 32 |
| User stories | 12 | 18 |
| Functional requirements | 5 | 9 |
| Security requirements | 12 | 18 |
| Screen requirements | 13 | 18 |
| Test cases | 14 | 40 |
| Hashing | Web Crypto API | Incremental per chunk |
| Identifikasi APK/ZIP | Magic bytes | Magic bytes + entri kontainer |
| Risk matrix | Belum terperinci | Matriks awal + coverage |
| Analysis modes | Belum dipisahkan | Local / Simulation / Live |
| Threat model | Belum ada | Bagian 21 |
| Decision log | Belum ada | DEC-01 s.d. DEC-16 |

---

## Project Status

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

**Tahap berikutnya:** implementasi website `v0.1.0-alpha` di `~/kensa/web/` — **belum dimulai**, menunggu konfirmasi eksplisit pemilik produk untuk mulai coding.
