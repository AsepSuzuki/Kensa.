# Evaluasi Provider Reputasi (DEC-10 dan DEC-11)

[Issue #16](https://github.com/AsepSuzuki/Kensa./issues/16) · Tanggal akses sumber:
**27 Desember 2026** · Status keputusan: **PENDING / BLOCKED**

Dokumen ini adalah evaluasi teknis dan sumber resmi, bukan persetujuan lisensi,
bukan nasihat hukum, dan bukan pemilihan provider. Product Owner belum memilih
provider. Tidak ada adapter provider nyata yang diimplementasikan dan Live tetap
nonaktif secara default. Ringkasan keputusan ada di
[phase-08-provider-decision.md](phase-08-provider-decision.md).

Prinsip Kensa yang dipakai untuk menilai:

- Hanya SHA-256 yang boleh dikirim setelah persetujuan pengguna; isi file,
  nama file, ukuran, dan metadata lain tidak boleh dikirim.
- Kensa tidak mengunggah file pengguna untuk memenuhi syarat kontribusi provider.
- Hasil multivendor ditampilkan kepada pengguna dan harus dapat dipakai untuk
  matriks risiko Phase 06.
- Cache reputasi nonaktif secara default (DEC-12), sehingga perhitungan kuota
  tidak boleh mengandalkan cache.
- Provider hanya dapat didaftarkan setelah DEC-10, DEC-11, dan persetujuan
  tertulis Product Owner terpenuhi.

## Perbandingan kandidat

Nilai `Belum terverifikasi` berarti tidak ada sumber resmi yang berhasil
diakses atau sumber tidak menyebutkan nilainya pada tanggal pemeriksaan.

| Kriteria | VirusTotal Public API | VirusTotal Premium API | MalwareBazaar (abuse.ch) | MetaDefender Cloud (OPSWAT) | Hybrid Analysis / alternatif | Local + Simulation |
|---|---|---|---|---|---|---|
| Lookup SHA-256 | Ya, laporan file berdasarkan hash | Ya, laporan file berdasarkan hash | Ya, `query=get_info` dengan header `Auth-Key` | Ya, lookup reputasi hash menurut halaman lisensi/dokumentasi produk; detail endpoint v5 belum terverifikasi | Belum terverifikasi | Tidak memanggil provider; Simulation memakai tabel hash lokal di browser |
| Memerlukan upload | Tidak untuk lookup hash, tetapi ketentuan melarang alur bisnis tanpa kontribusi file baru | Tidak untuk lookup hash; sampel/fitur lain diatur kontrak | Tidak untuk query hash; hanya malware terkonfirmasi dan bukan pemindai multivendor | Tidak untuk lookup hash; unggah diperlukan untuk pemindaian file penuh | Belum terverifikasi | Tidak ada upload |
| Penggunaan internal | Terbatas; bukan untuk produk/layanan komersial dan bukan alur bisnis tanpa kontribusi file baru | Diizinkan hanya untuk melindungi bisnis internal Customer sesuai §3.1 perjanjian Enterprise | Gratis untuk penggunaan non-komersial/non-profit dengan fair use; penggunaan oleh perusahaan dapat memerlukan langganan berbayar | API publik gratis hanya untuk demo dan memerlukan lisensi komersial di produksi; Free Tools hanya pribadi non-komersial | Belum terverifikasi | Ya, tanpa provider dan tanpa biaya |
| Penggunaan publik | Tidak diizinkan untuk produk/layanan komersial; hak menampilkan hasil perlu izin | §3.2(a) melarang menampilkan/mendistribusikan hasil ke pihak ketiga kecuali diatur lain dalam kontrak | Tidak jelas untuk situs publik gratis; penggunaan komersial memerlukan ketentuan Spamhaus | Memerlukan lisensi komersial; hak tampil publik belum terverifikasi | Belum terverifikasi | Ya untuk Local dan Simulation QA; Simulation nonaktif di produksi |
| Penggunaan komersial | Dilarang | Hanya sesuai Order/lisensi; ada larangan produk kompetitif dan distribusi hasil | Dapat memerlukan langganan berbayar melalui Spamhaus; kontribusi 6 bulan + pembayaran untuk kualifikasi gratis | Memerlukan kontrak/lisensi komersial; harga dan cakupan kontrak belum terverifikasi | Belum terverifikasi | Local gratis; tidak ada layanan komersial Live |
| Hak menampilkan hasil | Dibatasi; ketentuan melarang menyalin/menampilkan tanpa izin | Dilarang ke pihak ketiga menurut §3.2(a) kecuali disetujui dalam kontrak | Dibatasi; larangan menyalin/membuat karya turunan tanpa persetujuan abuse.ch/Spamhaus | Belum terverifikasi | Belum terverifikasi | Kensa menampilkan hasil buatan sendiri; data fixture hanya QA |
| Kuota per menit | 4 request/menit | Tidak ada batas tetap dalam dokumentasi; mengikuti licensed service step | Belum terverifikasi untuk query hash API | 10 request/menit untuk pengguna gratis menurut pengumuman resmi 2018; batas pengguna berbayar saat ini belum terverifikasi | Belum terverifikasi | Tidak ada kuota jaringan |
| Kuota per hari | 500 request/hari | Tidak ada batas harian tetap dalam dokumentasi; mengikuti licensed service step | Tidak terdokumentasi untuk query hash; batas unduh file 2.000/IP/hari | Community gratis: 1.000 Reputation/hari, 150 scan/hari, 75 sandbox/hari; Unregistered: 500 Reputation/hari, 30 scan/hari, 15 sandbox/hari; paket berbayar berbasis kontrak | Belum terverifikasi | Tidak ada kuota |
| Kebijakan privasi | Privacy Notice Google Cloud SecOps (berlaku 28 Sep 2026); retensi umum hingga 180 hari, dapat lebih lama untuk keamanan/penipuan/legal; retensi khusus hash pengguna tidak dirinci | Sama dengan kebijakan privasi induk; ketentuan khusus sampel/hash dalam perjanjian Enterprise belum diverifikasi | Privacy Policy abuse.ch/Spamhaus; retensi selama diperlukan untuk tujuan dan kewajiban hukum | Privacy Policy OPSWAT; retensi selama diperlukan untuk tujuan bisnis sah dan kewajiban hukum; periode tetap hash tidak terverifikasi | Belum terverifikasi | Data dan hash tetap di perangkat pengguna |
| Biaya | Gratis dengan batasan ketat | Berdasarkan Order/kontrak; nominal harga belum terverifikasi | Gratis dengan fair use; langganan komersial berbayar melalui Spamhaus dengan harga belum terverifikasi | Community gratis dengan syarat; Standard/Professional/Enterprise berbasis kontrak; nominal harga belum terverifikasi | Belum terverifikasi | Gratis |
| Kesesuaian dengan Kensa | Tidak sesuai untuk publik/komersial; bertentangan dengan larangan alur tanpa kontribusi file | Belum sesuai sampai ada kontrak yang mengizinkan tampilan hasil dan model distribusi Kensa | Tidak memadai: bukan statistik multivendor; ketentuan komersial dan hak tampil belum jelas | Tidak sesuai untuk gratis/publik; hanya mungkin setelah kontrak komersial, hak tampil belum jelas | Belum terverifikasi | Sesuai untuk cakupan MVP saat ini |
| Sumber resmi | https://docs.virustotal.com/reference/public-vs-premium-api | https://docs.virustotal.com/reference/public-vs-premium-api · https://assets.virustotal.com/vt-premium-service-terms-llc.pdf | https://bazaar.abuse.ch/api/ · https://bazaar.abuse.ch/faq/ · https://abuse.ch/terms-of-use/ | https://metadefender.com/licensing · https://www.opswat.com/legal/privacy-policy · https://www.opswat.com/legal/free-tools-terms-of-use | Halaman publik Hybrid Analysis; ketentuan API dan komersial belum diperoleh | Kode dan [dokumentasi Simulation](phase-08-simulation.md) |

Catatan: kuota dan ketentuan dapat berubah. Semua angka harus diverifikasi ulang
sebelum aktivasi dan dicantumkan dalam persetujuan tertulis Product Owner.

## Temuan per kandidat

### 1. VirusTotal Public API

Sumber: [Public vs Premium API](https://docs.virustotal.com/reference/public-vs-premium-api)
(diakses 27 Desember 2026; halaman menyebut pembaruan 23 Desember 2025) dan
[Historic Terms of Service](https://docs.virustotal.com/docs/terms-of-service).

- Batas Public API: **500 request/hari** dan **4 request/menit**.
- Public API **tidak boleh dipakai dalam produk atau layanan komersial**.
- Public API **tidak boleh dipakai dalam alur bisnis yang tidak menyumbang file
  baru**.
- Pendaftaran banyak akun untuk melewati batas dilarang.
- Ketentuan penggunaan juga membatasi penyalinan, tampilan publik, distribusi
  ulang, dan penggunaan untuk menguji produk antivirus/URL scanner tanpa izin.
- Konsekuensi untuk Kensa: Kensa hanya mengirim SHA-256 dan tidak boleh
  mengunggah file. Persyaratan kontribusi file baru bertentangan dengan prinsip
  Kensa, dan penggunaan untuk situs publik/komersial dilarang. **Tidak sesuai**
  untuk skenario publik, komersial, maupun alur bisnis Kensa saat ini.

### 2. VirusTotal Premium API

Sumber: [Public vs Premium API](https://docs.virustotal.com/reference/public-vs-premium-api),
[VirusTotal Enterprise Agreement](https://assets.virustotal.com/vt-premium-service-terms-llc.pdf),
dan [Privacy Notice](https://cloud.google.com/terms/secops/privacy-notice).

- Dokumentasi menyatakan Premium API tidak memiliki batas laju atau kuota harian
  tetap; batas mengikuti paket layanan yang dilisensikan dan tunduk pada SLA.
- Perjanjian Enterprise (dokumen Confidential):
  - §3.1 memberikan lisensi terbatas untuk melindungi bisnis internal Customer.
  - §3.2(a) melarang sublisensi, distribusi, penampilan publik, atau membuat
    sampel/datafeed/metadata/hasil dapat diakses pihak ketiga, termasuk melalui
    API.
  - §3.2(c) melarang penggunaan untuk mengembangkan produk/jasa yang bersaing.
  - §4.1 menetapkan harga dan pembayaran berada dalam setiap Order.
- Harga publik Premium: **Belum terverifikasi**; harus melalui kontak penjualan
  atau kontrak.
- Privasi mengikuti Google Cloud SecOps Privacy Notice (Effective Date 28
  September 2026): retensi umumnya hingga 180 hari, lebih lama untuk keamanan,
  penipuan, dan kewajiban hukum; retensi khusus hash yang dikirim ke
  VirusTotal tidak dirinci.
- Konsekuensi: secara teknis cocok untuk lookup hash tanpa unggah, tetapi
  penampilan hasil kepada pengguna Kensa dan model distribusi publik perlu
  diatur eksplisit dalam kontrak. **Belum sesuai** sampai ada lisensi tertulis
  yang mengizinkan penggunaan tersebut.

### 3. MalwareBazaar (abuse.ch)

Sumber: [API documentation](https://bazaar.abuse.ch/api/),
[FAQ](https://bazaar.abuse.ch/faq/), [Terms of Use](https://abuse.ch/terms-of-use/),
dan [Privacy Policy](https://abuse.ch/privacy-policy/).

- Query hash memakai `POST` form dengan header `Auth-Key` dan parameter
  `query=get_info&hash=<sha256>`; respons antara lain `query_status: ok` atau
  `hash_not_found`.
- Hanya menerima malware terkonfirmasi; adware/PUA dan file biasa tidak
  dimasukkan. API ini **bukan pemindai antivirus multivendor** dan tidak
  menyediakan statistik deteksi per vendor seperti yang dibutuhkan matriks
  risiko Kensa.
- API gratis untuk penggunaan non-komersial/non-profit dengan fair use.
  Penggunaan oleh perusahaan atau untuk tujuan komersial dapat memerlukan
  langganan berbayar melalui Spamhaus; kualifikasi kontributor komersial
  mensyaratkan kontribusi konsisten 6 bulan dan pembayaran melalui Spamhaus.
  Harga langganan: **Belum terverifikasi**.
- Batas query API per menit/hari tidak terdokumentasi (**Belum terverifikasi**).
  Yang terdokumentasi adalah batas unduh file 2.000 sampel per IP per hari.
- Acceptable Use §7.3 melarang menyalin, mengadaptasi, atau membuat karya
  turunan dari platform tanpa persetujuan abuse.ch/Spamhaus. Hak menampilkan
  hasil untuk publik belum jelas.
- Konsekuensi: **tidak sesuai** sebagai satu-satunya sumber statistik reputasi
  multivendor Kensa. Mungkin hanya berguna sebagai data tambahan setelah
  evaluasi terpisah.

### 4. MetaDefender Cloud (OPSWAT)

Sumber: [Plans & licensing](https://metadefender.com/licensing),
[Public API licensing announcement](https://www.opswat.com/blog/announcement-changes-metadefender-cloud-api-licensing),
[Free Tools Terms](https://www.opswat.com/legal/free-tools-terms-of-use), dan
[Privacy Policy](https://www.opswat.com/legal/privacy-policy). Halaman
dokumentasi integrasi OPSWAT tertentu terlindungi AWS WAF saat diakses;
rincian yang tidak terbaca ditandai belum terverifikasi.

- Halaman lisensi menampilkan paket **Unregistered** (30 scan/hari,
  500 Reputation/hari, 15 sandbox/hari) dan **Community** gratis dengan API key
  (150 scan/hari, 1.000 Reputation/hari, 75 sandbox/hari). Paket Standard,
  Professional, dan Enterprise berbasis kontrak; nominal harga **Belum
  terverifikasi**.
- Pengumuman resmi OPSWAT menyatakan Public API gratis hanya untuk tujuan demo
  dan penggunaannya di produksi memerlukan lisensi komersial MetaDefender
  Core/Cloud. Free Tools Terms membatasi penggunaan pada pribadi non-komersial.
- Pengumuman 2018 menyebut batas **10 request/menit untuk pengguna gratis** dan
  100 request/menit untuk pengguna berbayar; batas per menit untuk paket
  berbayar saat ini dan ambang throttling resmi **Belum terverifikasi** karena
  halaman dokumentasi tidak dapat diakses.
- Lookup reputasi berbasis hash tersedia, tetapi hak menampilkan hasil dan
  penggunaan oleh produk publik belum diverifikasi.
- Privasi OPSWAT: data dipertahankan selama diperlukan untuk tujuan bisnis sah
  dan kewajiban hukum; periode retensi tetap untuk hash lookup **Belum
  terverifikasi**.
- Konsekuensi: **tidak sesuai** untuk penggunaan gratis/publik. Hanya mungkin
  setelah kontrak komersial dan kejelasan hak menampilkan hasil.

### 5. Hybrid Analysis dan alternatif lain

- Hybrid Analysis adalah kandidat alternatif yang perlu diteliti, tetapi
  ketentuan API, komersial, kuota, privasi, dan harga resminya belum
  terverifikasi pada tanggal evaluasi. Tidak ada data yang boleh diisi dengan
  asumsi.
- Kandidat alternatif lain belum dievaluasi; status: **Belum terverifikasi**.

### 6. Local + Simulation

- Local adalah mode bawaan dan tidak membutuhkan provider, API key, atau
  koneksi jaringan. SHA-256 dihitung di perangkat.
- Simulation hanya tersedia untuk QA/pengembangan (`/pratinjau`), memakai tabel
  hash sintetis, berlabel `SIMULATION`, dan nonaktif pada build produksi.
- Tidak ada biaya, kuota, atau transfer data ke pihak ketiga.
- Keterbatasan: tidak memberi reputasi terkini atau multivendor. Live tetap
  diperlukan bila produk menginginkan reputasi eksternal, tetapi penundaan Live
  tidak menghambat validasi MVP.

## Evaluasi biaya dan model distribusi (DEC-11)

### Rumus dan asumsi

```text
Lookup per hari =
Jumlah pengguna aktif harian
× Rata-rata pemeriksaan per pengguna
× Persentase pengguna yang menyetujui lookup
× Rata-rata percobaan per lookup
```

Tidak ada cache server (DEC-12). Persentase persetujuan mengikuti mekanisme
consent Phase 07. Angka pengguna di bawah adalah **ilustrasi perencanaan**, bukan
target produk yang disetujui.

| Skenario | Pengguna aktif/hari | Pemeriksaan/pengguna | Persetujuan | Rata-rata percobaan/lookup | Lookup/hari | Perkiraan 30 hari |
|---|---:|---:|---:|---:|---:|---:|
| Pengujian pribadi localhost | 1 | 3 | 50% | 1,0 | 1,5 (dibulatkan konservatif 2) | 45–60 |
| Pengujian internal tim | 10 | 3 | 80% | 1,2 | 28,8 (dibulatkan 29) | 864 |
| Website publik gratis | 100 | 3 | 50% | 1,1 | 165 | 4.950 |
| Website publik berbayar | 300 | 4 | 70% | 1,1 | 924 | 27.720 |
| Penggunaan komersial/B2B | 1.000 | 3 | 80% | 1,2 | 2.880 | 86.400 |

Rentang 30 hari memakai 30 hari, bukan rata-rata bulan kalender. Pembulatan
konservatif berlaku bila hasil bukan bilangan bulat.

### Perbandingan dengan kuota

| Provider / batas | Pratinjau lokal | Tim internal | Publik gratis | Publik berbayar | Komersial | Dampak |
|---|---:|---:|---:|---:|---:|---|
| VirusTotal Public: 500/hari, 4/menit | Lolos secara angka | Lolos secara angka, tetapi 4/menit mudah terlampaui saat uji bersamaan | Di bawah 500/hari, tetapi 4/menit dapat terlampaui pada lonjakan | Melebihi 500/hari | Melebihi 500/hari | Ketentuan melarang penggunaan publik/komersial dan alur tanpa kontribusi file; kuota bukan hambatan utama |
| VirusTotal Premium: mengikuti kontrak | Tergantung kontrak | Tergantung kontrak | Tergantung kontrak | Tergantung kontrak | Tergantung kontrak | Dapat diskalakan bila kontrak mengizinkan; harga dan hak tampil belum terverifikasi |
| MalwareBazaar: query tidak terdokumentasi | Belum terverifikasi | Belum terverifikasi | Belum terverifikasi | Belum terverifikasi | Belum terverifikasi | Bukan sumber statistik multivendor; tidak dapat memenuhi kebutuhan risiko |
| MetaDefender Community: 1.000 Reputation/hari | Lolos | Lolos | Lolos secara angka, tetapi tidak untuk produksi gratis menurut ketentuan | Mendekati batas 1.000/hari | Melebihi 1.000/hari | Paket gratis dibatasi untuk demo; produksi memerlukan lisensi komersial |
| Kensa: 10/IP/menit dan 60 global/menit | Lolos | Lolos | Lolos | Lolos | Lolos secara teoretis hingga 86.400/hari, tetapi memerlukan penyesuaian kuota provider | Batas ini adalah perlindungan server satu instance, bukan kuota provider |
| Local + Simulation | Lolos | Lolos | Lolos untuk Local; Simulation nonaktif di produksi | Sama | Sama | Tidak memberi reputasi eksternal |

Batas Kensa 60 request global/menit berarti maksimum teoretis 86.400 request/hari
jika terus-menerus jenuh. Lonjakan 60 request/menit juga jauh melampaui
VirusTotal Public 4/menit dan dapat menghabiskan kuota MetaDefender Community
1.000/hari dalam waktu kurang dari 20 menit. Karena itu, aktivasi provider nyata
memerlukan penyelarasan batas Kensa dengan kuota lisensi, bukan hanya
pemeriksaan total harian.

### Dampak kuota habis dan retry

- **429 dari provider:** `ProviderFailure` memetakan ke HTTP 429 Kensa dengan
  `Retry-After` hanya bila nilai detik positif dan aman tersedia; jika provider
  tidak mengirim `Retry-After` yang valid, field tersebut dihilangkan.
- **Circuit breaker:** tiga kegagalan berturut-turut (termasuk 429) membuka
  sirkuit selama 30 detik; setelah itu satu permintaan pemulihan diizinkan.
  Status provider menjadi `available: false` dengan `reason: "unavailable"`.
- **Hamparan lokal:** kegagalan atau kuota habis tidak menghapus hasil lokal,
  tidak beralih ke Simulation, dan tidak melakukan retry otomatis. Pengguna
  harus memberi persetujuan baru untuk mencoba lagi.
- **Restart server:** penghitung rate limit dan sirkuit berada di memori dan
  hilang saat proses dimulai ulang. Itu dapat membuat server menembak provider
  lagi segera setelah restart.
- **Multi-instance:** setiap instance memiliki penghitung sendiri sehingga
  kuota provider dapat terpakai berkali-kali. Deployment multi-instance tidak
  didukung sampai ada keputusan arsitektur penyimpanan bersama.
- **Biaya tak terduga:** karena tidak ada cache (DEC-12), setiap lookup yang
  disetujui memakai kuota berbayar. Skenario komersial 2.880 lookup/hari
  memerlukan kontrak yang sesuai; tanpa itu, Live harus tetap nonaktif.

### Alternatif bila biaya tidak sesuai

1. Pertahankan **Local + Simulation** untuk MVP dan Phase 09 tanpa Live.
2. Negosiasikan lisensi yang secara eksplisit mengizinkan lookup hash tanpa
   unggah, penampilan hasil kepada pengguna, dan model distribusi Kensa.
3. Turunkan cakupan (misalnya internal saja) bila Product Owner menyetujui;
   keputusan tersebut tetap harus tertulis.
4. Ubah kebijakan cache hanya melalui keputusan produk baru; DEC-12 saat ini
   melarang asumsi cache.

## Rekomendasi status

Tidak ada provider yang memenuhi syarat untuk didaftarkan pada registry
produksi saat ini. Product Owner perlu memutuskan DEC-10 dan DEC-11 secara
tertulis. Sampai itu terjadi:

- `APPROVED_PROVIDERS` tetap kosong.
- Live tetap nonaktif meskipun environment berisi provider dan API key.
- Adapter nyata dan aktivasi Live tetap **BLOCKED** pada issue lanjutan.
- Local tetap menjadi mode bawaan dan Simulation tetap tersedia hanya untuk QA.
