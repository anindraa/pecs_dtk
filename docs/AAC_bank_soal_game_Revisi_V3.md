# Bank Soal Game

Pasangan dari `AAC_spesifikasi_alur_dan_keputusan_Revisi_V3.md` (bagian 6) dan `AAC_daftar_kata_dan_foto_Revisi_V3.md`. Revisi V3 (19 Desember 2026): status inventaris aset diperbarui; aturan soal V2 dipertahankan. Revisi V2: penyempurnaan aturan disetujui tim; isi klinis tetap rancangan yang perlu ditinjau terapis. Tidak ada keterangan lain dari dokter tentang bentuk soal selain contohnya, jadi rancangan ini bertumpu pada rujukan di bagian akhir dan ditinjau terapis wicara di tahap akhir.

Soal tidak ditulis satu per satu. Tiap soal dibangkitkan dari atribut kartu (nama, fungsi, kelas) dengan aturan di bawah, sehingga bank ini berisi aturan dan daftar jawaban benar. Jumlah soal dasar: sekitar **132** (tahap 1: 73, tahap 2: 35, tahap 3: maksimal 24). Foto pengecoh dan posisi dipilih otomatis.

## 1. Kaitan dengan tiga tahap dokter

Tahap 1 adalah receptive labeling/listener responding (menyentuh gambar berdasarkan nama yang didengar). Tahap 2 adalah listener responding by function; Tahap 3 adalah listener responding by class (LRFFC), termasuk soal gabungan kelas + ciri/kemampuan, misalnya hewan yang bisa terbang. Tidak ada tahap feature terpisah. Pemetaan ini adaptasi tim, bukan urutan baku instrumen klinis.

### Ketersediaan foto dalam Foto.zip (V3)

Total 132 JPEG bukan jumlah soal atau kartu yang lolos. Kandidat nama untuk 72 dari 93 target foto tim tersedia, tetapi belum lolos verifikasi isi, hak pakai, izin dan keaslian; 21 target masih belum ditemukan. Foto tambahan luar baseline tidak otomatis menghasilkan soal baru. Cek `AAC_Audit_Inventaris_Foto_ZIP.md`. Total 132 template-target tetap maksimum desain; jumlah soal efektif hanya dapat ditetapkan setelah foto yang lolos, target aktif, dan pool pengecoh lengkap. Cetak AAC Book adalah mode komunikasi fisik; pemakaian buku tidak menjadi hasil game/penilaian terapi.

## 2. Bentuk soal

Satu soal terdiri dari: suara instruksi, 2 sampai 4 foto pilihan, dan satu jawaban benar. Anak menjawab dengan menyentuh satu foto. Tidak ada jawaban lisan, tidak ada penilaian suara.

## 3. Aturan umum

