# Cara memakai sebagai aplikasi (offline)

Ada dua jalur. Keduanya memakai kode yang sama.

## 1. Pasang dari browser (PWA) - paling cepat, Android & iPhone
1. Aktifkan GitHub Pages: Settings > Pages > Deploy from a branch > `main` / `(root)`.
2. Buka `https://anindraa.github.io/pecs_dtk/` sekali saat ada internet.
3. Android/Chrome: tekan tombol **Pasang Aplikasi** (atau menu titik tiga > Instal aplikasi).
   iPhone/Safari: Bagikan > **Tambah ke Layar Utama**.
4. Setelah itu aplikasi jalan tanpa internet.

## 2. APK Android (bisa dibagikan sebagai file)
APK dibuat otomatis oleh GitHub Actions setiap ada push ke `main` (tab **Actions** > "Build APK Android").
- Unduh: halaman repo > **Releases** > "APK terbaru" > `papan-komunikasi.apk`.
- Di HP: buka file APK, izinkan "pasang dari sumber tidak dikenal", lalu pasang.
- Proses build pertama sekitar 5-10 menit.

## Catatan
- APK ini versi debug (belum untuk Play Store). Untuk Play Store perlu keystore dan akun developer.
- Tombol **Cetak** memakai fitur cetak browser; di APK Android fitur ini belum didukung. Cetak lewat web/PWA di laptop.
- Suara bahasa Indonesia bergantung mesin TTS di HP (Setelan > Output text-to-speech).
- Build lokal (opsional, butuh Node 24 + Android Studio): `npm install`, `npm run www`, `npx cap add android`, `npm run android:sync`.

## Foto asli benda
Taruh foto di folder `foto/` dengan nama sesuai `FOTO_DAFTAR.md` (mis. `foto/mandi-sabun.jpg`), lalu push. Aplikasi otomatis memakainya; tanpa foto, kartu memakai emoji pengganti. Foto juga bisa ditambah per kartu lewat Pendamping > Kartu > Atur kartu.

## Suara di APK
APK memakai mesin text-to-speech bawaan Android secara otomatis (langsung bersuara). Pastikan di HP/tablet: Setelan > Bahasa > Output text-to-speech > mesin Google, lalu pasang suara Bahasa Indonesia. Untuk mengganti suara kartu tertentu dengan suara ibu/ayah/terapis, buka **Pendamping > Kartu & Suara > Tambah / Ubah Suara**.

## Sinkronisasi Online Multi-Perangkat (Supabase)
Agar pendamping/terapis bisa memantau perkembangan anak dari HP berbeda secara *real-time*:
1. Buat proyek gratis di [Supabase](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan isi berkas `supabase-schema.sql`.
3. Di aplikasi, masuk ke **Pendamping > Anak & Online**, masukkan **Project URL** dan **Anon Key** Supabase, lalu klik **Simpan & Uji Koneksi**.
4. Di HP Anak, catat **Kode Identitas Anak** (mis. `AAC-4829`). Di HP Pendamping, klik **Pantau via Kode** dan masukkan kode tersebut.
