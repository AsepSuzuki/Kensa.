# Hasil Pengujian Kesiapan Live Provider & Mock (Issue #16)

Tanggal: **27 Desember 2026** · Branch: `feat/live-provider-readiness`
(Node.js 22.24.0, npm 12.2.3, Linux x86_64, Chromium sistem 159.0.8154.112)

Dokumen ini mencatat hasil aktual setelah perubahan Issue #16. Baseline Phase 08
(290 Vitest, 45 Playwright) tetap dipertahankan dan seluruh pengujian lama tetap
lulus. Live Provider nyata tetap **BLOCKED**; tidak ada provider eksternal yang
dihubungi dalam pengujian ini. Semua data dan credential adalah sintetis.

## Ringkasan quality gates

Perintah dijalankan dari `web/` dengan Node.js 22:

| Pemeriksaan | Hasil aktual |
|---|---|
| `npm ci` | Berhasil; 218 paket dipasang, 225 paket diaudit; peringatan bawaan `esbuild` install-script tidak mengubah lockfile |
| `npm run check` | 0 error, 0 warning Svelte Check |
| `npm run lint` | ESLint lulus |
| `npm run format:check` | Prettier lulus |
| `npm run test:unit` | **337/337 lulus**, 13 berkas; sebelumnya 290/290, tambahan 47 tes baru |
| `npm run test:e2e` | **45/45 lulus** dengan 2 worker, Chromium sistem; build produksi berjalan melalui webServer Playwright |
| `npm run build` | Build produksi `adapter-node` berhasil |
| `npm audit` | 3 kerentanan: **1 high, 2 low** (sama dengan baseline); keluar dengan kode 1 |
| `npm run audit:licenses` | 202 paket, 7 jenis lisensi; `docs/dependency-audit.md` diperbarui tanggal 2026-12-27 |
| `git diff --check` | Tidak ada whitespace error |

Temuan `npm audit` berasal dari `@sveltejs/kit`/`@sveltejs/adapter-node` dan
`cookie`. Perbaikan otomatis memerlukan migrasi mayor ke SvelteKit 3 dan berada
di luar lingkup Issue #16; tidak ada dependensi baru atau perubahan lockfile pada
pekerjaan ini. Build produksi berhasil tanpa error; peringatan Svelte bawaan
bila ada tidak menghalangi build dan tidak terkait perubahan ini.

## Perubahan yang diuji

- Modul konfigurasi server fail-closed:
  `web/src/lib/server/providers/config.ts`, `http.ts`, `registry.ts`, `runtime.ts`.
- Registry provider produksi (`APPROVED_PROVIDERS`) tetap kosong; konfigurasi
  environment tidak dapat mengaktifkan Live tanpa adapter terdaftar.
- Service runtime membaca `$env/dynamic/private` sekali saat server dimuat.
- `ProviderAdapter` dipertahankan; `ProviderFailure` dan pembacaan respons aman
  (batas 256 KiB, JSON/`+json`, `Retry-After` valid) ditambahkan tanpa mengubah
  kontrak publik.
- Route `/api/v1/reputation` dan `/api/v1/providers/status` memakai service
  runtime; hasil default tetap `disabled`, POST valid 503, status `no-store`.
- Fixture mock deterministik di `web/tests/fixtures/providers/mock-provider.ts`.
- 47 tes unit baru di `web/tests/unit/live-provider-readiness.test.ts`.
- E2E `backend.spec.ts` diperkuat: pemindaian bundel client dengan environment
  Live sintetis aktif juga mencari `TEST_ONLY_NOT_A_REAL_KEY`.
- Playwright menjalankan build/start produksi port 4173 dengan
  `REPUTATION_LIVE_ENABLED=true`, `REPUTATION_PROVIDER=mock-live`, dan
  `REPUTATION_PROVIDER_API_KEY=TEST_ONLY_NOT_A_REAL_KEY` untuk membuktikan
  status tetap nonaktif dan kunci tidak masuk bundel. Port 4174 tetap fixture
  consent dan port 4175 tetap server pengembangan `/pratinjau`.

## Pemetaan LP-001–LP-048

Tes baru mencakup LP-001–LP-028, LP-037, LP-039, LP-041, LP-043, LP-047, dan
LP-048. Skenario lainnya sudah diuji oleh suite Phase 07/08 yang ada dan tetap
lulus; tidak ada assertion lama yang dilemahkan.

