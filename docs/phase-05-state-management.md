# Analysis State Management — Phase 05

Dokumen ini menjelaskan arsitektur pengelolaan state pemeriksaan file Kensa
setelah Phase 05, sesuai PRD §14, MVP §5, dan Issue #8. Fase ini hanya
mengatur state, lifecycle, pembatalan, penghapusan hasil, pemulihan error,
serta kontrak reputasi yang diuji dengan mock. Penilaian risiko, backend, dan
provider reputasi nyata tetap berada di Phase 06–09.

## 1. Kondisi arsitektur sebelumnya

Sebelum Phase 05, `web/src/lib/state/kensa.svelte.ts` menyimpan pemeriksaan
aktual sebagai banyak field Svelte yang saling berkaitan:

```text
selection
progress
progressPhase
progressBytes
progressTotalBytes
localStage
inspectedContainer
localHash
localError
progressTimer
runToken
scenarioId
simScenarioId
```

Masalah yang ditemukan:

- Tidak ada satu objek state yang menjelaskan apakah pemeriksaan sedang
  memilih, memvalidasi, menganalisis, siap, gagal, atau dibatalkan. Layar UI
  (`screen`) menjadi penanda utama dan harus dijaga bersamaan dengan field
  lain.
- Progres fixture dan progres Worker aktual berbagi field `progress` serta
  timer. Pemisahan hanya bergantung pada `selection.source`.
- Hasil lokal, error, dan pilihan file disimpan sebagai field terpisah tanpa
  `analysisId` tingkat pemeriksaan. Perlindungan utama hanya `jobId` Worker.
- Belum ada state resmi `awaiting_consent`, `checking_reputation`,
  `completed`, dan `partial` untuk pemeriksaan aktual. Jalur consent dan
  laporan parsial hanya berupa fixture pratinjau.
- Belum ada kontrak client reputasi yang dapat dibatalkan dengan
  `AbortSignal` atau diuji dengan respons terlambat.
- Tombol **Hapus hasil** belum tersedia merata pada seluruh komponen laporan,
  layar error, dialog consent, atau proses aktif.

Baseline sebelum perubahan: 108 unit test pada 5 berkas dan 26 E2E lulus.
Pemeriksaan Phase 03–04 (hashing, parser ZIP terbatas, identifikasi 16 format,
timeout 30 detik, dan perilaku offline) dipertahankan tanpa perubahan pada
Worker atau algoritma identifikasi.

## 2. Pembagian tanggung jawab modul

| Modul | Tanggung jawab |
|---|---|
| `web/src/lib/state/analysis/types.ts` | Sebelas status resmi, discriminated union `AnalysisState`, state awal, dan type guard `hasAnalysisFile` / `hasAnalysisResult`. |
| `web/src/lib/state/analysis/events.ts` | Seluruh event bertipe `AnalysisEvent`, termasuk identitas proses pada event asinkron. |
| `web/src/lib/state/analysis/machine.ts` | Fungsi murni `transition(state, event)` untuk seluruh transisi, validasi identitas, progres monoton, serta helper `activeAnalysisId` dan `isAnalysisStatus`. Tidak melakukan I/O, membuat Worker, timer, atau menyentuh DOM. |
| `web/src/lib/state/analysis/reputation.ts` | Kontrak `ReputationClient.lookup(sha256, signal)`, `ReputationResult`, `ReputationFailure`, pesan Bahasa Indonesia, validasi respons, dan normalisasi error tanpa detail internal. |
| `web/src/lib/state/analysis/lifecycle.ts` | `ReputationSession`: `AbortController`, timeout 20 detik bawaan, pengabaian callback setelah batal/timeout, dan pembersihan timer; `formatProcessId`. |
| `web/src/lib/state/kensa.svelte.ts` | Controller Svelte 5: menyimpan `analysisState` sebagai `$state.raw`, menerjemahkan aksi UI menjadi event, menjalankan side effect Worker/reputasi, navigasi layar, dan membershipkan resource. Selector turunan tetap berupa `$derived` di sini agar tidak menambah abstraksi kecil yang terpisah. |
| `web/src/lib/analysis/local-analysis.ts` | Pengelolaan satu Worker aktif, `jobId`, timeout lokal 30 detik, validasi pesan, dan `terminate()` (tidak diubah pada Phase 05). |
| `web/src/lib/components/KensaApp.svelte` | Menghubungkan layar dengan state controller. Dialog consent muncul dari state aktual `awaiting_consent` atau layar pratinjau `consent`. |
| Komponen scanner/report/privacy/screens | Menampilkan data dan meneruskan aksi pengguna; tidak memiliki salinan state pemeriksaan sendiri. Handler `Hapus hasil` selalu memanggil `clearResults()` milik controller. |
| `web/src/lib/fixtures/` | Data skenario dan navigasi `/pratinjau`, tetap terpisah dari hasil file pengguna. |

