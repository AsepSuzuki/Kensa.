# Integrasi laporan keamanan (Phase 09)

[Issue #19](https://github.com/AsepSuzuki/Kensa./issues/19) · TODO §9 · PRD dan MVP FR-005/FR-009

## Alur pengguna

1. Pilih file, lalu klik **Mulai analisis lokal**. Setelah Worker selesai,
   **Laporan keamanan** muncul dengan penilaian risiko, cakupan, rekomendasi,
   batasan, serta nama, ukuran, format, bukti identifikasi, dan SHA-256 file.
2. Buka **Detail file** untuk melihat tipe yang dideklarasikan browser, jumlah
   byte tepat, ekstensi dan kesesuaiannya, serta hasil identifikasi. **Detail
   deteksi** tersedia jika laporan memuat daftar vendor yang dapat ditampilkan.
3. **Kembali ke laporan** mengembalikan layar asal dan fokus ke tombol pemicu.
   **Hapus hasil** membersihkan sesi pemeriksaan. **Periksa file lain** kembali
   ke Scanner dan siap menerima file baru, termasuk file yang sama. Kedua
   tindakan melepaskan referensi pemeriksaan aktif tanpa menghapus file asli.

Hash bisa disalin dari ringkasan maupun Detail file. Jika akses papan klip
ditolak, kolom salin manual tetap tersedia. Nama file dan data reputasi
ditampilkan sebagai teks.

## Sumber data

`KensaApp.svelte` menghubungkan `AnalysisState` dan penilaian yang sudah dihitung
oleh `KensaController` ke `ActiveReportScreen.svelte`. Metadata berasal dari
pilihan aktif. Format, ekstensi, bukti, dan hash berasal dari Worker. Sumber dan
alasan temuan reputasi, jumlah vendor, statistik, tanggal (UTC), serta tingkat
risiko diambil dari hasil `assessRisk()`. Komponen laporan tidak membaca ulang
file, menjalankan lookup, atau mengubah ambang DEC-14.

| State / sumber | Layar | Cakupan |
|---|---|---|
| `local_ready`, termasuk consent ditolak | Ringkasan laporan | `local_only` |
| `awaiting_consent` | Dialog di atas hasil lokal | `local_only` |
| `checking_reputation` | Progres dengan tindakan batal | Pemeriksaan berlangsung |
| `completed`, termasuk hash tidak ditemukan | Ringkasan yang diperbarui | `local_and_reputation` |
| `partial` | SCR-15 Laporan parsial, dengan Detail file | `partial` |
| Simulation dari file aktual (QA) | Ringkasan dan detail dari Worker + tabel reputasi sintetis | `local_and_reputation`, berlabel `SIMULATION` |

SCR-05 **Tidak ada deteksi**, SCR-06 **Mencurigakan**, SCR-07 **Risiko tinggi**,
SCR-08 **Belum diketahui**, dan SCR-14 **Informasi tambahan** memakai komponen
ringkasan yang sama. SCR-09 adalah **Detail file**; SCR-10 adalah **Detail
deteksi**. Bila hash tidak ditemukan, ringkasan menjelaskan hasil tersebut
tanpa statistik buatan. Bila daftar deteksi hanya sebagian, layar detail
menampilkan entri yang tersedia. Cakupan dan usia data tampil terpisah dari
tingkat risiko; deteksi positif dari laporan lama tetap diperhitungkan.

Ringkasan, parsial, dan detail memakai `analysisId` yang sama karena navigasi
hanya mengubah layar. Worker dan permintaan reputasi tetap dijaga oleh
`jobId` dan `requestId`. Evaluasi format dan ekstensi berjalan kembali saat
file lain dipilih, termasuk jika isi dan hash-nya sama. Respons yang terlambat
untuk pemeriksaan yang sudah dibatalkan atau dihapus diabaikan.

## Rekomendasi

`RiskAssessmentSummary.svelte` menampilkan hasil deduplikasi dan penggabungan
dari `assessRisk()` melalui `recommendationLabels`.

| Kode | Teks |
|---|---|
| `verify_source` | Pastikan sumber file dapat dipercaya. |
| `avoid_install` | Jangan instal aplikasi ini. |
| `do_not_open` | Jangan buka file ini. |
| `delete_file` | Hapus file dari perangkat. |
| `check_extension` | Periksa ketidaksesuaian ekstensi file. |
| `rescan_later` | Periksa ulang di lain waktu. |
| `no_action_needed` | Tidak ada tindakan khusus. Tetap berhati-hati. |

Saran reputasi tidak melemahkan rekomendasi lokal. `delete_file` adalah saran
untuk pengguna. **Hapus hasil** hanya membersihkan pemeriksaan di Kensa.

## Kegagalan, privasi, dan QA

Jika lookup gagal, laporan parsial mempertahankan bukti dan saran lokal,
menampilkan pesan aman dan waktu tunggu jika tersedia, serta menawarkan
**Coba lagi reputasi** dan **Lanjut hasil lokal**. Percobaan ulang memerlukan
persetujuan baru. Kensa tidak mengirim permintaan ulang saat jaringan pulih
atau beralih ke Simulation setelah kegagalan.

Local merupakan mode bawaan. File, metadata, dan hash tetap di perangkat pada
Local dan Simulation. Jalur reputasi online memakai kontrak Phase 07/08:
hanya SHA-256 pada POST setelah persetujuan, dengan `If-Match` terikat ke
penyedia yang ditampilkan. Phase 09 menguji jalur ini dengan penyedia mock.
Tidak ada penyimpanan laporan permanen. Contoh layar dan tabel Simulation
tetap di jalur pengembangan `/pratinjau`. Live menunggu #17, dan riwayat sesi
beserta label Simulation pada riwayat menunggu FR-008 (P1).

Tampilan mengikuti komponen Kensa: status risiko menjadi fokus, blok bukti
dipisahkan menurut sumber, dan tombol mengikuti tindakan yang tersedia.
Variasi warna mengikuti status dan selalu disertai teks. Tidak ada animasi
baru saat membuka detail. Lihat [hasil pengujian](phase-09-test-results.md)
untuk bukti layar dan batas verifikasi.
