# TODO — Kensa MVP

**Versi target:** `v0.1.0-alpha`
**Platform:** Website (SvelteKit + TypeScript + Tailwind CSS)
**Direktori proyek:** `~/kensa/web/`
**Target deployment:** Localhost untuk pengujian internal
**Status dokumen:** Living document — diperbarui mengikuti progres implementasi

> Dokumen ini adalah checklist utama pengembangan Kensa. Setiap pekerjaan
> sebaiknya ditandai selesai hanya setelah implementasi **dan** verifikasi
> (test/bukti) terkait terpenuhi, bukan hanya setelah kode ditulis.

---

## Acuan

| Dokumen | Versi | Fungsi |
|---|---|---|
| `PRD.md` | 1.1.1 (disetujui PO, 24 Des 2026) | Persyaratan produk dan perilaku sistem |
| `MVP.md` | 1.1.1 (disetujui PO, 24 Des 2026) | Ruang lingkup, implementasi, dan exit criteria |
| `Desain Figma Kensa.html` | 1.2.0 | Referensi visual dan komponen |
| `web/README.md` | Terkini | Status implementasi prototipe front-end |

Apabila terdapat perbedaan, PRD dan MVP 1.1.1 menjadi acuan perilaku sistem.

## Legenda status

| Simbol | Arti |
|---|---|
| ⬜ TODO | Belum dikerjakan |
| 🔵 IN PROGRESS | Sedang dikerjakan |
| 🟡 PARTIAL | Implementasi sebagian / prototipe |
| 🟣 IN REVIEW | Menunggu pemeriksaan |
| 🔴 BLOCKED | Terhambat dependensi atau keputusan |
| ✅ DONE | Implementasi dan verifikasi selesai |
| ⏸️ DEFERRED | Ditunda ke tahap berikutnya (P1/future) |

---

## Ringkasan status saat ini (27 Des 2026)

| Modul | Status | Prioritas |
|---|---|---|
| Inisialisasi SvelteKit + TypeScript + Tailwind | ✅ DONE | P0 |
| Design system dan CSS tokens | ✅ DONE | P0 |
| Komponen UI reusable | ✅ DONE | P0 |
| Scanner dan validasi file | ✅ DONE | P0 |
| Tampilan seluruh layar P0 | ✅ DONE (prototipe UI) | P0 |
| SHA-256 incremental nyata | ✅ DONE | P0 |
| Identifikasi format file nyata | ✅ DONE | P0 |
| Analysis state machine | ✅ DONE (Phase 05) | P0 |
| Risk assessment nyata | ✅ DONE (lokal dan fakta reputasi uji) | P0 |
| Privacy consent | ✅ DONE (jalur mock; Live nonaktif) | P0 |
| Backend API (`/api/v1/*`) | 🟣 IN REVIEW (satu instance, Live nonaktif) | P0 |
| Simulation mode | 🟣 IN REVIEW (SHA-256, khusus pengembangan dan QA) | P0 |
| Security report | 🟡 PARTIAL (fixture UI) | P0 |
| Security testing | ⬜ TODO | P0 |
| Unit/E2E testing | 🟡 PARTIAL | P0 |
| Validasi performa | 🟡 PARTIAL (desktop; Android belum diuji) | P0 |
| Validasi pengguna | ⬜ TODO | P0 |
| Riwayat sesi | ⏸️ DEFERRED | P1 |
| Pengaturan | ⏸️ DEFERRED | P1 |
| APK Inspector | 🟡 PARTIAL (panel fixture opsional) | Future (DEC-08 B) |

**Catatan:** Analisis lokal, penilaian risiko dan persetujuan menggunakan
alur Phase 02–07. Lihat [verifikasi Phase 08](docs/phase-08-test-results.md)
untuk hasil uji API, Simulation dan regresi.

Progress MVP dihitung dari acceptance criteria P0 yang terverifikasi,
bukan dari jumlah layar yang selesai.

---

## Phase 01 — Project Foundation

**Prioritas:** P0 · **Ukuran:** S · **Status:** ✅ DONE (25 Des 2026)

### 1.1 Inisialisasi proyek

- [x] Membuat direktori `web/`
- [x] Menginisialisasi SvelteKit
- [x] Mengonfigurasi TypeScript strict mode
- [x] Mengintegrasikan Tailwind CSS
- [x] Mengonfigurasi Vite
- [x] Mengonfigurasi adapter-node
- [x] Menyiapkan Vitest
- [x] Menyiapkan Playwright
- [x] Menyiapkan axe-core
- [x] Membuat README proyek
- [x] Menyiapkan ESLint dan Prettier (`npm run lint`, `npm run format`, `npm run format:check`)
- [x] Membersihkan warning Svelte yang tersisa (`svelte-check` kini 0 error, 0 warning)
- [x] Menyiapkan `.env.example` (`.env` di-ignore Git)
- [x] Menyiapkan Git (repo di root proyek, branch `main`) dan strategi versioning (`v0.1.0-alpha`)
- [x] Menetapkan versi Node.js yang didukung (`engines >=20.19.0`, `.nvmrc` = 22)
- [x] Melakukan audit dependensi dan lisensi awal (`docs/dependency-audit.md`; 3 temuan npm audit via SvelteKit 2 menunggu upgrade mayor)

### 1.2 Design system

