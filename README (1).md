# AAC Indonesia — Development Guide

Aplikasi komunikasi augmentatif dan alternatif (AAC) berbasis kartu foto nyata dan suara Bahasa Indonesia, terinspirasi pendekatan komunikasi gambar untuk anak dengan ASD dan keterbatasan verbal. Ini prototipe akademik, bukan implementasi protokol PECS formal atau pengganti terapis.

## 1. Dokumen utama
- [PROJECT.md](PROJECT.md): sumber kebenaran kebutuhan produk, alur, data, dan acceptance criteria.
- [TEAMHANDOVER.md](TEAMHANDOVER.md): pembagian lima anggota, kontrak integrasi, prompt dan workflow Git.
- Jika ada konflik, gunakan PRD asli dan keputusan tim yang tercatat; perubahan scope harus disetujui melalui PR.

## 2. Stack usulan (belum diinisialisasi)
| Lapisan | Teknologi | Alasan |
|---|---|---|
| Frontend | React + TypeScript + Vite | Modular, responsif, satu codebase web |
| Routing | React Router | Pemisahan menu pasien dan terapis |
| Styling | CSS modules + design tokens | Konsistensi antarmuka |
| Backend | Supabase PostgreSQL, Auth, Storage | Persistensi, akses per pengguna, foto kustom |
| Audio | Web Speech API (`id-ID`), opsi audio rekaman | Suara tanpa model ML; dukungan browser perlu diuji |
| Testing | Vitest, React Testing Library, Playwright | Unit, integrasi, end-to-end |
| Deployment | Vercel + Supabase | Demo web HTTPS |

Web responsif untuk tablet/ponsel sebagai MVP; PWA/offline penuh dan aplikasi native tidak termasuk scope awal. Tidak perlu AI/ML untuk skoring atau games. Semua pilihan teknologi ini usulan tim, bukan syarat PRD.

## 3. Struktur repository yang disepakati sebelum coding
```text
README.md
PROJECT.md
TEAMHANDOVER.md
.env.example
package.json
src/
  app/                 # router, shell, providers (A1)
  components/          # shared UI (A1)
  lib/                 # supabase, auth, speech, repository (A1)
  types/               # shared contracts (A1)
  features/
    communication/     # A2
    card-management/   # A3
    games/             # A4
    therapist/         # A5
  styles/              # tokens dan global styles (A1)
public/cards/          # aset kurasi A3
supabase/migrations/   # A1, perubahan via PR kontrak
supabase/seed.sql      # A1, koordinasi A3/A4
tests/e2e/             # tiap anggota memiliki file tes sendiri
```
Folder di atas rencana, belum tersedia. `tests/e2e/` berada di root.

## 4. Setup lokal (A1 saja untuk inisialisasi pertama)
Prasyarat: Git, Node.js LTS yang kompatibel dengan versi Vite yang dipilih, npm, akun Supabase untuk integrasi.

A1 menginisialisasi project di repository yang telah berisi dokumentasi (scaffold di direktori sementara lalu pindahkan file tanpa menimpa dokumentasi), memasang router, Supabase client dan test runner. Pin dependency dengan lockfile; tambahkan script `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `build`. Buat `.env.example` tanpa secret dan `.gitignore`.

Setelah PR fondasi di-merge, semua anggota menjalankan:
```bash
git clone <URL_REPOSITORY>
cd <NAMA_REPOSITORY>
npm ci
cp .env.example .env.local
npm run dev
```
Windows PowerShell: `Copy-Item .env.example .env.local`.

Variabel klien:
```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```
Jangan memasukkan service-role key, token, data anak atau foto pribadi ke Git. Terapkan migration dan seed dummy ke Supabase development project melalui workflow A1. Gunakan akun dummy yang diberi akses pada profil dummy. Jika backend belum tersedia, mock adapter harus jelas ditandai dan tidak boleh diam-diam menggantikan backend pada demo final.

## 5. Prinsip UI dan aksesibilitas
- Foto nyata, label Bahasa Indonesia, tombol besar (target minimal 48×48 CSS px), kontras jelas, navigasi konsisten; tidak mengandalkan warna saja.
- Papan komunikasi harus mudah dijangkau dan tidak dikunci oleh hasil game atau skor verbal. Hindari animasi berlebihan, suara otomatis di luar aksi pengguna, dan hukuman untuk jawaban salah.
- Tablet landscape dan ponsel portrait; keyboard/focus dan label aksesibel untuk pendamping.
- Gunakan satu speech service; periksa voice Indonesia, tangani error/unsupported secara terlihat, jangan menjanjikan dukungan semua perangkat. Uji audio pada perangkat target.
- Pengaturan edit, cetak, dan terapis hanya untuk akun dewasa yang berwenang. Jangan menyamakan pilihan menu dengan otorisasi backend.

## 6. Alur kerja pengembangan
1. A1 membuka PR fondasi; anggota lain meninjau kontrak di PROJECT.md dan menyiapkan rencana modul, tanpa membuat scaffold kedua.
2. Setelah fondasi merge, A2–A5 bekerja paralel di branch sendiri. A3 dan A4 menyepakati katalog kartu dan ID seed; A5 memakai ID kartu yang sama.
3. Setiap anggota membuat unit/integration test, cek loading/empty/error, lalu PR ke main. Perubahan kontrak shared melalui A1 dengan persetujuan pemilik modul terdampak.
4. Integrasi: uji alur lengkap pasien, latihan, terapis, persistensi setelah reload, batas akses, audio dan print. A1 menjalankan build/CI sebelum release demo.

## 7. Git workflow wajib
**Compare sebelum commit; Compare & Pull Request sebelum merge.** GitHub PR normal membutuhkan commit yang sudah di-push. Maka urutan literal PR sebelum commit pertama tidak dapat diterapkan; draft PR awal dapat digunakan jika branch sudah memiliki commit.

```bash
git switch main
git pull --ff-only origin main
git switch -c feat/<modul>
# kerjakan modul sendiri
git fetch origin
git status --short
git diff
git diff --cached
git diff origin/main...HEAD
# stage file spesifik setelah review diff
git add <file-yang-menjadi-tanggung-jawab>
git diff --cached
npm run lint
npm run typecheck
npm run test
npm run build
git commit -m "feat(modul): deskripsi perubahan"
git push -u origin feat/<modul>
```
Di GitHub pilih **Compare & pull request**, base `main`, compare branch sendiri; cek Files changed, buat draft/PR, minta review. Jika main berubah, sinkronkan branch (merge origin/main, selesaikan konflik bersama pemilik file), ulangi tes dan push. Dilarang push langsung ke main, force push, merge PR sendiri tanpa approval, atau `git add .` tanpa pemeriksaan. Aktifkan branch protection/ruleset jika tersedia; jika tidak, disiplin manual wajib. Untuk detail review lihat TEAMHANDOVER.md.

## 8. Definition of done dan release
```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```
Script adalah target yang harus dibuat A1, bukan hasil tes yang sudah dijalankan. Release hanya jika CI hijau, PR disetujui, semua fitur prioritas dapat digunakan, foto berlisensi tercatat, akses lintas profil ditolak, suara dan print diuji manual, serta keterbatasan didokumentasikan. Deploy preview dahulu, baru production demo dengan data sintetis. Tidak boleh mengklaim validasi klinis atau efektivitas terapi tanpa penelitian.
