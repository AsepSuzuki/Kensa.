# Hasil Pengujian Phase 05 — Analysis State Management

Laporan ini mencatat bukti pengujian Issue #8 pada 26 Desember 2026. Semua
angka berasal dari eksekusi lokal build produksi dan unit test di repositori,
bukan perkiraan. Pengujian reputasi memakai mock terkontrol; tidak ada
provider reputasi nyata, backend, atau pengiriman SHA-256 pengguna pada fase
ini.

## 1. Lingkungan pengujian

| Komponen | Versi / keterangan |
|---|---|
| Sistem operasi | Linux 7.4.0-3-cachyos x86_64 |
| CPU / RAM | Intel Core i5-6300U 2,40 GHz (4 thread), RAM 7,6 GiB |
| Node.js lokal | v26.15.0, npm 12.2.3 (`.nvmrc` dan CI memakai Node 22) |
| Browser E2E | Chromium 159.0.8154.112 sistem di `/usr/bin/chromium` |
| Playwright | 1.66.1 (Chromium headless) |
| Vitest | 5.1.2 |
| SvelteKit / Vite | 2.70.4 / 7.3.8 |
| Library hashing | `hash-wasm@4.13.0`, potongan 2 MiB |
| Build | Produksi `node build` di localhost, port 4173 (E2E) dan 4174 (performa) |
| Data uji | File sintetis sementara; tangkapan layar memakai `contoh-sintetis.txt` |

Perintah E2E menggunakan Chromium sistem:

```sh
cd web
PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e
```

## 2. Baseline sebelum implementasi