| ID | Bukti pengujian |
|---|---|
| LP-001 | `live-provider-readiness.test.ts`: konfigurasi kosong → `disabled`, status `available:false`, POST valid 503. |
| LP-002 | Tes yang sama: provider + API key tanpa `REPUTATION_LIVE_ENABLED=true` tidak membuat adapter/lookup. |
| LP-003 | Provider tidak dikenal dan ID berformat salah ditolak. |
| LP-004 | API key kosong/spasi → `missing_api_key`; provider tidak tersedia. |
| LP-005 | Konfigurasi tidak lengkap, aktivasi tidak sah, dan API key rusak tidak crash. |
| LP-006 | Registry produksi kosong; provider belum disetujui tidak memanggil lookup eksternal. |
| LP-007 | Status aktif hanya memuat ID/nama, ETag sesuai, tanpa API key di body/header; variabel `PUBLIC_*` diabaikan. |
| LP-008 | Provider dinonaktifkan/lingkungan tidak disetujui → nonaktif; Local dan service tanpa adapter tetap berfungsi. |
| LP-009 | Respons valid dinormalisasi; field tambahan dan kunci/hash dibuang. |
| LP-010 | Hash tidak ditemukan → HTTP 200 `unknown` tanpa statistik. |
| LP-011 | Statistik negatif, pecahan, dan di luar safe integer ditolak 502. |
| LP-012 | Statistik hilang/tidak lengkap/tiba-tiba string ditolak, tidak diubah menjadi nol. |
| LP-013 | JSON rusak → 502 terkontrol tanpa body mentah, hash, kunci, atau log. |
| LP-014 | Respons HTML/`text/html` ditolak meski berisi data menyerupai JSON. |
| LP-015 | Respons > 256 KiB dihentikan (Content-Length maupun stream aktual). |
| LP-016 | Tanggal tidak valid → usia `unknown`, deteksi positif tetap dihitung. |
| LP-017 | Lima malicious pada laporan lama tetap risiko tinggi dan stale. |
| LP-018 | Kode rekomendasi asing ditolak. |
| LP-019 | Sumber/provider/salah status atau adapter dengan identitas/sumber berbeda ditolak; tanpa fallback Simulation. |
| LP-020 | Deteksi negatif/berlebih/duplikat/bertentangan dengan statistik ditolak. |
| LP-021 | Kuota per menit provider 429 dengan `Retry-After` valid; rate limiter Kensa menolak sebelum adapter dipanggil. |
| LP-022 | 429 harian diteruskan; `Retry-After` tidak sah (negatif, nol, pecahan, huruf) diabaikan. |
| LP-023 | 401/403/5xx dari provider → 503 aman tanpa credential/hash di respons atau console. |
| LP-024 | Kegagalan berulang (termasuk 429) membuka circuit breaker dan menghentikan lookup. |
| LP-025 | Setelah cooldown, satu probe memulihkan sirkuit; lookup sukses kembali 200. |
| LP-026 | Timeout total 20.000 ms membatalkan lookup dan mengembalikan 504. |
| LP-027 | Pembatalan pengguna tidak memulai lookup baru dan tidak membuka sirkuit. |
| LP-028 | Respons adapter yang terlambat diabaikan dan tidak mengubah status. |
| LP-029 | `reputation-lifecycle.test.ts` dan `privacy-consent.spec.ts`: tolak/tutup dialog → nol lookup. |
| LP-030 | `reputation-lifecycle.test.ts`, `backend.spec.ts`: persetujuan → maksimal satu POST setelah persetujuan baru. |
| LP-031 | `reputation-lifecycle.test.ts`, `backend.spec.ts`: klik setuju ganda tetap satu lookup. |
| LP-032 | `reputation-lifecycle.test.ts`: retry reputasi meminta dialog/persetujuan baru dan requestId baru. |
| LP-033 | `reputation-lifecycle.test.ts`: pergantian provider/tujuan membatalkan persetujuan lama; `reputation-api.test.ts` menolak `If-Match` lama. |
| LP-034 | `reputation-lifecycle.test.ts`, `privacy-consent.spec.ts`: file/hash berubah → persetujuan lama tidak berlaku. |
| LP-035 | `privacy-consent.spec.ts`: reload tidak memulihkan dialog maupun penyimpanan consent. |
| LP-036 | `privacy-consent.spec.ts`: offline lalu online kembali tidak memicu lookup otomatis. |
| LP-037 | `live-provider-readiness.test.ts`, `backend.spec.ts`: body POST hanya `{sha256}`; metadata/query/multipart ditolak. |
| LP-038 | `backend.spec.ts` SEC-16: pemindaian seluruh JS `build/client` tidak menemukan `TEST_ONLY_NOT_A_REAL_KEY` maupun data fixture terlarang. |
| LP-039 | `live-provider-readiness.test.ts`: spy console dan respons error tidak memuat API key, hash, nama file, pesan mentah; `privacy-consent.spec.ts` memeriksa konsol. |
| LP-040 | `reputation-lifecycle.test.ts`, `analysis-state.spec.ts`, `privacy-consent.spec.ts`: Hapus hasil membersihkan state, hash, dan penyimpanan browser. |
| LP-041 | `live-provider-readiness.test.ts`, `backend.spec.ts`, `kensa.spec.ts`: Local berjalan tanpa service/provider. |
| LP-042 | `backend.spec.ts` TC-014/019/041/042 dan `privacy-consent.spec.ts` TC-042: Simulation tetap berjalan offline setelah aset termuat, tanpa request reputasi. |
| LP-043 | `live-provider-readiness.test.ts`: kegagalan Live → 503 tanpa teks/fallback Simulation. |
| LP-044 | `backend.spec.ts` SEC-16: `/pratinjau` dan rute fixture mengembalikan 404 pada build produksi. |
| LP-045 | `backend.spec.ts` SEC-16: query `layar=simulation`/`sim` tidak mengaktifkan Simulation di `/`. |
| LP-046 | `risk-integration.test.ts` TC-019/046 dan E2E `backend.spec.ts`/`risk-assessment.spec.ts`: hash sama dengan ekstensi berbeda dihitung ulang bukti lokalnya. |
| LP-047 | `live-provider-readiness.test.ts`, `backend.spec.ts`: semua respons reputasi/status memakai `Cache-Control: no-store`; cache reputasi tetap nonaktif. |
| LP-048 | `live-provider-readiness.test.ts`: service yang dinonaktifkan saat lookup berjalan tidak memulai lookup baru; respons lama tidak memengaruhi service baru. |