Tidak ada library state management baru (`Redux`, `Zustand`, `XState`)
karena reducer murni dan Runes Svelte sudah memenuhi kebutuhan tanpa
dependensi tambahan.

## 3. State resmi dan data yang disimpan

| State | Data utama | Catatan pembersihan |
|---|---|---|
| `idle` | tidak ada | Tidak membawa file, hasil, error, atau identitas. |
| `selected` | `analysisId`, `file`, `metadata`, `validated` | `File` disimpan sampai analisis dimulai. |
| `validating` | `analysisId`, `file`, `metadata` | Validasi Phase 02 selesai sinkron saat pemilihan; state tetap tersedia untuk transisi resmi. |
| `analyzing` | `analysisId`, `file`, `metadata`, `stage`, `progress`, `inspectedContainer` | Referensi `File` dilepas saat sukses. |
| `local_ready` | `analysisId`, `metadata`, `result` | `File` sudah dilepas; hanya metadata dan hasil yang tersimpan. |
| `awaiting_consent` | `analysisId`, `metadata`, `result` | Tidak ada request reputasi sebelum persetujuan. |
| `checking_reputation` | `analysisId`, `requestId`, `metadata`, `result` | `AbortController` aktif selama menunggu. |
| `completed` | `analysisId`, `metadata`, `result`, `reputation` | Hasil lokal dan hasil reputasi mock/kelak nyata. |
| `partial` | `analysisId`, `metadata`, `result`, `error` | Hasil lokal dan SHA-256 tetap tersedia; error reputasi terpisah. |
| `failed` | `analysisId`, `metadata`, `file` (bila masih ada), `error`, `stage`, `progress`, `inspectedContainer` | `File` dipertahankan untuk retry hanya bila masih tersedia dan error bukan `unsupported`. |
| `cancelled` | tidak ada | Tidak membawa hasil, hash, file, atau metadata pemeriksaan sebelumnya. |

State pemeriksaan tidak dicampur dengan kategori lain:

- **Analysis state**: `analyzing`, `local_ready`, `failed`, `cancelled`, dst.
- **Analysis stage**: `preparing`, `identifying`, `inspecting_container`,
  `checking_extension`, `hashing`.
- **Identification status**: `identified`, `probable`, `ambiguous`,
  `corrupted`, `unsupported`, `unknown`.
- **Extension finding**: `informational` atau `suspicious`.
- **Risk status** dan **coverage**: tetap milik fixture/laporan, bukan state
  pemeriksaan.
- **UI screen**: `scanner`, `progress`, `details`, `partial`, `cancelled`,
  dst. Layar dipilih controller berdasarkan state dan aksi navigasi.

## 4. Diagram state machine

