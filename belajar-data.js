/*
  Data belajar: kosakata per level, fungsi ("untuk apa"), kelompok (kelas), dan soal asosiasi konsep tinggi.
  Disusun mengacu pada taksonomi 3 tahap & level kelulusan di dokumen konsultasi:
   - Level 1: Kata benda dasar rutinitas harian (keluarga, makan/minum, alat makan, mandi, tidur, sekolah).
   - Level 2: Kata sifat, perasaan, hewan, buah, dan tempat spesifik.
  Baris R: [kategori, "teks", "emoji", "fungsi (dipakai di game tahap 2)", "kelompok", level, baru?]
   - baru = 1 -> kartu ini ditambahkan ke papan komunikasi
   - baru = 0 -> kartu sudah ada di data.js, hanya diberi data belajar
  Foto asli: taruh di folder foto/ dengan nama <id>.jpg (lihat FOTO_DAFTAR.md). Otomatis dipakai.
*/
(() => {
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const kelompok = {
    keluarga:  { nama: "Keluarga",       kelas: "anggota keluarga",     ikon: "👪" },
    makanan:   { nama: "Makan & minum",  kelas: "makanan atau minuman", ikon: "🍚" },
    alatmakan: { nama: "Alat makan",     kelas: "alat makan",           ikon: "🍽️" },
    mandi:     { nama: "Mandi",          kelas: "perlengkapan mandi",   ikon: "🛁" },
    tidur:     { nama: "Tidur",          kelas: "perlengkapan tidur",   ikon: "🛏️" },
    sekolah:   { nama: "Sekolah",        kelas: "perlengkapan sekolah", ikon: "🎒" },
    hewan:     { nama: "Hewan",          kelas: "hewan",                ikon: "🐱" },
    buah:      { nama: "Buah",           kelas: "buah",                 ikon: "🍎" },
    sifat:     { nama: "Kata Sifat",     kelas: "kata sifat",           ikon: "✨" },
    perasaan:  { nama: "Perasaan",       kelas: "perasaan",             ikon: "😀" },
    tempat:    { nama: "Tempat",         kelas: "tempat",               ikon: "🏠" }
  };

  const level = [
    {
      no: 1,
      nama: "Rutinitas Harian & Orang",
      info: "Orang terdekat, makan/minum, alat makan, mandi, tidur, dan sekolah",
      kelompok: ["keluarga", "makanan", "alatmakan", "mandi", "tidur", "sekolah"]
    },
    {
      no: 2,
      nama: "Benda Konkret Lain",
      info: "Hewan, buah, dan tempat spesifik",
      kelompok: ["hewan", "buah", "tempat"]
    },
    {
      no: 3,
      nama: "Perasaan & Kata Sifat",
      info: "Ekspresi perasaan dan kata sifat dasar",
      kelompok: ["perasaan", "sifat"]
    }
  ];

  const kategoriBaru = [
    { id: "alatmakan", nama: "Alat Makan", ikon: "🍽️", warna: "#2b8a3e" },
    { id: "mandi",     nama: "Mandi",      ikon: "🛁", warna: "#0b7285" },
    { id: "tidur",     nama: "Tidur",      ikon: "🛏️", warna: "#3b5bdb" },
    { id: "hewan",     nama: "Hewan",      ikon: "🐱", warna: "#e8590c" },
    { id: "sifat",     nama: "Kata Sifat", ikon: "✨", warna: "#7048e8" }
  ];

  const R = [
    // ---- Level 1: keluarga (prioritas tahap 1 pelabelan)
    ["orang", "mama", "👩", "orang tua perempuan yang merawat kita", "keluarga", 1, 0],
    ["orang", "papa", "👨", "orang tua laki-laki yang merawat kita", "keluarga", 1, 0],
    ["orang", "ibu", "👩", "sebutan lain untuk mama", "keluarga", 1, 0],
    ["orang", "bapak", "👨", "sebutan lain untuk papa", "keluarga", 1, 0],
    // ---- Level 1: makan & minum (rutinitas 3x sehari)
    ["makanan", "nasi", "🍚", "dimakan sebagai makanan utama", "makanan", 1, 0],
    ["makanan", "telur", "🍳", "dimakan sebagai lauk", "makanan", 1, 0],
    ["makanan", "roti", "🍞", "dimakan saat sarapan", "makanan", 1, 0],
    ["makanan", "susu", "🥛", "diminum, warnanya putih", "makanan", 1, 0],
    ["makanan", "air putih", "💧", "diminum saat haus", "makanan", 1, 0],
    // ---- Level 1: alat makan (rutinitas 3x sehari)
    ["alatmakan", "sendok", "🥄", "dipakai untuk menyuap makanan", "alatmakan", 1, 1],
    ["alatmakan", "piring", "🍽️", "dipakai sebagai tempat nasi dan lauk", "alatmakan", 1, 1],
    ["alatmakan", "garpu", "🍴", "dipakai untuk menusuk makanan", "alatmakan", 1, 1],
    ["alatmakan", "mangkuk", "🥣", "dipakai sebagai tempat sup atau bubur", "alatmakan", 1, 1],
    ["alatmakan", "gelas", "🥤", "dipakai untuk minum", "alatmakan", 1, 1],
    ["alatmakan", "botol minum", "🍼", "dipakai untuk membawa air minum", "alatmakan", 1, 1],
    // ---- Level 1: mandi (rutinitas 2x sehari)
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
    // ---- Level 1: tidur (rutinitas 2x sehari)
    ["tidur", "kasur", "🛏️", "dipakai untuk tidur", "tidur", 1, 1],
    ["tidur", "bantal", "🟦", "dipakai sebagai alas kepala saat tidur", "tidur", 1, 1],
    ["tidur", "guling", "🟧", "dipeluk saat tidur", "tidur", 1, 1],
    ["tidur", "selimut", "🟩", "dipakai untuk menutupi badan supaya hangat", "tidur", 1, 1],
    ["tidur", "piyama", "👚", "dipakai saat tidur malam", "tidur", 1, 1],
    ["tidur", "lampu", "💡", "dinyalakan supaya terang", "tidur", 1, 1],
    ["tidur", "boneka", "🧸", "dipakai untuk bermain", "tidur", 1, 1],
    ["tidur", "jam", "⏰", "dilihat untuk tahu waktu", "tidur", 1, 1],
    // ---- Level 1: sekolah (termasuk alat tulis: pensil, buku, penggaris)
    ["sekolah", "pensil", "✏️", "dipakai untuk menulis", "sekolah", 1, 0],
    ["sekolah", "buku", "📘", "dipakai untuk membaca dan menulis", "sekolah", 1, 0],
    ["sekolah", "penggaris", "📏", "dipakai untuk menggaris saat menulis", "sekolah", 1, 1],
    ["sekolah", "penghapus", "🟥", "dipakai untuk menghapus tulisan", "sekolah", 1, 1],
    ["sekolah", "tas", "🎒", "dipakai untuk membawa buku", "sekolah", 1, 0],
    ["sekolah", "sepatu", "👟", "dipakai di kaki untuk berjalan", "sekolah", 1, 1],
    ["sekolah", "kaos kaki", "🧦", "dipakai di kaki sebelum sepatu", "sekolah", 1, 1],
    ["sekolah", "topi", "🧢", "dipakai di kepala", "sekolah", 1, 1],
    ["sekolah", "kotak makan", "🍱", "dipakai untuk membawa bekal", "sekolah", 1, 1],
    ["sekolah", "seragam", "🎽", "dipakai ke sekolah", "sekolah", 1, 1],

    // ---- Level 2: hewan (termasuk hewan terbang & hewan air untuk Tahap 3)
    ["hewan", "kucing", "🐱", "bersuara meong dan berkaki empat", "hewan", 2, 1],
    ["hewan", "ayam", "🐔", "bersuara kokok dan bertelur", "hewan", 2, 1],
    ["hewan", "sapi", "🐄", "bersuara moo dan menghasilkan susu", "hewan", 2, 1],
    ["hewan", "bebek", "🦆", "bersuara kwek kwek dan bisa berenang", "hewan", 2, 1],
    ["hewan", "kambing", "🐐", "bersuara mbek dan makan rumput", "hewan", 2, 1],
    ["hewan", "ikan", "🐟", "hidup di air dan berenang", "hewan", 2, 1],
    ["hewan", "burung", "🐦", "punya sayap dan bisa terbang", "hewan", 2, 1],
    ["hewan", "kupu-kupu", "🦋", "punya sayap indah dan bisa terbang", "hewan", 2, 1],
    ["hewan", "lebah", "🐝", "bisa terbang dan menghasilkan madu", "hewan", 2, 1],
    ["hewan", "capung", "🪶", "punya sayap tipis dan suka terbang di atas air", "hewan", 2, 1],
    ["hewan", "elang", "🦅", "burung besar yang bisa terbang tinggi", "hewan", 2, 1],
    // ---- Level 2: buah
    ["makanan", "pisang", "🍌", "berwarna kuning dan kulitnya dikupas", "buah", 2, 0],
    ["makanan", "apel", "🍎", "berwarna merah dan dimakan dengan digigit", "buah", 2, 0],
    ["makanan", "jeruk", "🍊", "bulat, kulitnya dikupas, rasanya segar", "buah", 2, 0],
    ["makanan", "semangka", "🍉", "besar, isinya merah dan banyak air", "buah", 2, 1],
    ["makanan", "mangga", "🥭", "berwarna kuning dan punya biji besar", "buah", 2, 1],
    ["makanan", "anggur", "🍇", "kecil-kecil dan bergerombol", "buah", 2, 1],
    // ---- Level 3: kata sifat
    ["sifat", "besar", "🐘", "ukurannya sangat besar", "sifat", 3, 1],
    ["sifat", "kecil", "🐜", "ukurannya sangat kecil", "sifat", 3, 1],
    ["sifat", "panas", "🔥", "terasa hangat atau panas", "sifat", 3, 1],
    ["sifat", "dingin", "🧊", "terasa sejuk atau dingin seperti es", "sifat", 3, 1],
    ["sifat", "bersih", "✨", "rapi dan tidak kotor", "sifat", 3, 1],
    ["sifat", "kotor", "🫧", "kena noda dan perlu dicuci", "sifat", 3, 1],
    // ---- Level 2: tempat spesifik (bukan simbol abstrak)
    ["tempat", "masjid", "🕌", "bangunan tempat beribadah umat Islam", "tempat", 2, 1],
    ["tempat", "gereja", "⛪", "bangunan tempat beribadah umat Kristen", "tempat", 2, 1],
    ["tempat", "kolam renang", "🏊", "tempat untuk berenang", "tempat", 2, 1],
    ["tempat", "rumah sakit", "🏥", "tempat untuk berobat ke dokter", "tempat", 2, 0],
    ["tempat", "sekolah", "🏫", "tempat untuk belajar bersama guru", "tempat", 2, 0],
    ["tempat", "taman", "🌳", "tempat untuk bermain di luar rumah", "tempat", 2, 0],
    // ---- Level 3: perasaan (deskripsi konkret tanpa membocorkan nama kata)
    ["perasaan", "senang", "😀", "wajahnya tersenyum lebar", "perasaan", 3, 0],
    ["perasaan", "sedih", "😢", "keluar air mata di pipinya", "perasaan", 3, 0],
    ["perasaan", "marah", "😠", "alisnya mengerut dan cemberut", "perasaan", 3, 0],
    ["perasaan", "takut", "😨", "matanya terbuka lebar dan kaget", "perasaan", 3, 0]
  ];

  // Soal fungsi kelompok (Tahap 2) & asosiasi konsep tinggi (Tahap 3) sesuai arahan dokter di PDF
  const soalKhusus = {
    tahap2: [
      {
        lv: 1,
        kel: ["semua", "sekolah"],
        prompt: "Mana alat yang dipakai untuk menulis?",
        benar: ["sekolah-pensil", "sekolah-buku", "sekolah-penggaris"],
        kecuali: ["sekolah-pensil", "sekolah-buku", "sekolah-penggaris", "sekolah-penghapus"]
      },
      {
        lv: 1,
        kel: ["semua", "alatmakan"],
        prompt: "Mana benda yang dipakai saat makan?",
        benar: ["alatmakan-sendok", "alatmakan-piring", "alatmakan-garpu", "alatmakan-mangkuk"],
        kecuali: ["alatmakan-sendok", "alatmakan-piring", "alatmakan-garpu", "alatmakan-mangkuk", "alatmakan-gelas"]
      },
      {
        lv: 1,
        kel: ["semua", "mandi"],
        prompt: "Mana benda yang dipakai untuk membersihkan gigi?",
        benar: ["mandi-sikat-gigi", "mandi-pasta-gigi"],
        kecuali: ["mandi-sikat-gigi", "mandi-pasta-gigi"]
      },
      {
        lv: 1,
        kel: ["semua", "tidur"],
        prompt: "Mana benda yang dipakai saat tidur di kasur?",
        benar: ["tidur-bantal", "tidur-guling", "tidur-selimut", "tidur-kasur"],
        kecuali: ["tidur-bantal", "tidur-guling", "tidur-selimut", "tidur-kasur", "tidur-piyama"]
      }
    ],
    tahap3: [
      {
        lv: 2,
        kel: ["semua", "hewan"],
        prompt: "Mana hewan yang bisa terbang?",
        benar: ["hewan-burung", "hewan-kupu-kupu", "hewan-lebah", "hewan-capung", "hewan-elang"],
        kecuali: ["hewan-burung", "hewan-kupu-kupu", "hewan-lebah", "hewan-capung", "hewan-elang"]
      },
      {
        lv: 2,
        kel: ["semua", "hewan"],
        prompt: "Mana hewan yang bisa berenang di air?",
        benar: ["hewan-ikan", "hewan-bebek"],
        kecuali: ["hewan-ikan", "hewan-bebek"]
      },
      {
        lv: 2,
        kel: ["semua", "hewan"],
        prompt: "Mana hewan yang berkaki empat?",
        benar: ["hewan-kucing", "hewan-sapi", "hewan-kambing"],
        kecuali: ["hewan-kucing", "hewan-sapi", "hewan-kambing"]
      },
      {
        lv: 2,
        kel: ["semua", "buah"],
        prompt: "Mana buah yang kulitnya perlu dikupas dulu?",
        benar: ["makanan-pisang", "makanan-jeruk", "makanan-mangga"],
        kecuali: ["makanan-pisang", "makanan-jeruk", "makanan-mangga", "makanan-semangka"]
      },
      {
        lv: 1,
        kel: ["semua", "makanan"],
        prompt: "Mana yang bisa diminum saat haus?",
        benar: ["makanan-air-putih", "makanan-susu"],
        kecuali: ["makanan-air-putih", "makanan-susu", "alatmakan-gelas", "alatmakan-botol-minum"]
      }
    ]
  };

  const P = window.PICTA;
  const meta = {};
  P.kategori.push(...kategoriBaru);
  R.forEach(([kat, teks, emoji, fungsi, k, lv, baru]) => {
    const id = kat + "-" + slug(teks);
    if (baru) P.kartu.push([kat, teks, emoji]);
    meta[id] = { fungsi, k, lv };
  });

  // Kalimat tetap yang diucapkan Kiki. Dipakai Studio Rekam; id rekaman = "kiki-" + slug(kalimat).
  // t = teks yang diucapkan, h = petunjuk cara mengucapkan.
  const kikiLines = [
    { t: "Halo! Aku Kiki. Yuk ngobrol pakai gambar.", h: "Sapaan pertama: ramah dan ceria." },
    { t: "Halo, teman! Aku Kiki. Hari ini mau ngapain?", h: "Bertanya dengan riang, nada naik di akhir." },
    { t: "Yeay, kamu datang! Mau ngobrol atau main?", h: "Senang menyambut; nada naik di akhir." },
    { t: "Yuk, kenalan sama aplikasinya!", h: "Mengajak dengan semangat." },
    { t: "Halo! Aku Kiki. Ayo main tebak gambar!", h: "Mengajak main dengan penuh semangat." },
    { t: "Mana yang namanya", h: "Berhenti sebentar di akhir. Nama bendanya akan disambung otomatis dari rekaman kata." },
    { t: "Ini apa?", h: "Bertanya dengan penasaran, nada naik." },
    { t: "Pintar sekali! Hebat!", h: "Memuji dengan gembira." },
    { t: "Hampir! Coba lagi ya!", h: "Menyemangati, hangat, jangan terdengar kecewa." },
    { t: "Hebat sekali!", h: "Memuji dengan gembira." },
    { t: "Bagus! Ayo coba lagi.", h: "Menyemangati dengan lembut." },
    { t: "Hebat! Ucapanmu jelas sekali!", h: "Memuji dengan bangga." },
    { t: "Bagus, hampir pas! Ayo coba lagi.", h: "Menyemangati dengan lembut." },
    { t: "Hebat, sudah mencoba!", h: "Menghargai usaha anak." },
    { t: "Ayo coba lagi ya.", h: "Lembut dan sabar." },
    { t: "Hebat sekali! Latihan ucap selesai.", h: "Gembira, merayakan." }
  ];
  const kikiId = (t) => "kiki-" + slug(t);

  window.BELAJAR = { kelompok, level, meta, soalKhusus, kikiLines, kikiId };
})();
