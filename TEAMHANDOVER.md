# TEAM HANDOVER — 5 Anggota AAC Indonesia

Baca [README.md](README.md) dan [PROJECT.md](PROJECT.md) terlebih dahulu. Pembagian berbasis fitur vertikal (UI + business logic + tes) agar semua anggota berkontribusi pada kode dan konflik merge minimal. A1 menyiapkan fondasi, bukan mengerjakan ulang seluruh modul anggota lain.

## 1. Pembagian kerja
| Anggota | Peran | Branch | Deliverable utama | Reviewer utama |
|---|---|---|---|---|
| A1 | Tech lead, platform & integrasi | feat/platform | Scaffold, auth, profil, routing, design system, database/RLS, repository, speech, CI/deploy | A5 + A2 |
| A2 | Patient communication | feat/communication | Board, filter, sentence builder, suara, favorit | A3 |
| A3 | Content & card management | feat/card-management | Katalog foto berlisensi, edit, upload, print A4 | A2 |
| A4 | Interactive learning | feat/games | Bank soal, tiga tahap, audio instruksi, feedback, hasil | A3 |
| A5 | Therapist module | feat/therapist | Target, sesi, skor, persentase, grafik, kelulusan | A1 |

A1 review integrasi semua PR. Reviewer tidak menggantikan pemilik modul; perubahan lintas modul disepakati dahulu. Semua anggota menggunakan akun GitHub masing-masing dan commit identitas sendiri.

## 2. Tahapan handover
| Gate | Output | Syarat lanjut |
|---|---|---|
| G0 | Scope, rute, ownership, desain, kontrak data disepakati | Semua anggota baca dokumen dan menyetujui keputusan terbuka yang memblokir |
| G1 | PR fondasi A1 | Scaffold, shared interfaces, mock dan schema, script tes, route shell, auth/RLS ditinjau dan merge |
| G2 | PR modul A2–A5 | Masing-masing bekerja dari main terbaru; A3/A4 koordinasi katalog dan bank soal; A5 uji aturan skor |
| G3 | Integrasi | A1 + pemilik modul menjalankan skenario T01–T10; bug ditangani lewat branch fix dan PR |
| G4 | Demo | Build, preview, data dummy, lisensi, keamanan, audio dan print lolos; limitasi tercatat |

A2–A5 boleh merancang tes, konten, dan UI sebelum G1, tetapi jangan membuat project/framework kedua. Jangan mengubah kontrak shared secara diam-diam. Jika interface belum tersedia, ajukan perubahan ke A1; gunakan mock yang kompatibel untuk tes sementara.

## 3. Git workflow — WAJIB UNTUK SEMUA ANGGOTA
**Compare dulu sebelum commit, kemudian Compare & Pull Request sebelum merge. Jangan langsung commit/push ke main.** GitHub PR membutuhkan commit pada branch yang sudah di-push. Untuk memenuhi maksud review sebelum commit, lakukan local diff dan minta review perubahan terlebih dahulu jika menyentuh kontrak shared. Jika PR draft sudah ada, cek PR tersebut sebelum menambah commit.

### Sebelum mulai
```bash
git status
git switch main
git pull --ff-only origin main
git switch -c feat/<modul>
```
Jika branch sudah ada, `git switch feat/<modul>`; jangan membuat branch ulang. Pastikan working tree bersih sebelum berpindah.

### Sebelum commit — checkpoint wajib
```bash
git fetch origin
git status --short
git diff
git diff --cached
git diff origin/main...HEAD
```
Periksa file baru dengan membukanya karena `git diff` tidak menampilkan file untracked. Pastikan hanya perubahan modul sendiri, tidak ada secret, file besar tak perlu, atau data anak. Jika main berubah, sinkronkan sebelum pengujian/PR (simpan perubahan lokal secara aman dulu bila diperlukan). Jangan overwrite kerja anggota lain.
```bash
git add <path-file-sendiri>
git diff --cached
npm run lint
npm run typecheck
npm run test
npm run build
git commit -m "feat(<modul>): <ringkasan>"
git push -u origin feat/<modul>
```
Jangan melakukan commit otomatis jika user belum memeriksa diff. Jangan melakukan push tanpa persetujuan pemilik branch.