```mermaid
stateDiagram-v2
    [*] --> Idle

    Idle --> Selected: FILE_SELECTED
    Selected --> Validating: VALIDATION_STARTED
    Validating --> Selected: VALIDATION_SUCCEEDED
    Validating --> Idle: VALIDATION_REJECTED
    Selected --> Analyzing: START_ANALYSIS (validated)

    Analyzing --> LocalReady: LOCAL_SUCCEEDED
    Analyzing --> Failed: LOCAL_FAILED
    Analyzing --> Failed: LOCAL_TIMEOUT
    Analyzing --> Cancelled: CANCEL

    LocalReady --> AwaitingConsent: REQUEST_REPUTATION
    AwaitingConsent --> LocalReady: DECLINE_CONSENT / DISMISS_CONSENT
    AwaitingConsent --> CheckingReputation: APPROVE_CONSENT

    CheckingReputation --> Completed: REPUTATION_SUCCEEDED
    CheckingReputation --> Partial: REPUTATION_FAILED
    CheckingReputation --> Partial: REPUTATION_TIMEOUT
    CheckingReputation --> Cancelled: CANCEL

    Partial --> AwaitingConsent: RETRY_REPUTATION
    Partial --> LocalReady: USE_LOCAL_RESULT

    Failed --> Analyzing: RETRY_LOCAL (ID baru, file tersedia)
    Failed --> Idle: PICK_ANOTHER_FILE / RETURN_TO_SCANNER
    Cancelled --> Idle: RETURN_TO_SCANNER

    Idle --> Idle: CLEAR_RESULTS
    Selected --> Idle: CLEAR_RESULTS
    Validating --> Idle: CLEAR_RESULTS
    Analyzing --> Idle: CLEAR_RESULTS
    LocalReady --> Idle: CLEAR_RESULTS
    AwaitingConsent --> Idle: CLEAR_RESULTS
    CheckingReputation --> Idle: CLEAR_RESULTS
    Completed --> Idle: CLEAR_RESULTS
    Partial --> Idle: CLEAR_RESULTS
    Failed --> Idle: CLEAR_RESULTS
    Cancelled --> Idle: CLEAR_RESULTS
```

Event yang tidak diizinkan pada state aktif, event dengan `analysisId` atau
`requestId` yang tidak cocok, event terminal duplikat, serta pengulangan
`CANCEL`/`CLEAR_RESULTS` mengembalikan objek state yang sama tanpa error.

## 5. Daftar event

| Kelompok | Event |
|---|---|
| Pemilihan dan validasi | `FILE_SELECTED`, `VALIDATION_STARTED`, `VALIDATION_SUCCEEDED`, `VALIDATION_REJECTED`, `PICK_ANOTHER_FILE` |
| Analisis lokal | `START_ANALYSIS`, `STAGE_CHANGED`, `HASH_PROGRESS`, `LOCAL_SUCCEEDED`, `LOCAL_FAILED`, `LOCAL_TIMEOUT` |
| Consent dan reputasi | `REQUEST_REPUTATION`, `APPROVE_CONSENT`, `DECLINE_CONSENT`, `DISMISS_CONSENT`, `REPUTATION_SUCCEEDED`, `REPUTATION_FAILED`, `REPUTATION_TIMEOUT` |
| Lifecycle dan pemulihan | `CANCEL`, `CLEAR_RESULTS`, `RETRY_LOCAL`, `RETRY_REPUTATION`, `USE_LOCAL_RESULT`, `RETURN_TO_SCANNER` |

Event Worker dan reputasi membawa identitas proses. `validated === false`
pada state `selected` menolak `START_ANALYSIS`; controller selalu melewati
`VALIDATION_STARTED` lalu `VALIDATION_SUCCEEDED` untuk file yang lolos
validasi Phase 02. Pesan validasi yang ditolak disimpan controller pada
`errorMessage` karena state `idle` resmi tidak membawa payload hasil lama.

## 6. Identitas proses

| Identitas | Contoh | Cakupan |
|---|---|---|
| `analysisId` | `analysis-001` | Satu pemeriksaan file, dari pemilihan sampai dibatalkan/dihapus. Retry lokal membuat ID baru. |
| `jobId` | `job-1` | Satu pekerjaan Worker pada `LocalAnalysisService`; retry membuat job baru. |
| `requestId` | `reputation-001` | Satu percobaan pemeriksaan reputasi; retry membuat request baru meskipun `analysisId` tetap. |

