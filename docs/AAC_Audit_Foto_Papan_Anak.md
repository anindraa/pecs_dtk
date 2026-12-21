# Audit foto bawaan papan komunikasi

Audit mencocokkan 193 ID kartu unik dari `data.js` dan `belajar-data.js` dengan pemetaan foto yang digunakan aplikasi. Seluruh 132 JPEG dalam `assets/Foto/` berhasil dibuka dan ditinjau secara visual. Folder `foto/` belum berisi JPEG bawaan. Audit ini mencakup aset repo, di luar foto personal pada perangkat masing-masing.

| Hasil untuk kartu aktif | Jumlah |
| --- | ---: |
| Memiliki pemetaan ke berkas JPEG yang tersedia | 139 |
| Belum memiliki foto bawaan | 54 |
| Total ID unik | 193 |

Sebanyak 139 pemetaan aktif menggunakan 130 berkas karena beberapa konteks memakai foto yang sama. Status ketersediaan foto tidak mencakup verifikasi sumber, lisensi, atau izin model.

## Kartu tanpa foto bawaan

Tabel memakai awalan kategori dan akhiran ID kartu. Contohnya, `inti` dan `bantu` merujuk pada ID `inti-bantu`.

| Awalan | Jumlah | Akhiran ID |
| --- | ---: | --- |
| `inti` | 20 | `bantu`, `berhenti`, `bisa`, `buka`, `butuh-bantuan`, `di`, `ini`, `itu`, `ke`, `lagi`, `mau`, `selesai`, `sudah`, `terima-kasih`, `tidak`, `tidak-mau`, `tidak-suka`, `tolong`, `tunggu`, `ya` |
| `kegiatan` | 5 | `ambil`, `buka`, `mau-istirahat`, `mau-main`, `mengantuk` |
| `makanan` | 2 | `haus`, `lapar` |
| `orang` | 1 | `kakak` |
| `perasaan` | 1 | `mau-dipeluk` |
| `sehat` | 5 | `nyeri`, `panggil-perawat`, `pusing`, `sakit`, `sesak-napas` |
| `sekolah` | 2 | `penggaris`, `tugas` |
| `sifat` | 7 | `basah`, `dingin`, `habis`, `kering`, `kotor`, `panas`, `penuh` |
| `tempat` | 2 | `ke-toilet`, `mau-pulang` |
| `tubuh` | 9 | `gigi`, `hidung`, `kaki`, `kepala`, `mata`, `mulut`, `perut`, `tangan`, `telinga` |

`alatmakan-kotak-makan` kini memakai foto kotak makan dari kategori Sekolah. `pakaian-kaos-kaki` memakai foto kaos kaki dari kategori Sekolah. Foto stok lain yang menunjukkan aktivitas serupa tetap tidak dipetakan jika maknanya berbeda. Contohnya, seseorang sedang makan tidak langsung menyampaikan rasa lapar.

## Foto yang perlu penggantian atau tinjauan

| ID kartu | Temuan dan tindak lanjut |
| --- | --- |
| `inti-sakit` | Memakai foto yang sama dengan Demam. Cari contoh sakit secara umum supaya kedua pesan dapat dibedakan. |
| `inti-suka` | Memakai foto yang sama dengan Senang. Cari contoh seseorang menyatakan suka terhadap benda atau kegiatan. |
| `orang-adik` | Bayi di timbangan memperlihatkan usia dan situasi pemeriksaan. Foto personal dapat menunjukkan siapa adik yang dimaksud. |
| `orang-bapak`, `orang-papa` | Dua berkas berisi gambar identik seorang pria dengan laptop. Gambar tidak memberi petunjuk peran bapak atau papa. |
| `orang-ibu`, `orang-mama` | Dua berkas berisi gambar identik seorang ibu menggendong bayi. Pertahankan contoh di kartu Mama dan tampilkan kartu Ibu bila tersedia foto personal. |
| `sifat-besar`, `sifat-kecil`, `sifat-bersih` | Foto gajah, semut, dan tindakan cuci tangan dapat dibaca sebagai nama objek atau kegiatan. Untuk papan Anak, kategori Kata Sifat tersedia setelah Wali mengaktifkannya. Media latihan yang sudah ada tetap tercatat pada ID yang sama. |
| `perasaan-bosan`, `perasaan-bingung`, `perasaan-lelah`, `perasaan-malu` | Pose kepala dan tangan dapat ditafsirkan lebih dari satu cara. Tinjau konsistensi contoh ekspresi bersama pendamping. |
| `kegiatan-cuci`, `kegiatan-gosok`, `kegiatan-pakai` | Foto memperlihatkan contoh sempit yang tetap sesuai dengan kata kerja, masing-masing cuci tangan, gosok gigi, dan pakai baju. |
| `perasaan-sayang` | Gestur hati adalah contoh simbolis. Watermark terlihat dan sumber perlu diperiksa. |
| `hewan-kucing`, `makanan-nasi`, `orang-dokter`, `sehat-obat`, `sekolah-tas`, `tempat-sekolah` | Ada tanda atribusi atau watermark pada pratinjau. Makna objek sesuai. Periksa sumber dan hak pakai sebelum aset dianggap lolos audit lisensi. |

Enam ID dalam lima baris pertama dikeluarkan dari sajian foto bawaan papan Anak. Foto yang diunggah Wali lewat **Kartu & Cetak → Atur Kartu & Foto** dapat menampilkan kembali kartu tersebut. Kartu tanpa foto yang dapat dimuat juga dikeluarkan dari grid Anak. ID, label, dan cakupan data master tetap tersedia untuk penyuntingan serta referensi data lama.

## Duplikasi dan kompatibilitas

- Enam baris ganda berasal dari daftar soal yang menambahkan kembali `sifat-besar`, `sifat-kecil`, `sifat-panas`, `sifat-dingin`, `sifat-bersih`, dan `sifat-kotor`. Data master menyimpan satu kartu per ID dan bank soal mempertahankan metadata Level 3 pada keenam ID.
- Daftar kategori tambahan juga mendefinisikan ulang Alat Makan dan Kata Sifat. Papan dan pintasan kini memakai satu entri master per kategori.
- Nama yang sama pada konteks berbeda tetap memakai ID masing-masing. Contohnya, Ayam atau Ikan pada Hewan dan Makan & Minum mempunyai makna visual berbeda. Baju, piyama, dan perlengkapan sekolah dapat dipakai di lebih dari satu rutinitas.
- Tampilan Kata Sifat disetel melalui **Wali → Kartu & Cetak** untuk profil aktif pada perangkat ini. Preferensi ini tersimpan terpisah dari target, favorit, dan riwayat evaluasi.
