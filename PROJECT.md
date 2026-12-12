# PROJECT — AAC Indonesia

**Status:** rancangan MVP, belum diimplementasikan. **Rujukan:** Spesifikasi Produk (PRD) & Alur Pengguna Aplikasi AAC Berbahasa Indonesia, draf revisi rancangan dari catatan konsultasi. Ketentuan produk di bawah mengikuti PRD; detail teknis, formula dan keamanan tambahan adalah usulan implementasi yang harus disetujui tim/pembimbing.

## 1. Konteks dan tujuan
PRD mengidentifikasi kebutuhan alat komunikasi digital lokal berbahasa Indonesia dengan akses yang tidak hanya terbatas pada masa uji coba. Target: anak dengan keterlambatan bicara, ASD, dan kebutuhan komunikasi kompleks/keterbatasan verbal; pendamping/orang tua dan terapis sebagai pengguna dewasa. Aplikasi membantu menyampaikan kebutuhan, merangkai kalimat, latihan pengenalan dan fungsi kata, serta dokumentasi perkembangan verbal. Materi berdasarkan kategori dan kemampuan, bukan umur kronologis. Untuk anak di bawah dua tahun, PRD memprioritaskan kartu fisik; fitur cetak mendukung kebutuhan ini.

AAC berbasis foto tidak otomatis merupakan PECS formal (protokol pertukaran gambar dengan fase dan pelatihan khusus). Jangan mengklaim kesetaraan klinis, diagnosis, terapi otomatis atau pengganti terapis. Game adalah latihan tambahan, bukan pengganti layanan profesional. Komunikasi nonverbal tetap bernilai terlepas dari skor pengucapan.

## 2. Scope dan requirement
| ID | Fitur wajib MVP | Perilaku / acceptance criteria | Pemilik |
|---|---|---|---|
| F01 | Beranda dan akses | Menu Pasien dan Terapis; profil anak terpilih; akses dewasa terotorisasi | A1 |
| F02 | Papan komunikasi | Pilih kategori/level, tampilkan foto dan label, tap kartu bersuara Indonesia | A2 |
| F03 | Sentence builder | Tap menambahkan kartu berurutan; hapus terakhir/individual, reset, putar kalimat; duplikasi kata diperbolehkan | A2 |
| F04 | Catatan/frasa favorit | Simpan kata/kalimat, buka, putar, hapus; bertahan setelah reload per profil | A2 |
| F05 | Mode edit | Pendamping menambah/mengubah label, foto, kategori, level; validasi dan simpan; nonaktifkan kartu tanpa merusak riwayat | A3 |
| F06 | Print | Pilih kartu, preview template A4, cetak foto dan label tanpa elemen navigasi | A3 |
| F07 | Games | Instruksi suara, pilihan foto nyata, feedback lembut, ulang instruksi, tiga tahap, hasil sesi terpisah dari skor verbal | A4 |
| F08 | Target terapi | Pilih 5–10 kata target per anak, tampilkan target aktif dan arsip | A5 |
| F09 | Evaluasi | Pilih tanggal, input 0/1/2 per kata; kosong bukan 0; simpan dan muat ulang | A5 |
| F10 | Rekam jejak | Grafik/tabel tanggal dan skor; persen penguasaan; tandai lulus manual ketika memenuhi aturan 100%, arsip dan ganti target | A5 |

Out of scope: diagnosis ASD, speech recognition otomatis, rekomendasi klinis berbasis AI, marketplace, billing, native app, integrasi rekam medis dan offline sync penuh. Jangan menambahkan fitur tersebut tanpa persetujuan.

## 3. User flow
```mermaid
flowchart TD
 A[Beranda] --> B[Menu Pasien]
 A --> C[Menu Terapis - akses dewasa]
 B --> D[Papan komunikasi]
 D --> E[Pilih kategori atau level]
 E --> F[Tap foto - suara dan susun kalimat]
 F --> G[Putar / simpan frasa]
 B --> H[Edit kartu - akses pendamping]
 B --> I[Cetak kartu - akses pendamping]
 B --> J[Games]
 J --> K[Labeling / functioning / lanjut]
 C --> L[Pilih profil anak]
 L --> M[Target 5-10 kata]
 M --> N[Evaluasi per tanggal]
 N --> O[Skor 0-2 dan riwayat]
 O --> P{Memenuhi aturan lulus?}
 P -->|Ya, konfirmasi terapis| Q[Arsip dan ganti target]
 P -->|Belum| M
```
Rute usulan: `/`, `/patient/board`, `/patient/favorites`, `/patient/edit`, `/patient/print`, `/patient/games`, `/therapist/targets`, `/therapist/session`, `/therapist/history`. A1 menentukan mekanisme profil aktif dan guard; fitur tidak membuat router global sendiri.

