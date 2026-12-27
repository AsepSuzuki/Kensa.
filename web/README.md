# Kensa Web: Laporan Keamanan (Phase 09)

Prototipe SvelteKit + TypeScript + Tailwind CSS untuk Kensa, berdasarkan
`Desain Figma Kensa.html` v1.2.0 dan PRD/MVP v1.1.1 (disetujui 24 Des 2026).

> Di `/`, Kensa mengenali format file, memeriksa ekstensi, dan menghitung
> SHA-256 di perangkat pengguna. Ringkasan laporan menjelaskan tingkat risiko dari
> temuan lokal, batas cakupan, dan tindakan yang disarankan. Skenario
> reputasi di `/pratinjau` memakai data sintetis. Tidak ada hash yang dikirim.

## Menjalankan

Persyaratan: Node.js ≥ 20.19 (`.nvmrc` dan CI memakai 22), npm ≥ 10.

```bash
npm install
npm run dev        # pengembangan → http://127.0.0.1:5173
npm run build      # build produksi (adapter-node)
npm run start      # menjalankan build produksi
npm run check      # svelte-check (tipe + Svelte) — 0 error, 0 warning
npm run lint       # ESLint (flat config, Svelte + TypeScript)
npm run format     # Prettier --write
npm run format:check
npm run audit:licenses  # perbarui ../docs/dependency-audit.md
npm run test:unit  # Vitest (format/validasi, hashing, Worker, state machine, lifecycle, reputasi mock)
npm run test:e2e   # Playwright + axe-core, build produksi dan fixture consent lokal
```

E2E menjalankan build produksi di port 4173 untuk menguji aset dan offline.
Fixture khusus persetujuan berjalan terpisah di port 4174 dengan Worker
nyata dan penyedia mock. Port 4175 menyajikan `/pratinjau` melalui server
pengembangan. Untuk memakai Chromium sistem:

```bash
PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

Jika ingin menguji server lain yang sudah berjalan, isi `PLAYWRIGHT_BASE_URL`.

## Laporan keamanan (Phase 09)

Setelah analisis lokal, ringkasan menampilkan risiko, cakupan, bukti, saran,
dan SHA-256 yang bisa disalin. Buka **Detail file** untuk melihat metadata
lengkap. **Detail deteksi** muncul hanya jika ada daftar vendor. Tindakan
**Hapus hasil** dan **Periksa file lain** kembali ke Scanner.

- [Alur dan sumber data laporan](../docs/phase-09-security-report.md)
- [Hasil pengujian dan tangkapan layar](../docs/phase-09-test-results.md)

## Rute

| Rute                                | Isi                                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `/`                                 | Scanner → File terpilih → Analisis lokal → Laporan keamanan → Detail file           |
| `/pratinjau`                        | Halaman QA khusus pengembangan (404 di produksi)                                    |
| `/api/v1/health`, `/api/v1/version` | Status layanan dan versi paket                                                      |
| `/api/v1/providers/status`          | Ketersediaan penyedia, nonaktif secara default                                      |
| `/api/v1/reputation`                | POST JSON berisi satu field `sha256`. Tanpa penyedia, input valid menghasilkan 503. |

### API dan Simulation (Phase 08)

Di `/pratinjau`, pilih file, jalankan analisis lokal, lalu pilih **Simulasikan
reputasi** pada laporan. Browser mencari hash Worker di tabel sintetis.
Hash asing menghasilkan **Belum diketahui** tanpa statistik vendor. Halaman `/`
tetap lokal.

Konfigurasi Live hanya dibaca server melalui `$env/dynamic/private`
(`REPUTATION_LIVE_ENABLED`, `REPUTATION_PROVIDER`,
`REPUTATION_PROVIDER_API_KEY`) dan nonaktif secara default. Registry provider
yang disetujui masih kosong, jadi variabel environment saja tidak mengaktifkan
Live. Lihat [konfigurasi Live](../docs/phase-08-live-configuration.md) sebelum
menyentuh environment produksi.

- [Kontrak API, batas, timeout, dan provider](../docs/phase-08-backend-api.md)
- [Evaluasi provider dan biaya](../docs/phase-08-provider-evaluation.md)
- [Keputusan Product Owner (PENDING)](../docs/phase-08-provider-decision.md)
- [Konfigurasi Live dan prosedur penonaktifan](../docs/phase-08-live-configuration.md)
- [Membuat file uji dan mengulang simulasi](../docs/phase-08-simulation.md)
- [Pemetaan pengujian](../docs/phase-08-test-results.md)
- [Hasil pengujian Live/mock](../docs/phase-08-live-test-results.md)

### Perilaku pemilihan file (Phase 02)

- `/` memakai mode **Local** sebagai bawaan. File dipilih lewat file picker
  atau drag & drop; daftar data uji hanya tampil di `/pratinjau`.
- Setelah validasi berhasil, SCR-02 menampilkan nama, ukuran terbaca dan
  jumlah byte tepat, ekstensi, tipe yang dideklarasikan browser, serta mode
  Local. Fallback: `Tanpa ekstensi` dan `Tidak dideklarasikan browser`.
- Referensi objek `File` asli disimpan di state controller selama pilihan
  aktif, lalu dilepaskan saat ganti file, batal, pindah ke simulasi, atau
  controller dihancurkan.
- Validasi: tepat satu file, ukuran > 0 byte, dan maksimal 100.000.000 byte
  (file tepat 100 MB diterima; 100.000.001 byte ditolak). Input tidak valid
  menampilkan `role="alert"` dan tidak disimpan.
- Nama file dirender sebagai teks (bukan HTML), termasuk nama panjang,
  Unicode, spasi, banyak titik, dan tanpa ekstensi.
- File pengguna tidak dipetakan ke skenario fixture berdasarkan nama. Fixture
  hanya tersedia di `/pratinjau` atau Simulation eksplisit dengan label
  `SIMULATION`.
- Kensa tidak mengirim file, metadata, atau hash ke
  jaringan maupun disimpan di URL, localStorage, sessionStorage, atau
  IndexedDB.

### Identifikasi file (Phase 04)

1. Pilih file. Tipe dari browser dan ekstensi pada layar awal hanya menjelaskan metadata.
2. Klik **Mulai analisis lokal**. Worker memeriksa pola byte dan struktur file.
   Untuk ZIP, Worker membaca daftar entri dan memeriksa header lokal.
   Kensa membatasi direktori hingga 8 MiB dan jumlah entri hingga 10.000.
   Kensa tidak mengekstrak, menjalankan, atau membuka arsip bersarang.
3. Di **Detail file**, bandingkan format dengan ekstensi. Sebagai contoh,
   JPEG bernama `foto.png` menghasilkan informasi tambahan. APK bernama
   `foto.jpg` memicu peringatan. Nama `undangan.pdf.apk` tetap mendapat
   penanda ekstensi ganda meski ekstensi akhirnya cocok.

Jika format belum pasti, Kensa menampilkan alasannya dan tetap menghitung
hash selama file terbaca. Lihat [aturan lengkap](../docs/phase-04-parser-evaluation.md),
[hasil uji dan cara mengulangnya](../docs/phase-04-identification-results.md),
serta [benchmark](../docs/phase-04-benchmark.md).

### SHA-256 dan pembatalan (Phase 03–04)

- Tombol **Mulai analisis lokal** menjalankan SHA-256 aktual di Web Worker.
  Satu file dibaca dengan `file.slice()` per chunk 2 MiB dan satu instance
  hasher dipakai dari awal sampai akhir.
- SCR-04 menampilkan tahap yang sedang berjalan. Saat hashing, persentase mengikuti jumlah byte yang
  diproses (`floor(bytes / total * 100)`), nama file, ukuran, dan tombol
  **Batalkan analisis**.
- Hanya satu pemeriksaan aktif. Klik ganda diabaikan; pembatalan memanggil
  `worker.terminate()`, membersihkan referensi `File` dan hasil sebagian,
  lalu membuka SCR-16.
- Timeout 30 detik berjalan di main thread. Kegagalan Worker, pembacaan file,
  library, hashing, hasil tidak valid, atau timeout menampilkan pesan Bahasa
  Indonesia dengan **Coba lagi** bila file masih tersedia atau pilihan file
  lain. Kegagalan lokal tidak pernah beralih ke fixture.
- Setelah sukses, referensi objek `File` dilepaskan tetapi metadata tetap
  tersedia di memori bersama hasil identifikasi dan hash 64 karakter heksadesimal
  huruf kecil hingga pengguna menghapus hasil atau meninggalkan pemeriksaan.
- Hash dapat disalin ke clipboard. Jika Clipboard API gagal atau ditolak,
  bidang teks read-only dan instruksi salin manual ditampilkan tanpa
  menghapus hasil.
- Worker dibuat inline dalam bundel halaman sehingga setelah halaman termuat,
  analisis lokal tetap berjalan saat koneksi diputus (DEC-09, tanpa PWA atau
  service worker).
- Library: `hash-wasm` 4.13.0 (MIT). Evaluasi library ada di
  `../docs/phase-03-hashing-evaluation.md`; hasil ukur perangkat ada di
  `../docs/phase-03-benchmark.md`.

### State pemeriksaan (Phase 05)

- Pemeriksaan aktual memakai satu `AnalysisState` bertipe discriminated union
  dengan sebelas status resmi: `idle`, `selected`, `validating`, `analyzing`,
  `local_ready`, `awaiting_consent`, `checking_reputation`, `completed`,
  `partial`, `failed`, `cancelled`. Transisi murni ada di
  `src/lib/state/analysis/machine.ts`; controller hanya mengoordinasikan
  Worker, reputasi, navigasi, dan cleanup.
- Setiap pemeriksaan memiliki `analysisId` unik, terpisah dari `jobId` Worker
  dan `requestId` reputasi. Retry lokal membuat `analysisId` dan `jobId` baru;
  retry reputasi mempertahankan hasil lokal dan memakai `requestId` baru.
  Callback dengan identitas lama diabaikan sehingga hasil antar-pemeriksaan
  tidak tercampur.
- **Batalkan analisis** menghentikan Worker, membatalkan request reputasi
  (bila ada), menghapus timer, melepas `File` dan hasil, lalu menampilkan
  layar `Analisis dibatalkan`. **Hapus hasil** tersedia di seluruh laporan,
  Detail File, laporan parsial, detail deteksi, simulasi, layar error, dan
  progres aktif. Dari dialog consent, tutup dialog terlebih dahulu. Hapus
  hasil mengembalikan state ke `idle`/Scanner dengan toast `Hasil pemeriksaan
