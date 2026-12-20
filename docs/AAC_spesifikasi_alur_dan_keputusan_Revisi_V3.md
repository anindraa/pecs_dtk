# Aplikasi AAC Bahasa Indonesia: Alur, Keputusan, dan Flowchart

Dokumen ini merangkum diskusi tentang konsultasi dokter (rekaman `Konsul.m4a` dan laporan PDF `konsul_dr__rahma.pdf`) menjadi alur aplikasi yang siap dikunci. Tahap ini belum membahas kode. Daftar kata dan foto per folder ada di berkas terpisah `AAC_daftar_kata_dan_foto_Revisi_V3.md`. Bank soal game dibahas setelah ini.

**Cara membaca status**
- **Terkunci**: disetujui dalam diskusi.
- **Asumsi**: usulan yang belum pernah ditanyakan ke dokter, perlu validasi terapis.
- **Terbuka**: butuh keputusan atau pengecekan.

---

## Riwayat revisi V3 — 19 Desember 2026

Tambahan atas permintaan pengguna: alur cetak melalui **Adjust Template**, menyediakan buku komunikasi AAC fisik yang dapat digunakan ketika web/perangkat tidak tersedia, dan memperbarui status inventaris berdasarkan Foto.zip. Rancangan cetak dibuat orisinal dengan inspirasi prinsip AAC book, bukan menyalin aplikasi pada gambar contoh. Tidak mengubah keputusan V2, skor, level, atau bank soal dasar; foto dalam ZIP baru berstatus kandidat. V3 adalah revisi dokumen, bukan implementasi APK.

## Riwayat revisi V2 — 19 Desember 2026

Revisi ini mengintegrasikan tujuh usulan yang disetujui pengguna: panduan/SOP, observasi komunikasi harian, aksesibilitas, penyempurnaan bank soal, laporan terapis, peninjauan kata inti, dan penundaan variasi foto generalisasi ke versi berikutnya. **V2 adalah revisi dokumen untuk rancangan aplikasi versi 1**, bukan klaim bahwa fitur telah dibuat atau diuji. Persetujuan tim bukan validasi klinis. Keputusan dokter dan bagian lain dipertahankan.

## 1. Posisi aplikasi

Alat bantu komunikasi dan pencatatan latihan untuk anak dengan hambatan komunikasi verbal yang membutuhkan AAC, terutama pengguna AAC tahap awal. Tidak diperuntukkan bagi semua ABK semata-mata karena diagnosis. Pengguna potensial mencakup anak autistik, anak dengan hambatan bicara/bahasa, Down syndrome, atau disabilitas lain bila kebutuhan komunikasinya sesuai; akses visual, pendengaran, dan motorik perlu disesuaikan. Tidak ada pembatasan usia atau prasyarat lulus latihan untuk mengakses papan komunikasi. Aplikasi:
- tidak mendiagnosis,
- tidak menilai ucapan secara otomatis,
- tidak menyatakan anak "lulus" tanpa konfirmasi terapis,
- tidak menggantikan rekam medis fasilitas kesehatan.

AAC berbasis foto bukan PECS formal (protokol enam fase Frost dan Bondy).

---

## 2. Permintaan dokter

**Wajib**
1. Papan komunikasi dengan **foto nyata** (bukan ilustrasi, emoji, atau simbol abstrak), suara, dan penyusun kalimat.
2. Kata benda lebih dulu, diprioritaskan dari rutinitas harian: makan 3 kali, mandi 2 kali, tidur 2 kali. Nama harus spesifik.
3. Satu aplikasi untuk semua usia, tidak dipisah per umur.
4. Mode edit dan cetak kartu.
5. Modul terapis: 5 sampai 10 kata target, skor 0/1/2, tanggal otomatis, persentase, kata 100% diganti, evaluasi bulanan.
6. Foto bebas masalah hak cipta.

**Opsional atau tentatif**
- Game bertahap (labeling, fungsi, kategori), disebut dokter dengan "mungkin nanti".
- Foto anak sendiri untuk konsep perasaan.
- Menu Catatan untuk kalimat yang sering dipakai.
- Kelanjutan proyek menjadi karya akhir (dokter: "mungkin bisa dilanjutkan").

**Perbedaan antara PDF dan rekaman, dan yang dipegang**

| Topik | PDF | Rekaman | Dipegang |
|---|---|---|---|
| Level | Arsitektur Level 1 dan 2 | Hanya opsi ("kayak Duolingo") | Level dipakai, disepakati dalam diskusi |
| Games | Tidak disebut | Disarankan dokter | Masuk versi 1 |
| Siklus terapi | Target per minggu, evaluasi bulanan | Ajarkan, ulang, benda kedua, ulang, recall | Versi rekaman |
| Antarmuka ganda | "Disepakati" | Tidak dibahas | Keputusan tim |
| Siapa menilai | Terapis atau orang tua | Terapis | Terapis |
| Foto untuk semua kata | Semua foto nyata | Kata sulit "harus disesuaikan" | Lihat bagian 7 |

---

## 3. Keputusan

### Terkunci
- Satu aplikasi untuk umum, tidak dipisah per usia.
- Semua kartu memakai **foto nyata**. Kartu tanpa foto tidak tampil di mode anak, dan emoji tidak dipakai sebagai cadangan.
- Anak di bawah 2 tahun: **kartu fisik lebih baik**, dari foto lingkungan anak sendiri (foto ibunya sendiri, benda di rumah). Versi digital boleh asalkan fotonya nyata.
- **Foto personal hanya di perangkat wali.** Database harus diamankan (lihat bagian 9).
- **Game masuk versi 1.** "Yang bicara" berarti suara instruksi yang menggantikan ucapan terapis, dan anak menjawab dengan memilih foto.
- Skor 0/1/2 dicatat **tiap pertemuan**. **Persentase dan lulus dihitung dari recall saja.**
- Papan komunikasi tetap dikelompokkan dalam **folder topik**, satu kartu masuk satu folder. Isi folder ada di bagian 6 dan berstatus asumsi.
- Aplikasi dipakai **offline dan online**. Input (skor, kartu, catatan) disimpan di perangkat lebih dulu, lalu otomatis dicadangkan ke server saat tersambung. Dengan begitu terapis tidak terikat satu perangkat: data mengikuti akun, bukan perangkat. Foto personal tidak ikut dicadangkan.
- **Catatan tidak pernah ditimpa.** Bila dua perangkat mengisi skor anak yang sama saat offline, keduanya disimpan sebagai dua catatan bertanggal, lengkap dengan siapa pencatatnya dan dari perangkat mana. Terapis memilih catatan yang dipakai, dan pilihan itu juga tercatat. Tujuannya agar alur data bisa ditelusuri dan dipertanggungjawabkan.
- Tempat ibadah dirinci per tempat (masjid, musala, gereja, dan seterusnya), tidak ada kartu "tempat ibadah".

### Tambahan disetujui tim (rancangan aplikasi versi 1)

- Pusat Panduan dan SOP untuk anak, wali, dan terapis; tutorial awal dapat dilewati dan dibuka kembali. Panduan foto lama tetap ada.
- Observasi komunikasi fungsional harian oleh wali, terpisah dari skor terapi dan hasil game; terapis berizin hanya melihat catatan sebagai konteks.
- Pengaturan ukuran kartu, jumlah pilihan game, volume dan kecepatan suara. Pengaturan tidak otomatis berubah berdasarkan skor.
- Bank soal menggunakan validasi semantik dan daftar pengecoh yang ditinjau; tetap tiga tahap. Kategori gabungan ciri/kemampuan tetap bagian Tahap 3.
- Laporan bulanan memiliki bagian observasi wali yang terpisah. Tidak mengubah rumus persentase recall atau keputusan lulus.
- Tinjau kosakata inti berdasarkan kebutuhan komunikasi sehari-hari; kata kandidat belum menjadi kartu aktif sampai foto, makna, dan kelayakan ditinjau.
- Variasi beberapa foto untuk satu kata (generalisasi sistematis di game) masuk versi berikutnya, bukan syarat rilis versi 1.

### Tambahan V3 (rancangan fitur cetak aplikasi versi 1)