Nama file dan SHA-256 tidak pernah dipakai sebagai identitas proses. Callback
Worker memeriksa `analysisId` di controller dan `jobId` di
`LocalAnalysisService`; callback reputasi memeriksa `analysisId` dan
`requestId` sebelum mengubah state.

## 7. Aturan lifecycle dan cleanup

### Analisis lokal

1. `acceptFiles()` memvalidasi tepat satu file 1–100.000.000 byte. Input
   tidak valid menghentikan proses lama, membersihkan state, dan menampilkan
   pesan validasi tanpa menyimpan pilihan.
2. File valid selalu mendapat `analysisId` baru, lalu melewati `validating`
   secara sinkron dan berhenti di `selected` dengan tombol **Mulai analisis
   lokal**.
3. `startAnalysis()` hanya membuat Worker setelah pengguna menekan tombol.
   Klik ganda diabaikan karena state sudah `analyzing` dan service menolak job
   kedua.
4. `onStage`, `onProgress`, `onComplete`, `onError`, dan timeout 30 detik
   dipetakan ke event state machine. Persentase dihitung dari byte aktual,
   dijepit ke total file, dan tidak pernah menurun.
5. Setelah sukses, service menghentikan Worker, hasil divalidasi (termasuk
   SHA-256 64 heksadesimal dan kesesuaian temuan ekstensi), lalu state menjadi
   `local_ready` tanpa referensi `File`.
6. Error lokal menghasilkan `failed`. `File` dipertahankan hanya untuk retry
   bila masih tersedia; kegagalan `unsupported` tidak menawarkan retry dan
   meminta pengguna memilih file di browser lain.
7. Retry lokal membuat Worker, `analysisId`, dan `jobId` baru, mereset progres
   dan error, serta memulai timeout 30 detik baru. Retry tidak otomatis.

### Pembatalan

`cancelAnalysis()` memanggil `LocalAnalysisService.cancel()` (yang memanggil
`terminate()` dan menghapus callback Worker), `ReputationSession.cancel()`
(`AbortController.abort()` dan `clearTimeout`), menghentikan timer pratinjau,
melepas `File` serta hasil, lalu membuat state `cancelled` dari state aktif
`analyzing` atau `checking_reputation` (sesuai langkah 4 dan 6 MVP §5). Bila
dipanggil secara programatik dari state lain, controller tetap membersihkan
data lebih dahulu agar layar Cancelled tidak membawa hasil lama. Respons yang
tiba setelahnya diabaikan oleh pemeriksaan identitas dan callback yang sudah
dilepas. Pembatalan berulang aman.

### Clear Results

`clearResults()` adalah satu-satunya jalur hapus dan dipakai oleh tombol
**Hapus hasil** di seluruh laporan, Detail File aktual maupun fixture, laporan
parsial, detail deteksi, simulasi, layar error, dialog consent, dan progres
aktif. Fungsi ini:

- menghentikan Worker dan request reputasi aktif;
- menghapus timeout dan timer pratinjau;
- melepas referensi `File`, metadata, hasil identifikasi, ekstensi, SHA-256,
  progres, tahap, error, hasil reputasi, dan persetujuan;
- mengembalikan state ke `idle` dan layar ke Scanner;
- menampilkan `Hasil pemeriksaan dihapus dari sesi ini.`

Pesan tersebut merujuk pada pembersihan state dan referensi yang dikelola
Kensa di memori halaman, bukan klaim penghapusan fisik dari penyimpanan
perangkat atau server pihak lain.

### Consent dan reputasi (mock)

- `requestReputation()` memindahkan `local_ready` ke `awaiting_consent` tanpa
  memanggil lookup.
- Tolak atau tutup/Escape (`DECLINE_CONSENT` / `DISMISS_CONSENT`) menutup
  dialog dan mempertahankan `local_ready`.