## Bukti privasi dan jaringan

- Playwright merekam request pada fixture consent dan mock transport serta
  memeriksa origin, metode, URL, query, header, dan body. Tidak ada isi file,
  nama file, metadata, atau hash yang dikirim ke jaringan di luar satu POST
  `/api/v1/reputation` setelah persetujuan dengan body `{sha256}` dan header
  `If-Match`.
- Pemeriksaan DOM/console/penyimpanan pada `privacy-consent.spec.ts` memastikan
  tidak ada hash/nama file di console, URL, `localStorage`, `sessionStorage`,
  IndexedDB, atau Cache Storage setelah Hapus hasil.
- Build produksi diperiksa ulang oleh E2E dengan environment Live sintetis
  aktif: status provider tetap nonaktif dan kunci sintetis tidak ada di bundel
  client.
- Pengujian timeout/error menggunakan timer tiruan dan mock; tidak ada request
  ke provider eksternal dan tidak ada API key nyata yang dipakai.

## Keterbatasan dan pekerjaan terbuka

- Latensi, kuota, dan SLA provider nyata belum diukur; target NFR-04 10 detik
  pada kondisi normal tetap perlu verifikasi dengan provider berlisensi.
- Adapter provider nyata dan aktivasi Live **tidak dikerjakan** dan tetap
  `BLOCKED` sampai DEC-10, DEC-11, persetujuan tertulis Product Owner, serta
  definisi bukti RM-002 terpenuhi. Pekerjaan tersebut dilacak di
  [issue #17](https://github.com/AsepSuzuki/Kensa./issues/17).
- Label `SIMULATION` di riwayat sesi tetap `DEFERRED` menunggu FR-008 (P1).
- Temuan `npm audit` 1 high/2 low adalah risiko bawaan SvelteKit 2/cookie dan
  tidak diperbaiki dalam issue ini.