1. **Suara dulu, foto kemudian.** Instruksi diputar lebih dulu, foto pilihan muncul sesudahnya, dan ada tombol ulang suara. Ini mendekati anjuran agar anak lebih dulu "mengamati" sebelum menjawab (rujukan 1) dan urutan suara sebelum pilihan visual (rujukan 4).
2. **Instruksi pendek dan seragam.** Bawaan: "Mana nasi?". Kerangka kalimat sama untuk semua soal satu tahap, karena kerangka yang sama dapat menjadi isyarat bagi anak; hindari mengandalkan perubahan nada untuk memberi petunjuk. Opsi bagi terapis: hanya menyebut kata ("Nasi.").
3. **Suara konsisten.** Satu penutur, nada dan tempo sama untuk semua soal, tanpa penekanan berlebihan. Rekaman atau suara sintetis belum diputuskan (terbuka).
4. **Jumlah pilihan.** Bawaan **3 foto**. Pilihan 2 foto untuk dukungan akses/latihan, 4 foto untuk tantangan sesuai kebutuhan. Wali menyesuaikan latihan rumah; terapis mengatur set terapi. Peluang menebak pada dua pilihan 50%; hasil tetap bukan tes klinis.
5. **Posisi seimbang.** Jawaban benar diseimbangkan menurut jumlah pilihan 2–4; posisi diacak dengan selisih frekuensi maksimum satu bila memungkinkan dalam sesi. Posisi yang dipilih pertama kali dicatat untuk melihat kecenderungan memilih sisi tertentu.
6. **Pengecoh bertahap.** Awal: pengecoh dari folder lain di level yang sama, yang sangat berbeda. Lanjut: pengecoh dari folder yang sama. Pengecoh dekat memakai pasangan di bagian 7. Bawaan memakai pengecoh jauh.
7. **Satu jawaban benar.** Pengecoh dipilih hanya dari pool yang diperiksa per instruksi; kolom pengecoh di bagian 5–6 bukan daftar semua benda yang salah. Bila atribut/visual ambigu, jangan gunakan.
8. **Sesi 10 soal (bawaan).** Wali dan terapis dapat menyesuaikan panjang sesi sesuai konteks. Sesi boleh dihentikan kapan saja. Tiap kata target muncul merata sejauh mungkin dan urutannya diacak. Sumber kata mengikuti game level atau game set (spesifikasi bagian 6). Kata yang sudah lulus boleh diselipkan sebagai soal mudah (opsional).
9. **Tidak ada penilaian kelulusan terapi.** Aplikasi mencatat respons dan bantuan, tidak menyatakan anak lulus. Kesulitan tidak naik otomatis di versi 1. Wali atau terapis yang mengubah jumlah pilihan dan jarak pengecoh.
10. **Tanpa batas waktu.**

### Validasi generator (wajib sebelum soal dirilis)

- Kartu memiliki ID unik, nama/alias, folder, level, status aktif, status foto dan tinjauan makna. Fungsi/kelas/ciri dapat lebih dari satu, jangan diasumsikan dari folder saja. Gunakan relasi per prompt: benar, ditolak sebagai pengecoh, atau belum ditinjau (tidak boleh dipakai).
- Untuk setiap prompt: pilih satu target aktif yang memenuhi hubungan nama/fungsi/kelas/ciri; pilih 1–3 pengecoh unik dari pool yang telah ditinjau sebagai **jelas tidak memenuhi** prompt. Jangan tampilkan dua target benar. Foto juga harus tidak menampilkan objek jawaban sebagai objek tambahan yang menonjol. Pengecoh dekat hanya untuk makna yang tidak tumpang tindih, setelah ditinjau.
- Tahap 1: cek alias dan istilah umum/spesifik (baju vs seragam/piyama, gelas vs gelas berisi air); hindari gambar yang keduanya masuk label target.
- Tahap 2: pool eksplisit di tabel berikut merupakan contoh kandidat untuk validasi foto dan instruksi, bukan daftar validasi klinis. Tahap 3: anggota kelas dan pengecoh yang dikecualikan diperiksa secara eksplisit.
- Bila tidak cukup kartu valid pada jumlah pilihan yang diatur, lewati soal (catat alasan teknis); jangan paksa memasukkan kartu ambigu atau turunkan jumlah secara otomatis. Beri informasi kepada pendamping jika pool tidak memadai. Bila set target tidak berisi kartu yang punya soal tahap tersebut, tahap itu tidak tersedia.
- Game level: target dari level aktif; game set: target hanya dari set, pengecoh boleh dari pool aktif yang telah ditinjau walau di luar set; level tubuh hanya lewat set kustom. Jangan gunakan kartu personal yang tidak ada di perangkat; pilih soal sesuai kartu yang dapat ditampilkan.
- Uji sebelum rilis: jumlah pilihan tepat, satu jawaban benar, tanpa duplikat, semua foto aktif/berizin, target tidak bocor lewat pengecoh, posisi seimbang, kartu yang dinonaktifkan tidak muncul, tidak ada penilaian lulus. Versi bank soal dan prompt/choice IDs disimpan untuk keterlacakan.

## 4. Tahap 1: Labeling

Template: "Mana [kata]?". Satu soal per kata yang punya foto benda atau ekspresi nyata.