- Cetak dibuka melalui Adjust Template terlebih dahulu, kemudian preview, ekspor PDF lokal atau cetak. Mode kartu lepas lama tetap tersedia; ditambah papan inti dan AAC Book multifolder.
- Buku AAC berfungsi sebagai alat komunikasi low-tech mandiri, bukan hanya lembar soal. Susunan inti dan navigasi dicetak secara konsisten; pesan dapat ditunjuk dan dikonfirmasi pendamping tanpa web, suara, atau internet.
- Aset Foto.zip: 132 JPEG dapat dibaca; 72 kandidat untuk baseline 93 foto, 21 belum tersedia, dan 60 file luar baseline; dua pencocokan perlu verifikasi makna. Semua masih memerlukan verifikasi visual, asli kamera, lisensi dan izin model. Tidak mengurangi target 93 atau menambah 132 template-target soal otomatis.
- Foto belum lolos tidak diaktifkan untuk cetak produksi, papan digital, atau game. Buku parsial boleh dipratinjau dengan penanda status; ekspor komunikasi siap pakai hanya berisi kartu lolos. Wali dapat menambahkan foto miliknya sesuai aturan personal lokal; jangan memakai gambar AI/emoji sebagai cadangan.

### Asumsi (perlu validasi terapis)
- Terapis memegang level, kata target, skor, dan keputusan lulus.
- Aturan lulus bisa diatur terapis. Bawaan mengikuti dokter: skor 2 (100%) pada recall. Terapis dapat menetapkan 2 atau 3 recall berturut-turut (bagian 6).
- Level bawaan: Level 1 sampai 3. Level berikutnya berupa **set kustom** buatan terapis.
- Daftar folder topik, pembagian Level 1 dan 2, serta folder Kegiatan dan Kata inti di luar level (bagian 6). Dokter hanya menyebut "kata benda dulu, lalu kata sifat".
- Orang tua tanpa terapis memakai Mode Komunikasi dan latihan rumah ringan tanpa persentase "lulus".
- Pengenalan suara (Latihan Ucap) **dikeluarkan dari versi 1**.
- Aplikasi bukan rekam medis. Ekspor ringkasan ke fasilitas kesehatan bersifat opsional.

### Terbuka
- Daftar kata final (peninjauan terapis di tahap akhir). Jumlah pilihan per soal sudah diusulkan di `AAC_bank_soal_game_Revisi_V3.md`.
- Folder "Kata inti" dan "kebutuhan" berasal dari prototipe tim dan tidak pernah disebut dokter. "Kebutuhan" dilebur ke folder topik, "Kata inti" dipertahankan sebagai asumsi.
- Dokter narasumber dan Dr. Joko berperan apa dalam validasi.
- Izin etik uji coba ke anak (misalnya di RS Menur).
- Klasifikasi regulasi alat kesehatan (bagian 9).
- Skema akses (RLS) database prototipe belum diperiksa.
- Apakah terapis dan wali bisa masuk akun saat offline (sesi tersimpan di perangkat).

---

## 4. Peran dan akses

| | Anak | Wali | Terapis |
|---|---|---|---|
| Papan komunikasi dan game | ya | ya | ya |
| Kartu personal, Adjust Template/cetak, Catatan | tidak | ya | ya (hanya kartu sesuai akses) |
| Game Level 1 bawaan | ya | ya | ya |
| Catatan "sudah bisa atau belum" | tidak | ya | ya |
| Level, kata target, skor 0/1/2 | tidak | tidak | ya |
| Konfirmasi lulus dan laporan bulanan | tidak | hanya melihat | ya |
| Hapus data atau cabut akses terapis | tidak | ya | tidak |
| Tutorial visual anak | ya | ya | ya |
| Panduan/SOP sesuai peran | tutorial anak | ya | ya |
| Pengaturan akses (ukuran kartu, suara, pilihan game) | tidak | ya (latihan rumah) | ya (set terapi) |
| Observasi komunikasi harian | tidak | buat/lihat/koreksi | lihat bila diizinkan wali |

Aturan tambahan:
- Mode anak tanpa login dan terkunci dari pengaturan.
- Akun terapis diberi akses oleh wali (kode undangan). Wali selalu bisa mencabutnya.
- Foto personal tidak otomatis terlihat oleh terapis; observasi tidak mengandung foto personal.
- Papan komunikasi selalu dapat digunakan tanpa menyelesaikan game. Pengaturan dan tutorial tidak boleh menghalangi komunikasi.
- Wali dapat mengatur tampilan latihan rumah; terapis mengatur set latihan terapis. Pengaturan tidak mengubah skor yang sudah tersimpan. Panduan anak tidak memberikan akses ke pengaturan. 

---

## 5. Alur end-to-end

| Tahap | Siapa | Input | Output atau keputusan |
|---|---|---|---|
| 1. Profil dan persetujuan | Wali | Data anak, persetujuan | Tanpa persetujuan, data tidak disimpan |
| 2. Pengaturan awal | Wali | PIN, pengaturan akses, tutorial singkat | Level bawaan Level 1. Anak di bawah 2 tahun dianjurkan kartu fisik; papan komunikasi tersedia tanpa menuntaskan tutorial |
| 3. Kartu bawaan | Tim pengembang | Foto berlisensi atau milik sendiri | Ditunda. Tim menyaring foto sebelum rilis, jadi bukan langkah pengguna. Pengguna hanya mengakses foto yang sudah berizin |
| 4. Komunikasi | Anak | Pilih kartu, susun kalimat | Suara diputar; wali dapat menyimpan kalimat favorit |
| 5. Cetak | Wali atau terapis | Kartu aktif terpilih dan jenis template | Adjust Template → pratinjau semua halaman → ekspor PDF lokal atau cetak buku/papan/kartu fisik |
| 6. Game | Anak | Suara instruksi | Pilih foto, hasil tersimpan terpisah |
| 7. Sesi terapi | Terapis | Level, 5 sampai 10 kata target | Ajarkan, ulang, recall, skor 0/1/2 |
| 8. Keputusan lulus | Terapis | Riwayat recall | 100%: kata diarsipkan dan diganti. Belum: sesi diulang |
| 9. Evaluasi bulanan | Terapis | Riwayat sebulan | Tren, persentase, laporan; observasi wali ditampilkan terpisah |
| Pendukung: komunikasi sehari-hari | Wali | Observasi sukarela saat aktivitas alami | Catatan kontekstual tanpa skor, bukan syarat naik level |
| Pendukung: panduan & pengaturan | Wali/terapis; anak untuk tutorial visual | Kebutuhan akses/penggunaan | Bantuan dapat diakses kapan saja |

### Flowchart