## 4. Konten dan standar foto
- Kategori: kata inti, kebutuhan, perasaan, hewan, buah, makanan, aktivitas harian, benda sehari-hari, tempat spesifik; kata sifat dapat dikelompokkan sebagai kategori/level sesuai PRD.
- Prioritas: makan (nasi, sendok, piring), mandi (sabun, sikat gigi), tidur (kasur, bantal, guling). Contoh kata inti: saya, mau, tidak, lagi, selesai, tolong (daftar usulan, perlu kurasi).
- Foto nyata resolusi tinggi, objek jelas, tidak menggunakan ilustrasi, emoji, simbol abstrak sebagai pengganti kartu. Kata inti abstrak yang sulit divisualisasikan perlu review terapis, bukan foto asal.
- Perasaan: satu model yang sama untuk senang, sedih, marah; izin penggunaan model. Tempat: foto spesifik masjid, gereja, rumah sakit, kolam renang, bukan simbol generik.
- Manifest aset: card ID, label, sumber/URL, fotografer, lisensi, izin model jika perlu, tanggal verifikasi, lokasi file. Foto kustom disimpan privat; tidak dimasukkan ke repo. Jangan menganggap hasil pencarian gambar bebas hak cipta.
- Level kosakata (mis. benda lalu sifat) berbeda dari tahap game; jangan memakai satu enum untuk keduanya. Urutan dan jumlah kartu belum ditetapkan PRD; tim kurasi katalog starter dengan pembimbing.

## 5. Games
| Tahap | Contoh instruksi | Jawaban |
|---|---|---|
| Labeling | Tunjuk nasi | Foto nasi |
| Functioning | Tunjuk alat yang digunakan untuk menulis | Foto pensil |
| Lanjut | Tunjuk hewan yang bisa terbang | Foto burung |

Soal memiliki ID, stage, prompt Indonesia, correctCardId, optionCardIds; tepat satu jawaban benar dalam opsi. Acak posisi opsi tanpa mengubah jawaban. Hindari distractor ambigu; terima input satu kali per attempt; beri kesempatan mencoba kembali. Hasil game bukan skor kemampuan mengucapkan kata dan tidak mengubah status lulus terapi. Tidak ada batas waktu wajib atau penguncian komunikasi.

## 6. Penilaian terapis
| Skor | Kriteria PRD |
|---|---|
| 2 | Mengucapkan kata target dengan benar |
| 1 | Pengucapan belum sempurna/sebagian suku kata |
| 0 | Belum mampu mengucapkan kata target |
| null | Belum dinilai (tambahan implementasi, bukan skor) |

PRD menyebut persentase akhir dan kelulusan 100% tetapi tidak menentukan rumus/periode. Usulan MVP: untuk setiap target aktif, persentase = jumlah skor valid / (2 × jumlah observasi valid) × 100%; tanpa observasi tampilkan `Belum dinilai`, bukan 0%. Gunakan periode target yang ditampilkan jelas. Contoh skor 2,1,2 → 83,33%. Skor 2,2 → 100%. Jangan membulatkan 99,9 menjadi lulus; syarat matematis seluruh observasi bernilai 2. Terapis menandai lulus manual; jumlah minimum observasi/aturan recall perlu konfirmasi pembimbing. Kelemahan formula kumulatif: skor awal rendah dapat membuat 100% tidak tercapai meski kemampuan membaik; sebelum penggunaan klinis sepakati apakah memakai jendela evaluasi terakhir atau siklus baru. Jangan diam-diam menghapus skor lama. Grafik mempertahankan riwayat dan tanggal. Skor ini hanya untuk pengucapan, bukan penilaian kemampuan komunikasi menyeluruh.

## 7. Kontrak data usulan
Semua ID UUID; timestamp ISO; tanggal observasi `YYYY-MM-DD` lokal; field TS camelCase, database snake_case dengan mapper A1. Semua operasi async; kesalahan ditampilkan, bukan ditelan.

