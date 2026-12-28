# Hasil pengujian Phase 10

Issue [#21](https://github.com/AsepSuzuki/Kensa./issues/21), baseline
[`0867af0`](https://github.com/AsepSuzuki/Kensa./commit/0867af04633dda0fcba34532e121a48bffa0dfdf).
Lihat [audit SEC-01–18](phase-10-security-audit.md) untuk cakupan dan rujukan tes.

Status: `PASS` memenuhi target; `FAIL` sudah diuji dan gagal; `BLOCKED`
menunggu prasyarat; `NOT TESTED` belum diuji; `DEFERRED` di luar prioritas ini.

## Baseline dan metode

- Phase 09 mencatat 339 unit test dan 46 E2E lulus. Pada rerun awal Phase 10,
  339 unit test lulus. Rerun E2E awal tidak menjadi bukti baseline: build
  lain menimpa aset server uji yang masih berjalan dan suite dihentikan.
- Laptop ThinkPad `20FAS0RV00`, Intel Core i5-6300U, RAM 7,6 GiB, Linux
  `7.4.0-6-cachyos`, Node.js 22.24.0, npm 12.2.3, Playwright 1.66.1.
- Pengujian produksi memakai adapter Node pada loopback. Simulasi dan
  layar yang membutuhkan respons provider memakai origin QA terpisah.
  Data audit, nama file dan kredensial bersifat sintetis.

| Pemeriksaan | Hasil |
|---|---|
| Vitest | PASS, 339/339 (`--maxWorkers=1`). |
| Playwright Chromium | PASS, 63/63 (46 baseline + 17 regresi). |
| Svelte Check | PASS, 0 error dan 0 warning. |
| ESLint, Prettier, `git diff --check` | PASS. |
| Build produksi | PASS; peringatan `{@const}` dari kode generasi SvelteKit sudah ada di Phase 09. |
| Audit npm, lisensi, SBOM | Lihat [audit dependensi](phase-10-security-audit.md#dependensi). |

## Performa

| ID | Target | Cara menguji |
|---|---|---|
| NFR-01 | ≤ 3 detik | Dari awal navigasi hingga elemen pemilih file muncul. Pisahkan konteks baru (cache dingin) dari kunjungan kedua dalam konteks yang sama (cache hangat). |
| NFR-02 | ≤ 3 detik | Klik Mulai analisis lokal hingga SHA-256 10.000.000 byte hadir dalam laporan. |
| NFR-03 | ≤ 15 detik | Cara yang sama untuk 100.000.000 byte. Timeout Worker 30 detik terpisah dari target ini. |
| NFR-04 | ≤ 10 detik | `BLOCKED` untuk provider nyata (#17). Keberhasilan respons mock hanya membuktikan jalur uji terkendali. |
| NFR-05 | 20 detik | `reputation-api.test.ts`: timer mock memeriksa batas dari 19.999 ke 20.000 ms; E2E memastikan kegagalan mempertahankan laporan lokal. |
| NFR-06 | 100 MB | `kensa.spec.ts`: 100.000.000 byte diterima, 100.000.001 byte dan file kosong ditolak. |

Dari `web/`, dengan build produksi sudah berjalan:

```sh
KENSA_BENCHMARK_URL=http://127.0.0.1:4173 \
KENSA_BENCHMARK_EXECUTABLE=/usr/bin/chromium \
node scripts/benchmark-local.mjs

npx playwright install firefox
KENSA_BENCHMARK_URL=http://127.0.0.1:4173 \
KENSA_BENCHMARK_ENGINE=firefox \
node scripts/benchmark-local.mjs
```

Skrip memakai file sintetis berisi nol, membandingkan SHA-256 dengan referensi
Node dan menampilkan tiga hasil per kondisi. Angka localhost tanpa pembatasan
jaringan tidak mewakili pemuatan di jaringan publik.

### Reputasi MOCK

Tiga pengulangan dari klik **Lanjutkan pemeriksaan online** hingga cakupan
laporan berubah: 609 / 479 / 790 ms, median 609 ms. Mock menunggu 250 ms
sebelum merespons HTTP 200 dengan status `unknown`. Angka ini mengukur jalur
UI dan transport mock; NFR-04 provider nyata tetap `BLOCKED`.

### Hasil desktop, 28 Desember 2026

Produksi di `http://127.0.0.1:4180`, tanpa pelambatan jaringan. Chromium
159.0.8154.112 memakai skrip di atas; Firefox rilis 162.0.2 memakai Puppeteer
BiDi dengan titik ukur yang sama. Semua angka dalam ms.

| ID/kondisi | Chromium, tiga kali | Median | Firefox, tiga kali | Median | Status |
|---|---:|---:|---:|---:|---|
| NFR-01 dingin | 463 / 537 / 529 | 529 | 496 / 472 / 340 | 472 | PASS |
| NFR-01 hangat | 157 / 144 / 102 | 144 | 417 / 233 / 308 | 308 | PASS |
| NFR-02 10 MB | 411 / 428 / 306 | 411 | 348 / 499 / 357 | 357 | PASS |
| NFR-03 100 MB | 3449 / 2706 / 1926 | 2706 | 4595 / 2897 / 2453 | 2897 | PASS |

### Memori desktop

Pengukuran pada Chromium 159.0.8154.112 mengambil sampel sekitar
100 ms sekali selama pemeriksaan 100 MB. Gunakan Chrome DevTools Protocol
`SystemInfo.getProcessInfo` untuk PID browser yang sedang diuji, lalu jumlahkan
`Pss` dari `/proc/<pid>/smaps_rollup`. Ini mencakup proses browser yang
terdaftar, termasuk memori di luar heap JavaScript. Angkanya tidak mengukur
alokasi per file dan dapat melewatkan lonjakan di antara dua sampel.

| Ulangan | Awal | Setelah pilih | Puncak teramati | Laporan | Setelah hapus |
|---|---:|---:|---:|---:|---:|
| 1 | 385435 | 385727 | 455499 | 395003 | 395555 |
| 2 | 395555 | 395771 | 459715 | 395471 | 396063 |
| 3 | 396063 | 396083 | 466768 | 402224 | 402400 |

Satuan: KiB PSS. Pemakaian setelah hapus naik dari 395.555 ke 402.400 KiB
antara ulangan pertama dan ketiga. Sampel pendek ini tidak membedakan
cache/alokasi browser dari referensi yang mungkin tertahan. Tes siklus hidup
memeriksa penghentian Worker secara terpisah.
Pengukuran Android fisik `BLOCKED`; belum ada perangkat acuan terhubung.

## Kompatibilitas desktop dan EICAR

| Browser | Versi | Hasil uji inti |
|---|---|---|
| Chromium | 159.0.8154.112 | PASS |
| Google Chrome for Testing (stabil) | 159.0.8154.112 | PASS |
| Microsoft Edge | 159.0.4402.72 | PASS |
| Brave | 159.1.101.68 (Chromium 159.0.8154.113) | PASS |
| Firefox | 162.0.2 rilis; Playwright 162.0.1 | PASS. Rilis untuk benchmark, Playwright untuk uji inti. |
| Chrome Android | Perangkat acuan belum tersedia | BLOCKED |

Uji inti Playwright pada Chromium, Chrome, Edge, Brave, dan Firefox mencakup file
kosong, batas atas, picker keyboard, analisis Local offline, kecocokan SHA-256,
detail/kembali, salin manual saat Clipboard API gagal, dan Hapus hasil.

Sampel [standar EICAR](https://www.eicar.org/download-anti-malware-testfile/)
berukuran 68 byte diperiksa sebagai file Local dan hash cocok dengan referensi
fixture `SIM-004`. Pada QA, sampel yang sama menghasilkan **Risiko tinggi**
berlabel `SIMULATION` saat jaringan diputus setelah laporan Local tampil.
Hasil risiko berasal dari tabel uji dan tidak membuktikan deteksi malware nyata.
Berkas sampel tidak masuk repository atau dikirim ke provider.

## Aksesibilitas

`accessibility.spec.ts` mencakup SCR-01–11 dan SCR-14–18 dalam QA. Ukuran layar:
320, 390, 640, 641, 768, 1024, 1440 dan 1920 CSS px. Axe memakai tag WCAG
A/AA hingga 2.2 pada 320 dan 1440 px. Seluruh 128 kombinasi lebar dan
layar lulus tanpa overflow horizontal dan tanpa pelanggaran dari axe pada
32 pemindaian. Tombol tampilan berukuran sekurang-kurangnya 44 × 44 CSS px
pada 320, 390, dan 640 px; tombol tutup error Scanner juga terukur
44 × 44 CSS px. Tes fase sebelumnya menguji keyboard
pada build produksi dan fokus dialog pada mock. Jalur hasil lokal
menggunakan area status yang tetap terpasang ketika tampilan berganti.

Pemeriksaan tambahan di Chromium pada lebar 390 px memakai ukuran font akar
200%. Tidak ada luapan horizontal pada 12 jenis tampilan QA, termasuk dialog,
progres, detail, dan laporan simulasi. Ini pemeriksaan pembesaran teks via
CSS; zoom browser dan perangkat fisik belum termasuk dalam hasil tersebut.

Audit otomatis tidak menetapkan kepatuhan WCAG 2.2 AA. Untuk TC-024,
jalankan pembaca layar manual pada alur dari Scanner sampai Hapus hasil,
termasuk consent, perubahan tahap, hasil, dan error. Catat perangkat, browser,
versi pembaca layar, urutan fokus, dan pengumuman yang didengar.
Uji dengar manual berstatus `NOT TESTED`.

Pemeriksaan warna pada token dasar: teks sekunder `#707078` mencapai
4,91:1 terhadap putih dan 4,52:1 terhadap `#f5f5fa`. Batas kontrol `#868691`
mencapai 3,60:1 dan 3,31:1 terhadap latar yang sama. Cincin fokus `#1c4f77`
mencapai 8,63:1 dan 7,94:1. Hasil ini mencakup pasangan warna tersebut;
axe memeriksa teks bawaan tiap layar yang diuji.

Untuk mengulang skenario portabel di proyek Firefox Playwright setelah
menginstal browser:

```sh
cd web
PLAYWRIGHT_FIREFOX=1 npm run test:e2e -- --project=firefox \
  -g 'validasi ukuran|offline setelah aset|fallback salin manual|TC-032'
```

## Lingkup yang tetap terpisah

- NFR-04 provider nyata: `BLOCKED` (#17).
- Chrome Android dan benchmark pada perangkat fisik: `BLOCKED`.
- Safari serta riwayat sesi FR-008/TC-039: `DEFERRED`.
