# Audit keamanan Phase 10

Issue [#21](https://github.com/AsepSuzuki/Kensa./issues/21), baseline `main`
`0867af04633dda0fcba34532e121a48bffa0dfdf`.
Lingkup: aplikasi web Kensa untuk satu instance pengujian internal. Verifikasi
provider nyata mengikuti [#17](https://github.com/AsepSuzuki/Kensa./issues/17).

## Matriks SEC

Rujukan `*.spec.ts` ada di `web/tests/e2e/`, dan `*.test.ts` di `web/tests/unit/`.
Hasil eksekusi dan keterbatasannya dicatat di [hasil pengujian](phase-10-test-results.md).

| ID | Perilaku yang diperiksa dan buktinya |
|---|---|
| SEC-01 | `kensa.spec.ts`, `file-identification.spec.ts`: isi tetap lokal, termasuk ketika offline setelah aset termuat (TC-009/040). |
| SEC-02 | `privacy-consent.spec.ts` dan `backend.spec.ts`: tolak/tutup menghasilkan nol POST; persetujuan baru mengirim paling banyak satu `{sha256}` dengan `If-Match` (TC-010/018). |
| SEC-03 | `backend.spec.ts`: build memakai kredensial sintetis. Pemeriksaan mencakup HTML dan aset JS/HTML/source map jika ada. `server/providers/` memuat konfigurasi privat. |
| SEC-04 | Local dan QA berjalan di localhost. HTTPS dan batas deployment dijelaskan di [config Live](phase-08-live-configuration.md). Transport provider nyata `BLOCKED` (#17). |
| SEC-05 | `hash.worker.ts` membaca potongan file dan parser hanya membaca bagian yang dibatasi. Tidak ada alur eksekusi atau ekstraksi isi arsip. |
| SEC-06 | `backend.spec.ts` memeriksa jaringan, konsol dan penyimpanan browser. `server/reputation.ts` menyusun respons dari kode error yang dikenal dan memakai `no-store`. |
| SEC-07 | `reputation-api.test.ts` dan `backend.spec.ts`: hanya objek `{sha256}` dengan 64 digit heksadesimal; validasi JSON, properti tambahan, query, jenis dan ukuran body. |
| SEC-08 | Tes unit dan HTTP mencakup batas 10/IP/menit dan 60 global/menit, serta circuit breaker mock (3 kegagalan, jeda 30 detik). Batas dalam memori berlaku untuk satu instance. |
| SEC-09 | `analysis-state.spec.ts` dan `analysis-lifecycle.test.ts`: Hapus hasil saat aktif atau selesai membersihkan pemeriksaan dan kembali ke Scanner (TC-044). Riwayat sesi FR-008/TC-039 `DEFERRED`. |
| SEC-10 | `risk-assessment.spec.ts`, `analysis-state.spec.ts` dan `backend.spec.ts`: laporan menunjukkan cakupan dan batas hasil, termasuk laporan parsial. |
| SEC-11 | `file-identification.test.ts`, `local-analysis.test.ts` dan `kensa.spec.ts`: batas 100.000.000 byte, chunk 2 MiB, satu Worker, timeout lokal 30 detik, maksimum 10.000 entri ZIP dan direktori 8 MiB. Lihat profil memori di laporan pengujian. |
| SEC-12 | `reputation-api.test.ts` dan `backend.spec.ts`: kedua sisi memvalidasi skema, sumber, identitas provider, statistik, dan deteksi. Respons mock rusak menghasilkan laporan parsial (TC-037). |
| SEC-13 | `svelte.config.js` mengirim CSP aktif. `backend.spec.ts` memeriksa header dan hasil Worker saat offline dengan CSP aktif. |
| SEC-14 | `kensa.spec.ts` dan `backend.spec.ts`: metadata file dan vendor tampil sebagai teks (TC-030). |
| SEC-15 | `npm audit`, `npm run audit:licenses` dan [SBOM CycloneDX](phase-10/sbom.cdx.json). |
| SEC-16 | `backend.spec.ts`: produksi menolak `/pratinjau` dan tidak memuat tabel simulasi. QA menampilkan `SIMULATION`, termasuk untuk hash asing (TC-014/019/041/042). |
| SEC-17 | CSP membatasi koneksi browser ke origin aplikasi. E2E memakai alamat loopback kedua untuk memastikan browser memblokir permintaan sebelum dikirim. Koneksi server ke provider nyata `BLOCKED` (#17). |
| SEC-18 | `analysis-state.spec.ts`, `reputation-lifecycle.test.ts`: batal, ganti file atau hapus hasil tidak menerima hasil pemeriksaan lama (TC-021/028/029/044). |

Tidak ada integrasi analytics dalam kode aplikasi. Konfigurasi dan pengujian
Phase 10 mempertahankan Local sebagai bawaan, cache reputasi server nonaktif
(DEC-12), dan persetujuan eksplisit per lookup.

Pemeriksaan log Node pada build produksi tidak menemukan nama sampel EICAR,
potongan hash referensi, penanda file sintetis, atau nilai kredensial uji.
Pemeriksaan ini mencakup proses aplikasi node lokal; akses log reverse proxy
atau hosting di luar lingkup pengujian.

## CSP produksi

SvelteKit menyisipkan nonce untuk bootstrap halaman. `default-src 'none'`
menolak sumber yang tidak diizinkan; script, CSS, gambar, font, koneksi, dan
form menggunakan origin sendiri. Halaman tidak dapat ditanam dalam frame dan
tidak menerima `base` atau objek tersemat.

`worker-src` mengizinkan Worker dari origin sendiri untuk Vite dev dan `blob:`
untuk Worker bundel produksi. `'wasm-unsafe-eval'` mengizinkan kompilasi WASM
oleh `hash-wasm`. File
pengguna tidak dipakai sebagai sumber Worker atau modul WASM. Aplikasi tidak
memerlukan `'unsafe-eval'` untuk JavaScript. Shell menggunakan CSS biasa;
progres memperbarui properti lebar melalui DOM. Production mengizinkan satu
atribut style sebaris dengan hash yang cocok persis untuk menyembunyikan
pengumuman pergantian halaman bawaan SvelteKit secara visual. Jika SvelteKit
mengubah style itu, periksa ulang hash dan regresi CSP. SvelteKit menyesuaikan
aturan style pada server dev untuk HMR.

## Dependensi

`npm audit`: 1 `high`, 2 `low`, 0 `critical` pada lockfile. Audit
`--omit=dev` melaporkan nol, tetapi SvelteKit dan adapter masuk proses build
server dan tetap masuk penilaian. Audit lisensi pada instalasi lokal
mencatat 202 paket dan tujuh jenis lisensi.

| Advisory | Penilaian pada kode Kensa saat ini |
|---|---|
| [GHSA-3r8g-jcqq-3p5j](https://github.com/advisories/GHSA-3r8g-jcqq-3p5j), `high` | Kensa tidak mendefinisikan remote function `form`; lookup reputasi memakai endpoint JSON terpisah. |
| [GHSA-6cf5-gc4q-fm3x](https://github.com/advisories/GHSA-6cf5-gc4q-fm3x), `moderate` | Kensa tidak mendefinisikan remote `query.batch`. |
| [GHSA-pfhg-q3qv-9q6r](https://github.com/advisories/GHSA-pfhg-q3qv-9q6r), `low` | Kensa tidak menggunakan SvelteKit `use:enhance` atau form action server. |
| [GHSA-27mw-82g8-phjj](https://github.com/advisories/GHSA-27mw-82g8-phjj), `low` | Kensa tidak melakukan prerender pada rute aplikasi. |
| [GHSA-pxg6-pf52-xh8x](https://github.com/advisories/GHSA-pxg6-pf52-xh8x), `low` | Kensa tidak menulis cookie dari masukan pengguna dan request reputasi mengabaikan kredensial. |

Temuan tetap terbuka. `npm audit` menawarkan SvelteKit 3 dan adapter-node 6.
Lacak evaluasi upgrade bersama pemelihara sebelum menambahkan fitur yang
terdampak atau mengubah model deployment. Jangan jalankan perbaikan paksa.

Untuk meregenerasi SBOM dan audit:

```sh
cd web
npm audit
npm audit --omit=dev
npm run audit:licenses
npm sbom --package-lock-only --sbom-format=cyclonedx > ../docs/phase-10/sbom.cdx.json
```

SBOM adalah inventaris lockfile termasuk dependensi opsional lintas platform,
sehingga jumlah komponen bisa berbeda dari hasil audit lisensi di mesin ini.
SBOM ini memuat 293 komponen dengan 294 referensi graf termasuk aplikasi.
Validasi skema CycloneDX 1.5 lulus, dan semua referensi dependensi terdaftar.
