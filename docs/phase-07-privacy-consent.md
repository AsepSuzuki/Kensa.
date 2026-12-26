# Privacy & Consent (Phase 07)

[#12](https://github.com/AsepSuzuki/Kensa./issues/12) menerapkan FR-006 pada SCR-03
dan memperbarui halaman Privasi (SCR-17). Pemeriksaan lokal di `/` tetap
menggunakan Worker untuk identifikasi format dan SHA-256. Isi dan nama file
serta metadata tetap di perangkat.

## Sumber data dialog

```mermaid
flowchart LR
    A[Worker: hasil lokal aktif] --> B[Controller]
    C[Client: identitas provider sebelum lookup] --> B
    B --> D[awaiting_consent: hasil dan tujuan]
    D --> E[SCR-03: SHA-256 dan nama provider]
    E -->|Lanjutkan setelah validasi| F[ReputationSession]
    E -->|Gunakan hasil lokal atau tutup| G[local_ready: hasil lokal]
    F -->|Berhasil| H[completed]
    F -->|Gagal atau timeout| I[partial]
    I -->|Coba lagi| D
```

`ReputationClient.provider` menyediakan `{ id, name }` sebelum lookup. Nilai
`null`, identitas kosong, client yang tidak tersedia, atau hash yang tidak valid
menghalangi pembukaan jalur online. Build bawaan tidak memasang client. Detail
file menjelaskan keterbatasan ini dan pengguna tetap dapat menggunakan hasil lokal.
`ReputationResult.provider` adalah bagian dari hasil yang baru diketahui setelah
lookup, sehingga controller tidak menggunakannya untuk memilih tujuan.

`REQUEST_REPUTATION` dan `RETRY_REPUTATION` menyimpan salinan identitas tujuan
bersama `analysisId` dan hasil Worker di `awaiting_consent`. Dialog menangkap
state tersebut saat dibuka. Sebelum memberi `APPROVE_CONSENT`, controller
mencocokkan objek state yang ditampilkan, memeriksa format SHA-256, dan
membandingkan ulang ID dan nama provider. Jika tujuan hilang atau berubah,
controller menutup dialog, lalu pengguna dapat meminta pemeriksaan baru.
Satu persetujuan menghasilkan paling banyak satu lookup dengan `requestId`
baru. Client menerima string SHA-256 dan `AbortSignal`; `File` dan data lain
tidak melewati batas client.

Clear Results atau pemilihan file mengganti state. Tombol dari dialog lama
tidak bisa menyetujui dialog baru, bahkan saat kedua file memiliki hash sama.
Timeout, pembatalan, dan identitas respons tetap dikelola oleh Phase 05.
Retry meminta persetujuan baru. Pulihnya koneksi tidak memicu retry otomatis,
dan refresh tidak memulihkan persetujuan.

## Pilihan dan fokus

| Tindakan | Hasil |
|---|---|
| **Lanjutkan pemeriksaan online** | Tepat satu lookup setelah pemeriksaan data dan tujuan. Pada Phase 07, lookup hanya tersedia di fixture pengujian. |
| **Gunakan hasil lokal saja** | `DECLINE_CONSENT`; laporan tetap `local_only` dengan bukti dan saran lokal. |
| **Batalkan**, Escape, atau klik di luar dialog | `DISMISS_CONSENT`; dialog tutup dan hasil lokal tetap tersedia. |
| **Hapus hasil** pada laporan | Referensi pemeriksaan dibersihkan dan Scanner dibuka (FR-009). |

SCR-03 memakai `<dialog>` modal, dengan judul dan deskripsi untuk pembaca layar.
Fokus awal berada pada **Gunakan hasil lokal saja** supaya Enter tidak
menyetujui pengiriman. Saat dialog menutup, fokus kembali ke tombol pemicu bila
tombolnya masih ada. Jika alur berpindah layar dan tombolnya sudah hilang,
fokus pindah ke `#konten`.

## Batas penyimpanan dan mode

Persetujuan dan hasil hanya ada di memori halaman. Controller tidak meletakkan
nama, isi, hash, atau persetujuan di URL, log, penyimpanan browser, atau cache.
Pesan kegagalan reputasi memakai teks lokal berdasarkan kode agar pesan mentah
dari client tidak muncul ke pengguna. SCR-17 menjelaskan keterkaitan hash yang
dikenal penyedia, cara mempertahankan hasil lokal, dan penghapusan hasil.

- **Local:** pemeriksaan aktual tanpa pengiriman data dan tanpa dialog online
  saat tidak ada client/provider.
- **Pratinjau SCR-03:** dialog berlabel pratinjau memakai hash contoh. Tombol
  menutup contoh dialog tanpa menjalankan lookup.
- **Simulation:** skenario QA memakai fakta sintetis berlabel `SIMULATION`
  tanpa dialog online atau lookup jaringan.
- **Fixture consent:** aplikasi yang sama dengan Worker nyata dan client mock,
  disajikan dari server tes terpisah. Build produksi tidak memuat rute fixture.
- **Live:** nonaktif. Penemuan provider, transport, API key server, serta
  HTTPS untuk lingkungan selain localhost mengikuti Phase 08 dan DEC-10.