- [x] Design tokens (warna, radius, shadow)
- [x] Tipografi dan skala teks
- [x] Font lokal Inter (400/500/600/700) dan JetBrains Mono (400/600) — WOFF2, tanpa Google Fonts saat runtime
- [x] Komponen `Button`, `Card`, `Pill`, `Toast`
- [x] Komponen `RiskStatusCard` (ikon + teks, tidak pernah warna saja)
- [x] Dialog dan navigasi dasar
- [x] Responsive layout awal (mobile-first)
- [x] Dukungan `prefers-reduced-motion`
- [x] Memvalidasi konsistensi seluruh komponen terhadap desain (check + unit + E2E/axe + screenshot sesudah perubahan)
- [x] Memperbaiki teks UI yang mengklaim kemampuan analisis yang belum tersedia (Scanner, File Terpilih, Progres, Error kini berlabel prototipe/pratinjau)

**Kriteria selesai:** proyek dapat diinstal, diperiksa tipenya, diuji, dan
dibangun secara konsisten tanpa error.

---

## Phase 02 — File Selection & Validation

**Referensi:** FR-001, SCR-01, SCR-02 · **Prioritas:** P0 · **Ukuran:** S

- [x] File picker
- [x] Drag & drop
- [x] Menampilkan nama file
- [x] Menampilkan ukuran file
- [x] Menampilkan tipe yang dideklarasikan browser
- [x] Validasi file kosong (0 byte)
- [x] Validasi ukuran maksimum 100 MB (100.000.000 byte)
- [x] Validasi pemilihan beberapa file melalui picker/drag & drop
- [x] Menyimpan referensi objek `File` selama pemeriksaan berlangsung
- [x] Memisahkan pemilihan file pengguna dari pemilihan file fixture/data uji
- [x] Menghapus pemetaan hasil berdasarkan nama file (fixture hanya dari `/pratinjau` atau mode Simulation eksplisit)
- [x] Memastikan file tepat 100.000.000 byte diterima (TC-035)
- [x] Memastikan file 100.000.001 byte ditolak (TC-036)
- [x] Menangani pemilihan ulang file yang sama
- [x] Menangani nama file panjang dan karakter khusus
- [x] Memastikan nama/metadata dirender sebagai teks, bukan HTML aktif
- [x] Memverifikasi tidak ada file yang diunggah melalui inspeksi jaringan

**Test case:** TC-004, TC-005, TC-030, TC-035, TC-036 terverifikasi untuk
cakupan Phase 02; TC-001, TC-027, TC-040 terverifikasi sebagian (pemilihan dan
metadata) dan kelanjutannya mengikuti fase engine/backend.

**Kriteria selesai:** file asli dapat dipilih dan divalidasi tanpa menghasilkan
laporan fixture yang keliru.

---

## Phase 03 — Local Analysis Engine

**Referensi:** FR-003, FR-007, DEC-06, DEC-15 · **Prioritas:** P0 · **Ukuran:** M

### 3.1 SHA-256 incremental

- [x] Mengevaluasi library hashing incremental (mis. hash-wasm, @noble/hashes)
- [x] Memeriksa lisensi, ukuran bundle, dan kompatibilitas library
- [x] Membuat Web Worker untuk analisis lokal
- [x] Membaca file secara bertahap (`file.stream()` / `file.slice()`), chunk awal 2 MiB
- [x] Menghitung SHA-256 secara incremental
- [x] Menghasilkan hash 64 karakter heksadesimal
- [x] Menghubungkan progres dengan jumlah byte terproses (0–100%)
- [x] Menampilkan SHA-256 aktual pada Detail File
- [x] Mengimplementasikan salin hash ke clipboard
- [x] Menyediakan opsi salin manual jika clipboard gagal (TC-043)
- [x] Memverifikasi hasil terhadap perkakas desktop independen

### 3.2 Worker lifecycle

- [x] Membatasi satu pemeriksaan aktif
- [x] Mengimplementasikan pembatalan Worker (stop total)
- [x] Mengimplementasikan timeout analisis lokal 30 detik
- [x] Menangani kegagalan Worker dengan opsi coba lagi
- [x] Membersihkan referensi file setelah proses berakhir
- [x] Mengabaikan hasil pemeriksaan yang sudah dibatalkan
- [x] Memastikan UI tetap responsif selama pemeriksaan

**Test case:** TC-006, TC-011, TC-020, TC-021, TC-027, TC-028, TC-033, TC-043, TC-044

**Kriteria selesai:**

- Konsistensi SHA-256 = 100%
- Progres berasal dari pemrosesan byte nyata
- Pembatalan di tengah hashing menghentikan proses
- Isi file tetap di perangkat

**Catatan:** benchmark desktop dan evaluasi library tercatat di
`docs/phase-03-benchmark.md` dan `docs/phase-03-hashing-evaluation.md`.
Perangkat mobile Android acuan dan Firefox stabil terakhir belum diverifikasi,
sehingga target mobile belum diklaim lulus. Pemeriksaan hash memakai
`hash-wasm` 4.13.0 (MIT), chunk 2 MiB, timeout 30 detik, dan Worker inline agar
analisis tetap berjalan offline setelah halaman termuat. Hasil unit test: 47
lulus; E2E: 22 lulus pada Chromium 159.

---

## Phase 04 — File Identification System

**Referensi:** FR-002, MVP §7 · **Prioritas:** P0 · **Ukuran:** L

### 4.1 Identifikasi format