### Compare & Pull Request
1. Buka GitHub repository → **Compare & pull request** (atau Pull requests → New pull request).
2. Base = `main`, compare = branch fitur sendiri. Periksa commits dan Files changed; pastikan tidak ada file anggota lain yang tertimpa.
3. Buat draft PR jika belum siap; isi template di bawah. Minta review anggota sesuai tabel dan A1. Setelah tes lolos, mark ready for review.
4. Bila ada konflik, jalankan `git fetch origin` lalu `git merge origin/main` di branch fitur yang bersih. Diskusikan konflik bersama pemilik file; jangan asal memilih ours/theirs. Tes kembali, review diff, commit/push hasil resolusi bila diperlukan.
5. Merge hanya setelah approval manusia dan CI lolos. A1/maintainer melakukan merge; untuk mempertahankan atribusi commit asli, gunakan merge commit bila repository mengizinkan. Setelah merge, semua anggota pull main terbaru.

Dilarang: direct push main, force push, reset --hard untuk membuang pekerjaan orang lain, commit secret, menghapus modul lain, mengubah schema tanpa koordinasi, auto-merge oleh AI, atau melaporkan tes lolos tanpa bukti. Aktifkan required review dan status checks bila tersedia.

### Template PR (salin ke deskripsi)
```markdown
## Tujuan dan scope
- Requirement ID:
- Modul/branch:

## Perubahan
- ...

## Verifikasi
- [ ] Sudah compare terhadap origin/main
- [ ] Review staged diff sebelum commit
- [ ] Lint/typecheck/unit test/build lolos (lampirkan hasil)
- [ ] Uji manual alur fitur (screenshot bila relevan, tanpa data pribadi)
- [ ] Tidak ada secret/data anak/asset tanpa lisensi
- [ ] Kontrak shared tidak diubah atau telah disetujui

## Integrasi dan risiko
- Dependency / migration:
- Limitasi atau tes yang belum dijalankan:
- Reviewer:
```

## 4. Prompt untuk lima anggota
Salin prompt sesuai nomor ke coding agent masing-masing (mis. Codex/Antigravity). Jalankan di clone lokal yang benar; agent harus membaca repository aktual, bukan mengasumsikan scaffold sudah tersedia. Setiap prompt berdiri sendiri dan mengandung batas tugas serta checkpoint Git.

### Prompt A1 — Platform dan integrasi
```text
Baca README.md, PROJECT.md, TEAMHANDOVER.md dan inspect repository aktual (git status, branch, tree, existing code). Saya A1, pemilik platform pada feat/platform. Buat fondasi React TypeScript Vite, routing pasien/terapis, profil aktif, auth dewasa dan guard, shared UI/design tokens, Supabase schema/migration/seed dummy, RLS + private storage, typed repository interfaces/mock/adapter dan speech service Indonesia. Tambahkan script lint/typecheck/test/test:e2e/build serta CI dan .env.example. Ikuti kontrak PROJECT.md; dokumentasikan signature aktual dan perubahan yang perlu persetujuan. Uji role dan isolasi dua profil; jangan masukkan secret/data anak. Jangan implementasi penuh modul A2–A5. Jika repo belum scaffold, inisialisasi tanpa menimpa docs. Berikan route shell agar modul dapat dipasang. Jalankan tes yang tersedia, laporkan hasil aktual dan blocker. Sebelum commit lakukan git fetch, status, diff, staged diff dan compare origin/main...HEAD; tampilkan daftar file/perubahan untuk review manusia. STOP sebelum commit/push. Setelah saya setuju, commit hanya di branch sendiri, push setelah izin, lalu siapkan Compare & Pull Request ke main dengan template dan reviewer A5+A2; jangan merge otomatis/direct push main. Jangan mengarang hasil tes.
```
**Handover:** daftar rute, interface dan contoh penggunaan, migration/seed, env setup, laporan CI, mock, instruksi akun dummy; catat aturan keamanan dan keterbatasan audio. Acceptance F01, T08, T09 serta fondasi T10.

