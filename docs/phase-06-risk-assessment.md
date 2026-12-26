# Penilaian risiko Phase 06

Issue #10 menerapkan bagian penilaian dari FR-005, sesuai PRD §12 dan MVP §8.
Detail file di `/` menampilkan hasil lokal, tingkat risiko, cakupan, bukti,
dan saran. Skenario `SIMULATION` di `/pratinjau` memberi akses ke ringkasan
yang sama dengan input sintetis.

## Alur

```mermaid
flowchart LR
    A[Worker Phase 04] --> B[AnalysisState aktif]
    C[Mock reputasi] --> D[ReputationSession: validasi fakta dan identitas]
    D --> B
    B --> E[Penilaian turunan di controller]
    E --> F[assessRisk: matriks, cakupan, bukti, saran]
    G[Fakta QA dari skenario Simulation] --> F
    F --> H[Ringkasan pada Detail file, laporan parsial, atau QA]
```

`assessRisk(local, reputation, nowMs)` memakai identifikasi dan temuan
ekstensi dari Worker. Fungsi tidak memeriksa nama, hash, dan byte file secara
ulang. Ia hanya mengembalikan bukti relevan; waktu tempuh Worker dan hash
tidak ikut masuk hasil penilaian. Bukti privasi informasional dapat diberikan
sebagai input bertipe; Worker belum mengumpulkan temuan privasi tambahan.

`ReputationSession` menormalkan `ReputationResult.data` sebelum menerima
hasil. Respons sukses tanpa statistik valid berubah menjadi kegagalan
`invalid_response`, kecuali respons `status: unknown` untuk hash yang tidak
ditemukan. Jika tanggal hilang, rusak, atau berada di masa depan, usia
laporan berstatus `unknown`. Statistik yang valid tetap masuk penilaian.
`completed` menyimpan fakta valid, `partial` menyimpan kegagalan, dan
`idle`/`cancelled` tidak punya penilaian.

Mode Simulation memakai waktu acuan tetap agar dapat diuji berulang.
`sim-stale` menguji laporan lama tanpa deteksi, `sim-stale-positive` memuat
lima deteksi `malicious` pada laporan lama, dan `sim-unknown` tidak menyertakan
angka vendor. Daftar contoh memilih fakta berdasarkan skenario QA.

## Matriks

| Aturan | Ringkasan | Risiko jika tidak ada bukti berprioritas lebih tinggi |
|---|---|---|
| RM-001 | ≥5 malicious | Risiko tinggi |
| RM-002 | ≥2 malicious dengan bukti konsistensi kategori dari mock | Risiko tinggi |
| RM-003 | 1–4 malicious tanpa syarat RM-002 | Mencurigakan |
| RM-004 | ≥3 suspicious | Mencurigakan |
| RM-005 | 1–2 suspicious, nol malicious, termasuk bila ada temuan lokal informasional | Mencurigakan, sertakan kemungkinan salah deteksi |
| RM-006 | Ekstensi menyamarkan executable atau APK | Mencurigakan |
| RM-007 | Mismatch antarformat non-eksekutabel | Informasi tambahan |
| RM-008 | Nol deteksi, ≥30 vendor memberi hasil, usia ≤30 hari, format cocok tanpa temuan lokal | Tidak ada deteksi |
| RM-009 | Nol deteksi, vendor kurang atau data lama/tanpa tanggal valid | Belum diketahui, dengan alasan |
| RM-010 | Hash tidak ditemukan, consent ditolak, atau lookup gagal | Belum diketahui, dengan cakupan |
| RM-011 | Semua vendor tidak mendukung, timeout, confirmed-timeout atau gagal | Belum diketahui |
| RM-012 | Temuan privasi atau format tanpa indikasi ancaman | Informasi tambahan |

Risiko tinggi mengungguli Mencurigakan, yang mengungguli Informasi tambahan
dan Belum diketahui. Bukti dan saran lokal tetap berlaku saat reputasi
bersih, gagal, atau menaikkan tingkat risiko. Mesin menggabungkan saran lokal
dengan saran reputasi dari laporan terkini. Mesin menambahkan `rescan_later`
untuk laporan lama dengan deteksi atau laporan yang tanggalnya tidak bisa
diverifikasi. Mesin menghapus duplikasi dan hanya menggunakan `no_action_needed`
sebagai saran bawaan untuk Tidak ada deteksi bila tidak ada saran lain.

## Cakupan dan DEC-14

- **Hanya lokal (`local_only`)**: lookup belum diminta, ditutup, atau ditolak.
- **Lokal dan reputasi (`local_and_reputation`)**: lookup selesai dengan
  respons valid, termasuk hash tidak ditemukan. Cakupan ini tidak menjamin
  ada cukup vendor yang memberi hasil.
- **Parsial (`partial`)**: lokal berhasil, tetapi lookup gagal, timeout,
  atau mengembalikan respons yang tidak dapat digunakan.

Cakupan vendor menghitung `malicious + suspicious + undetected + harmless`.
Empat kategori lain tidak menambah cakupan. `null` dipakai jika tidak ada
statistik; `0` berarti statistik valid mencatat nol vendor dengan hasil.
Usia memakai `lastAnalysisAt` dengan zona waktu eksplisit dan waktu acuan
yang diberikan ke fungsi. Batas 30 hari inklusif, tanpa pembulatan. Ringkasan
menampilkan tanggal analisis asli dalam UTC. Format tak dikenal, tanpa
ekstensi, atau ekstensi yang tidak dapat dibandingkan tidak membuktikan
kecocokan.

## Keputusan Phase 06

- **Deteksi positif:** ambang usia dan cakupan DEC-14 membatasi Tidak ada
  deteksi. Lima deteksi `malicious` tetap menghasilkan Risiko tinggi ketika
  laporan berusia lebih dari 30 hari (`stale`) atau tanggal tidak valid
  (`unknown`). Ringkasan menyertakan saran untuk memeriksa sumber dan
  memeriksa ulang. Saran `avoid_install` tetap berlaku untuk APK tersamar.
- **RM-005:** satu atau dua deteksi `suspicious` pada JPEG bernama `.png`
  menghasilkan Mencurigakan. Ringkasan menampilkan ketidaksesuaian ekstensi
  sebagai temuan lokal dan menjelaskan kemungkinan salah deteksi pada bukti
  reputasi.
- **RM-002:** Phase 06 hanya menerima `consistentThreatCategory: true` dari
  mock. Kemiripan nama deteksi dan satu label `threatCategory` tidak cukup.
  Definisi bukti dari provider nyata dibahas pada Phase 08.

Live tetap nonaktif (DEC-10). Phase ini tidak menambah endpoint, pengiriman
hash, atau cache. Ambang DEC-14 berlaku untuk pengujian awal dan perlu
ditinjau saat data provider nyata tersedia.