| Level | Folder | Jumlah soal |
|---|---|---|
| 1 | Makan dan minum 11, Mandi dan kebersihan 9, Tidur 5, Pakaian 6, Sekolah 6 | 37 |
| 2 | Hewan 9, Buah 6, Tempat 11 (tempat ibadah hanya yang aktif) | 26 |
| 3 | Perasaan 4 (satu model, hati-hati agar tidak membingungkan, kata dokter) | 4 |
| Di luar level | Tubuh 6 (set kustom) | 6 |
| | **Total maksimal** | **73** |

Tidak ada soal labeling untuk Kegiatan, Kata inti, dan Sifat. Maknanya bergantung pada situasi atau pasangan, bukan satu benda, sehingga belum dirancang.

## 5. Tahap 2: Fungsi

Template: "Mana yang untuk [fungsi]?" atau "Mana yang dipakai [tempat]?". Tersedia di Level 1 dan Level 2. Pengecoh diambil dari kandidat di kolom terakhir (prioritas folder lain), setelah pemeriksaan foto dan makna. Daftar tidak otomatis valid untuk setiap foto; tinjau dahulu.

### Level 1 (30 soal)

| Jawaban benar | Instruksi suara | Kandidat pengecoh aman (tinjau foto) |
|---|---|---|
| sendok | "Mana yang dipakai untuk menyuap nasi?" | sisir, sepatu, bantal, penggaris |
| garpu | "Mana yang dipakai untuk menusuk makanan?" | handuk, topi, bantal, buku |
| gelas | "Mana wadah terbuka yang digunakan untuk minum?" | sisir, sepatu, pensil, bantal |
| botol minum | "Mana wadah minum yang bisa ditutup untuk dibawa?" | sisir, bantal, topi, penghapus |
| piring | "Mana wadah datar untuk menyajikan nasi?" | sisir, sepatu, pensil, kasur |
| nasi | "Mana yang biasa dimakan sebagai makanan pokok bersama lauk?" | sisir, sepatu, pensil, handuk |
| telur | "Mana makanan yang bisa direbus utuh sebelum dikupas?" | tas, sisir, bantal, topi |
| roti | "Mana yang biasa dimakan dengan selai?" | sisir, sepatu, penggaris, handuk |
| susu | "Mana yang biasa diminum saat sarapan?" | kasur, penggaris, sisir, topi |
| air putih | "Mana yang diminum untuk menghilangkan haus?" | pensil, sepatu, bantal, sisir |
| sabun | "Mana yang dipakai untuk membersihkan badan saat mandi?" | pensil, topi, kasur, tas |
| sampo | "Mana yang digunakan untuk keramas?" | pensil, topi, bantal, tas |
| sisir | "Mana yang digunakan untuk menyisir rambut?" | sendok, piring, bantal, penghapus |
| handuk | "Mana yang digunakan untuk mengeringkan badan setelah mandi?" | pensil, topi, gelas, piring |
| sikat gigi | "Mana yang digunakan untuk menyikat gigi?" | sendok, topi, buku, bantal |
| kasur | "Mana tempat untuk berbaring saat tidur?" | pensil, sisir, gelas, topi |
| bantal | "Mana yang digunakan sebagai alas kepala saat tidur?" | pensil, gelas, sendok, tas |
| guling | "Mana yang biasanya dipeluk saat tidur?" | sisir, pensil, gelas, penggaris |
| piyama | "Mana pakaian yang biasa dipakai saat tidur?" | pensil, gelas, sisir, garpu |
| baju | "Mana pakaian yang dipakai menutupi badan bagian atas?" | gelas, sisir, sendok, penggaris |
| topi | "Mana yang dipakai untuk menutup kepala?" | sisir, pensil, gelas, penggaris |
| sepatu | "Mana alas kaki yang dipakai saat berjalan di luar?" | sisir, pensil, gelas, bantal |
| kaos kaki | "Mana yang dipakai pada kaki sebelum memakai sepatu?" | sisir, pensil, gelas, bantal |
| seragam | "Mana pakaian yang biasanya dipakai ke sekolah?" | gelas, sisir, sendok, bantal |
| pensil | "Mana yang dipakai untuk menulis?" | bantal, gelas, sisir, topi |
| penggaris | "Mana yang dipakai untuk mengukur panjang?" | bantal, gelas, sisir, topi |
| penghapus | "Mana yang dipakai untuk menghapus tulisan pensil?" | gelas, sendok, topi, bantal |
| tas | "Mana yang dipakai untuk membawa buku?" | sisir, gelas, sendok, bantal |
| buku | "Mana yang dipakai untuk dibaca?" | sendok, bantal, gelas, sisir |
| kotak makan | "Mana yang dipakai sebagai wadah bekal untuk dibawa?" | sisir, pensil, penggaris, topi |