### Prompt A2 — Papan komunikasi dan favorit
```text
Baca README.md, PROJECT.md, TEAMHANDOVER.md dan inspect repository aktual. Saya A2, feat/communication, hanya src/features/communication dan tes terkait. Sinkronkan dengan main setelah PR platform; pakai typed repository, active child context, design tokens dan speech service A1, bukan backend/router baru. Implementasikan F02–F04: filter kategori/level, kartu foto nyata berlabel Indonesia, tap mengeluarkan suara dan menambah token berurutan, hapus/reset/putar kalimat, simpan/buka/putar/hapus favorit per profil dengan persistensi. Jangan batasi komunikasi berdasarkan skor/game. Tangani empty/loading/error dan voice unavailable; tes duplikasi kata, reload favorit dan alur T01–T02. Jangan mengedit katalog, games, terapi atau file shared tanpa persetujuan. Jalankan lint/typecheck/test/build dan laporkan bukti serta blocker. Sebelum commit lakukan fetch/status/diff/staged diff/compare origin/main...HEAD, tampilkan file dan diff ringkas, STOP untuk review manusia. Setelah izin, commit di branch sendiri, push setelah izin, siapkan Compare & Pull Request ke main dengan reviewer A3+A1; jangan merge otomatis atau direct push main.
```
**Handover:** komponen board, sentence builder, favorite persistence, kontrak integrasi kartu, tes T01–T02; demonstrasi navigasi dan audio.

### Prompt A3 — Katalog foto, edit dan print
```text
Baca README.md, PROJECT.md, TEAMHANDOVER.md dan inspect repository aktual. Saya A3, feat/card-management, hanya modul card-management, public/cards dan tes terkait. Pakai shared repository/guard A1. Kurasi katalog starter foto nyata sesuai PRD (kata benda sehari-hari, makan/mandi/tidur, kategori lain, perasaan satu model, tempat spesifik), manifest sumber/lisensi/izin; jangan gunakan ilustrasi atau gambar yang hak pakainya belum jelas. Koordinasikan card ID dengan A4/A5 dan seed dengan A1. Implementasikan F05–F06: tambah/edit foto, label, kategori/level, validasi file, private upload, salinan kartu global per profil, nonaktifkan tanpa menghapus histori, pilih kartu dan preview/cetak A4 tanpa UI navigasi. Tangani kegagalan upload dan simpan; uji T03–T04 dan izin pendamping. Jika foto belum tersedia, laporkan gap dan jangan menyamarkan placeholder sebagai aset final. Jangan mengubah modul lain. Jalankan tes yang tersedia, laporkan hasil. Sebelum commit fetch/status/diff/staged diff/compare origin/main...HEAD; tampilkan perubahan, STOP sebelum commit/push untuk review. Setelah izin commit di branch sendiri, push setelah izin, siapkan Compare & Pull Request ke main, reviewer A2+A1. Jangan merge otomatis/direct push main.
```
**Handover:** manifest aset, daftar ID stabil, editor dan print, contoh hasil print A4, tes serta daftar foto belum terverifikasi.