```mermaid
flowchart TD
  START([Mulai]) --> PROF["Wali membuat profil anak"]
  PROF --> CONS{"Persetujuan wali sudah dicatat?"}
  CONS -- "Belum" --> STOP["Berhenti: tidak ada data anak yang disimpan"]
  CONS -- "Sudah" --> PIN["Buat PIN wali, level bawaan Level 1"]
  PIN --> GUIDE["Tutorial awal opsional; atur ukuran kartu dan suara"]
  GUIDE --> AGE{"Anak di bawah 2 tahun?"}
  AGE -- "Ya" --> PHYS["Anjuran: kartu fisik dari foto lingkungan anak sendiri. Versi digital boleh asalkan foto nyata"]
  PHYS --> ROLE{"Siapa yang membuka aplikasi?"}
  PHYS -.-> PRINT
  AGE -- "Tidak" --> ROLE
  ROLE -- "Anak" --> K1
  ROLE -- "Wali, PIN" --> E1
  ROLE -- "Terapis, diundang wali" --> T1

  subgraph ANAK["Mode Anak"]
    K1["Pilih folder komunikasi; akses selalu tersedia"] --> K2["Ketuk kartu foto nyata"]
    K2 --> K3["Suara kata diputar"]
    K3 --> K4["Susun kalimat di strip"]
    K4 --> K5["Putar kalimat utuh"]
    K5 --> K6{"Wali bantu simpan ke Catatan?"}
    K6 -- "Ya, melalui akses wali" --> K7["Kalimat favorit tersimpan"]
    K6 -- "Tidak" --> K1
    K7 --> K1
  end

  K1 -.-> GAME["Game bersuara, versi 1: instruksi suara menggantikan ucapan terapis, anak menjawab dengan memilih foto. Tahap: labeling, fungsi, kategori"]
  GAME --> GRES["Hasil game tersimpan terpisah, tidak memengaruhi skor dan keputusan lulus"]
  GRES --> DATA

  subgraph WALI["Wali"]
    E1["Mode edit: tambah atau ubah kartu dengan foto milik wali sendiri"] --> E1B["Peringatan singkat saat unggah foto, dengan tautan ke Panduan foto"]
    E1B --> E4["Kartu aktif di papan"]
    E4 --> PRINT["Pilih jenis: buku AAC / papan inti / kartu lepas"]
    PRINT --> ADJ["Adjust Template: halaman, ukuran, kartu, grid, margin dan label"]
    ADJ --> PREV["Pratinjau dan cek foto, navigasi, ukuran cetak"]
    PREV --> READY{"Siap cetak?"}
    READY -- "Belum" --> ADJ
    READY -- "Ya" --> PDF["PDF lokal / cetak"]
    PDF --> BOOK["Komunikasi fisik tanpa web; pendamping mengonfirmasi pesan"]
    E4 --> E5["Latihan rumah ringan: game Level 1 dan catatan bisa atau belum, tanpa persentase lulus"]
    E4 -.-> OBS["Observasi komunikasi nyata: konteks, pesan, cara, bantuan; tanpa skor"]
  end

  E5 --> DATA
  OBS --> OBSLOG["Catatan observasi terpisah; akses terapis atas izin wali"]
  OBSLOG -.-> T9

  subgraph TERAPIS["Terapis"]
    T1["Pilih anak, Level 1 sampai 3 atau set kustom, lalu 5 sampai 10 kata target"] --> T2["Pertemuan: Ajarkan"]
    T2 --> T3["Pertemuan: Ulang"]
    T3 --> T4["Pertemuan: Recall"]
    T4 --> T5["Input skor per kata tiap pertemuan: 0, 1, atau 2"]
    T5 --> T6["Tanggal otomatis, persentase dan lulus dihitung dari recall saja"]
    T6 --> T7{"Kata ini 100 persen di recall?"}
    T7 -- "Belum" --> T2
    T7 -- "Ya, terapis konfirmasi" --> T8["Arsipkan kata lulus, pilih kata baru atau naik level"]
    T8 --> T1
    T6 --> T9["Evaluasi bulanan: tren dan laporan"]
  end

  T9 --> DATA["Rekam jejak tersimpan, ekspor atau hapus sesuai persetujuan"]
  K7 --> DATA
```

Garis putus-putus menandai fitur pendukung yang tidak memengaruhi keputusan lulus.

---

## 6. Level, game, dan skor

### Tiga sumbu (jangan dicampur)

| Sumbu | Pertanyaan | Isi |
|---|---|---|
| **Level** kosakata | Kata apa? | Level 1 sampai 3, lalu set kustom |
| **Tahap** latihan | Kemampuan apa? | Labeling, fungsi benda, asosiasi konsep (dipakai di game) |
| **Siklus** pertemuan | Kapan? | Ajarkan, ulang, recall |

### Level bawaan (asumsi, belum divalidasi terapis)

Level adalah **urutan mengajar** dan dipasang sebagai tag pada kartu, bukan tempat kartu berada di papan. Dokter hanya menawarkan dua tingkat ("level 1 kata benda, level 2 kata sifat"), menyebut rutinitas lebih dulu, dan tempat belakangan. Pemecahan kata benda menjadi Level 1 dan 2 adalah keputusan tim.

| Level | Folder yang termasuk | Perkiraan kata |
|---|---|---|
| 1. Rutinitas dan orang | Orang, Makan dan minum, Mandi dan kebersihan, Tidur, Pakaian, Sekolah | ±37 |
| 2. Benda konkret lain | Hewan, Buah, Tempat | ±26 |
| 3. Perasaan dan sifat | Perasaan, Sifat | ±10 |
| 4 dan seterusnya | Set kustom buatan terapis | sesuai anak |

Disebut langsung oleh dokter: nasi, sendok, piring, bantal, guling, kasur, mama, papa, pensil, penggaris, masjid, gereja. Kata lain adalah usulan. Level bukan pintu terkunci: terapis boleh mencampur kata dari beberapa level, dan papan harian menampilkan semua kartu aktif. Urutan prioritas dalam Level 1 mengikuti frekuensi rutinitas (makan 3 kali, mandi 2 kali, tidur 2 kali), sekitar 10 kata per folder.

### Folder topik dan atribut kartu

Kata "kategori" tidak lagi dipakai untuk pengelompokan papan. Pengelompokan memakai **folder**, dan "Kategori" hanya nama tahap game ke-3. Tiap kartu punya atribut terpisah:

| Atribut | Fungsi | Nilai |
|---|---|---|
| Folder | Tempat kartu di papan | Satu folder per kartu (tabel di bawah) |
| Jenis kata | Warna bingkai kartu (mengikuti Modified Fitzgerald Key) | Orang, kata kerja, benda, sifat dan perasaan, sosial dan fungsi |
| Inti atau pinggiran | Inti: kecil, tetap, selalu terlihat. Pinggiran: benda per folder | Ya atau tidak |
| Level | Urutan mengajar terapis | 1, 2, 3, atau kosong (di luar level) |

| Folder | Jenis kata | Asal | Level |
|---|---|---|---|
| Orang | orang | Dokter (mama, papa, ibu guru) | 1 |
| Makan dan minum | benda | Dokter | 1 |
| Mandi dan kebersihan | benda | Dokter | 1 |
| Tidur | benda | Dokter | 1 |
| Pakaian | benda | Daftar foto tim, folder baru (usulan) | 1 |
| Sekolah | benda | Dokter (pensil, penggaris, buku) | 1 |
| Hewan | benda | Dokter | 2 |
| Buah | benda | Dokter | 2 |
| Tempat | benda | Dokter (rumah sakit, masjid, gereja) | 2 |
| Perasaan | sifat dan perasaan | Dokter ("bahagia itu kata sifat") | 3 |
| Sifat | sifat dan perasaan | Dokter menyebut kata sifat, isi usulan tim | 3 |
| Kegiatan | kata kerja | Dokter menyebut "kegiatan" (12:55, bertanda [?]), isi usulan | di luar level |
| Tubuh | benda | Usulan (untuk "sakit + kepala") | di luar level |
| Kata inti | sosial dan fungsi | Prototipe tim, belum divalidasi | di luar level |

Folder Kegiatan dan Kata inti ada di Mode Komunikasi supaya anak bisa menyusun kalimat seperti "saya mau makan" sejak awal. Keduanya menjadi target terapi hanya bila terapis memasukkannya ke set kustom. Folder "kebutuhan" dari prototipe dilebur ke folder topik.

### Set target: hubungan level, terapi, dan game (asumsi)

**Set target** adalah 5 sampai 10 kata yang dipilih terapis untuk satu putaran latihan seorang anak. Set tidak dibatasi per kategori atau per level: kata boleh dari folder mana saja, juga dicampur antar level. Dasarnya kalimat dokter di rekaman (15:40): "dari awal terapis memasukkan, mau ajarin kata yang mana, pilih 10 atau 5". Kata "per minggu" hanya ada di PDF, tidak di rekaman. Tidak ada angka baku dari literatur untuk ukuran set, jadi rentang 5 sampai 10 mengikuti dokter dan terapis boleh memilih jumlah lain.

| Lapisan | Ditentukan oleh | Fungsi |
|---|---|---|
| Level | Tim (bawaan), terapis (kustom) | Rak kosakata dari mudah ke sulit, tempat terapis memilih kata |
| Set target | Terapis, per anak | Kumpulan kerja 5 sampai 10 kata untuk satu putaran |
| Siklus | Terapis | Ajarkan, ulang, recall untuk kata di set |
| Game | Aplikasi | Latihan menjawab dengan memilih foto |