- [x] JPEG/JPG
- [x] PNG
- [x] GIF
- [x] WEBP
- [x] PDF
- [x] ZIP
- [x] APK
- [x] DOCX
- [x] XLSX
- [x] PPTX
- [x] JAR
- [x] EPUB
- [x] EXE (MZ)
- [x] ELF
- [x] MP4
- [x] MP3

### 4.2 Pemeriksaan kontainer ZIP

- [x] Menggunakan parser ZIP terbatas dengan batas sumber daya
- [x] Membedakan ZIP biasa dan turunannya berdasarkan entri penanda
- [x] Mengenali APK (termasuk configuration APK tanpa `classes.dex` — tidak otomatis dianggap rusak)
- [x] Mengenali DOCX/XLSX/PPTX/JAR/EPUB
- [x] Menangani kontainer rusak/terpotong dan struktur ambigu
- [x] Membatasi entri ZIP maks. 10.000
- [x] Membatasi central directory maks. 8 MiB
- [x] Memastikan file tidak pernah dieksekusi

### 4.3 Extension analysis

- [x] Normalisasi huruf besar/kecil diabaikan
- [x] Normalisasi ekstensi ekuivalen (`jpg` = `jpeg`)
- [x] File tanpa ekstensi dinilai dari isi
- [x] Deteksi ketidaksesuaian format vs ekstensi
- [x] Deteksi ekstensi ganda menyesatkan (mis. `undangan.pdf.apk`) dengan penanda khusus
- [x] Membedakan mismatch informasional (non-eksekutabel) vs mencurigakan (eksekutabel/APK)
- [x] Format tak dikenal → `Unknown`, bukan error dan bukan label malware

**Test case:** TC-001–003, TC-013, TC-015–017, TC-022, TC-027, TC-031, TC-038, TC-045

**Kriteria selesai:** akurasi identifikasi format ≥ 95% pada corpus uji
untuk file valid yang didukung.

**Bukti:** [99/99 sampel valid dan 120/120 hash cocok](docs/phase-04-identification-results.md).
Lihat [batas parser](docs/phase-04-parser-evaluation.md) dan
[benchmark Chromium dan Firefox](docs/phase-04-benchmark.md).
Performa pada ponsel Android acuan belum terverifikasi.

> Pembacaan metadata APK lanjutan (izin, package, sertifikat) berada di luar
> MVP inti sesuai DEC-08 B. Panel APK Inspector saat ini adalah fixture
> pratinjau terisolasi dan tidak boleh menjadi dependensi status inti.

---

## Phase 05 — Analysis State Management

**Referensi:** FR-006, FR-007, FR-009, MVP §5 · **Prioritas:** P0 · **Ukuran:** M

### 5.1 State machine

- [x] Mengganti progres berbasis timer dengan event dari Worker
- [x] Mendefinisikan state pemeriksaan secara terpusat (satu sumber kebenaran)
- [x] Memberi ID unik pada setiap pemeriksaan
- [x] Mengatur transisi antartahap sesuai Analysis State Machine MVP §5
- [x] Menangani pergantian file saat proses berjalan (hasil lama tidak tercampur)
- [x] Mengabaikan respons yang terlambat (late response)
- [x] Memisahkan state analisis nyata dari halaman pratinjau QA (`/pratinjau`)

```text
Scanner → File Selected → Validation
  → Local Analysis (identification → extension check → SHA-256)
  → Local Report
      └─ (opsional, dengan consent) → Consent → Reputation Lookup
          → Final Report / Partial Report
```

### 5.2 Pembatalan dan penghapusan hasil

- [x] Menghentikan Worker aktif
- [x] Membatalkan permintaan jaringan yang masih berlangsung
- [x] Menghapus referensi file
- [x] Menghapus hash dan laporan dari state aktif
- [x] Mengembalikan pengguna ke Scanner
- [x] Menyediakan tombol Hapus hasil pada seluruh laporan
- [x] Memastikan hasil pemeriksaan lama tidak muncul kembali

### 5.3 Error handling

- [x] File tidak dapat dibaca
- [x] Format tidak dikenal
- [x] Struktur ambigu
- [x] Browser tidak kompatibel
- [x] Worker gagal dimuat/berjalan
- [x] Analisis timeout
- [x] Koneksi terputus setelah aset termuat (analisis lokal tetap jalan)
- [x] Reputasi tidak tersedia → laporan parsial
- [x] Percobaan ulang pemeriksaan

**Test case:** TC-009, TC-011, TC-012, TC-021, TC-028, TC-029, TC-032, TC-033, TC-044

**Kriteria selesai:** setiap proses aktif dapat dibatalkan/dihapus dengan
state bersih, dan tidak ada hasil antar-pemeriksaan yang tercampur.

**Bukti Phase 05:** [arsitektur dan aturan lifecycle](docs/phase-05-state-management.md),
[hasil pengujian unit, E2E, dan pemetaan TC/RC](docs/phase-05-test-results.md).

---

## Phase 06 — Risk Assessment System

**Referensi:** FR-005, DEC-14, MVP §8 · **Prioritas:** P0 · **Ukuran:** M

### 6.1 Risk matrix

- [x] Mengimplementasikan penilaian risiko di client
- [x] Menggabungkan temuan lokal dan fakta reputasi
- [x] Mengimplementasikan seluruh aturan matriks risiko MVP §8.3 sesuai keputusan Phase 06
- [x] Menerapkan prioritas: High Risk > Suspicious > Informational/Unknown
- [x] Menghitung cakupan vendor yang memberi hasil
- [x] Memeriksa usia laporan reputasi terhadap ambang
- [x] Menangani reputasi tidak tersedia (tidak pernah menghasilkan No Detection)
- [x] Memastikan temuan lokal Suspicious tidak dilemahkan reputasi bersih (TC-046)
- [x] Menyediakan minimal satu unit test untuk setiap baris matriks risiko