- Persetujuan baru memanggil `ReputationClient.lookup(sha256, signal)` melalui
  `ReputationSession` dengan `requestId` baru dan timeout 20 detik.
- Hasil valid menjadi `completed`; gagal, respons tidak valid, atau timeout
  menjadi `partial` dengan hasil lokal tetap tersedia.
- Retry reputasi meminta persetujuan baru, mempertahankan `analysisId` dan
  hasil lokal, memakai `requestId` baru, dan tidak menghitung ulang SHA-256.
- Tanpa client yang diinjeksi, persetujuan tidak mengirim data dan
  mengembalikan pengguna ke `local_ready` dengan pesan layanan belum tersedia.
- Saat controller dihancurkan, seluruh resource dan timer dibersihkan,
  `ReputationSession` di-`dispose`, dan state dikembalikan ke `idle`.

## 8. Pemisahan state aktual dan pratinjau

- Pemeriksaan file pengguna hanya memakai `analysisState` dan turunan
  `$derived`. `scenarioId` tidak pernah menentukan hasil file aktual.
- Fixture memakai `fixtureSelection`, `previewProgress`, `previewPhase`,
  `previewStage`, `previewInspectedContainer`, dan `previewTimer` yang
  terpisah. Timer hanya berjalan untuk simulasi fixture dan dihentikan saat
  batal, ganti file, pindah layar, atau controller dihancurkan.
- Memilih file asli dari `/pratinjau` tetap menghasilkan
  `selection.source === 'local'` dan menjalankan Worker nyata. Sebaliknya,
  memilih fixture selalu membersihkan proses aktual lebih dahulu.
- Query parameter pratinjau hanya diproses saat halaman `/pratinjau` dimuat
  atau diubah lewat bilah kontrol, tidak pernah mengubah laporan file aktual.
  Setelah `Hapus hasil` atau pembatalan di `/pratinjau`, URL ikut disinkronkan.
- Label `SIMULATION` dan seluruh layar QA tetap tersedia.

## 9. Keputusan implementasi dan batasan

- **Tanpa dependensi baru:** reducer murni + Runes Svelte. Tidak ada
  `Redux`, `Zustand`, atau `XState`.
- **`local_ready` melepas `File`:** metadata dan hasil tetap cukup untuk
  laporan dan retry reputasi; file tidak lagi diperlukan setelah sukses.
- **Reputasi hanya kontrak mock:** default controller tidak memiliki
  `reputationClient`, sehingga halaman utama tidak membuat request reputasi
  nyata dan tidak mengirim SHA-256. Client hanya diinjeksi pada unit test.
  DEC-10 (provider production, lisensi, dan ketentuan penggunaan) tetap
  terbuka untuk Phase 08.
- **Tidak ada statistik vendor karangan:** state `checking_reputation`
  menampilkan indikator menunggu tanpa angka provider. Laporan parsial lokal
  hanya menampilkan error, metadata, temuan identifikasi lokal, dan SHA-256.
- **Error reputasi dinormalisasi:** detail internal/stack trace tidak
  ditampilkan; kode yang dikenal dipetakan ke pesan Bahasa Indonesia.
- **Risiko Phase 06 tidak dihitung:** hasil aktual berhenti di Detail File
  sampai mesin risiko dan laporan final tersedia. Fixture laporan tetap
  berlabel `SIMULATION`/pratinjau.
- **Fokus keyboard:** `KensaApp` memindahkan fokus ke area utama `#konten`
  setiap layar berubah, sehingga setelah pembatalan atau **Hapus hasil** fokus
  tidak hilang ke `body` dan pengguna dapat melanjutkan dengan Tab.
- **Pengujian deterministik:** Worker dipalsukan untuk lifecycle/race
  condition, dan reputasi memakai promise yang diselesaikan manual oleh test.
  E2E memakai Worker nyata dan build produksi, termasuk pembatalan saat
  struktur ZIP dan hashing 100 MB.
