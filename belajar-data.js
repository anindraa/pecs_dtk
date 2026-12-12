/*
  Data belajar: kosakata per level, fungsi ("untuk apa"), dan kelompok (kelas).
  Baris: [kategori, "teks", "emoji", "fungsi (dipakai di game tahap 2)", "kelompok", level, baru?]
   - baru = true  -> kartu ini ditambahkan ke papan komunikasi
   - baru = false -> kartu sudah ada di data.js, hanya diberi data belajar
  Emoji persegi warna (🟦 🟧 ...) adalah PENGGANTI SEMENTARA untuk benda yang belum punya foto.
  Foto asli: taruh di folder foto/ dengan nama <id>.jpg (lihat FOTO_DAFTAR.md). Otomatis dipakai.
*/
(() => {
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const kelompok = {
    tidur:     { nama: "Tidur",          kelas: "perlengkapan tidur",   ikon: "🛏️" },
    mandi:     { nama: "Mandi",          kelas: "perlengkapan mandi",   ikon: "🛁" },
    alatmakan: { nama: "Alat makan",     kelas: "alat makan",           ikon: "🍽️" },
    makanan:   { nama: "Makan & minum",  kelas: "makanan atau minuman", ikon: "🍚" },
    sekolah:   { nama: "Sekolah",        kelas: "perlengkapan sekolah", ikon: "🎒" },
    hewan:     { nama: "Hewan",          kelas: "hewan",                ikon: "🐱" },
    buah:      { nama: "Buah",           kelas: "buah",                 ikon: "🍎" },
    tempat:    { nama: "Tempat",         kelas: "tempat",               ikon: "🏠" },
    perasaan:  { nama: "Perasaan",       kelas: "perasaan",             ikon: "😀" }
  };

  const level = [
    { no: 1, nama: "Benda di sekitar kita", info: "Benda untuk tidur, mandi, makan, dan sekolah", kelompok: ["tidur", "mandi", "alatmakan", "makanan", "sekolah"] },
    { no: 2, nama: "Hewan, buah, tempat, perasaan", info: "Kata yang lebih beragam dan abstrak", kelompok: ["hewan", "buah", "tempat", "perasaan"] }
  ];

  const kategoriBaru = [
    { id: "tidur",     nama: "Tidur",      ikon: "🛏️", warna: "#3b5bdb" },
    { id: "mandi",     nama: "Mandi",      ikon: "🛁", warna: "#0b7285" },
    { id: "alatmakan", nama: "Alat Makan", ikon: "🍽️", warna: "#2b8a3e" },
    { id: "hewan",     nama: "Hewan",      ikon: "🐱", warna: "#e8590c" }
  ];

  const R = [
    // ---- Level 1: tidur
    ["tidur", "kasur", "🛏️", "dipakai untuk tidur", "tidur", 1, 1],
    ["tidur", "bantal", "🟦", "dipakai sebagai alas kepala saat tidur", "tidur", 1, 1],
    ["tidur", "guling", "🟧", "dipeluk saat tidur", "tidur", 1, 1],
    ["tidur", "selimut", "🟩", "dipakai untuk menutupi badan supaya hangat", "tidur", 1, 1],
    ["tidur", "piyama", "👚", "dipakai saat tidur malam", "tidur", 1, 1],
    ["tidur", "lampu", "💡", "dinyalakan supaya terang", "tidur", 1, 1],
    ["tidur", "boneka", "🧸", "dipakai untuk bermain", "tidur", 1, 1],
    ["tidur", "jam", "⏰", "dilihat untuk tahu waktu", "tidur", 1, 1],
    // ---- Level 1: mandi
    ["mandi", "sabun", "🧼", "dipakai untuk membersihkan badan", "mandi", 1, 1],
    ["mandi", "sampo", "🧴", "dipakai untuk mencuci rambut", "mandi", 1, 1],
    ["mandi", "handuk", "🟪", "dipakai untuk mengeringkan badan", "mandi", 1, 1],
    ["mandi", "sikat gigi", "🪥", "dipakai untuk membersihkan gigi", "mandi", 1, 1],
    ["mandi", "pasta gigi", "🟨", "dioleskan di sikat untuk menyikat gigi", "mandi", 1, 1],
    ["mandi", "gayung", "🟫", "dipakai untuk menyiram air ke badan", "mandi", 1, 1],
    ["mandi", "ember", "🪣", "dipakai untuk menampung air", "mandi", 1, 1],
    ["mandi", "sisir", "⬜", "dipakai untuk merapikan rambut", "mandi", 1, 1],
    ["mandi", "keran", "🚰", "dipakai untuk mengeluarkan air", "mandi", 1, 1],
    ["mandi", "baju", "👕", "dipakai setelah mandi", "mandi", 1, 1],
    // ---- Level 1: alat makan
    ["alatmakan", "sendok", "🥄", "dipakai untuk menyuap makanan", "alatmakan", 1, 1],
    ["alatmakan", "garpu", "🍴", "dipakai untuk menusuk makanan", "alatmakan", 1, 1],
    ["alatmakan", "piring", "🍽️", "dipakai sebagai tempat nasi dan lauk", "alatmakan", 1, 1],
    ["alatmakan", "mangkuk", "🥣", "dipakai sebagai tempat sup atau bubur", "alatmakan", 1, 1],
    ["alatmakan", "gelas", "🥤", "dipakai untuk minum", "alatmakan", 1, 1],
    ["alatmakan", "botol minum", "🍼", "dipakai untuk membawa air minum", "alatmakan", 1, 1],
    // ---- Level 1: makan & minum (kartu sudah ada)
    ["makanan", "nasi", "🍚", "dimakan sebagai makanan utama", "makanan", 1, 0],
    ["makanan", "telur", "🍳", "dimakan sebagai lauk", "makanan", 1, 0],
    ["makanan", "roti", "🍞", "dimakan saat sarapan", "makanan", 1, 0],
    ["makanan", "susu", "🥛", "diminum, warnanya putih", "makanan", 1, 0],
    ["makanan", "air putih", "💧", "diminum saat haus", "makanan", 1, 0],
    // ---- Level 1: sekolah
    ["sekolah", "tas", "🎒", "dipakai untuk membawa buku", "sekolah", 1, 0],
    ["sekolah", "buku", "📘", "dipakai untuk membaca", "sekolah", 1, 0],
    ["sekolah", "pensil", "✏️", "dipakai untuk menulis", "sekolah", 1, 0],
    ["sekolah", "penghapus", "🟥", "dipakai untuk menghapus tulisan", "sekolah", 1, 1],
    ["sekolah", "sepatu", "👟", "dipakai di kaki untuk berjalan", "sekolah", 1, 1],
    ["sekolah", "kaos kaki", "🧦", "dipakai di kaki sebelum sepatu", "sekolah", 1, 1],
    ["sekolah", "topi", "🧢", "dipakai di kepala", "sekolah", 1, 1],
    ["sekolah", "kotak makan", "🍱", "dipakai untuk membawa bekal", "sekolah", 1, 1],
    ["sekolah", "seragam", "🎽", "dipakai ke sekolah", "sekolah", 1, 1],
    // ---- Level 2: hewan
    ["hewan", "kucing", "🐱", "bersuara meong", "hewan", 2, 1],
    ["hewan", "ayam", "🐔", "bersuara kokok dan bertelur", "hewan", 2, 1],
    ["hewan", "sapi", "🐄", "bersuara moo dan menghasilkan susu", "hewan", 2, 1],
    ["hewan", "bebek", "🦆", "bersuara kwek kwek dan bisa berenang", "hewan", 2, 1],
    ["hewan", "kambing", "🐐", "bersuara mbek", "hewan", 2, 1],
    ["hewan", "ikan", "🐟", "hidup di air dan berenang", "hewan", 2, 1],
    ["hewan", "burung", "🐦", "punya sayap dan bisa terbang", "hewan", 2, 1],
    // ---- Level 2: buah
    ["makanan", "pisang", "🍌", "berwarna kuning dan kulitnya dikupas", "buah", 2, 0],
    ["makanan", "apel", "🍎", "berwarna merah dan dimakan dengan digigit", "buah", 2, 0],
    ["makanan", "jeruk", "🍊", "bulat, kulitnya dikupas, rasanya asam", "buah", 2, 0],
    ["makanan", "semangka", "🍉", "besar, isinya merah dan banyak air", "buah", 2, 1],
    ["makanan", "mangga", "🥭", "berwarna kuning dan punya biji besar", "buah", 2, 1],
    ["makanan", "anggur", "🍇", "kecil-kecil dan bergerombol", "buah", 2, 1],
    // ---- Level 2: tempat
    ["tempat", "masjid", "🕌", "tempat untuk beribadah umat Islam", "tempat", 2, 1],
    ["tempat", "gereja", "⛪", "tempat untuk beribadah umat Kristen", "tempat", 2, 1],
    ["tempat", "kolam renang", "🏊", "tempat untuk berenang", "tempat", 2, 1],
    ["tempat", "rumah sakit", "🏥", "tempat untuk berobat", "tempat", 2, 0],
    ["tempat", "sekolah", "🏫", "tempat untuk belajar", "tempat", 2, 0],
    ["tempat", "taman", "🌳", "tempat untuk bermain di luar", "tempat", 2, 0],
    // ---- Level 2: perasaan
    ["perasaan", "senang", "😀", "wajahnya tersenyum", "perasaan", 2, 0],
    ["perasaan", "sedih", "😢", "wajahnya menangis", "perasaan", 2, 0],
    ["perasaan", "marah", "😠", "wajahnya cemberut dan marah", "perasaan", 2, 0],
    ["perasaan", "takut", "😨", "wajahnya ketakutan", "perasaan", 2, 0]
  ];

  const P = window.PICTA;
  const meta = {};
  P.kategori.push(...kategoriBaru);
  R.forEach(([kat, teks, emoji, fungsi, k, lv, baru]) => {
    const id = kat + "-" + slug(teks);
    if (baru) P.kartu.push([kat, teks, emoji]);
    meta[id] = { fungsi, k, lv };
  });

  window.BELAJAR = { kelompok, level, meta };
})();