**Sumber soal game**
- **Game level** (semua pengguna): soal diambil dari kartu aktif di level yang dipilih. Level 1 bawaan tersedia untuk semua.
- **Game set** (latihan di rumah, bila terapis sudah menetapkan set): soal hanya dari kata di set target.
- Pengecoh diambil dari folder lain pada level yang sama secara bawaan, hanya jika lolos pemeriksaan makna dan visual. Untuk kategori atau set kustom, gunakan pool yang disetujui dan ditinjau dalam bank soal. Jika tidak cukup, lewati soal; jangan menambah pengecoh sembarang.
- Hasil kedua game tetap tersimpan terpisah dan tidak dihitung ke skor atau keputusan lulus.

Anak tidak melihat "level" atau "set". Ia hanya melihat papan dan game.

Aturan soal, bank jawaban, dan umpan balik game ada di `AAC_bank_soal_game_Revisi_V3.md`. Ringkasnya: 3 pilihan dan 10 soal per sesi sebagai bawaan; pendamping dapat menyesuaikan jumlah pilihan (2–4) dan jumlah soal. Posisi jawaban benar seimbang, pengecoh aman secara semantik, tanpa batas waktu, tanpa nilai negatif, dan tanpa kenaikan kesulitan otomatis.

### Game per tahap

| Tahap | Bentuk soal | L1 | L2 | L3 |
|---|---|---|---|---|
| 1. Labeling | "Mana nasi?" | ya | ya | ya |
| 2. Fungsi | "Mana yang dipakai untuk menulis?" | ya | ya | ditunda |
| 3. Kategori | "Mana hewan?" atau "Mana hewan yang bisa terbang?" (kelas + kemampuan) | tidak | ya | tidak |

Jawaban salah hanya mengajak mencoba lagi, tanpa nilai negatif.

### Skor dan lembar penilaian

Dokter menetapkan skala 0, 1, 2. Skala itu dipertahankan, hanya arti tiap angka diperjelas. Aplikasi mencatat dan menghitung. Yang menilai tetap terapis.

**Satu skor per kata per pertemuan**, dari percobaan pertama. Dokter tidak menyebut jumlah percobaan, dan pencatatan percobaan pertama saja adalah cara yang praktis dan sudah diteliti.

| Skor | Menyebut | Menunjuk foto |
|---|---|---|
| 2 | Kata tepat dan jelas, tanpa dibantu | Memilih foto yang benar pada percobaan pertama, tanpa petunjuk |
| 1 | Mendekati (sebagian bunyi, contoh dokter: "nasi" keluar "si"), atau tepat tetapi setelah dibantu contoh ucapan | Benar tetapi ragu atau berganti pilihan, atau benar setelah diberi petunjuk |
| 0 | Tidak menyebut, atau menyebut kata lain | Salah atau tidak memilih |

Aturan: **skor 2 hanya untuk respons mandiri.** Respons benar yang dibantu bernilai 1. Terapis memilih jenis respons per kata (menyebut atau menunjuk). Catatan bantuan bersifat opsional: tidak ada, contoh ucapan, isyarat atau petunjuk, bantuan fisik. Tingkatan ini mengikuti lembar data prompting yang lazim dipakai.

**Persentase**
- Per kata: skor recall dibagi 2.
- Per set: jumlah skor recall dibagi (2 kali jumlah kata). Contoh: 5 kata dengan skor recall 2, 2, 1, 2, 0 menghasilkan 7 dari 10, yaitu 70%.
- Skor Ajarkan dan Ulang dicatat untuk melihat tren, tetapi tidak dihitung untuk lulus (keputusan terkunci).

**Kriteria lulus per kata**

| Pengaturan | Isi | Dasar |
|---|---|---|
| Bawaan (mengikuti dokter) | Skor 2 (100%) pada recall, dikonfirmasi terapis | Dokter: yang sudah 100% diganti |
| Opsi ketat | Skor 2 pada 2 atau 3 recall berturut-turut, di pertemuan berbeda | Penelitian awal pada anak dengan disabilitas perkembangan: 100% di tiga sesi paling baik menjaga keterampilan, 80% di tiga sesi tidak selalu cukup |

Praktik yang paling umum adalah 80% di tiga sesi. Ambang 80% tidak disediakan per kata karena skor satu kata hanya bisa 0%, 50%, atau 100%. Ambang itu hanya masuk akal untuk set. Bukti tentang kriteria lulus masih awal, jadi terapis bebas memilih.

**Uji ketahanan (usulan):** pada evaluasi bulanan, kata yang sudah lulus dites ulang sekali. Bila skornya di bawah 2, kata kembali ke daftar target.

**Lembar penilaian (tampilan terapis)**, contoh satu set:

| Kata | Respons | 5 Jan, Ajarkan | 8 Jan, Ulang | 12 Jan, Recall | % recall | Status |
|---|---|---|---|---|---|---|
| nasi | Menyebut | 1 | 1 | 2 | 100% | Menunggu konfirmasi terapis |
| sendok | Menyebut | 0 | 1 | 1 | 50% | Belum lulus |
| piring | Menunjuk | 1 | 2 | 2 | 100% | Menunggu konfirmasi terapis |

Tiap sel bisa diketuk untuk mengisi skor, bantuan, dan catatan singkat. Tanggal terisi otomatis. Di bawah tabel ada persentase set recall dan tombol Konfirmasi lulus, yang hanya aktif untuk terapis. **Laporan bulanan** memuat tren persentase recall per pertemuan, jumlah kata lulus, kata yang belum lulus, dan hasil uji ketahanan.

### Observasi komunikasi harian dan laporan (tambahan V2)

Wali mencatat peristiwa komunikasi nyata secara sukarela, bukan membuat soal atau tes. Pencatatan tidak diwajibkan setiap aktivitas dan tidak menambah skor klinis.

| Atribut | Nilai |
|---|---|
| Waktu / konteks | tanggal otomatis (dapat dikoreksi), makan, mandi, bermain, sekolah, lainnya |
| Tujuan komunikasi | meminta, menolak, berinteraksi sosial, memberi/meminta informasi |
| Pesan/word ID | contoh "mau minum", pilihan kata yang tersedia; teks ringkas opsional tanpa identitas pribadi |
| Cara komunikasi | AAC, gestur, ucapan, gabungan, lainnya |
| Inisiatif / dukungan | spontan, menanggapi, setelah dicontohkan/dibantu, tidak diketahui; bukan skor |
| Respons pendamping / kebutuhan | apakah pesan dapat dipahami, kebutuhan/kendala; catatan singkat opsional |
| Metadata | kode anak, ID peristiwa unik, pencatat, waktu, perangkat, riwayat koreksi dan status sinkronisasi |

Contoh: 19 Des, makan; meminta; "mau minum"; AAC; spontan; wali memahami dan menanggapi. Tidak menyimpan foto/audio personal. Wali melihat dan mengoreksi catatannya; terapis melihat hanya untuk anak yang aksesnya diberikan wali. Koreksi menambah riwayat (bukan menimpa), dengan mekanisme penghapusan bila persetujuan ditarik sesuai bagian 9.

Laporan bulanan mempunyai tiga bagian yang tidak digabung: (1) terapi—skor recall, persentase, kata lulus, uji ketahanan; (2) game—riwayat latihan terpisah bila tersedia, bukan skor terapi; (3) observasi wali—jumlah catatan, konteks, contoh pesan, tujuan dan jenis dukungan; tampilkan catatan kosong sebagai "belum ada observasi", bukan 0 kemampuan. Tren deskriptif tidak menyatakan kemajuan klinis otomatis. Terapis dapat mencatat interpretasi manual. Ekspor bagian observasi hanya sesuai persetujuan dan akses.

Seluruh rancangan penilaian dan observasi perlu ditinjau terapis wicara sebelum uji anak.

---

## 7. Aturan kartu

1. Satu kartu, satu benda atau satu makna. Nama spesifik, bukan kategori ("sendok", bukan "alat makan").
2. Foto nyata beresolusi tinggi, latar polos, hindari foto yang ambigu (contoh dokter: benda bulat oranye bisa dikira apel atau jeruk).
3. **Tempat ibadah dirinci**: masjid, musala, gereja, pura, vihara, klenteng. Label Indonesia, foto bangunan nyata. Wali memilih kartu yang aktif.
4. Perasaan: **satu model yang sama**, izin tertulis.
5. Kartu personal (foto ibu, bapak, benda di rumah): disimpan hanya di perangkat wali, butuh persetujuan wali.
6. **Peringatan unggah foto**: setiap wali menambah foto, tampil peringatan singkat (pakai foto jepretan sendiri, bukan dari internet; minta izin orang yang difoto; foto hanya tersimpan di perangkat ini) dengan tautan ke **Panduan foto** untuk wali. Teks peringatan: "Gunakan foto jepretan sendiri, bukan dari internet. Minta izin orang yang difoto. Foto ini hanya tersimpan di perangkat ini." Letak dan isi panduan ada di akhir bagian ini.

