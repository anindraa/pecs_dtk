/*
  Data kartu bawaan.
  Untuk menambah kartu: tambahkan baris [kategori, "teks", "emoji", "cara diucapkan (opsional)"]
  pada daftar `kartu` di bawah. Kategori harus sama dengan salah satu `id` di `kategori`.
  Nama aplikasi bisa diganti lewat `appName`.
*/
window.PICTA = {
  appName: "Papan Komunikasi",

  // Peta foto nyata yang sudah diunggah di assets/Foto/
  fotoAssets: {
    "makanan-anggur": "assets/Foto/ANGGUR.jpg",
    "makanan-apel": "assets/Foto/APEL MERAH.jpg",
    "hewan-ayam": "assets/Foto/AYAM.jpg",
    "makanan-ayam": "assets/Foto/AYAM.jpeg",
    "hewan-bebek": "assets/Foto/BEBEK.jpeg",
    "tidur-boneka": "assets/Foto/BONEKA.jpg",
    "tempat-gereja": "assets/Foto/GEREJA.jpg",
    "tidur-jam": "assets/Foto/JAM.jpeg",
    "makanan-jeruk": "assets/Foto/JERUK.jpeg",
    "hewan-kambing": "assets/Foto/KAMBING.jpg",
    "tempat-kolam-renang": "assets/Foto/KOLAM RENANG.jpeg",
    "hewan-kucing": "assets/Foto/KUCING.jpg",
    "makanan-mangga": "assets/Foto/MANGGA.jpg",
    "tempat-masjid": "assets/Foto/MASJID.jpg",
    "makanan-nasi": "assets/Foto/NASI.jpg",
    "makanan-pisang": "assets/Foto/PISANG.jpg",
    "hewan-sapi": "assets/Foto/SAPI.jpeg"
  },

  kategori: [
    { id: "inti",      nama: "Kata Inti",     ikon: "⭐", warna: "#5f3dc4" },
    { id: "kebutuhan", nama: "Kebutuhan",     ikon: "🙋", warna: "#c2410c" },
    { id: "perasaan",  nama: "Perasaan",      ikon: "😀", warna: "#a61e4d" },
    { id: "kegiatan",  nama: "Kegiatan",      ikon: "🏃", warna: "#1864ab" },
    { id: "makanan",   nama: "Makan & Minum", ikon: "🍚", warna: "#237a35" },
    { id: "orang",     nama: "Orang",         ikon: "👪", warna: "#0b7285" },
    { id: "tempat",    nama: "Tempat",        ikon: "🏠", warna: "#7c5a00" },
    { id: "sekolah",   nama: "Sekolah",       ikon: "🎒", warna: "#364fc7" },
    { id: "sehat",     nama: "Kesehatan",     ikon: "🩺", warna: "#c92a2a" }
  ],

  kartu: [
    // --- Kata inti (dipakai di hampir semua kalimat) ---
    ["inti", "saya", "🙋"],
    ["inti", "kamu", "👉"],
    ["inti", "mau", "🤲"],
    ["inti", "tidak mau", "🙅"],
    ["inti", "ya", "✅"],
    ["inti", "tidak", "❌"],
    ["inti", "tolong", "🤝"],
    ["inti", "lagi", "➕"],
    ["inti", "selesai", "🏁"],
    ["inti", "suka", "👍"],
    ["inti", "tidak suka", "👎"],
    ["inti", "berhenti", "✋"],
    ["inti", "tunggu", "⏳"],
    ["inti", "ini", "👇"],
    ["inti", "bisa", "💪"],
    ["inti", "buka", "🔓"],

    // --- Kebutuhan ---
    ["kebutuhan", "lapar", "🍽️"],
    ["kebutuhan", "haus", "🥤"],
    ["kebutuhan", "ke toilet", "🚽"],
    ["kebutuhan", "mengantuk", "😴"],
    ["kebutuhan", "panas", "🥵"],
    ["kebutuhan", "dingin", "🥶"],
    ["kebutuhan", "sakit", "🤒"],
    ["kebutuhan", "mau main", "🧸"],
    ["kebutuhan", "mau pulang", "🏠"],
    ["kebutuhan", "mau istirahat", "🛋️"],
    ["kebutuhan", "mau dipeluk", "🤗"],
    ["kebutuhan", "butuh bantuan", "🆘"],

    // --- Perasaan ---
    ["perasaan", "senang", "😀"],
    ["perasaan", "sedih", "😢"],
    ["perasaan", "marah", "😠"],
    ["perasaan", "takut", "😨"],
    ["perasaan", "bosan", "😑"],
    ["perasaan", "malu", "😳"],
    ["perasaan", "kaget", "😲"],
    ["perasaan", "bingung", "😕"],
    ["perasaan", "lelah", "😩"],
    ["perasaan", "sayang", "❤️"],

    // --- Kegiatan ---
    ["kegiatan", "makan", "🍚"],
    ["kegiatan", "minum", "🥛"],
    ["kegiatan", "tidur", "🛏️"],
    ["kegiatan", "mandi", "🚿"],
    ["kegiatan", "main", "⚽"],
    ["kegiatan", "belajar", "📖"],
    ["kegiatan", "menggambar", "🖍️"],
    ["kegiatan", "menyanyi", "🎵"],
    ["kegiatan", "nonton", "📺"],
    ["kegiatan", "jalan", "🚶"],
    ["kegiatan", "duduk", "💺"],
    ["kegiatan", "cuci tangan", "🧼"],
    ["kegiatan", "gosok gigi", "🦷"],
    ["kegiatan", "berdoa", "🙏"],
    ["kegiatan", "pakai baju", "👕"],
    ["kegiatan", "baca", "📚"],

    // --- Makan & minum ---
    ["makanan", "nasi", "🍚"],
    ["makanan", "mi", "🍜"],
    ["makanan", "bubur", "🥣"],
    ["makanan", "roti", "🍞"],
    ["makanan", "telur", "🍳"],
    ["makanan", "ayam", "🍗"],
    ["makanan", "ikan", "🐟"],
    ["makanan", "sayur", "🥦"],
    ["makanan", "pisang", "🍌"],
    ["makanan", "apel", "🍎"],
    ["makanan", "jeruk", "🍊"],
    ["makanan", "biskuit", "🍪"],
    ["makanan", "air putih", "💧"],
    ["makanan", "susu", "🥛"],
    ["makanan", "teh", "🍵"],
    ["makanan", "jus", "🍹"],

    // --- Orang ---
    ["orang", "mama", "👩"],
    ["orang", "papa", "👨"],
    ["orang", "ibu", "👩"],
    ["orang", "bapak", "👨"],
    ["orang", "kakak", "🧒"],
    ["orang", "adik", "👶"],
    ["orang", "nenek", "👵"],
    ["orang", "kakek", "👴"],
    ["orang", "guru", "👩‍🏫"],
    ["orang", "teman", "👦👧"],
    ["orang", "dokter", "👨‍⚕️"],
    ["orang", "perawat", "👩‍⚕️"],

    // --- Tempat ---
    ["tempat", "rumah", "🏠"],
    ["tempat", "sekolah", "🏫"],
    ["tempat", "kamar mandi", "🛁"],
    ["tempat", "kamar tidur", "🛏️"],
    ["tempat", "dapur", "🥘"],
    ["tempat", "taman", "🌳"],
    ["tempat", "rumah sakit", "🏥"],
    ["tempat", "warung", "🏪"],
    ["tempat", "mobil", "🚗"],
    ["tempat", "motor", "🛵"],

    // --- Sekolah ---
    ["sekolah", "buku", "📘"],
    ["sekolah", "pensil", "✏️"],
    ["sekolah", "pensil warna", "🖍️"],
    ["sekolah", "tas", "🎒"],
    ["sekolah", "gunting", "✂️"],
    ["sekolah", "kertas", "📄"],
    ["sekolah", "papan tulis", "📋"],
    ["sekolah", "bel", "🔔"],
    ["sekolah", "kursi", "💺"],
    ["sekolah", "tugas", "📝"],

    // --- Kesehatan ---
    ["sehat", "sakit kepala", "🤕"],
    ["sehat", "sakit perut", "😣"],
    ["sehat", "pusing", "😵"],
    ["sehat", "mual", "🤢"],
    ["sehat", "batuk", "😷"],
    ["sehat", "demam", "🌡️"],
    ["sehat", "luka", "🩹"],
    ["sehat", "obat", "💊"],
    ["sehat", "nyeri", "😖"],
    ["sehat", "sesak napas", "😮"],
    ["sehat", "panggil perawat", "📣"]
  ]
};