### Prompt A4 — Games interaktif
```text
Baca README.md, PROJECT.md, TEAMHANDOVER.md dan inspect repository aktual. Saya A4, feat/games, hanya src/features/games dan tes terkait. Gunakan katalog ID A3, shared repository dan speech service A1. Implementasikan F07: labeling, functioning, tahap lanjut; bank soal Indonesia dengan satu jawaban benar dan pilihan foto nyata; acak posisi opsi, ulang instruksi suara, feedback ramah tanpa hukuman, retry, rekam attempt per profil. Jangan mengubah target/skor verbal terapis, jangan mengunci papan komunikasi. Validasi bank soal agar pilihan tidak ambigu, cegah double-submit, tangani error dan audio unsupported. Uji ketiga tahap, mapping jawaban setelah shuffle, persistensi dan T05. Seed bank soal dikoordinasikan dengan A1/A3. Jangan mengubah file shared tanpa persetujuan. Jalankan tes dan laporkan bukti/blocker. Sebelum commit fetch/status/diff/staged diff/compare origin/main...HEAD, tampilkan perubahan, STOP untuk review manusia. Setelah izin commit di branch sendiri, push setelah izin, siapkan Compare & Pull Request ke main dengan reviewer A3+A1; jangan merge otomatis/direct push main.
```
**Handover:** bank soal per tahap, aturan validasi, pemetaan card ID, hasil sesi, tes T05; catat konten yang perlu validasi terapis.

### Prompt A5 — Menu terapis
```text
Baca README.md, PROJECT.md, TEAMHANDOVER.md dan inspect repository aktual. Saya A5, feat/therapist, hanya src/features/therapist dan tes terkait. Gunakan profil, auth/guard dan typed repository A1, katalog ID A3. Implementasikan F08–F10: pilih 5–10 target aktif, tanggal evaluasi, input skor 0/1/2 dan belum dinilai (null), simpan/reload, grafik dan tabel riwayat, persen per target sesuai formula usulan PROJECT.md yang diberi label periode, konfirmasi lulus manual ketika syarat 100% terpenuhi, arsip dan ganti target tanpa menghapus riwayat. Koordinasikan transaksi/validasi server dengan A1; jangan bypass RLS. Jangan mengarang aturan klinis: catat formula dan minimum recall masih perlu konfirmasi. Uji 2,1,2=83,33%, 2,2=100%, tanpa observasi, nol vs null, nilai invalid, batas target, akses lintas profil dan T06–T08. Jangan mengubah modul lain tanpa persetujuan. Jalankan tes, laporkan bukti/blocker. Sebelum commit fetch/status/diff/staged diff/compare origin/main...HEAD, tampilkan perubahan dan STOP sebelum commit/push untuk review manusia. Setelah izin commit di branch sendiri, push setelah izin, siapkan Compare & Pull Request ke main dengan reviewer A1; jangan merge otomatis/direct push main.
```
**Handover:** UI target/evaluasi/riwayat, fungsi skor teruji, skenario penggantian target, keterbatasan aturan klinis dan hasil tes.

## 5. Format laporan handover tiap anggota
```markdown
Anggota / branch / PR URL:
Requirement selesai:
File utama dan perubahan kontrak:
Cara menjalankan / demo:
Hasil tes aktual (command + hasil):
Dependency atau migration:
Bugs, limitasi, pekerjaan belum selesai:
Reviewer dan status approval:
```

## 6. Checklist integrasi akhir
- [ ] A1: semua rute mengarah ke modul nyata, build dan preview berfungsi, role/RLS diuji.
- [ ] A2: kartu, audio, kalimat dan favorit bekerja dengan data backend yang sama.
- [ ] A3: foto berlisensi, edit tampil di board, print diuji pada browser target.
- [ ] A4: game tiga tahap dengan katalog yang sama; hasil terpisah dari skor terapis.
- [ ] A5: target 5–10, riwayat, persentase dan penggantian target bekerja; tidak ada akses lintas profil.
- [ ] Semua: tes penerimaan PROJECT.md, review PR, dokumentasi keterbatasan, data dummy saja.

Tidak ada status checklist yang dianggap selesai sampai ada bukti pengujian. Seluruh prompt meminta review manusia sebelum commit/push dan tidak mengotorisasi agent untuk merge sendiri.