Tanpa soal fungsi di versi 1: pasta gigi, gayung, ember, keran, selimut, lampu tidur, mangkuk. Fungsinya tumpang tindih dengan benda lain atau sulit dikatakan dalam satu frasa pendek.

### Level 2 (5 soal)

| Jawaban benar | Instruksi suara | Kandidat pengecoh aman (tinjau foto) |
|---|---|---|
| rumah sakit | "Mana tempat untuk mendapatkan perawatan saat sakit?" | apel, kucing, jeruk, burung |
| sekolah | "Mana tempat yang biasa didatangi untuk belajar bersama guru?" | apel, kucing, jeruk, burung |
| kolam renang | "Mana tempat untuk berenang?" | apel, kucing, jeruk, burung |
| taman | "Mana tempat di luar ruangan untuk bermain dan menikmati pepohonan?" | apel, kucing, jeruk, burung |
| rumah | "Mana tempat tinggal sehari-hari?" | apel, kucing, jeruk, burung |

Tempat ibadah tidak diberi soal fungsi, karena beberapa tempat berbagi fungsi yang sama.

Tahap 2 di Level 3 ditunda sampai foto Sifat ada (lihat daftar kata).

## 6. Tahap 3: Kategori

Template: "Mana [kelas]?". Hanya di Level 2, sesuai spesifikasi.

| Instruksi suara | Jawaban benar (bergilir) | Pengecoh | Catatan |
|---|---|---|---|
| "Mana hewan?" | 9 hewan | Buah, tempat, dan benda Level 1 | |
| "Mana buah?" | 6 buah | Hewan dan benda Level 1 | |
| "Mana tempat ibadah?" | Masjid, musala, gereja, pura, vihara, klenteng (hanya yang aktif, satu per soal) | Tempat lain: rumah sakit, sekolah, taman, kolam renang, rumah | Tidak ada kartu "tempat ibadah". Kelas ini hanya dipakai di soal |
| "Mana hewan yang bisa terbang?" | Burung, kupu-kupu, lebah | Kucing, sapi, kambing, ikan | Ayam dan bebek tidak dipakai sebagai pengecoh karena ambigu |

Jumlah: maksimal 24 jawaban benar. Kelas "hewan" dan "buah" mengecualikan seluruh anggota kelas dari pengecoh; tempat ibadah mengecualikan semua tempat ibadah, termasuk yang tidak aktif. Untuk soal terbang, hanya kucing, sapi, kambing, ikan dari daftar tersebut menjadi kandidat; ayam dan bebek tetap dikecualikan. Soal terakhir adalah kelas + ciri/kemampuan, bukan tahap keempat.

**Total maksimum versi 1:** 73 + 35 + 24 = 132 template-target. Jumlah efektif turun bila kartu belum aktif atau pool tidak memenuhi aturan. Kartu orang personal, kata inti, kegiatan, dan sifat belum menambah jumlah soal.

**Bentuk "pilih semua"** (contoh dokter: "cari tujuh hewan yang bisa terbang") butuh lebih banyak hewan terbang daripada 3 yang ada. Ditunda dan menjadi pertimbangan versi berikutnya.

## 7. Pasangan mudah tertukar (pengecoh dekat)

Hanya dipakai di tingkat sulit, tidak di bawaan:

| Pasangan | Alasan |
|---|---|
| apel dan jeruk | Bulat, warnanya bisa mirip (contoh dokter) |
| bantal dan guling | Sama-sama empuk, bentuk mirip |
| sendok dan garpu | Alat makan, bentuk mirip |
| piring dan mangkuk | Wadah makan |
| gelas dan botol minum | Wadah minum |
| susu dan air putih | Sama-sama cairan di gelas |
| sabun dan sampo | Produk mandi |
| sikat gigi dan pasta gigi | Dipakai berpasangan |
| sepatu dan kaos kaki | Sama-sama di kaki |
| kucing dan kambing | Hewan berbulu berkaki empat |

## 8. Umpan balik dan bantuan

1. **Benar pada percobaan pertama:** pujian suara singkat dan animasi kecil. Umpan balik lebih meriah untuk jawaban benar tanpa bantuan daripada yang dibantu.
2. **Salah:** "Coba lagi", tanpa tanda negatif. Jika pilihan lebih dari dua, satu pengecoh dapat memudar sebagai bantuan sampai tersisa dua; jangan menyisakan satu pilihan sebagai keberhasilan mandiri.
3. **Salah lagi ketika dua pilihan tersisa:** aplikasi mencontohkan jawaban benar (misalnya "Ini nasi") sebagai koreksi akhir, bukan respons mandiri; lanjutkan atau berhenti bila anak ingin. Catat bantuan. Pada konfigurasi awal dua pilihan, koreksi akhir dapat dilakukan setelah satu percobaan ulang. Batas percobaan ini rancangan tim dan perlu ditinjau terapis.
4. Tidak ada nilai negatif dan tidak ada kata "salah" yang keras.

Pengurangan pilihan dipakai karena mengurangi medan menjadi dua foto termasuk cara yang dipakai pada anak yang kesulitan. Sorotan tidak diberikan sebelum respons mandiri; penandaan saat koreksi akhir merupakan contoh yang dicatat sebagai bantuan, bukan petunjuk untuk memperoleh skor mandiri (rujukan 1).

## 9. Data yang dicatat per soal

Tanggal, kode anak, sumber (game level atau game set), tahap, versi bank soal, ID prompt/target, daftar ID foto pilihan menurut posisi, konfigurasi jumlah soal/pilihan, **posisi yang dipilih pertama kali**, benar atau salah pada percobaan pertama, jumlah percobaan, apakah dibantu, dan status selesai/berhenti/dilewati. Tidak menyimpan foto personal dalam laporan; catatan observasi wali tidak menjadi data skor game. Disimpan terpisah dari skor terapi (spesifikasi bagian 6), tersimpan lebih dulu di perangkat, lalu dicadangkan saat tersambung.

## 10. Yang masih terbuka

- Suara: rekaman satu penutur atau suara sintetis.
- Batas panjang sesi dan opsi antarmuka diuji; 10 bawaan telah disepakati sebagai usulan tim yang dapat disesuaikan.
- Apakah tingkat kesulitan perlu naik otomatis di versi berikutnya.
- Soal "pilih semua" dan hewan terbang tambahan.
- Tahap 2 untuk kata Sifat.
- Peninjauan seluruh prompt, pool kandidat pengecoh, foto, level, dan umpan balik oleh terapis wicara sebelum uji anak.
- Versi berikutnya: variasi foto untuk satu kata dan pengujian generalisasi ke gambar berbeda (Gray et al., 2024); tidak ditambahkan ke jumlah foto atau soal versi 1.

## Rujukan

1. Grow dan LeBlanc (2013), pedoman mengajar bahasa reseptif: https://pmc.ncbi.nlm.nih.gov/articles/PMC3680153
2. Kodak dan Paden (2015), pelatihan listener berdasarkan fungsi, ciri, dan kelas: https://pmc.ncbi.nlm.nih.gov/articles/PMC4883550
3. Strategi alternatif saat pedoman umum gagal, termasuk medan dua pilihan: https://pmc.ncbi.nlm.nih.gov/articles/PMC6269384
4. Replikasi pengajaran kosakata reseptif pada anak autis di klinik (2024): https://journals.sagepub.com/doi/epub/10.1177/23969415241258699