### Kata abstrak (asumsi, perlu ditinjau terapis)

| Jenis | Folder | Contoh | Cara |
|---|---|---|---|
| Kata inti sosial | Kata inti | saya, mau, tolong, ya, tidak | Foto situasi nyata satu model, ditemani label dan suara |
| Perasaan | Perasaan | senang, sedih, marah, takut | Satu model, ekspresi wajah |
| Sakit | Kata inti, digabung dengan folder Tubuh | sakit + kepala, sakit + perut | Kartu "sakit" (ekspresi) disusun dengan kartu bagian tubuh. Pusing digabung dengan sakit kepala di versi 1 |

Lapar dan haus masih kandidat kata inti kebutuhan; tidak diaktifkan sampai peninjauan foto dan makna. Kandidat kata inti lain ada pada daftar kata V2, bukan penambahan wajib atau perubahan level.

Aturan umum:
- Foto tidak menanggung makna sendirian. Pada kata abstrak, suara dan label menentukan makna.
- Satu kartu, satu makna. Kartu yang bisa ditafsirkan dua arah dipecah atau dibuang.
- Kata inti abstrak berada di Mode Komunikasi di luar level dan target terapi, kecuali terapis memasukkannya ke set kustom. Perasaan dan Sifat tetap Level 3 sesuai keputusan lama.
- Kartu "sakit" bukan alat diagnosis.

### Panduan foto (untuk wali dan terapis)

**Letak di aplikasi** (hanya Mode Wali dan Mode Terapis, tidak pernah di Mode Anak):
1. **Pengingat singkat** di layar Tambah foto, setiap kali (teks pada aturan 6).
2. **Halaman Panduan foto** penuh, dibuka dari tautan pengingat, dari header Mode edit, dan dari menu Bantuan.
3. **Sekali di awal:** saat Mode edit pertama kali dibuka, tampil ringkasan 4 poin dengan tombol Lewati.

**Isi halaman** (sependek mungkin, bahasa sederhana, tiap poin dengan contoh gambar baik dan kurang baik):
1. Pakai foto jepretan sendiri, jangan dari internet (risiko hak cipta).
2. Satu benda per foto, latar polos, cahaya cukup, tidak buram.
3. Hindari foto yang bisa ditafsirkan dua arah (benda bulat oranye bisa dikira apel atau jeruk). Satu kartu, satu makna.
4. Foto orang butuh izin dari yang difoto. Untuk anak, izin orang tuanya.
5. Untuk perasaan, pakai satu orang yang sama dengan beragam ekspresi. Foto anak sendiri saat senang juga boleh.
6. Foto personal hanya tersimpan di perangkat ini dan tidak dikirim ke terapis atau server.
7. Wali bertanggung jawab atas foto yang diunggah sendiri. Foto bawaan sudah disaring tim.

Pemeriksaan otomatis ringan saat unggah (resolusi terlalu kecil, terlalu gelap atau buram) bersifat saran, bukan penolakan, dan dibahas saat tahap kode. Aspek hukum poin 4 dan 7 ditinjau sebelum dipublikasikan. Standar pemotretan untuk tim ada di `AAC_daftar_kata_dan_foto_Revisi_V3.md`.

---

### Pusat Panduan Penggunaan dan SOP (tambahan V2)

Panduan bukan mode aplikasi baru. Menu Bantuan dapat dibuka kembali. Saat pertama kali masuk, tawarkan panduan singkat sesuai peran; pengguna dapat melewati tutorial dan kembali ke papan. Materi contoh menggunakan foto kamera berizin/milik sendiri, suara dan teks sederhana. Tidak menampilkan foto personal pengguna lain. Panduan dan SOP di bawah merupakan rancangan konten versi 1, bukan prosedur klinis tervalidasi.

| Pengguna | Tutorial awal | Materi bantuan |
|---|---|---|
| Anak | Pilih 1 kartu, dengarkan suara, susun dan putar pesan, hapus pilihan; tombol lewati/keluar langsung ke papan | Demo visual dengan suara, langkah satu per satu; tidak ada skor atau syarat selesai |
| Wali | Kenali dua mode, persetujuan, PIN/akses, ukuran kartu, suara, tambah foto, modeling | Rutinitas sehari-hari, catatan observasi, latihan rumah (game level/set), cetak, akses terapis, privasi |
| Terapis | Akses dari undangan wali, pilih anak dan set, siklus Ajarkan–Ulang–Recall | Skor 0/1/2, pencatatan bantuan, konfirmasi lulus, laporan dan observasi wali, tinjauan set dan pengecoh |
| Teknis (wali/terapis) | Siapkan perangkat dan periksa suara | Instalasi yang sesuai platform, online/offline, status antrean dan konflik, cadangan, cetak, pemulihan akses, pencabutan akses, penghapusan data |

**SOP wali — penggunaan komunikasi dalam aktivitas nyata**

1. Pastikan perangkat siap, kartu terlihat, suara sesuai, dan tersedia kartu fisik bila perangkat tidak dapat digunakan. Buka papan komunikasi, tidak perlu menyelesaikan game.
2. Pilih kosakata yang relevan dengan situasi anak; contoh saat makan: "mau", "minum", "tidak". Saat bermain: "lagi", "tolong", atau "sudah". Contohkan penggunaan kartu sambil berbicara secara natural (aided language modeling); tidak wajib anak meniru.
3. Beri kesempatan dan waktu bagi anak merespons. Akui pesan melalui gambar, gestur, maupun ucapan; hormati penolakan. Jangan menahan kebutuhan dasar karena anak belum memilih kartu.
4. Jika anak ingin berhenti atau tidak nyaman, hentikan latihan; papan komunikasi tetap tersedia. Hindari mengubah posisi kartu berulang tanpa alasan.
5. Bila wali ingin, catat peristiwa komunikasi nyata di Observasi harian, tanpa skor atau kesimpulan diagnosis. Baca ulang catatan sebelum menyimpan.
6. Untuk game, gunakan Level 1 atau set yang telah ditetapkan terapis; atur jumlah pilihan dan sesi sesuai kebutuhan. Jangan memaksa menyelesaikan jumlah soal. Hasil game bukan kelulusan terapi.

**SOP terapis — latihan dan tinjauan**

1. Pastikan undangan dan persetujuan aktif. Tinjau kebutuhan akses dan komunikasi, lalu pilih target individual 5–10 kata (dapat disesuaikan).
2. Periksa kartu, arti kata, instruksi, pengecoh, dan kesiapan anak; gunakan kegiatan Ajarkan, Ulang, Recall sesuai rencana terapis.
3. Catat skor 0/1/2 per kata per pertemuan dan bantuan bila ada menggunakan aturan bagian 6. Tidak menggunakan hasil game/observasi sebagai skor.
4. Tinjau recall, konfirmasi keputusan lulus secara manual sesuai kriteria yang dipilih. Kartu yang lulus tidak dihapus dari papan komunikasi; hanya diarsipkan dari set aktif.
5. Evaluasi bulanan: tinjau hasil terapi, game, serta catatan wali secara terpisah. Sesuaikan target dan sampaikan saran penggunaan kepada wali; catat keputusan manual.

**SOP teknis — penggunaan perangkat dan masalah umum**