| Entitas | Field utama / aturan |
|---|---|
| profiles | id, user_id (auth), role adult/caregiver/therapist (role ditetapkan server) |
| children | id, display_name (dummy/pseudonim) |
| child_access | child_id, user_id, permission caregiver/therapist; unique pair |
| categories | id, name, sort_order |
| cards | id, child_id nullable (global jika null), label, category_id, level, image_path, audio_path nullable, active, created_at |
| favorites | id, child_id, title, tokens JSON array of {cardId,labelSnapshot}, created_at |
| questions | id, stage, prompt, correct_card_id, option_card_ids, active |
| game_attempts | id, child_id, question_id, selected_card_id, is_correct, created_at |
| therapy_targets | id, child_id, card_id, label_snapshot, status active/passed/archived, started_at, ended_at; max one active per child/card |
| observations | id, target_id, observed_on, score 0/1/2, observer_id, created_at; unique target/date untuk MVP |

Global cards read-only untuk pengguna biasa; edit global menjadi salinan profil (tidak mengubah global). Filter active untuk papan; histori tetap dapat dibaca. Frasa menyimpan snapshot label agar tetap dapat diputar jika kartu dinonaktifkan. Catat izin/lisensi aset di manifest. Data persisten via Supabase, state UI lokal hanya untuk susunan kalimat sementara.

Kontrak service TypeScript (nama konseptual, A1 mengimplementasi dan membekukan signature):
```ts
// Repository methods return Promise<T>; failures throw typed AppError.
listCards(childId, filters)
listCategories()
createCard(childId, input)
updateCard(childId, cardId, input) // may return cloned card
archiveCard(childId, cardId)
listFavorites(childId)
saveFavorite(childId, input)
deleteFavorite(childId, favoriteId)
listQuestions(stage)
recordAttempt(childId, input)
listTargets(childId)
createTargetSet(childId, cardIds)
saveObservations(childId, date, entries)
listObservations(childId, targetId)
markTargetPassed(childId, targetId)
replaceTarget(childId, oldTargetId, newCardId)
speak(text, audioPath?) // shared audio service; no overlapping utterances
stopSpeech()
```
A1 menyediakan typed repository interfaces, mock untuk tes dan adapter nyata. Operasi target set/replacement dan bulk scoring harus atomic di backend; validasi skor, jumlah target aktif, akses dan syarat lulus di server juga. Modul tidak memakai query Supabase langsung selain adapter yang disetujui.

## 8. Privasi dan keamanan
Gunakan data sintetis untuk demo. Akun dewasa dan akses profil per relasi child_access; RLS semua tabel sensitif, storage private dan signed URL untuk foto personal; tidak ada public listing foto anak. Terapis saja mengubah skor/target; caregiver mengedit kartu dan favorit profil yang diberi akses; komunikasi/game berjalan dalam konteks profil yang diizinkan. Jangan izinkan self-assign role atau akses anak. Uji akses dengan dua profil berbeda dan akun tidak sah. Tidak perlu kamera, mikrofon atau identitas lengkap. Sebelum penggunaan nyata, butuh persetujuan orang tua, kebijakan retensi/penghapusan dan review keamanan/etik. Tidak ada klaim kepatuhan hukum atau klinis otomatis.

## 9. Uji penerimaan end-to-end
| ID | Skenario | Hasil |
|---|---|---|
| T01 | Pilih kebutuhan, tap saya–mau–makan | Foto muncul, audio berfungsi, kalimat berurutan |
| T02 | Simpan frasa lalu reload | Frasa dapat dibuka dan dibunyikan |
| T03 | Tambah foto sah, edit, nonaktifkan | Board berubah; histori tidak hilang; file salah ditolak |
| T04 | Pilih kartu dan cetak | A4 menampilkan hanya kartu dan label, tidak terpotong |
| T05 | Selesaikan tiga stage game | Feedback sesuai, hasil tercatat, target terapi tidak berubah |
| T06 | Buat target 5 kata, nilai tanggal berbeda | Skor 0/1/2 tersimpan; input kosong tidak menjadi nol |
| T07 | Target memenuhi aturan 100% | Terapis bisa menandai lulus dan mengganti; histori tetap ada |
| T08 | Akses tanpa izin, manipulasi child_id atau skor | Backend menolak; tidak ada kebocoran |
| T09 | Audio tidak tersedia, jaringan gagal | Pesan jelas, tidak ada sukses palsu, teks tetap tersedia |
| T10 | Ponsel dan tablet | Navigasi, tombol, fokus dan layout dapat digunakan |

## 10. Keputusan terbuka sebelum demo
Konfirmasi formula/periode kelulusan dan jumlah recall; kurasi foto dan kata abstrak; browser/perangkat sasaran serta kualitas suara Indonesia; template cetak; siapa yang memberi akses terapis. A1 mencatat keputusan hasil review di PR PROJECT.md. Spesifikasi ini tidak menggantikan PRD atau validasi pembimbing.
