# Konfigurasi Server Live Provider (Kesiapan Phase 08)

[Issue #16](https://github.com/AsepSuzuki/Kensa./issues/16) · Status: **Live nonaktif
secara default; aktivasi BLOCKED**

Dokumen ini menjelaskan konfigurasi server, batas keamanan, penanganan
kegagalan, dan prosedur penonaktifan provider. Live tidak dapat diaktifkan hanya
dengan mengubah environment: registry provider yang disetujui masih kosong
sampai DEC-10, DEC-11, dan persetujuan tertulis Product Owner tersedia.
Evaluasi provider ada di [phase-08-provider-evaluation.md](phase-08-provider-evaluation.md)
dan keputusan Product Owner di [phase-08-provider-decision.md](phase-08-provider-decision.md).

## Variabel environment

Hanya tiga variabel privat ini yang dibaca oleh
[`config.ts`](../web/src/lib/server/providers/config.ts):

```env
REPUTATION_LIVE_ENABLED=false
REPUTATION_PROVIDER=
REPUTATION_PROVIDER_API_KEY=
```

Aturan:

- Live hanya dapat diaktifkan oleh `REPUTATION_LIVE_ENABLED=true`. Nilai kosong,
  tidak ada, `false`, atau nilai lain selain `true` (termasuk `TRUE` dan
  `yes`) berakhir nonaktif.
- `REPUTATION_PROVIDER` harus berupa ID huruf kecil, angka, dan tanda hubung
  (2–32 karakter), tanpa spasi di awal/akhir setelah trim.
- `REPUTATION_PROVIDER_API_KEY` harus ada dan memenuhi pola karakter cetak
  ASCII 1–512 karakter setelah trim. Kunci yang hanya spasi atau mengandung
  spasi/karakter kontrol ditolak.
- Nilai dibaca melalui `$env/dynamic/private` di
  [`runtime.ts`](../web/src/lib/server/providers/runtime.ts). Variabel
  `PUBLIC_*` tidak pernah dianggap rahasia atau sakelar Live, walaupun nilainya
  menyerupai nama variabel di atas.
- `.env.example` hanya berisi contoh tanpa credential nyata. Jangan menaruh API
  key di `PUBLIC_*`, kode sumber, Git, HTML, bundel browser, respons API, log,
  screenshot, atau CI.

## Matriks perilaku konfigurasi

Tabel ini diuji di `web/tests/unit/live-provider-readiness.test.ts`; kolom
persetujuan mewakili registry adapter yang disetujui (saat ini kosong).

| Live enabled | Provider | API key | Persetujuan | Hasil |
|---|---|---|---|---|
| Tidak | Kosong | Kosong | Belum | Nonaktif (`disabled`) |
| Tidak | Valid | Ada | Ada | Nonaktif; API key tidak dipakai |
| Ya | Kosong | Ada | Ada | Nonaktif (`incomplete`, `missing_provider`) |
| Ya | Tidak dikenal | Ada | Ada | Nonaktif; provider tidak terdaftar ditolak |
| Ya | Valid | Kosong | Ada | Nonaktif (`incomplete`, `missing_api_key`) |
| Ya | Valid | Ada | Belum | Nonaktif; registry kosong tidak memanggil adapter |
| Ya | Valid | Ada | Sesuai lingkungan | Dapat diaktifkan hanya jika adapter terdaftar dan lingkungan diizinkan |

Nilai `state: 'disabled'` atau `'incomplete'` dari pembacaan konfigurasi selalu
berakhir `null` pada resolver adapter. Kesalahan, konfigurasi aneh, atau
`create()` yang melempar error juga berakhir `null` (fail closed), bukan crash.

## Implementasi dan alur pemilihan adapter

| Berkas | Peran |
|---|---|
| [`providers/config.ts`](../web/src/lib/server/providers/config.ts) | Membaca dan memvalidasi tiga variabel privat; mengembalikan `disabled`, `incomplete`, atau `configured`. |
| [`providers/registry.ts`](../web/src/lib/server/providers/registry.ts) | Mendefinisikan `APPROVED_PROVIDERS` (kosong), registrasi provider, pencocokan ID/nama/sumber/lingkungan, dan `createConfiguredService`. |
| [`providers/http.ts`](../web/src/lib/server/providers/http.ts) | Membaca respons provider secara aman: batas 256 KiB, hanya `application/json` atau `+json`, meneruskan `Retry-After` valid, memetakan 429/401/403/5xx. |
| [`providers/runtime.ts`](../web/src/lib/server/providers/runtime.ts) | Service runtime yang membaca `$env/dynamic/private` sekali saat server dimuat. |
| [`server/reputation.ts`](../web/src/lib/server/reputation.ts) | `ProviderAdapter`, `createService`, rate limiter, circuit breaker, timeout 20 detik, normalisasi respons, pemetaan error. |

`APPROVED_PROVIDERS` sengaja kosong dan dibekukan dengan `Object.freeze([])`.
Komentar di kode mengingatkan bahwa entri tidak boleh ditambah tanpa bukti
DEC-10, DEC-11, persetujuan Product Owner, prosedur penonaktifan, dan definisi
bukti RM-002. Adapter hanya dipilih sekali saat proses server dimuat; perubahan
environment memerlukan restart.

Resolver menolak adapter bila:

- konfigurasi tidak lengkap atau provider tidak terdaftar;
- ada lebih dari satu pendaftaran dengan ID yang sama;
- pendaftaran tidak mencakup lingkungan aktif (`internal` atau `production`);
- `adapter.provider.id` atau `adapter.provider.name` berbeda dari pendaftaran;
- `adapter.source !== 'live'` atau `lookup` bukan fungsi.

## Kontrak adapter

`ProviderAdapter` tetap:

```ts
export interface ProviderAdapter {
  readonly provider: ReputationProvider;
  readonly source: ReputationResponse['source'];
  lookup(sha256: string, signal: AbortSignal): Promise<unknown>;
}
```

Adapter hanya menerima SHA-256 yang sudah divalidasi, memakai konfigurasi
server, meneruskan `AbortSignal`, dan mengembalikan data yang akan divalidasi
oleh service. Adapter tidak boleh menerima isi/nama/metadata file, URL provider
dari pengguna, menentukan risiko akhir, menyimpan API key di client, beralih ke
Simulation, atau melakukan retry otomatis yang mengabaikan persetujuan
pengguna. `ProviderFailure` dapat dipakai adapter untuk menandai `rate_limited`
(opsional dengan `retryAfterSeconds`) atau `unavailable`; pesan mentah provider
tidak diteruskan.

## Penanganan kegagalan dan kuota

| Kondisi | Respons Kensa | Kode | Catatan |
|---:|---:|---|---|
| SHA-256 tidak valid / body salah | 400 | `invalid_hash` | Validasi sebelum provider; tidak dihitung kegagalan sirkuit |
| Kuota provider habis (429) | 429 | `rate_limited` | `Retry-After` hanya diteruskan bila detik positif dan aman; pesan mentah tidak diteruskan |
| Respons rusak, JSON rusak, HTML, ukuran > 256 KiB, atau field tidak konsisten | 502 | `provider_unavailable` | Kegagalan terkontrol |
| Autentikasi provider gagal (401/403), 5xx, provider tidak tersedia, atau circuit terbuka | 503 | `provider_unavailable` | Pesan aman tanpa credential |
| Timeout total 20 detik | 504 | `provider_timeout` | Operasi jaringan dibatalkan melalui `AbortSignal` |
| Hash tidak ditemukan secara sah | 200 | `status: unknown` | Tanpa statistik; tetap dihitung lookup selesai |
| Kesalahan internal | 500 | `internal_error` | Tidak mengungkap detail internal |

Catatan penting:

- Error string dari adapter tidak pernah diteruskan ke pengguna dan tidak
  dicatat ke console; respons, hash, nama file, dan API key tidak muncul di
  log/respons error.
- **Circuit breaker:** 3 kegagalan berturut-turut membuka sirkuit 30 detik;
  setelah itu satu permintaan pemulihan diizinkan. 429 dan kegagalan
  autentikasi dihitung sebagai kegagalan. Pembatalan pengguna dan input tidak
  valid tidak dihitung. Hash tidak ditemukan memulihkan/menjaga layanan.
- **Rate limiter Kensa:** bawaan tetap 10 POST/IP/menit dan 60 POST global/menit
  (nilai pengujian satu instance). Penghitung berada di memori dan hilang saat
  restart. Saat provider nyata dipakai, batas harus diselaraskan dengan kuota
  dan ketentuan lisensi. Request yang ditolak rate limiter/validasi tidak
  diteruskan ke provider.
- **Timeout:** 20 detik keseluruhan, diukur dari awal `post()` termasuk membaca
  body. Respons terlambat diabaikan. Target NFR-04 10 detik pada kondisi normal
  belum diukur dengan provider nyata.
- **Cache:** nonaktif secara default (DEC-12). Semua respons memakai
  `Cache-Control: no-store`; tidak ada Redis, basis data, atau penyimpanan
  hasil lintas sesi yang ditambahkan.

## Prosedur penonaktifan provider

Penonaktifan harus selalu tersedia walaupun Live belum pernah aktif:

1. Set `REPUTATION_LIVE_ENABLED=false` (atau kosongkan/hapus nilainya) pada
   environment privat server. Hapus juga `REPUTATION_PROVIDER_API_KEY` bila
   akan dirotasi atau layanan dihentikan; jangan menyalin kunci ke tempat lain.
2. Mulai ulang proses server agar konfigurasi dibaca ulang. Tidak perlu
   mengubah client atau database.
3. Verifikasi:
   - `GET /api/v1/providers/status` → `200` dengan
     `{"available":false,"provider":null,"reason":"disabled"}`;
   - `POST /api/v1/reputation` dengan hash valid → `503` `provider_unavailable`;
   - Scanner Local di `/` tetap berfungsi dan tidak mengirim hash.
4. Jika perlu rollback kode, deploys ulang versi sebelumnya dan ulangi
   verifikasi yang sama. Tidak ada cache atau data provider yang perlu
   dibersihkan.
5. Untuk mengaktifkan kembali setelah perbaikan, diperlukan keputusan
   Product Owner yang masih berlaku, konfigurasi lengkap, dan registry adapter
   yang disetujui; restart tetap diperlukan.

Penonaktifan saat operasi berjalan diuji dengan memulai service baru tanpa
provider: tidak ada lookup baru yang dimulai. Request yang sudah berjalan dapat
selesai sesuai timeout; tidak ada retry otomatis atau fallback Simulation.

## Batas deployment

Rate limiter dan circuit breaker saat ini in-memory. Deployment yang didukung
hanya:

- localhost untuk pengujian; dan
- satu proses server untuk QA/internal sesuai batas MVP.

Deployment beberapa instance tidak didukung: setiap instance memiliki
penghitung sendiri sehingga kuota per IP/global dan kuota provider dapat
terlampaui. Penyimpanan bersama (misalnya Redis) atau database tidak ditambahkan
karena memerlukan keputusan arsitektur tersendiri. `getClientAddress()` hanya
boleh dipercaya bila rantai proxy dikonfigurasi dengan benar; header proxy
sembarang tidak boleh dipercaya.

## Status persyaratan yang belum selesai

- **DEC-10 dan DEC-11:** masih `PENDING`; lihat evaluasi provider dan template
  keputusan.
- **Adapter nyata:** tidak diimplementasikan. Tidak ada API key nyata yang
  digunakan. Hanya fixture mock di `web/tests/fixtures/providers/` untuk
  pengujian.
- **Aktivasi Live:** `BLOCKED`. Dua variabel provider saja tidak mengaktifkan
  Live; menambah entri registry tanpa persetujuan tertulis dilarang.
- **RM-002:** definisi bukti konsistensi kategori ancaman untuk provider nyata
  masih belum diputuskan. `consistentThreatCategory` hanya diterima untuk mock
  Simulation; jangan menyimpulkan konsistensi dari nama deteksi, kata
  `Trojan`, atau kategori umum.
- **Riwayat sesi:** label `SIMULATION` pada riwayat menunggu FR-008 (P1),
  berstatus `DEFERRED`; lihat [phase-08-simulation.md](phase-08-simulation.md).
- **Issue lanjutan:** implementasi adapter nyata, aktivasi sesuai izin, dan
  verifikasi prosedur penonaktifan dengan provider nyata dipindahkan ke
  [issue #17](https://github.com/AsepSuzuki/Kensa./issues/17) yang berstatus
  BLOCKED sampai DEC-10/DEC-11 dan persetujuan Product Owner terpenuhi.
