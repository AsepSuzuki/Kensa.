# Simulation berdasarkan SHA-256 (Phase 08)

Untuk [Issue #14](https://github.com/AsepSuzuki/Kensa./issues/14), jalankan
`npm run dev -- --host 127.0.0.1` dari `web/`. Buka
`http://127.0.0.1:5173/pratinjau`. Ada dua cara pengujian:

1. **Hash aktual.** Pilih file uji, klik **Mulai analisis lokal**, lalu **Simulasikan reputasi**.
   Worker yang sama dengan halaman `/` menghitung SHA-256, mengenali format, dan
   memeriksa ekstensi. Simulasi hanya membaca hash hasil Worker. Lihat ringkasan,
   Detail deteksi bila ada, lalu Detail file. **Hapus hasil** mengakhiri pemeriksaan.
2. **Contoh layar.** Pilih **Mode Simulation** untuk menampilkan contoh tanpa
   membaca file. Identifikasi contoh berasal dari skenario QA. Pencarian reputasi
   tetap memakai tabel hash yang sama.

Kedua jalur memakai `source: simulation`, label `SIMULATION` dan waktu acuan
`2026-12-26T00:00:00Z`. Tidak ada dialog persetujuan, permintaan reputasi,
pengiriman hash atau penyimpanan hasil. Aset halaman dan Worker perlu dimuat
sebelum koneksi diputus. Bila memakai server pengembangan, Vite dapat meminta
modul lokal untuk pemuatan awal. Port 4175 khusus server QA Playwright.

## Membuat file uji

Contoh di Linux, dari direktori sementara. Berkas ini hanya berisi penanda
format PDF dan ID uji. Kensa tidak membukanya dengan pembaca PDF.

```sh
printf '%%PDF-1.7\nKensa SIM-003\n' > contoh.pdf
sha256sum contoh.pdf
```

Hasil: `5c5b77b4a39a0ae72db4c5f619c0dba66d294f94fd86f0af28f0904eb9a9a717`.
Pilih `contoh.pdf` dan periksa bahwa lima vendor contoh menghasilkan
**Risiko tinggi**. Ganti nama menjadi `contoh.png` tanpa mengganti isinya:
angka deteksi tetap sama dan kini ada bukti ketidaksesuaian ekstensi.

Untuk skenario lain, ganti tiga digit ID dan pertahankan kedua LF tanpa BOM.
SIM-004 menggunakan hash referensi EICAR 68 byte saja. Pilih contoh EICAR di QA;
tidak perlu membuat atau mengunduh sampel. Daftar hash lengkap dan statistik
ada di [table.ts](../web/tests/fixtures/simulation/table.ts).
Contoh APK undangan dari pratinjau sebelumnya memakai `apkReference`
(`2873a33785d61dfe417c42b9631ed842f2643f9c545967d9b9c95730e865f2d0`).
Satu vendor contoh memberi hasil malicious. Tidak ada APK yang disertakan.

| ID | Fakta reputasi | Hasil pada kondisi uji |
|---|---|---|
| SIM-001 | 30 undetected, format cocok | Tidak ada deteksi |
| SIM-002 | 1 malicious | Mencurigakan |
| SIM-003, SIM-004 | 5 malicious | Risiko tinggi |
| SIM-005 | Respons eksplisit `unknown` | Belum diketahui |
| SIM-006 | 29 vendor memberi hasil | Belum diketahui |
| SIM-007 | Data lama tanpa deteksi | Belum diketahui |
| SIM-008 | Data lama, 5 malicious | Risiko tinggi, periksa ulang |
| SIM-009 | 28 unsupported, 2 failure | Belum diketahui |
| SIM-010 | 2 malicious, bukti konsistensi mock | Risiko tinggi |
| SIM-011 | 2 suspicious | Mencurigakan, catatan kemungkinan salah deteksi |
| SIM-012 | Hash sengaja di luar tabel | Belum diketahui, tanpa statistik |

Untuk menambah contoh, buat ID baru, hitung SHA-256 dari byte yang dapat
direproduksi, tambahkan hash ke `references`, lalu tambahkan fakta ke `table`.
Tambahkan hasil yang diharapkan di `tests/unit/simulation.test.ts`. Jangan
menentukan hasil dari nama file. Pertahankan satu hash untuk satu set fakta.
Penilaian tetap menggunakan `assessRisk`, termasuk ketika bukti lokal lebih
kuat daripada hasil reputasi.

Riwayat sesi masih P1: label `SIMULATION` pada entri riwayat, pemulihan label
saat detail dibuka kembali, larangan mencampur hasil Live dan Simulation, serta
pembersihan data saat hasil dihapus menunggu FR-008 (dan TC-039). Statusnya
**DEFERRED**; fakta Simulation tetap membawa `source: simulation` dan dapat
dibedakan dari Live. Jangan membangun fitur riwayat P1 sebelum FR-008 tersedia.

## Pemisahan produksi

`import.meta.env.DEV` membatasi impor dinamis data `tests/fixtures/simulation/`.
Hook server menolak `/pratinjau` di produksi. Halaman `/` tidak memproses
parameter pratinjau. Tes produksi meminta rute secara langsung dan memeriksa
penanda data uji pada JavaScript hasil build. Fixture persetujuan pada port
4174 terpisah dari simulasi dan dari API produksi.

## Kesiapan Live Provider

Live tidak memakai Simulation sebagai fallback. Konfigurasi server, evaluasi
provider, dan status keputusan dijelaskan di
[konfigurasi Live](phase-08-live-configuration.md),
[evaluasi provider](phase-08-provider-evaluation.md), dan
[keputusan Product Owner](phase-08-provider-decision.md). Provider nyata tetap
`BLOCKED` sampai DEC-10, DEC-11, dan persetujuan tertulis tersedia.