dihapus dari sesi ini.` Aksi ini membersihkan referensi di memori sesi.
- Retry lokal memakai `File` yang masih tersedia, Worker baru, progres dan
  error yang direset, serta timeout 30 detik baru. Browser tanpa Web Worker
  menampilkan pesan kompatibilitas tanpa tombol retry dan tanpa fallback ke
  fixture.
- State dan timer pratinjau QA terpisah dari pemeriksaan aktual. Memilih file
  asli di `/pratinjau` tetap menjalankan Worker nyata dengan
  `selection.source === 'local'`.
- Kontrak `ReputationClient.lookup(sha256, signal)` hanya diinjeksi pada
  pengujian dengan mock deterministik; controller default tidak memiliki client
  dan tidak membuat request jaringan. Timeout reputasi 20 detik, `AbortSignal`,
  state `partial`, serta pengabaian respons terlambat diuji tanpa backend.
  Provider nyata tetap menunggu DEC-10 (Phase 08).
- Rincian arsitektur: [dokumentasi state management](../docs/phase-05-state-management.md)
  dan [hasil pengujian Phase 05](../docs/phase-05-test-results.md).

### Penilaian risiko (Phase 06)

- Detail file mengambil penilaian dari pemeriksaan aktif. APK yang memakai
  ekstensi gambar menghasilkan **Mencurigakan**, JPEG berakhiran `.png`
  menghasilkan **Informasi tambahan**, dan hasil lokal tanpa temuan
  menghasilkan **Belum diketahui**.
- Matriks di `src/lib/analysis/risk/` menghitung tingkat risiko, cakupan,
  dan usia data secara terpisah. Deteksi positif tetap dihitung pada laporan
  lama atau jika tanggal analisis tidak valid. **Tidak ada deteksi**
  memerlukan laporan memadai dan terkini sesuai DEC-14.
- Skenario Simulation di `/pratinjau` menjalankan matriks yang sama dengan
  fakta sintetis. Hanya pilihan eksplisit di QA yang memulai simulasi.
- Lihat [matriks dan arsitektur](../docs/phase-06-risk-assessment.md) serta
  [hasil pengujian](../docs/phase-06-test-results.md).

### Privasi dan persetujuan (Phase 07)

- Buka **Privasi** untuk melihat data yang tetap di perangkat, batas
  pemeriksaan reputasi, dan cara menghapus hasil lokal.
- Jika client dan provider tersedia, dialog menampilkan SHA-256 hasil Worker
  dan tujuan pemeriksaan. Setuju memulai satu lookup. **Gunakan hasil lokal
  saja** mempertahankan `local_only`; **Batalkan**, Escape, dan klik di luar
  dialog menutupnya tanpa memulai lookup. Percobaan ulang memerlukan
  persetujuan baru.
- Build `/` belum memiliki client reputasi. `/pratinjau?layar=consent`
  menampilkan contoh dialog, sedangkan skenario `SIMULATION` tidak meminta
  persetujuan online.
- Lihat [arsitektur](../docs/phase-07-privacy-consent.md) dan
  [bukti pengujian](../docs/phase-07-test-results.md).

### Mode pratinjau (`/pratinjau`)

Parameter query (dapat juga diubah lewat bilah kontrol; terpilih otomatis
tersimpan di URL):

- `?layar=<layar>` — `scanner` (SCR-01), `selected` (SCR-02), `consent`
  (SCR-03), `progress` (SCR-04), `report` (SCR-05/06/07/08/14),
  `details` (SCR-09), `detection` (SCR-10), `error` (SCR-11),
  `cancelled` (SCR-16), `privacy` (SCR-17), `simulation` (SCR-18),
  `partial` (SCR-15), `empty` (keadaan kosong FR-009)
- `?kasus=<kasus>` — `suspicious`, `high-risk`, `no-detection`, `unknown`,
  `informational`, `partial`
- `?sim=<skenario>` — `sim-eicar`, `sim-apk`, `sim-pdf`, `sim-stale`,
  `sim-stale-positive`, `sim-unknown` (khusus `layar=simulation`)
- `?apk=1` — tampilkan panel APK Inspector (pratinjau opsional)

Contoh:

```
http://127.0.0.1:5173/pratinjau?layar=report&kasus=suspicious&apk=1
http://127.0.0.1:5173/pratinjau?layar=simulation&sim=sim-eicar
```

## Yang sudah diimplementasikan

- Design tokens dari frame Foundations (warna status, radius 24px kartu /
  8px kontrol, shadow kartu), font lokal **Inter** dan **JetBrains Mono**
  (WOFF2 di `static/fonts/`, tanpa Google Fonts saat runtime; lisensi OFL
  menyertai file font).
- Komponen UI reusable: `Button`, `Card`, `Pill`, `FileRow`, `HashField`,
  `FindingsList`, `Toast`, `Icon` (sprite SVG lokal).
- Satu komponen status (`RiskStatusCard`) untuk No Detection, Suspicious,
  High Risk, Informational, dan Unknown — selalu ikon + teks, tidak pernah
  warna saja.
- Label `SIMULATION` pada mode simulasi (ringkasan, detail, mode badge).
- Panel **APK Inspector** sebagai panel fixture opsional yang terisolasi
  (default tersembunyi; status inti laporan tidak bergantung padanya),
  sesuai keputusan implementasi: PRD/MVP v1.1.1 menempatkannya setelah MVP
  core (DEC-08 B) sedangkan HTML v1.2.0 menggambarnya dalam laporan.
- Dialog consent native `<dialog>` (fokus awal, Escape, backdrop).
- Validasi dan metadata file asli sesuai FR-001/Phase 02: satu file, maks.
  100.000.000 byte, file 0 byte dan pilihan banyak file ditolak, metadata
  aktual ditampilkan, nama dirender sebagai teks, dan tidak ada upload.
- State machine Phase 05, pembatalan dan Clear Results terpusat, retry lokal
  dengan identitas baru, error recovery, serta lifecycle consent/reputasi mock.
- Layout mobile-first (320px teruji tanpa overflow horizontal), target
  sentuh ≥44px pada mobile, kontras batas kontrol interaktif ≥3:1,
  `prefers-reduced-motion` mematikan animasi (terverifikasi: spinner berhenti).
- Pemetaan layar mengikuti fungsi PRD (mis. HTML 05 Suspicious → PRD SCR-06).
  Riwayat sesi (SCR-12) dan Pengaturan (SCR-13) adalah P1 pada PRD sehingga
  **tidak** ditampilkan pada navigasi prototipe ini.

## Batasan / langkah berikut (belum dikerjakan)

- Pemeriksaan izin atau sertifikat APK lanjutan.
- Provider nyata (DEC-10, DEC-11, dan issue #17) serta riwayat sesi (FR-008).
- PWA/service worker, Android, dan pengujian performa perangkat mobile acuan
  (target mobile belum diverifikasi).

## Struktur

```text
src/
├── app.css / app.html
├── lib/
│   ├── analysis/    constants, types, sha256 (hash-wasm), local-analysis (Worker lifecycle)
│   │   ├── identification/  pola byte, metadata ZIP, subtipe, ekstensi
│   │   └── risk/           matriks klien, usia laporan dan fakta reputasi
│   ├── components/  layout, ui, scanner, report, apk, privacy, screens, preview
│   ├── fixtures/    pemuat QA dan penilaian pratinjau
│   ├── reputation/  kontrak bersama dan client HTTP
│   ├── server/      layanan reputasi, rate limit, circuit breaker
│   ├── state/       kensa.svelte.ts (controller alur + pratinjau QA)
│   │   └── analysis/  types, events, machine, lifecycle, reputation
│   ├── styles/      tokens, typography, base, layout, motion, utilities
│   ├── workers/     hash.worker.ts (identifikasi, ekstensi, SHA-256)
│   ├── types.ts
│   └── utils/       format.ts (format byte + validasi file)
├── routes/
│   ├── +page.svelte          alur utama
│   ├── api/v1/               empat endpoint SvelteKit
│   └── pratinjau/+page.svelte halaman QA
../tests/                     unit, e2e, fixtures/consent, fixtures/simulation
```

## Konfigurasi lingkungan

Salin `.env.example` ke `.env` bila diperlukan. `.env` tidak pernah
di-commit; provider reputasi masih nonaktif (DEC-10) sehingga variabel
provider sengaja kosong.

## Git & versioning

Repository Git berada di root proyek (`~/kensa/`), branch default `main`.
Versi mengikuti format `v<mayor>.<minor>.<patch>-<tahap>`; target MVP
adalah `v0.1.0-alpha`. Audit dependensi dan lisensi awal tercatat di
`../docs/dependency-audit.md` (termasuk 3 temuan `npm audit` melalui
SvelteKit 2 yang menunggu upgrade mayor ke SvelteKit 3 sebelum production).
