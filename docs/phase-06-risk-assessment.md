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
ditemukan. Tanggal yang tidak sah meniadakan bukti kebaruan. Kode dan data API
akhir tetap mengikuti Phase 08. `completed` menyimpan fakta valid, `partial`
menyimpan kegagalan, dan `idle`/`cancelled` tidak punya penilaian.

Mode Simulation memakai waktu acuan tetap agar dapat diuji berulang.
`sim-stale` menguji tanggal lama; `sim-unknown` tidak menyertakan angka
vendor. Daftar contoh memilih berdasarkan skenario, sesuai fungsi QA. Ia
tidak mencari hash yang dipilih pengguna.

## Matriks

| Aturan | Ringkasan | Risiko jika tidak ada bukti berprioritas lebih tinggi |
|---|---|---|
| RM-001 | ≥5 malicious | Risiko tinggi |
| RM-002 | ≥2 malicious dan kategori ancaman konsisten | Risiko tinggi |
| RM-003 | 1–4 malicious tanpa syarat RM-002 | Mencurigakan |
| RM-004 | ≥3 suspicious | Mencurigakan |
| RM-005 | 1–2 suspicious, nol malicious, tanpa temuan lokal lain | Mencurigakan, sertakan kemungkinan salah deteksi |
| RM-006 | Ekstensi menyamarkan executable atau APK | Mencurigakan |
| RM-007 | Mismatch antarformat non-eksekutabel | Informasi tambahan |
| RM-008 | Nol deteksi, ≥30 vendor memberi hasil, usia ≤30 hari, format cocok tanpa temuan lokal | Tidak ada deteksi |
| RM-009 | Nol deteksi, vendor kurang atau data terlalu lama | Belum diketahui, dengan alasan |
| RM-010 | Hash tidak ditemukan, consent ditolak, atau lookup gagal | Belum diketahui, dengan cakupan |
| RM-011 | Semua vendor tidak mendukung, timeout, confirmed-timeout atau gagal | Belum diketahui |
| RM-012 | Temuan privasi atau format tanpa indikasi ancaman | Informasi tambahan |

Risiko tinggi mengungguli Mencurigakan. Temuan lokal Mencurigakan tetap
berlaku jika reputasi bersih atau gagal. Bukti dan saran lokal tetap terlihat
ketika risiko naik. Saran reputasi dari laporan terkini digabung dan
dideduplikasi; `no_action_needed` hanya dipakai sebagai saran bawaan ketika
hasilnya Tidak ada deteksi dan tidak ada saran lain. Saran tidak menjalankan
tindakan pada file.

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
yang diberikan ke fungsi. Batas 30 hari inklusif, tanpa pembulatan. Tanggal
lama tetap ditampilkan dalam UTC. Format tak dikenal, tanpa ekstensi, atau
ekstensi yang tidak dapat dibandingkan tidak membuktikan kecocokan.

## Keputusan yang masih terbuka

- **RM-002:** mock mengirim bukti konsistensi eksplisit sebagai
  `consistentThreatCategory`. Mesin tidak menafsirkan kemiripan nama
  deteksi. Definisi bukti dari provider nyata menunggu keputusan produk dan
  data Phase 08.
- **Deteksi pada data lama tanpa bukti pendukung:** draf ini menampilkan
  jumlah deteksi dan tanggal. Data tersebut tidak menaikkan tingkat risiko;
  tanpa bukti lokal hasilnya Belum diketahui. Menunggu konfirmasi pemilik
  produk untuk kasus deteksi positif, termasuk jika bukti lain tersedia.
- **1–2 vendor `suspicious` + temuan lokal informasional:** draf mengikuti
  syarat literal RM-005. Ringkasan mempertahankan Informasi tambahan dan
  menampilkan kemungkinan salah deteksi sebagai bukti reputasi. Hasil
  gabungan ini masih menunggu konfirmasi.

Live tetap nonaktif (DEC-10). Phase ini tidak menambah endpoint, pengiriman
hash, atau cache. Ambang DEC-14 berlaku untuk pengujian awal dan perlu
ditinjau saat data provider nyata tersedia.