### 6.2 Klasifikasi hasil

| Status | Kondisi utama |
|---|---|
| High Risk | Bukti reputasi kuat sesuai matriks (mis. malicious ≥ 5) |
| Suspicious | Indikasi mencurigakan dari format/ekstensi atau reputasi |
| Informational | Mismatch non-eksekutabel / temuan format saja (TC-045) |
| Unknown | Bukti belum cukup, misalnya nol deteksi dengan cakupan kurang dan tanpa temuan lokal |
| No Detection | 0 deteksi **dan** seluruh syarat cakupan DEC-14 terpenuhi |

### 6.3 Ketentuan No Detection (DEC-14)

- [x] Malicious = 0
- [x] Suspicious = 0
- [x] Minimal 30 vendor memberi hasil (malicious+suspicious+undetected+harmless)
- [x] Usia laporan ≤ 30 hari
- [x] Format sesuai ekstensi dan tanpa temuan lokal
- [x] Vendor `unsupported`, `timeout`, `confirmedTimeout`, dan `failure` **tidak** dihitung sebagai hasil

### 6.4 Analysis coverage

- [x] Menerapkan nilai `local_only` / `local_and_reputation` / `partial`
- [x] Menampilkan cakupan pada laporan (terpisah dari tingkat risiko)
- [x] Menampilkan tanggal analisis untuk data reputasi lama

**Test case:** TC-007, TC-014, TC-019, TC-023, TC-025, TC-026, TC-041, TC-045–047

**Kriteria selesai:** setiap kombinasi temuan lokal × reputasi menghasilkan
status sesuai matriks, terbukti oleh unit test.

