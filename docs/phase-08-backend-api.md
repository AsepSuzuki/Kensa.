# API reputasi Kensa v1

[Issue #14](https://github.com/AsepSuzuki/Kensa./issues/14) · FR-004, FR-006,
PRD §18–20, MVP §9 dan §12. Target: localhost atau satu proses Node untuk QA.

Jalankan dari `web/` dengan Node.js 22:

```sh
npm ci
npm run build
HOST=127.0.0.1 PORT=4173 ORIGIN=http://127.0.0.1:4173 npm start
```

## Apa yang tersedia

| Metode | Rute | Hasil pada build bawaan |
|---|---|---|
| GET | `/api/v1/health` | `200 {"status":"ok"}` tanpa memanggil pihak lain |
| GET | `/api/v1/version` | `200 {"version":"0.1.0-alpha"}` dari `package.json` |
| GET | `/api/v1/providers/status` | `200 {"available":false,"provider":null,"reason":"disabled"}` |
| POST | `/api/v1/reputation` | `400` untuk input salah, `503` untuk hash valid tanpa provider, `429` ketika dibatasi |

`/` berjalan lokal tanpa client reputasi. [Simulation](phase-08-simulation.md)
melakukan pencarian di browser. Tidak ada endpoint unggah file. Tidak ada
provider eksternal yang terdaftar, termasuk bila environment berisi kunci API.
`REPUTATION_LIVE_ENABLED`, `REPUTATION_PROVIDER`, dan
`REPUTATION_PROVIDER_API_KEY` di [.env.example](../web/.env.example) hanya
dibaca server melalui `$env/dynamic/private`; registry provider yang disetujui
masih kosong. `HOST`, `PORT` dan `ORIGIN` mengatur alamat proses Node.
Rincian di [konfigurasi Live](phase-08-live-configuration.md).

Untuk mencoba validasi server secara manual, gunakan **data sintetis**:

```sh
curl -i http://127.0.0.1:4173/api/v1/providers/status
curl -i http://127.0.0.1:4173/api/v1/reputation \
  -H 'Content-Type: application/json' \
  -d '{"sha256":"0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"}'
```

POST menerima satu objek JSON dengan tepat satu field `sha256`, 64 karakter
heksadesimal tanpa spasi. Batas body 1.024 byte juga berlaku untuk stream tanpa
`Content-Length`. Server menolak query, multipart, metadata tambahan dan JSON rusak.
Hash dinormalkan menjadi huruf kecil. Jangan mencatat body, header sensitif,
nama file, hash atau respons mentah dalam log, termasuk di proxy.
Status penyedia menolak query dengan HTTP 400. Untuk multipart tanpa origin
yang sesuai, perlindungan CSRF SvelteKit mengembalikan 403 sebelum handler.
Multipart dari origin yang sesuai ditolak oleh handler dengan 400.

## Alur persetujuan dan kontrak

Lihat [tipe dan validasi](../web/src/lib/reputation/contracts.ts),
[client HTTP](../web/src/lib/reputation/client.ts) dan
[service](../web/src/lib/server/reputation.ts). Pengujian memasang adapter
palsu untuk menguji jalur online tanpa menghubungi provider nyata.

1. Bila tersedia, status memberikan `{"available":true,"provider":{"id":"mock","name":"Penyedia uji"}}`
   dan `ETag` yang mewakili pasangan ID dan nama. Saat circuit breaker menolak
   permintaan, status memberikan `available: false` dan `reason: "unavailable"`.
2. Client memeriksa identitas dan tag sebelum menampilkan tujuan di SCR-03.
   Controller Phase 07 membatasi persetujuan untuk satu pemeriksaan dan satu
   tujuan. Penolakan dan penutupan dialog tidak mengirim POST.
3. Sesudah persetujuan, client mengirim SHA-256 di body dengan `If-Match`
   berisi tag tujuan. Tag tidak memuat data file dan tidak berfungsi sebagai
   autentikasi. Bila tag hilang atau berubah, server berhenti sebelum lookup.
   Untuk tujuan baru, dapatkan kembali status dan persetujuan pengguna.
4. Server memeriksa respons adapter. Client memeriksa kembali sumber `live`
   dan ID provider sebelum menyerahkan fakta ke `ReputationSession`.
   Client mengganti ID dengan nama dari dialog untuk laporan.
5. `assessRisk()` di browser menentukan risiko, cakupan dan rekomendasi.
   Respons gagal mempertahankan hasil lokal. Retry membutuhkan persetujuan baru.
   Tidak ada perpindahan otomatis ke Simulation.

Contoh respons adapter uji yang meniru protokol Live:

```json
{
  "status": "completed",
  "source": "live",
  "provider": "mock",
  "statistics": {
    "malicious": 1, "suspicious": 0, "undetected": 30, "harmless": 0,
    "unsupported": 0, "timeout": 0, "confirmedTimeout": 0, "failure": 0
  },
  "lastAnalysisAt": "2026-12-25T00:00:00Z",
  "threatCategory": null,
  "detections": [{"vendor":"Contoh","result":"Uji","category":"malicious"}],
  "reputationRecommendations": ["verify_source"]
}
```

Delapan statistik harus berupa bilangan bulat nonnegatif dengan total aman.
Detail vendor boleh sebagian. Setiap vendor hanya muncul sekali dan jumlah
detail per kategori tidak boleh melampaui statistiknya. Kode rekomendasi mengikuti
[`recommendationLabels`](../web/src/lib/analysis/risk/reputation.ts).
Tanggal hilang atau tidak valid menghasilkan usia `unknown` tanpa membuang
bukti positif. Server tidak meneruskan `coverage` atau keputusan risiko.
`consistentThreatCategory` khusus mock Simulation; definisi RM-002 untuk
provider nyata masih menunggu contoh bukti dan keputusan produk.

Hash tidak ditemukan menghasilkan HTTP 200 dengan
`{"status":"unknown","source":"live","provider":"mock"}`. Tidak ada angka
vendor. Lookup valid tetap memiliki cakupan `local_and_reputation`. Temuan
lokal tetap berlaku.

## Kegagalan dan perlindungan

```json
{"status":"error","error":{"code":"rate_limited","message":"Batas permintaan tercapai. Coba lagi nanti.","retryAfterSeconds":45}}
```

| HTTP | Kode | Makna |
|---|---|---|
| 400 | `invalid_hash` | Input tidak sesuai kontrak |
| 429 | `rate_limited` | Coba kembali setelah waktu tunggu bila diketahui |
| 500 | `internal_error` | Kegagalan internal |
| 502 | `provider_unavailable` | Adapter gagal atau respons tidak sah |
| 503 | `provider_unavailable` | Tujuan berubah, nonaktif atau sirkuit terbuka |
| 504 | `provider_timeout` | Batas waktu 20 detik |

Client memilih teks Indonesia berdasarkan kode dan mengabaikan pesan mentah.
Untuk 429, header `Retry-After` dan `retryAfterSeconds` menyatakan detik.
Semua respons reputasi memakai `Cache-Control: no-store`. Tidak ada cache
reputasi server (DEC-12), basis data, atau penyimpanan hasil lintas sesi.

**Parameter teknis pengujian** di [protection.ts](../web/src/lib/server/protection.ts):
10 POST per IP dan 60 POST global dalam jendela tetap 60 detik, termasuk
input tidak valid yang mencapai handler. Batas global juga membatasi jumlah
alamat dalam memori. Permintaan pertama setelah jendela berakhir menghapus
seluruh penghitung lama.
Alamat berasal dari `getClientAddress()` adapter Node. Jangan mengonfigurasi
header proxy kecuali rantai proxy sepenuhnya tepercaya. Setiap proses
menyimpan penghitung sendiri. Sebelum deployment multi-instance diperlukan
keputusan penyimpanan bersama, kuota dan kebijakan retensi.

Tiga kegagalan provider berturut-turut menghentikan panggilan selama 30 detik.
Setelah jeda, hanya satu permintaan boleh menguji pemulihan. Respons valid
termasuk `unknown` memulihkan layanan. Validasi dan pembatalan pengguna tidak
menghitung kegagalan. Target 10 detik pada kondisi normal perlu diukur ulang
dengan provider berlisensi.

## Batas Live dan operasional

- **DEC-10:** belum ada provider production yang disetujui. Menurut evaluasi
  sumber resmi, VirusTotal Public API membatasi penggunaan komersial dan alur
  bisnis tanpa kontribusi file baru. Kensa hanya mengirim hash. Batas 4 per
  menit dan 500 per hari dalam acuan tersebut tidak menjadi kuota server Kensa.
  Lihat [evaluasi provider](phase-08-provider-evaluation.md) dan
  [keputusan Product Owner](phase-08-provider-decision.md) yang masih `PENDING`.
- **DEC-11:** evaluasi harga, perkiraan volume lookup setelah persetujuan,
  kebijakan penggunaan ulang hasil, dan model distribusi ada di
  [evaluasi provider](phase-08-provider-evaluation.md). Product Owner perlu
  mencatat keputusan tertulis sebelum aktivasi.
- Service runtime membaca tiga variabel privat server
  (`REPUTATION_LIVE_ENABLED`, `REPUTATION_PROVIDER`,
  `REPUTATION_PROVIDER_API_KEY`) melalui `$env/dynamic/private` di
  [`providers/runtime.ts`](../web/src/lib/server/providers/runtime.ts). Registry
  provider yang disetujui (`APPROVED_PROVIDERS`) sengaja kosong, sehingga
  konfigurasi apa pun tetap `disabled`; tidak ada sakelar publik atau kunci yang
  mengubahnya. Konfigurasi yang tidak lengkap, provider tak dikenal, atau
  adapter yang tidak cocok berakhir nonaktif (fail closed).
- Setelah mendapat izin, integrasi terpisah harus mendaftarkan adapter yang
  disetujui, membatasi domain, memakai HTTPS di luar localhost, dan menyelaraskan
  kuota dengan lisensi. Untuk menonaktifkan, set
  `REPUTATION_LIVE_ENABLED=false`, mulai ulang server, lalu verifikasi status
  `disabled`, POST 503, dan Scanner lokal. Prosedur lengkap, matriks
  konfigurasi, penanganan kegagalan, serta batas deployment ada di
  [konfigurasi Live](phase-08-live-configuration.md).