| Masalah | Tindakan yang dipandu |
|---|---|
| Suara tidak terdengar | Periksa volume aplikasi dan perangkat, keluaran audio, dengarkan contoh; tersedia alternatif kartu fisik |
| Kartu terlalu kecil | Atur ukuran kartu melalui wali/terapis; cek anak dapat melihat dan memilih tanpa mengubah urutan semantik |
| Tidak ada koneksi | Gunakan papan dan latihan lokal yang sudah tersedia; catatan masuk antrean. Jangan mengulang input hanya karena belum sinkron |
| Sinkronisasi gagal/konflik | Tampilkan status lokal, tertunda, berhasil/gagal; coba kembali setelah tersambung. Simpan kedua catatan sesuai aturan konflik dan terapis memilih catatan yang dipakai |
| Foto personal/perangkat hilang | Foto personal tidak disinkronkan ke server; siapkan ulang dari foto wali sendiri. Jangan menjanjikan pengembalian foto dari cloud |
| Cetak dari APK gagal | Kembali ke Preview dan simpan PDF lokal bila didukung, lalu cetak lewat sistem; web/PWA sebagai alternatif. Foto personal hanya boleh keluar sebagai PDF/cetakan lokal oleh wali sesuai persetujuan, tidak diunggah ke cloud |
| Akses/PIN bermasalah | Gunakan pemulihan akun resmi saat diimplementasikan, jangan tampilkan atau membagikan PIN; wali dapat mencabut undangan terapis |
| Anak sulit memakai layar | Coba pengaturan akses yang tersedia, kartu fisik, atau konsultasikan kebutuhan alat akses lain kepada terapis |

### Cetak AAC Book / papan komunikasi fisik (tambahan V3)