Baseline diambil dari Phase 04 (PR #7) sebelum perubahan Phase 05.

| Pemeriksaan | Baseline Phase 04 |
|---|---|
| Svelte Check | 0 error, 0 warning |
| ESLint | Lulus |
| Prettier | Lulus |
| Unit test | 108/108 lulus pada 5 berkas |
| E2E Playwright | 26/26 lulus |
| Production build | Berhasil |
| Format didukung | 16 |
| Akurasi identifikasi korpus sintetis | 99/99 (100%) |
| Konsistensi SHA-256 korpus | 120/120 |
| `npm audit` | 1 high, 2 low (sudah diketahui, tanpa perubahan dependensi) |

Rincian baseline unit test: `file-identification.test.ts` 55,
`local-analysis.test.ts` 14, `sha256.test.ts` 14, `format.test.ts` 13,
`kensa-controller.test.ts` 12.

## 3. Hasil unit test

`npm run test:unit` lulus **146/146 tes pada 8 berkas** (4,05 detik). Tidak
ada tes yang dilewati atau dilemahkan. Tiga berkas baru menyumbang 38 tes.

| Berkas | Tes | Status | Cakupan utama |
|---|---:|---|---|
| `web/tests/unit/analysis-machine.test.ts` | 12 | Lulus | Sebelas state, transisi valid/tidak valid, identitas proses, progres monoton, event duplikat, `partial`, Clear Results, pembatalan berulang |
| `web/tests/unit/analysis-lifecycle.test.ts` | 14 | Lulus | Lifecycle Worker, timeout 30 detik, cancel, Clear Results, ganti file, retry, destroy, race condition RC-001–008, pemisahan timer pratinjau |
| `web/tests/unit/reputation-lifecycle.test.ts` | 12 | Lulus | Consent, lookup hanya setelah persetujuan, sukses, gagal, timeout, `partial`, AbortSignal, respons terlambat, retry, persetujuan lintas file, respons tidak valid |
| `web/tests/unit/file-identification.test.ts` | 55 | Lulus | Regresi Phase 04: format, ZIP, ekstensi, batas parser |
| `web/tests/unit/local-analysis.test.ts` | 14 | Lulus | Regresi Phase 03: satu Worker, jobId, validasi hasil, timeout, cancel, destroy |
| `web/tests/unit/sha256.test.ts` | 14 | Lulus | Regresi Phase 03: vektor SHA-256, chunk 2 MiB, progres byte aktual |
| `web/tests/unit/format.test.ts` | 13 | Lulus | Regresi Phase 02: batas ukuran, format tampilan, label fixture |
| `web/tests/unit/kensa-controller.test.ts` | 12 | Lulus | Regresi controller, retry, TC-044, isolasi fixture |

## 4. Hasil integration test

Integration test dijalankan dalam Vitest dengan fake Worker dan mock reputasi
yang diselesaikan manual oleh test. Semua 26 tes pada
`analysis-lifecycle.test.ts` (14) dan `reputation-lifecycle.test.ts` (12)
lulus.

Bukti lifecycle Worker aktual (dengan Worker palsu yang mencatat `terminate`):

- Worker dibuat hanya saat **Mulai analisis lokal** ditekan, dihentikan
  setelah sukses, error, timeout, pembatalan, Clear Results, ganti file, dan
  `destroy` controller.
- Klik ganda tidak membuat Worker kedua; service menolak job kedua dan hanya
  satu Worker aktif.
- Callback sukses, error, progres, atau timeout dengan `analysisId`/`jobId`
  lama tidak mengubah pemeriksaan baru.
- Timeout 30 detik dibersihkan setelah proses berakhir; timeout percobaan
  lama tidak menghentikan percobaan retry.
- `ReputationSession` mengabort request melalui `AbortSignal`, membersihkan
  timeout, dan mengabaikan respons sukses/gagal setelah pembatalan atau Clear
  Results.
- Timer pratinjau terpisah dari Worker aktual dan dihentikan saat batal.

## 5. Hasil E2E

`PLAYWRIGHT_CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` lulus
**34/34 tes dalam 1,5 menit** pada build produksi. Rincian: 22 tes
`kensa.spec.ts`, 4 tes `file-identification.spec.ts`, dan 8 tes baru
`analysis-state.spec.ts`.

| Tes E2E baru (`web/tests/e2e/analysis-state.spec.ts`) | Hasil |
|---|---|
| Pilih file → analisis → Detail File → **Hapus hasil** kembali ke Scanner dan toast tampil | Lulus |
| Batalkan hashing 100 MB lewat keyboard, kembali ke Scanner, lalu pilih file baru dengan hash benar | Lulus |
| **Hapus hasil** saat proses aktif menghentikan pemeriksaan dan membersihkan state | Lulus |
| Worker gagal sekali dapat dicoba kembali dan selesai dengan job baru (TC-033) | Lulus |
| Browser tanpa Web Worker menampilkan pesan kompatibilitas tanpa tombol Coba lagi (TC-032) | Lulus |
| 320 px, axe-core tanpa pelanggaran critical/serious, keyboard pada Detail File lokal | Lulus |

Fokus keyboard setelah layar berubah diuji dengan `expect.poll`: setelah
pembatalan ke layar Cancelled dan setelah **Hapus hasil** ke Scanner, fokus
aktif berpindah ke `#konten` (area utama) sehingga Tab berikutnya mencapai
tombol atau kontrol layar baru.
| `/pratinjau` tetap terisolasi saat memilih file lokal | Lulus |
| **Hapus hasil** tersedia pada seluruh variasi laporan pratinjau dan kembali ke Scanner | Lulus |

Verifikasi kualitas pendukung:

| Pemeriksaan | Hasil |
|---|---|
| `npm run check` | 0 error, 0 warning |
| `npm run lint` | Lulus |
| `npm run format:check` | Lulus |
| `npm run test:unit` | 146/146 lulus |
| `npm run build` | Berhasil |
| `npm audit` | 1 high, 2 low (sama seperti baseline; tidak ada dependensi baru) |
| `npm run audit:licenses` | 202 paket, 7 lisensi; hanya tanggal dokumen berubah |

## 6. Matriks sembilan test case Phase 05

| ID | Skenario | Bukti | Jenis | Hasil |
|---|---|---|---|---|
| TC-009 | Internet terputus setelah aset termuat | E2E `kensa.spec.ts` "offline setelah aset termuat: analisis lokal tetap selesai"; E2E `file-identification.spec.ts` TC-009/016/040 | Worker aktual, offline | Lulus |
| TC-011 | Pengguna membatalkan di tengah proses | E2E `file-identification.spec.ts` TC-011/028 (ZIP); E2E `analysis-state.spec.ts` cancel hashing 100 MB via keyboard; unit `analysis-lifecycle.test.ts` cancel ZIP/hashing | Worker aktual | Lulus |
| TC-012 | API timeout atau gagal | Unit `reputation-lifecycle.test.ts` "kegagalan reputasi..." dan "timeout pemeriksaan reputasi..." menghasilkan `partial` dengan hasil lokal tetap ada | Mock reputasi | Lulus (mock) |
| TC-021 | Batal saat hashing dan lookup | E2E cancel hashing 100 MB; unit `analysis-lifecycle.test.ts` cancel; unit `reputation-lifecycle.test.ts` "membatalkan lookup aktif..." memverifikasi `signal.aborted` dan state `cancelled` | Worker aktual + mock reputasi | Lulus |
| TC-028 | File baru saat proses berjalan | E2E `file-identification.spec.ts` TC-011/028; E2E `analysis-state.spec.ts` pilih file baru setelah batal; unit `analysis-lifecycle.test.ts` ganti file saat hashing | Worker aktual | Lulus |
| TC-029 | Respons API setelah pembatalan | Unit `reputation-lifecycle.test.ts` respons sukses/gagal setelah pembatalan diabaikan; Respons request lama setelah retry diabaikan | Mock reputasi | Lulus (mock) |
| TC-032 | Browser tidak kompatibel | E2E `analysis-state.spec.ts` TC-032 dengan `window.Worker = undefined`; unit `analysis-lifecycle.test.ts` error `unsupported` tanpa retry | Worker tidak tersedia (disimulasikan) | Lulus |
| TC-033 | Worker gagal | E2E `analysis-state.spec.ts` TC-033 (gagal sekali, retry berhasil dengan hash benar); unit `analysis-lifecycle.test.ts` retry dengan identitas baru | Worker aktual + injeksi error | Lulus |
| TC-044 | Hapus hasil saat proses berjalan | E2E `analysis-state.spec.ts` "Hapus hasil saat proses aktif..."; unit `kensa-controller.test.ts` TC-044; unit `analysis-lifecycle.test.ts` Clear Results saat aktif | Worker aktual + fake Worker | Lulus |

## 7. Matriks delapan race condition

Seluruh skenario memakai fake Worker dan/atau mock reputation yang urutan
responsnya dikendalikan test; tidak ada `waitForTimeout()` sebagai bukti
penghentian.

| ID | Skenario | Bukti utama | Hasil |
|---|---|---|---|
| RC-001 | Sukses setelah pembatalan | `analysis-lifecycle.test.ts` "membatalkan saat pemeriksaan struktur ZIP dan hashing, lalu mengabaikan hasil terlambat"; E2E cancel 100 MB | Lulus — state tetap `cancelled`, tidak ada hash/laporan |
| RC-002 | Sukses file lama saat file baru berjalan | `analysis-lifecycle.test.ts` "mengganti file saat hashing menghentikan Worker lama dan tidak mencampur hasil"; E2E TC-011/028 | Lulus — state, progres, dan hasil milik file baru |
| RC-003 | Error lama setelah pemeriksaan baru berhasil | `analysis-lifecycle.test.ts` "error lama setelah pemeriksaan baru berhasil tidak muncul kembali" | Lulus — hasil B tetap, error A tidak muncul |
| RC-004 | Timeout lama setelah retry | `analysis-lifecycle.test.ts` "timeout percobaan lama setelah retry tidak menghentikan percobaan baru (RC-004)"; `analysis-machine.test.ts` event `LOCAL_TIMEOUT` lama | Lulus — percobaan baru tetap berjalan |
| RC-005 | Sukses reputasi setelah Clear Results | `reputation-lifecycle.test.ts` "Clear Results saat lookup aktif membatalkan request dan mengabaikan respons lama" | Lulus — state tetap `idle`, tidak ada hasil lama |
| RC-006 | Klik ganda | `analysis-lifecycle.test.ts` "klik ganda Mulai hanya membuat satu Worker (RC-006)"; `analysis-machine.test.ts` event duplikat | Lulus — hanya satu Worker dan satu proses aktif |
| RC-007 | Clear Results berulang | `analysis-lifecycle.test.ts` "Clear Results menghentikan proses aktif, membersihkan hasil, dan aman diulang"; `analysis-machine.test.ts` Clear Results dari setiap state | Lulus — tetap `idle`, tanpa exception/resource aktif |
| RC-008 | Respons setelah controller dihancurkan | `analysis-lifecycle.test.ts` "menghentikan Worker saat file diganti, controller dihancurkan, dan callback lama diabaikan" | Lulus — Worker dihentikan, callback diabaikan, timer dibersihkan |

## 8. Verifikasi Worker termination

- Worker nyata di E2E dibuat oleh `LocalAnalysisService` dan dihentikan lewat
  `worker.terminate()`. E2E membatalkan hashing 100 MB, menghapus hasil saat
  proses aktif, dan mengganti file setelah pembatalan; tidak ada hasil
  sebagian atau hash file lama yang muncul.
- Unit lifecycle memeriksa jumlah `terminate()` pada setiap akhir proses:
  sukses, error, timeout, cancel, Clear Results, ganti file, dan destroy.
- Setelah Worker dihentikan, callback `onmessage`, `onerror`, dan
  `onmessageerror` dilepas; pesan dengan `jobId` lama diabaikan
  `LocalAnalysisService` dan dicek ulang oleh `analysisId` di controller.
- Timeout lokal 30 detik membersihkan timer dan menghentikan Worker, termasuk
  saat retry sudah dimulai.

## 9. Verifikasi AbortController

- `ReputationSession` membuat `AbortController` per lookup dan meneruskan
  `signal` ke `ReputationClient.lookup(sha256, signal)`.
- Unit test memverifikasi `signal.aborted` bernilai `true` setelah
  pembatalan pengguna, Clear Results saat lookup aktif, dan timeout (default
  20 detik; test memakai nilai injeksi 200 ms agar cepat dan deterministik).
- Timeout memanggil `abort()` dan `clearTimeout`; pembatalan mengabaikan
  respons sukses maupun gagal yang tiba setelahnya.
- `dispose()` membersihkan sesi saat controller dihancurkan.
- Tidak ada request reputasi nyata yang dibuat karena tidak ada client yang
  diinjeksi pada halaman utama.

## 10. Verifikasi cleanup

- `clearResults()` menghentikan Worker, mengabort request reputasi,
  membersihkan timeout/timer, melepas `File`, metadata, hasil identifikasi,
  temuan ekstensi, SHA-256, progres, tahap, error, hasil reputasi, dan
  persetujuan, lalu mengembalikan state ke `idle` dan layar Scanner.
- Unit test Clear Results mencakup seluruh state yang menyimpan data dan
  pemanggilan berulang (RC-007).
- `destroy()` controller diuji dengan proses aktif dan callback terlambat
  (RC-008); timer pratinjau terpisah diuji tidak tersisa setelah batal.
- E2E memeriksa tidak ada teks hash, nama file, atau progressbar tersisa
  setelah **Hapus hasil**, dan toast
  `Hasil pemeriksaan dihapus dari sesi ini.` tampil. Tidak ada klaim
  penghapusan fisik dari penyimpanan perangkat.

## 11. Verifikasi privasi jaringan

- E2E `kensa.spec.ts` "privasi: analisis lokal tidak mengirim file, metadata,
  atau hash" memeriksa seluruh request setelah aset termuat: hanya `GET`,
  tanpa `postData`, URL tidak memuat penanda nama file maupun SHA-256,
  console tidak memuat penanda, URL halaman tidak memuat penanda.
- Pemeriksaan yang sama memastikan `localStorage`, `sessionStorage`, dan
  `indexedDB` kosong; tidak ada hasil yang dipulihkan setelah refresh.
- E2E `file-identification.spec.ts` TC-009/016/040 memastikan nama entri ZIP
  tidak muncul di console, halaman, atau request.
- Consent dialog menyatakan belum ada pemeriksaan reputasi nyata dan tidak
  ada SHA-256 yang dikirim ke jaringan. Tanpa client, persetujuan tidak
  memanggil lookup dan mengembalikan pengguna ke `local_ready`.
- `.github` CI tidak menambah langkah jaringan atau layanan eksternal.

## 12. Verifikasi offline

- E2E `kensa.spec.ts` "offline setelah aset termuat: analisis lokal tetap
  selesai" memuat aset terlebih dahulu, memutus konteks browser
  (`context.setOffline(true)`), lalu memilih dan menganalisis file; Detail
  File menampilkan SHA-256 yang benar.
- E2E `file-identification.spec.ts` TC-009/016/040 menganalisis ZIP dari drag
  & drop saat offline, menampilkan format dan hash yang benar tanpa request
  jaringan.
- Offline tidak mengaktifkan fixture atau mengubah hasil menjadi simulasi.

## 13. Hasil pemeriksaan performa

Diukur pada 26 Desember 2026 dengan Chromium 159.0.8154.112 headless terhadap
build produksi (`node build`), viewport 1280×900, file sintetis berisi byte
nol, tiga pengulangan per ukuran pada halaman yang dimuat ulang. Waktu diukur
dengan `performance.now()` dari klik **Mulai analisis lokal** sampai
`.hash-field code` terlihat; jumlah frame dihitung dengan
`requestAnimationFrame` selama proses.

| Ukuran | Target MVP | Baseline Chromium Phase 04 | Phase 05 (3 pengukuran) | Median | Status |
|---|---:|---:|---|---:|---|
| 10 MB | ≤ 3 detik | 229,6 ms | 450,8 ms; 241,3 ms; 239,5 ms | 241,3 ms | Memenuhi target |
| 100 MB | ≤ 15 detik | 1.922,3 ms | 1.598,4 ms; 3.169,8 ms; 3.158,7 ms | 3.158,7 ms | Memenuhi target |

Selama pengukuran, UI tetap melukis frame: 14–24 frame untuk 10 MB dan
96–190 frame untuk 100 MB. Tombol **Batalkan analisis** dapat difokuskan dan
diaktifkan dengan keyboard selama hashing 100 MB (E2E). Pengukuran ini pada
laptop pengembangan x86_64, bukan perangkat Android fisik; klaim target
Android belum diverifikasi.

## 14. Keterbatasan

- **Reputasi hanya mock.** TC-012, TC-021 bagian lookup, dan TC-029 diuji
  dengan `ReputationClient` dan `ReputationSession` mock. Provider nyata,
  backend `/api/v1/reputation`, dan pengiriman SHA-256 pengguna tetap berada
  di Phase 08 dan menunggu keputusan DEC-10. Hasil ini bukan bukti integrasi
  provider nyata.
- **UI consent/reputasi aktual belum memiliki pemicu produksi.** Alur
  `requestReputation` → `awaiting_consent` → `checking_reputation` →
  `completed`/`partial` diverifikasi lewat unit/integration test dengan client
  mock; halaman utama tidak menampilkan tombol pemeriksaan online nyata dan
  tidak mengirim hash. Dialog consent pada `/pratinjau` tetap berlabel
  pratinjau/simulasi.
- **Penilaian risiko belum tersedia.** Hasil aktual berhenti di Detail File
  atau laporan parsial lokal; tidak ada status risiko yang dikarang.
- **TC-032 disimulasikan.** Ketiadaan Web Worker mensimulasikan kondisi
  browser lama dengan menghapus `window.Worker`; belum diuji pada browser
  lama fisik.
- **Pengukuran performa.** Hasil hanya untuk Chromium desktop pada lingkungan
  di atas; Firefox dan perangkat Android fisik belum diukur ulang pada Phase
  05. Variasi 10 MB (239,5–450,8 ms) dipengaruhi beban sistem saat pengukuran.
- **Build warning.** Build produksi berhasil, tetapi SvelteKit masih
  mencetak peringatan deprecation `{@const}` dari
  `.svelte-kit/generated/root.svelte`; tidak terkait state Phase 05.
- **Audit dependensi.** `npm audit` tetap melaporkan 1 high dan 2 low pada
  dependensi SvelteKit yang sudah diketahui; Phase 05 tidak menambah
  dependensi dan tidak menjalankan `npm audit fix --force`.
- **Tangkapan layar.** Screenshot desktop dan 320 px memakai data sintetis
  (`contoh-sintetis.txt`) dan menampilkan Detail File lokal Phase 04/05;
  belum menampilkan laporan risiko atau reputasi nyata.