**Bukti Phase 06:** [matriks dan keputusan produk](docs/phase-06-risk-assessment.md#keputusan-phase-06),
[hasil uji dan pemetaan TC](docs/phase-06-test-results.md).

---

## Phase 07 — Privacy & Consent

**Referensi:** FR-006, SEC-01–06 · **Prioritas:** P0 · **Ukuran:** M

- [x] Tampilan dialog consent (native `<dialog>`, fokus awal, Escape)
- [x] Menampilkan nama provider tujuan yang sebenarnya ketika tersedia
- [x] Menampilkan SHA-256 file yang sedang diperiksa
- [x] Menjelaskan data yang dikirim (hanya SHA-256)
- [x] Menjelaskan data yang tetap lokal (isi file, nama file, metadata APK)
- [x] Menjelaskan risiko keterkaitan hash yang sudah dikenal provider
- [x] Menjelaskan akibat penolakan (laporan terbatas `local_only`)
- [x] Membatasi persetujuan untuk pemeriksaan yang sedang berjalan
- [x] Mengimplementasikan tindakan sesuai PRD:
  - [x] Lanjutkan pemeriksaan online (mock pengujian)
  - [x] Gunakan hasil lokal saja
  - [x] Batalkan
- [x] Mengembalikan fokus ke elemen pemicu setelah dialog ditutup
- [x] Memastikan penolakan tidak menghasilkan request apa pun
- [x] Memperbarui halaman Privasi (SCR-17) sesuai perilaku aktual
- [x] Memverifikasi perilaku melalui inspeksi jaringan (TC-018, TC-040)

**Test case:** TC-010, TC-018, TC-024, TC-040, TC-042

**Kriteria selesai:** tidak ada isi file yang terkirim dan tidak ada hash yang
terkirim tanpa persetujuan eksplisit.

**Bukti Phase 07:** [arsitektur persetujuan](docs/phase-07-privacy-consent.md),
[hasil uji dan pemetaan TC](docs/phase-07-test-results.md).

---

## Phase 08 — Backend API & Simulation

**Referensi:** FR-004, MVP §9 dan §12 · **Prioritas:** P0 · **Ukuran:** M

### 8.1 API contract

- [x] Mendefinisikan skema TypeScript bersama atau OpenAPI sederhana
- [x] Mendefinisikan request reputasi: `{ "sha256": "64 hex" }`
- [x] Mendefinisikan response: statistik vendor, deteksi per vendor,
      kategori ancaman, `lastAnalysisAt`, sumber/provider
- [x] Mendefinisikan skema error (`code`, `message`, `retryAfterSeconds`)
- [x] Mendefinisikan kode rekomendasi awal (MVP §12.3)
- [x] Menambahkan validasi request dan response

### 8.2 Endpoint SvelteKit

| Method | Endpoint | Status |
|---|---|---|
| GET | `/api/v1/health` | ✅ |
| GET | `/api/v1/version` | ✅ |
| GET | `/api/v1/providers/status` | ✅ |
| POST | `/api/v1/reputation` | ✅ |

- [x] Validasi SHA-256 (64 karakter heksadesimal) → HTTP 400 bila tidak valid
- [x] Rate limiting per IP **dan** batas global
- [x] Circuit breaker provider
- [x] Timeout API 20 detik
- [x] Cache reputasi nonaktif secara default (DEC-12), respons `no-store` sejauh didukung
- [x] Memastikan backend **tidak** memiliki endpoint upload file
- [x] Memetakan error: 400 validasi, 429 rate limit (+ retry-after), 502/503
      provider tidak tersedia, 504 timeout, 500 internal → laporan parsial
- [x] Hash tidak ditemukan → respons 200 status Unknown (bukan error server)
- [x] Menyediakan status provider nonaktif yang jelas

> Rate limit in-memory hanya sah untuk deployment localhost/satu instance.
> Hosting publik multi-instance memerlukan keputusan tersendiri.

### 8.3 Simulation mode

- [x] Tampilan skenario simulasi dengan label `SIMULATION`
- [x] Membuat tabel fixture berdasarkan hash referensi yang dikenal
- [x] Memisahkan fixture pengujian dari kode production (`tests/fixtures/`)
- [x] Menjalankan lookup simulasi sepenuhnya di client (tanpa request jaringan berisi SHA-256)
- [x] Menghasilkan hasil deterministik untuk tiap skenario status
- [x] Hash di luar fixture → Unknown berlabel SIMULATION, tanpa statistik karangan (TC-041)
- [x] Setiap respons membawa `source: simulation` dan label tampil di ringkasan dan detail
- [ ] ⏸️ Pertahankan label `SIMULATION` di riwayat saat fitur P1 tersedia (FR-008, TC-039; #14 §23)
- [x] Memperbaiki navigasi detail agar mempertahankan skenario & label simulasi
- [x] Memastikan mode Simulation tidak menampilkan dialog consent online
- [x] Memastikan tidak ada perpindahan diam-diam Live → Simulation (TC-034)
- [x] Menonaktifkan Simulation secara default pada production (SEC-16)
- [x] Membatasi halaman `/pratinjau` untuk lingkungan pengembangan/QA

### 8.4 Live provider — bersyarat

- [x] Mendefinisikan antarmuka (adapter) provider
- [x] Mengevaluasi lisensi penggunaan (DEC-10) dan biaya/model distribusi (DEC-11)
- [ ] Mendapatkan keputusan tertulis Product Owner — 🔴 BLOCKED
- [ ] Mengimplementasikan adapter provider hanya bila lisensi mengizinkan — 🔴 BLOCKED
- [ ] Mengaktifkan murni melalui konfigurasi server (`env`), API key hanya di server — 🔴 BLOCKED
- [x] Menyiapkan konfigurasi server fail-closed: Live nonaktif secara default, hanya
      environment privat yang dibaca, provider tak dikenal/incomplete ditolak, dan
      registry provider yang disetujui masih kosong
- [x] Memastikan API key hanya dibaca di server; diuji dengan credential sintetis agar
      tidak muncul di bundel client, respons API, atau log
- [x] Mendokumentasikan prosedur penonaktifan provider dan batas deployment satu instance
- [ ] Mendaftarkan adapter provider nyata setelah lisensi dan persetujuan tertulis — 🔴 BLOCKED
- [ ] Mendefinisikan bukti konsistensi kategori ancaman RM-002 untuk provider nyata —
      belum diputuskan; `consistentThreatCategory` tetap khusus mock Simulation
- [ ] Menentukan kebijakan kuota berdasarkan provider terpilih — menunggu DEC-10/DEC-11

> Live tetap **nonaktif** untuk pengguna akhir sampai DEC-10, DEC-11, dan
> persetujuan tertulis Product Owner terpenuhi. Konfigurasi environment saja
> tidak dapat mengaktifkan Live. MVP dinyatakan dapat divalidasi dari langkah
> 1–7 dan 9 (MVP §19) tanpa menunggu Live.

**Test case:** TC-007, TC-008, TC-012, TC-014, TC-019, TC-034, TC-037, TC-041, TC-042

**Bukti Phase 08:** [kontrak dan proteksi API](docs/phase-08-backend-api.md),
[Simulation](docs/phase-08-simulation.md),
[evaluasi provider](docs/phase-08-provider-evaluation.md),
[keputusan Product Owner (PENDING)](docs/phase-08-provider-decision.md),
[konfigurasi Live](docs/phase-08-live-configuration.md),
[hasil pengujian](docs/phase-08-test-results.md) dan
[hasil pengujian Live/mock](docs/phase-08-live-test-results.md).
Live tetap 🔴 BLOCKED hingga DEC-10, DEC-11 dan persetujuan tertulis Product Owner.
Definisi bukti RM-002 untuk provider nyata masih menunggu keputusan.
Task adapter nyata dan aktivasi Live dipindahkan ke
[issue lanjutan #17](https://github.com/AsepSuzuki/Kensa./issues/17) yang berstatus
BLOCKED; jangan menandainya selesai pada issue kesiapan ini.

---

## Phase 09 — Security Report Integration

**Referensi:** FR-005, FR-009 · **Prioritas:** P0 · **Ukuran:** M

### 9.1 Integrasi laporan dengan data nyata

- [x] Komponen status risiko (RiskStatusCard)
- [x] Panel rekomendasi
- [x] Tampilan detail file dan detail vendor (prototipe)
- [x] Tampilan laporan parsial dan batasan analisis
- [x] Menghubungkan laporan dengan hasil analisis sebenarnya (bukan fixture)
- [x] Menampilkan nama dan ukuran file aktual
- [x] Menampilkan format teridentifikasi dan status identifikasi
- [x] Menampilkan SHA-256 aktual
- [x] Menampilkan sumber dan bukti untuk setiap temuan
- [x] Menampilkan cakupan analisis (`local_only`/`local_and_reputation`/`partial`)
- [x] Menampilkan statistik reputasi dan tanggal analisis bila tersedia
- [x] Menampilkan batasan analisis secara eksplisit
- [x] Menampilkan tombol Detail file / Detail deteksi pada hasil yang relevan
- [x] Menampilkan tombol Hapus hasil dan Periksa file lain pada seluruh laporan
- [x] Mempertahankan identitas laporan saat berpindah ke halaman detail
- [x] Memastikan tidak ada klaim jaminan keamanan mutlak ("100% aman")

### 9.2 Kode rekomendasi

- [x] `verify_source` — Pastikan sumber file dapat dipercaya
- [x] `avoid_install` — Jangan instal aplikasi ini
- [x] `do_not_open` — Jangan buka file ini
- [x] `delete_file` — Hapus file dari perangkat
- [x] `check_extension` — Periksa ketidaksesuaian ekstensi file
- [x] `rescan_later` — Periksa ulang di lain waktu
- [x] `no_action_needed` — Tidak ada tindakan khusus, tetap berhati-hati

Rekomendasi dari backend bersifat saran; rekomendasi lokal yang lebih ketat
tidak boleh dilemahkan, dan hasil gabungan dideduplikasi oleh client.

**Kriteria selesai:** seluruh layar laporan P0 (SCR-05–SCR-10, SCR-14,
SCR-15) menampilkan data dari engine nyata dengan bukti dan rekomendasi.

**Bukti Phase 09:** [alur dan sumber data](docs/phase-09-security-report.md),
[hasil pengujian dan tangkapan layar](docs/phase-09-test-results.md).

---

## Phase 10 — Security, Performance & Accessibility

**Referensi:** SEC-01–18, NFR-01–06 · **Prioritas:** P0 · **Ukuran:** L

### 10.1 Security

- [ ] Memvalidasi seluruh SEC-01 s.d. SEC-18
- [x] Menerapkan Content Security Policy (SEC-13)
- [x] Memastikan API key hanya di server, tidak ada di client bundle (SEC-03)
- [x] Memastikan log tidak mencatat nama file, isi file, atau hash (SEC-06)
- [x] Analytics nonaktif secara default
- [ ] Membatasi koneksi eksternal ke domain yang diperlukan (SEC-17)
- [x] Memvalidasi seluruh respons API sebelum ditampilkan (SEC-12)
- [x] Menguji file rusak/header tidak valid dan batas memori 100 MB (SEC-11)
- [x] Memastikan metadata file dirender sebagai teks (SEC-14)
- [x] Menjalankan `npm audit`, audit lisensi, dan menyusun SBOM (SEC-15)
- [x] Menguji sampel standar aman EICAR (bukan malware aktif)
- [x] Memastikan tidak ada isu keamanan kritis terbuka

### 10.2 Performance

| ID | Pengujian | Target |
|---|---|---:|
| NFR-01 | Initial page load | ≤ 3 detik |
| NFR-02 | Analisis lokal file 10 MB | ≤ 3 detik |
| NFR-03 | Analisis lokal file 100 MB | ≤ 15 detik |
| NFR-04 | Respons reputasi online (kondisi normal) | ≤ 10 detik |
| NFR-05 | Timeout API | 20 detik |
| NFR-06 | Ukuran file maksimum | 100 MB |

- [ ] Mengukur pada perangkat acuan desktop (laptop pengembangan PO) dan mobile (Android kelas menengah bawah penguji) — DEC-15
- [x] Mencatat browser, perangkat, kondisi cache, dan jaringan pada setiap pengukuran
- [x] Mengukur penggunaan memori selama analisis 100 MB
- [x] Memastikan analisis lokal tetap berjalan setelah koneksi terputus bila aset sudah termuat (TC-009, DEC-09)

### 10.3 Compatibility

- [x] Google Chrome
- [x] Mozilla Firefox
- [x] Microsoft Edge
- [ ] Chrome Android
- [x] Browser berbasis Chromium lainnya

Safari berada pada P1 setelah pengujian kompatibilitas Worker/Web Crypto.

### 10.4 Accessibility

Target: WCAG 2.2 AA, kriteria penerimaan per layar P0.

- [x] Konfigurasi & pengujian awal axe-core (tidak ada critical/serious pada layar uji)
- [x] Pengujian awal `prefers-reduced-motion` (spinner berhenti)
- [x] Pengujian awal layout 320px (tanpa overflow horizontal)
- [ ] Memvalidasi seluruh layar P0 terhadap WCAG 2.2 AA
- [x] Memvalidasi navigasi keyboard dan urutan fokus (TC-024)
- [ ] Memvalidasi screen reader: label kontrol, pengumuman progres dan hasil
- [ ] Memvalidasi kontras teks, status, dan batas kontrol interaktif
- [x] Memvalidasi ukuran target sentuh (≥ 44px pada mobile)
- [x] Memvalidasi layout pada 320 / 390 / 640 / 641 / 768 / 1024 / 1440 / 1920px
- [x] Memastikan status tidak pernah dibedakan oleh warna saja

**Bukti Phase 10:** [audit keamanan dan SBOM](docs/phase-10-security-audit.md),
[hasil pengujian](docs/phase-10-test-results.md). Pengujian Android acuan
dan pembaca layar manual belum selesai. Verifikasi Live mengikuti
[#17](https://github.com/AsepSuzuki/Kensa./issues/17).

---

## Phase 11 — Testing & Quality Assurance

**Referensi:** MVP §17, PRD Bagian Test Cases · **Prioritas:** P0 · **Ukuran:** L

### 11.1 Automated testing

- [x] Konfigurasi Vitest (unit) dan Playwright + axe-core (E2E)
- [x] 11 unit test prototipe lolos (format byte, validasi file, helper fixture)
- [x] 7 E2E test prototipe lolos (alur, validasi, pratinjau semua layar, SIMULATION, APK opsional, axe, responsif 320px)
- [ ] Unit test identifikasi format
- [ ] Unit test hashing (konsistensi & referensi eksternal)
- [ ] Unit test risk matrix (semua baris)
- [ ] Unit test state machine & rekomendasi
- [ ] Integration test Web Worker (progres, pembatalan, timeout)
- [ ] Integration test API (validasi, error mapping, rate limit)
- [ ] E2E test alur aktual end-to-end dengan file asli
- [ ] Network privacy test (tidak ada isi file / hash tanpa izin)
- [ ] Regression test untuk setiap perbaikan
- [ ] Menjalankan suite otomatis pada setiap perubahan (CI/manual gate)

### 11.2 Functional test cases (PRD)

| Kelompok | Test case | Status |
|---|---|---|
| Dasar pemeriksaan file | TC-001–006 | ⬜ |
| Reputasi, offline, consent | TC-007–012 | ⬜ |
| Format dan simulasi | TC-013–019 | ⬜ |
| Performa dan pembatalan | TC-020–022 | ⬜ |
| Laporan dan aksesibilitas | TC-023–024 | ⬜ |
| Cakupan vendor & ambang | TC-025–027 | ⬜ |
| State, error, kompatibilitas | TC-028–034 | ⬜ |
| Batas file dan validasi | TC-035–038 | ⬜ |
| Session history | TC-039 | ⏸️ Berlaku bila FR-008 (P1) tersedia |
| Privasi dan simulasi | TC-040–042 | ⬜ |
| Clipboard dan clear results | TC-043–044 | ⬜ |
| Risk assessment | TC-045–047 | ⬜ |

**Target: TC-001 s.d. TC-038, TC-040, dan TC-041 s.d. TC-047 lulus (46 test case).**

### 11.3 Test corpus

Kumpulan sampel aman sesuai usulan MVP §17.2.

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

- [ ] Menentukan ID unik untuk setiap sampel
- [ ] Mencatat sumber sampel
- [ ] Mencatat format referensi dan ukuran
- [ ] Mencatat hash SHA-256 referensi
- [ ] Mencatat hasil yang diharapkan per sampel
- [ ] Menggunakan hanya sampel aman (EICAR untuk skenario deteksi; tanpa malware aktif)
- [ ] Mendokumentasikan hasil aktual dan rumus metrik (dapat diulang)

**Kriteria selesai:** corpus dan hasil pengukuran tercatat; akurasi
identifikasi ≥ 95% dengan false positive/negative dilaporkan per kategori.

---

## Phase 12 — User Validation

**Referensi:** MVP §17.4 dan §18 · **Prioritas:** P0 · **Ukuran:** M

- [ ] Merekrut 5–10 peserta pengujian (catat bias bila hanya internal)
- [ ] Menyiapkan skenario dan pertanyaan evaluasi sebelum pengujian
- [ ] Menetapkan penilai pemahaman laporan
- [ ] Menguji pemilihan file tanpa bantuan
- [ ] Menguji pemahaman status, cakupan, dan rekomendasi
- [ ] Menguji pemahaman perbedaan `Unknown` vs `No Detection`
- [ ] Menguji kesadaran data apa yang dikirim ke server
- [ ] Mencatat kendala penggunaan
- [ ] Menghitung metrik keberhasilan (§18)
- [ ] Menyusun daftar revisi desain untuk Phase 03 Figma

### Target keberhasilan MVP

| Metrik | Target |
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

Definisi rumus mengikuti MVP §18 (`Akurasi identifikasi`,
`Task completion`, `Pemahaman laporan`).

---

## Phase 13 — MVP Release Candidate

**Target:** `v0.1.0-alpha` di localhost untuk penguji internal · **Ukuran:** S

- [ ] Seluruh acceptance criteria P0 (FR-001–FR-007, FR-009) terpenuhi
- [ ] Seluruh test case yang berlaku lulus (Phase 11.2)
- [ ] Audit keamanan selesai tanpa isu kritis terbuka
- [ ] Lisensi provider sah untuk penggunaan yang dimaksud sebelum Live diaktifkan
- [ ] Privacy policy & terms selaras dengan perilaku UI dan cache
- [ ] Monitoring hanya metrik agregat yang diizinkan (tanpa nama file/hash)
- [ ] Prosedur rollback dan penonaktifan provider cepat tersedia
- [ ] Validasi performa perangkat acuan selesai
- [ ] Validasi pengguna selesai dan metrik tercatat
- [ ] `npm run check`, unit test, dan E2E hijau
- [ ] Build produksi berhasil dan berjalan di localhost
- [ ] README diperbarui (cara menjalankan, env, batasan)
- [ ] Changelog dibuat
- [ ] Daftar kekurangan untuk Phase 03 (Figma) tercatat
- [ ] Review akhir bersama Product Owner
- [ ] Persetujuan Product Owner untuk rilis MVP

---

## Urutan pengerjaan (sprint berdasarkan dependensi)

| Sprint | Pekerjaan | Hasil utama |
|---|---|---|
| 01 | Foundation & file selection | File pengguna siap diproses |
| 02 | SHA-256 incremental & Web Worker | Hash aktual, progres, pembatalan |
| 03 | File identification & parser ZIP | Identifikasi format aktual |
| 04 | State management & risk assessment | Laporan lokal aktual |
| 05 | Privacy consent, backend API & Simulation | Alur reputasi terkontrol |
| 06 | Security report & integrasi UI | Seluruh alur P0 terhubung |
| 07 | Security, performance, accessibility & QA | Bukti pengujian teknis |
| 08 | User validation & release | MVP internal tervalidasi |

Estimasi hari-orang ditetapkan pemilik produk setelah spike hashing
incremental dan parser kontainer ZIP selesai — keduanya penentu risiko
teknis terbesar (MVP §19). Ukuran S/M/L pada dokumen ini bersifat relatif,
bukan janji tanggal.

```mermaid
flowchart TD
    A[Project Foundation] --> B[File Selection]
    B --> C[SHA-256 Worker]
    B --> D[File Identification]
    C --> E[Analysis State Management]
    D --> E
    E --> F[Risk Assessment]
    E --> G[Privacy Consent]
    G --> H[Backend API]
    F --> I[Security Report]
    H --> I
    J[Simulation Fixtures] --> I
    I --> K[Security & Performance]
    K --> L[Quality Assurance]
    L --> M[User Validation]
    M --> N[MVP v0.1.0-alpha]
```

---

## Backlog di luar MVP inti

| Fitur | Prioritas | Referensi |
|---|---|---|
| Riwayat sesi | P1 | FR-008, SCR-12, TC-039 |
| Pengaturan (mode, bahasa, simpan riwayat) | P1 | SCR-13 |
| Bahasa Inggris | P1 | Lokalisasi (MVP §13.5) |
| Safari | P1 | Kompatibilitas (MVP §13.2) |
| APK Inspector (metadata/izin nyata) | Future | DEC-08 B |
| PWA dan service worker | Future | DEC-09 |
| Provider production | Bersyarat | DEC-10 |
| Model distribusi & biaya | Perlu keputusan | DEC-11 |
| Rust engine | Bersyarat | DEC-13 |
| Integrasi Ryoku | Future | DEC-16 |
| Aplikasi Android | Future | DEC-03 |
| Database & autentikasi | Di luar MVP | DEC-07 |

---

## Definition of Done — MVP Kensa

MVP dinyatakan selesai apabila seluruh item berikut terpenuhi, sesuai
exit criteria PRD §23 dan MVP §20:

- [ ] FR-001 — File Selection
- [ ] FR-002 — File Identification
- [ ] FR-003 — Incremental File Hashing
- [ ] FR-004 — File Reputation (sesuai cakupan MVP)
- [ ] FR-005 — Security Report
- [ ] FR-006 — Privacy Consent
- [ ] FR-007 — Analysis Cancellation
- [ ] FR-009 — Clear Results
- [ ] Test case berlaku lulus: TC-001–038, TC-040, TC-041–047
- [ ] Corpus uji dan rumus metrik tercatat; hasil pengujian dapat diulang
- [ ] Tidak ada isi file yang terkirim ke jaringan (TC-040)
- [ ] Tidak ada hash yang terkirim tanpa persetujuan (TC-010, TC-018)
- [ ] Tidak ada API key di client bundle
- [ ] Analisis lokal berfungsi setelah aset termuat tanpa internet (TC-009)
- [ ] Seluruh hasil simulasi berlabel `SIMULATION`; tidak ada jalur UI tanpa label
- [ ] Website berjalan di `localhost` dan dapat diuji pengguna internal
- [ ] Daftar kekurangan untuk Phase 03 (Figma) tercatat
- [ ] Tidak ada isu keamanan kritis terbuka
- [ ] Lisensi provider sah untuk penggunaan produk (sebelum Live)
- [ ] Privacy policy & terms selaras dengan perilaku UI dan cache
- [ ] Monitoring hanya metrik agregat yang diizinkan (tanpa nama file/hash)
- [ ] Prosedur rollback dan penonaktifan provider cepat tersedia
- [ ] Persetujuan pemilik produk

---

## Riwayat perubahan TODO

| Tanggal | Perubahan |
|---|---|
| 2026-12-24 | TODO.md dibuat dari PRD/MVP 1.1.1 dan status implementasi prototipe front-end |
| 2026-12-25 | Phase 01 selesai: ESLint/Prettier, 0 warning, `.env.example`, Git, Node `engines`/`.nvmrc`, audit dependensi & lisensi, teks UI prototipe |
| 2026-12-25 | Integrasi GitHub: kode `web/`, panduan instalasi, dan workflow CI Node.js 22 untuk push serta PR ke `main`. |
| 2026-12-25 | Phase 02 selesai: file asli via picker/drop, validasi & metadata aktual, referensi `File` di memori, pemisahan fixture hanya `/pratinjau`, nama sebagai teks, verifikasi privasi jaringan, unit/E2E lulus. |
| 2026-12-27 | Phase 08 siap ditinjau: empat endpoint, simulasi lokal berdasarkan hash, isolasi QA, proteksi server dan pengujian mock. Live menunggu keputusan produk. |
| 2026-12-27 | Kesiapan Live Provider (Issue #16): evaluasi provider DEC-10/DEC-11, template keputusan PENDING, konfigurasi server fail-closed, registry kosong, fixture mock, 47 tes baru (total 337 Vitest, 45 Playwright lulus). Adapter nyata dan aktivasi Live tetap BLOCKED. |