**Tujuan:** memperluas cetak kartu lama menjadi sarana komunikasi low-tech yang tetap digunakan ketika perangkat mati, internet tidak tersedia, atau perangkat tidak boleh dibawa ke sekolah. Papan/book tersedia untuk menyampaikan kebutuhan, penolakan, interaksi sosial dan informasi; bukan alat penilaian, reward, atau pengganti komunikasi digital. Referensi berupa prinsip papan kertas pendamping AAC [AssistiveWare](https://www.assistiveware.com/learn-aac/quick-communication-boards) dan [Tobii Dynavox Core First resources](https://www.tobiidynavox.com/blogs/aac-news/core-first-resources-aac). Template visual dibuat orisinal dalam bahasa Indonesia, memakai foto nyata yang diperiksa sesuai kebijakan proyek; tidak meniru grid ikon atau artwork milik aplikasi lain.

**Alur utama (wali/terapis):** Cetak → pilih jenis template → Adjust Template → cek semua halaman di Preview → konfirmasi → PDF lokal / dialog cetak yang didukung perangkat. Kembali dari preview tidak menghilangkan perubahan. Tidak ada pencetakan otomatis sebelum pengguna konfirmasi.

| Preset | Fungsi | Susunan yang diusulkan, diuji bersama pengguna |
|---|---|---|
| AAC Book (utama) | Buku bertab untuk rumah/sekolah | A4 landscape bawaan, halaman beranda inti + halaman folder yang dipilih, 3×4 grid contoh, tab bernomor dan penanda Beranda; ukuran dan grid fleksibel |
| Papan inti satu lembar | Cadangan cepat dalam satu lembar | A4/A5 sesuai kemampuan melihat dan menunjuk; inti dan akses kebutuhan penting, bukan pemadatan sampai terlalu kecil |
| Kartu lepas | Kartu yang dapat dipotong atau ditempel | Grid 2×3, 3×4, atau ukuran kustom yang muat dengan garis potong; strip pesan opsional sesuai kartu |

**Isi buku yang disarankan:** (1) Beranda: kata inti yang tersedia seperti saya, mau, tidak, ya, tolong, lagi, sudah, sakit, dan navigasi menuju kategori; (2) Makan/minum, kegiatan, tubuh/kebutuhan, perasaan, orang, sekolah, tempat, dan folder lain yang dipilih dan benar-benar memiliki foto lolos. Jangan memaksa semua folder masuk buku; atur sesuai kebutuhan anak. Pertahankan urutan/pemetaan kata yang konsisten antara buku dengan papan digital dalam batas ukuran halaman. Kata inti utama diulang pada strip di halaman kategori bila ruang memungkinkan, dengan penempatan relatif konsisten. Bila anak memerlukan grid besar, cetak beberapa halaman tambahan dan navigasi yang jelas. Tidak mengasumsikan anak dapat membaca label tanpa pendamping.

**Halaman Adjust Template** (tanpa mengubah papan komunikasi digital):
- Pilih preset, orientasi dan kertas A4 landscape/portrait, A5 bila cocok; pilihan kustom hanya bila renderer/print mendukung.
- Pilih kartu dari folder aktif atau kartu individual; opsi cetak set terapi tidak menjadikannya satu-satunya kosakata buku. Tampilkan checklist kelengkapan inti dan folder kosong. Jangan otomatis mengubah/menambah kosakata.
- Atur grid (2×3, 3×4, 4×5 sebagai contoh), ukuran kartu/foto, ukuran label, jarak dan margin jilid, warna bingkai sesuai jenis kata atau mode hemat tinta; warna bukan satu-satunya petunjuk navigasi. Perlihatkan ukuran aktual dan jumlah halaman sebelum cetak.
- Urutan halaman, judul folder, tab/nomor, strip inti berulang, daftar isi dan tombol visual "Beranda" yang merujuk nomor halaman; cover opsional tanpa nama lengkap atau foto wajah anak secara bawaan.
- Drag/reorder atau tombol pindah sebagai alternatif (aksesibilitas). Simpan preset lokal per profil, opsi reset ke bawaan; perubahan hanya untuk layout cetak. Navigasi fisik menunjuk halaman/nomor, bukan link web/QR saja.
- Foto asli tetap utuh (contain; tidak terpotong objek); tampilkan peringatan bila resolusi efektif rendah, gambar hilang, teks overflow, halaman kosong, kontras rendah atau margin tidak cukup. Preview semua halaman pada ukuran target dan cek cetak percobaan. Jangan menjanjikan kualitas 300 dpi bila sumber tidak mendukung ukuran tersebut.
- Foto tidak lolos/absen: tampilkan status sebagai catatan konfigurasi/preview nonproduksi, jangan cetak kartu kosong sebagai kartu komunikasi siap pakai, jangan mengganti dengan emoji/AI/ilustrasi. Jika inti penting belum lengkap, peringatkan wali, rekomendasikan melengkapi foto yang disetujui atau membuat papan kecil dengan kosakata yang sudah tersedia; jangan menyebut buku "lengkap". Kartu inti abstrak masih perlu tinjauan terapis; label/teks petunjuk pendamping boleh digunakan namun bukan substitusi kartu foto yang belum tersedia.
- Ekspor PDF lokal tanpa jaringan untuk kartu yang tersedia di perangkat; foto personal hanya boleh dicetak/ekspor lokal oleh wali setelah persetujuan dan peringatan agar tidak dibagikan. Tidak dikirim ke server atau terapis. Terapis hanya mencetak aset tim yang lolos dan personal yang memang tersedia sesuai aturan akses, tidak mengambil foto wali dari server. Jika APK belum mendukung dialog printer, tawarkan PDF lokal dan cara cetak via sistem/perangkat, atau web/PWA bila tersedia; uji dahulu sebelum menjanjikan fitur.

**SOP cetak dan penggunaan buku (wali/guru/terapis pendamping):**
1. Tentukan kosakata fungsional yang diperlukan anak di rumah/sekolah, termasuk meminta, menolak, meminta bantuan, dan menyampaikan perasaan. Atur grid sesuai akses visual/motorik.
2. Buka Adjust Template, tinjau urutan, tab, isi, serta preview. Cetak satu lembar percobaan pada ukuran 100%, periksa keterbacaan, objek, dan ukuran sentuh. Cetak penuh hanya setelah layak; susun halaman mengikuti nomor/tab. Laminasi dan jilid/binder adalah pilihan, disesuaikan kebutuhan dan keamanan fisik anak (hindari komponen kecil lepas tanpa pengawasan).
3. Letakkan buku di tempat mudah dijangkau; pendamping mencontohkan cara menunjuk kata, membuka folder berdasarkan tab, dan merangkai pesan melalui urutan penunjukan. Contoh: jika kartu tersedia, tunjuk "saya" + "mau" + halaman Makan dan minum + "nasi". Pendamping menyuarakan/konfirmasi maksud anak; tidak memaksa ucapan dan menghormati penolakan.
4. Jika anak tidak dapat menunjuk langsung, konsultasikan strategi alternatif dengan terapis, misalnya partner-assisted scanning: tawarkan pilihan secara berurutan, gunakan respons ya/tidak yang sudah dipahami anak; konfirmasi hasil. Jangan menyimpulkan pesan hanya dari dugaan.
5. Buku tidak memerlukan akun, suara, QR, web, internet atau baterai setelah dibuat. Perbarui versi buku saat kosakata berubah, jaga posisi kata yang sudah diketahui; tarik/bersihkan salinan yang memuat foto personal jika tidak lagi digunakan.
6. Wali dapat mencatat komunikasi nyata melalui Observasi harian ketika aplikasi tersedia kembali; hasil penggunaan fisik tidak otomatis menjadi skor game/terapi.

**Kriteria penerimaan teknis:** seluruh pilihan template menghasilkan PDF yang terbuka; preview identik dengan halaman output; tidak ada potongan/overlap label, foto, tab dan margin jilid; kartu lolos sesuai pilihan dan urutan; halaman/rujukan tab benar; ukuran pada kertas uji sesuai pengaturan; operasi offline tanpa server; tidak ada foto personal di log/ekspor server; saat aset hilang/ditahan, pembatasan jelas; uji cetak A4/A5 serta pemulihan dari preview. Uji langsung APK belum dilakukan.

### Pengaturan aksesibilitas (tambahan V2)

| Pengaturan | Bawaan/rancangan | Aturan |
|---|---|---|
| Ukuran kartu komunikasi | standar; opsi besar/ekstra besar (ukuran aktual diuji pada perangkat) | Tata letak menyesuaikan layar, urutan kartu tetap konsisten; tidak menghilangkan kosakata hanya karena grid berubah |
| Jumlah pilihan game | 3, dapat menjadi 2 atau 4 | Terpisah dari ukuran kartu; hanya pengecoh valid, tanpa kenaikan otomatis |
| Jumlah soal | 10 sebagai bawaan, dapat diatur pendamping | Boleh berhenti kapan saja; tampilkan selesai sebagian, jangan beri nilai negatif |
| Volume | mengikuti perangkat pada awal | Kontrol aplikasi tunduk pada volume sistem, tombol uji suara; tidak memaksa suara maksimum |
| Kecepatan suara | normal, opsi lebih lambat/cepat jika mesin audio mendukung | Pertahankan suara konsisten; jika rekaman tidak mendukung pengaturan yang layak, tandai fitur belum tersedia saat implementasi, jangan distorsi suara |

Wali mengatur profil/tampilan rumah; terapis mengatur sesi/set sesuai akses. Anak tidak membuka pengaturan terlindungi PIN. Simpan pengaturan lokal; bila disinkronkan, hanya data nonfoto yang diizinkan. Uji grid, target sentuh, kontras, audio, dan orientasi perangkat. Eye tracking/switch tidak masuk ruang lingkup versi 1; kebutuhan pengguna yang tidak dapat mengakses layar sentuh memerlukan adaptasi lebih lanjut.

---

## 8. Dua mode

1. **Mode Komunikasi** (semua pengguna): papan tanpa level dan skor; wali/terapis mengelola kartu personal, cetak, dan Catatan sesuai akses.
2. **Mode Latihan** (dikelola terapis): level, target, siklus pertemuan, skor, lulus, laporan.

Wali tanpa terapis: Mode Komunikasi dan latihan rumah ringan, tanpa persentase "lulus".

---

## 9. Keamanan, privasi, dan regulasi

**Keamanan (wajib diperkuat)**
- Foto personal tidak meninggalkan perangkat wali dan tidak masuk ekspor atau laporan terapis.
- Di server hanya data minimal. Anak diidentifikasi dengan kode, bukan nama, tanpa foto wajah. Observasi wali mengikuti persetujuan dan hak akses anak; larang nama lengkap, alamat, foto, audio, dan detail sensitif yang tidak diperlukan dalam catatan/ekspor. Data observasi dan hasil game tidak bercampur dengan skor terapi.
- Akses per akun. Setiap skor dan perubahannya tercatat (waktu, pencatat, perangkat) dan tidak dihapus atau ditimpa.
- Data yang disimpan offline di perangkat ikut dienkripsi. Antrean sinkronisasi dikirim ke server hanya saat tersambung, tanpa foto personal.
- Enkripsi saat dikirim dan saat disimpan. PIN disimpan sebagai hash.
- Data bisa dihapus saat persetujuan ditarik. Ada prosedur insiden kebocoran data.
- Prototipe memakai Supabase dengan kunci publik di sisi klien, jadi keamanannya bergantung pada aturan akses database (RLS). Skemanya belum diperiksa. **Prioritas pertama** sebelum data anak sungguhan masuk.

**Regulasi (ringkas, untuk diverifikasi)**
- Rekam medis elektronik wajib di fasilitas kesehatan sejak 31 Desember 2023 dan terintegrasi dengan SATUSEHAT (Permenkes 24/2022). Pembukaan isi rekam medis memerlukan persetujuan pasien. Retensi 25 tahun muncul di laporan berita, perlu dicek ke teks aturan.
- UU PDP 27/2022: data kesehatan dan data anak adalah data pribadi spesifik. Pemrosesan data anak wajib persetujuan orang tua atau wali (Pasal 25). Gambar wajah dapat dikategorikan biometrik.
- Kepmenkes HK.01.07/MENKES/951/2026 tentang izin edar alat kesehatan berbasis perangkat lunak. Perangkat lunak dengan tujuan medis (informasi untuk pemantauan atau terapi) dapat tergolong alat kesehatan. Klasifikasi aplikasi ini **belum bisa dipastikan**. Cara paling aman: hindari diagnosis, pemantauan otomatis, dan rekomendasi terapi, dan biarkan keputusan lulus di tangan terapis.
- Uji ke anak kemungkinan memerlukan izin etik institusi.

---

## 10. Bukti di luar konsultasi

- **PECS** punya enam fase (pertukaran fisik, spontanitas, diskriminasi gambar, struktur kalimat, menjawab "apa yang kamu mau?", berkomentar). Fase itu mengukur keterampilan berkomunikasi, bukan kategori kosakata.
- **Kosakata awal:** daftar kata inti baku dapat kurang menekankan jenis kata yang dominan pada kosakata awal anak. Orang tua, guru, dan terapis cukup baik memprediksi kosakata yang dibutuhkan anak, jadi kartu personal dari wali masuk akal.
- **Kriteria lulus:** praktik paling umum adalah 80% akurasi di tiga sesi. Penelitian pada anak dengan disabilitas perkembangan mencatat 100% di tiga sesi paling efektif menjaga keterampilan bertahan, dan 80% tidak selalu cukup. Penelitiannya masih awal.
- **Indonesia:** tidak ditemukan alur nasional baku atau aplikasi AAC Indonesia dengan bukti keberhasilan kuat. Uji coba yang ada sangat kecil (4 sampai 6 anak). Alur terapi umum: asesmen awal, program individual, pelaksanaan terapi dengan keterlibatan orang tua, dan stimulasi di rumah sebagai pelengkap, bukan pengganti terapis.

---

## 11. Selisih prototipe saat ini (zip `pecs_dtk-main`)

Dibaca dari kode, belum dijalankan.
- Dukungan offline dan sinkronisasi ke server belum dicek di kode.
- Audit kode prototipe lama: foto nyata 17 dari 113 kartu; ini bukan status inventaris Foto.zip baru. Inventaris baru berisi 132 JPEG, dengan 72 kandidat pencocokan untuk 93 target, 21 belum ditemukan, 60 file luar baseline (termasuk dua pasangan duplikat identik). Kesesuaian foto, satu model untuk perasaan, sumber, lisensi, dan integrasi ke APK belum diverifikasi. Lihat `AAC_Audit_Inventaris_Foto_ZIP.md`.
- Tabel lisensi foto (`LISENSI_FOTO.md`) kosong. Total foto 30 MB dan belum dikompres.
- `README.md` dan `PROJECT.md` menyebut stack React/Vite, padahal kode PWA JavaScript.
- Latihan Ucap (pengenalan suara) belum diminta dokter dan diusulkan keluar dari versi 1.
- Pada prototipe sebelumnya cetak tidak jalan di APK, hanya lewat web/PWA. V3 menambahkan rancangan Adjust Template dan PDF lokal; belum diimplementasikan/diuji.
- Kartu personal, pembagian peran terapis dan wali, dan set kustom perlu disesuaikan dengan alur di atas.
- Tambahan V2 belum diimplementasikan atau diuji: pusat panduan, observasi harian, aksesibilitas, validasi bank soal, dan tampilan laporan terpisah.

---

## 12. Langkah berikutnya

0. Penyusunan kode dikerjakan paling akhir, setelah spesifikasi (alur, folder, level, skor, sinkronisasi) dirinci dan disetujui.

1. Konfirmasi ke terapis atau dokter (ditunda ke tahap akhir bersama peninjauan terapis): arti skor 0/1/2 dan kriteria lulus di bagian 6, serta penggunaan latihan oleh orang tua tanpa terapis.
2. Daftar kata dan bank soal V2 sudah disusun sebagai rancangan. Tinjau kandidat kata inti dan semua pool pengecoh sebelum mengaktifkan kartu/soal. Foto diambil mulai dari kata yang disebut langsung oleh dokter (10 foto tim dan 2 foto wali).
3. Gunakan audit Foto.zip sebagai inventaris kandidat; prioritaskan 21 target yang belum tersedia (terutama penggaris, inti komunikasi), cek dua alias makna, kualitas, keaslian kamera, hak pakai dan izin model setiap foto. Isi manifest lisensi dan jangan aktifkan foto yang tidak lolos.
4. Periksa aturan akses database (RLS) dan rancang penyimpanan foto personal di perangkat.
5. Urus izin etik dan konfirmasi klasifikasi regulasi sebelum uji ke anak.
6. **Paling akhir sebelum uji anak:** minta terapis wicara meninjau urutan level, daftar kata, bank soal, SOP dan lembar penilaian/observasi. Saat ini belum ada akses ke terapis.
7. Uji teknis dan kegunaan (peran, panduan, pengaturan akses, cetak, offline, konflik data, laporan terpisah, privasi); gunakan data dummy. Uji dengan pengguna nyata hanya setelah persetujuan dan kebutuhan etik/regulasi ditangani.
8. **Versi berikutnya:** variasi foto satu kata untuk generalisasi terstruktur dalam game; gunakan beragam foto kamera yang telah diperiksa dan berizin, evaluasi pada foto berbeda. Jangan menambah jumlah foto wajib versi 1.

---

## Lampiran A. Peta waktu rekaman (perkiraan)

| Waktu | Isi |
|---|---|
| 00:06–02:24 | Perkenalan, tujuan proyek, demo prototipe |
| 02:46–03:42 | Foto nyata lebih mudah dikenali, anak di bawah 2 tahun |
| 03:42–04:18 | Anak mengumpulkan foto keluarga, mulai dari lingkungan sekitar |
| 04:34–05:36 | Tiga tahap belajar: labeling, fungsi, konsep |
| 05:36–06:15 | Game "yang bicara" sebagai peran pengganti terapis |
| 06:15–07:34 | Kata benda dulu, simbol tempat tidak dipahami |
| 07:34–08:00 | Fisik lebih baik untuk di bawah 2 tahun, digital boleh asal foto nyata |
| 08:55–10:20 | Ekspresi satu model, label dan kata sifat |
| 10:21–11:18 | Rutinitas makan, mandi, tidur |
| 11:18–12:18 | Satu kesatuan, opsi level |
| 13:17–14:15 | Flashcard nyata, hak cipta |
| 15:35–18:40 | Langkah terapis, definisi skor, persentase, ganti kata |
| 18:36–19:30 | Peringatan hak cipta dan kebingungan anak |

Waktu hanya perkiraan dan beberapa bagian transkrip meragukan. Cek ulang 15:40–16:44 dan 17:05–17:50 untuk definisi skor.

---

## Lampiran B. Sumber

- Rekaman `Konsul.m4a` dan laporan PDF `konsul_dr__rahma.pdf` (materi pengguna).
- Permenkes 24/2022 tentang Rekam Medis: https://kemkes.go.id/eng/fasyankes-wajib-terapkan-rekam-medis-elektronik
- UU 27/2022 tentang Pelindungan Data Pribadi: https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B
- Kepmenkes HK.01.07/MENKES/951/2026: https://jdih.kemkes.go.id/storage/documents/pdfs/2026kepmenkes951.pdf
- PECS, enam fase: https://spedsupport.tea.texas.gov/learning-library/picture-exchange-communication-system
- Laubscher dan Light (2020), kosakata inti: https://pubmed.ncbi.nlm.nih.gov/32172598/
- Kriteria lulus: https://pmc.ncbi.nlm.nih.gov/articles/PMC7314871 dan https://pmc.ncbi.nlm.nih.gov/articles/PMC9120273
- Pencatatan percobaan pertama saja: https://pmc.ncbi.nlm.nih.gov/articles/PMC3196207
- Contoh lembar data tingkat bantuan (mandiri, lisan, gestur, fisik): https://asdtoddler.fpg.unc.edu/sites/asdtoddler.fpg.unc.edu/files/imce/documents/Sample%20Data%20Collection%20Sheet%20for%20Discrete%20Skills.pdf
- Survei kriteria lulus SLP 2026: https://pubs.asha.org/doi/10.1044/2026_LSHSS-25-00139
- Uji coba aplikasi "Kata Kita" (UGM, 2025): https://etd.repository.ugm.ac.id/home/detail_pencarian_downloadfiles/1653583
- AAC di Indonesia: https://ejournal.upsi.edu.my/index.php/JPB/article/download/12029/6134/61495
- Teknik terapi bicara pada anak: https://alomedika.com/tindakan-medis/pediatrik-dan-neonatologi/terapi-bicara-pada-anak/teknik
- Jumlah kata target per sesi (3 dan 6 kata, hasil setara): https://pmc.ncbi.nlm.nih.gov/articles/PMC7213481
- Dosis kata sebaiknya disesuaikan per anak dan per kata: https://pubs.asha.org/doi/10.1044/2023_AJSLP-23-00037
- Menambah kata tanpa memindahkan yang lama: https://praacticalaac.org/strategy/more-on-teaching-core-vocabulary/
- Pedoman mengajar bahasa reseptif (dasar bank soal game): https://pmc.ncbi.nlm.nih.gov/articles/PMC3680153


### Rujukan tambahan untuk revisi V2

- ASHA, AAC Practice Portal (sasaran individual, akses komunikasi, pelatihan pendamping): https://www.asha.org/practice-portal/professional-issues/augmentative-and-alternative-communication/
- Biggs et al. (2018), systematic review aided AAC modeling: https://doi.org/10.1352/1944-7558-123.5.443
- O'Neill et al. (2018), meta-analysis aided AAC input: https://doi.org/10.1044/2018_JSLHR-L-17-0132
- Biggs et al. (2019), scoping review pelatihan pendamping: https://doi.org/10.1044/2018_AJSLP-18-0024
- Communication Matrix, empat fungsi komunikasi (referensi kategori observasi, bukan instrumen yang disalin): https://communicationmatrix.org/Community/Posts/Content/24638
- AssistiveWare, Learn AAC Guide (referensi struktur panduan): https://www.assistiveware.com/learn-aac/learn-aac-guide
- Tobii Dynavox, Pathways (referensi panduan dan aktivitas): https://www.tobiidynavox.com/products/pathways-for-core-first
- Gray et al. (2024), identifikasi objek dan generalisasi: https://doi.org/10.1177/23969415241258699
- Penelitian VICARA 2.0 (kebutuhan panduan terstruktur dalam konteks Indonesia): https://kc.umn.ac.id/id/eprint/37337/1/DEVELOPING_VICARA_2.0_compressed.pdf
- Dokumen pendamping: Referensi_Ilmiah_dan_Pemetaan_Bank_Soal_AAC.pdf (landasan ilmiah; tabel jumlah tetap maksimal 132, bukan hasil validasi); bank soal dan daftar kata V2.

- AssistiveWare, papan kata inti cetak sebagai alternatif offline: https://www.assistiveware.com/learn-aac/quick-communication-boards
- Tobii Dynavox, contoh komunikasi buku Core First: https://www.tobiidynavox.com/blogs/aac-news/core-first-resources-aac
