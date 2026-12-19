/* Beranda, peran (Anak / Pendamping + PIN Hash & Auto-lock), Latihan Ucap + Rekaman Latihan (lokal IndexedDB),
   sinkronisasi online opt-in dengan merge per catatan, game 3 tahap, target & skor Recall, laporan cetak terapis.
   Berjalan di atas app.js (window.PAPAN) dan sync.js (window.AAC_SYNC). */
(() => {
  "use strict";
  const P = window.PAPAN, B = window.BELAJAR, S = window.AAC_SYNC;
  const { LS, DB, esc } = P;
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, "0");
  const acak = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

  /* ===================== Tampilan, navigasi & auto-lock 5 menit ===================== */
  const VIEWS = ["beranda", "anak", "game", "ucap", "pend", "panduan", "papan"];
  let role = "beranda", afterAnak = null, pinUnlocked = false, currentView = "beranda";
  let syncPollTimer = null, idleTimer = null;
  const IDLE_MS = 5 * 60 * 1000;

  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    if (!pinUnlocked) return;
    idleTimer = setTimeout(() => {
      pinUnlocked = false;
      if (currentView === "pend" || (currentView === "papan" && role === "pend")) {
        role = "beranda";
        show("beranda");
        alert("Menu Pendamping dikunci otomatis karena tidak aktif selama 5 menit.");
      }
    }, IDLE_MS);
  }
  ["click", "keydown", "touchstart"].forEach((ev) => {
    window.addEventListener(ev, () => { if (pinUnlocked) resetIdleTimer(); }, { passive: true });
  });

  function show(name) {
    P.stopSpeech();
    if (window.STUDIO) window.STUDIO.stop();
    stopUcapAll();
    currentView = name;
    if (name === "beranda" || name === "anak" || name === "game" || name === "ucap") {
      if (role !== "pend") { pinUnlocked = false; if (idleTimer) clearTimeout(idleTimer); }
    }
    VIEWS.forEach((v) => {
      const el = $("#view" + v[0].toUpperCase() + v.slice(1));
      if (el) el.hidden = v !== name;
    });
    document.body.classList.toggle("role-anak", name === "papan" && role === "anak");
    document.body.classList.toggle("fig-navy", name === "beranda" || name === "papan");
    if (name === "beranda") { pinUnlocked = false; renderBeranda(); }
    if (name === "anak") renderAnakMenu();
    if (name === "pend") { resetIdleTimer(); renderPend(); autoPullAktif(); startPoll(); } else { stopPoll(); }
    if (name === "papan") {
      P.setEdit(role === "pend" && P.state.edit);
      P.renderTabs(); P.renderGrid(); P.renderStrip();
    }
    window.scrollTo(0, 0);
    if (name === "beranda" || name === "anak" || name === "panduan") kikiBicara(`#view${name[0].toUpperCase() + name.slice(1)} .bubble`);
  }

  // Kiki membacakan isi gelembung ucapannya setiap halaman baru dibuka.
  let kikiTimer = null;
  function kikiBicara(selector, kalimat) {
    clearTimeout(kikiTimer);
    kikiTimer = setTimeout(() => {
      const b = document.querySelector(selector);
      const t = kalimat || (b && b.textContent.trim());
      if (b && b.offsetParent !== null && t) bicara(t);
    }, 350);
  }

  /* ===================== Profil anak & data per anak ===================== */
  function daftarAnak() {
    const l = LS.get("anak", []);
    let dirty = false;
    l.forEach((k) => {
      if (!k.kode) { k.kode = S ? S.buatKodeAnak() : ("AAC-" + String(k.id || "1000").slice(-4).toUpperCase()); dirty = true; }
    });
    if (dirty) LS.set("anak", l);
    return l;
  }
  const aktifId = () => {
    const l = daftarAnak(), id = LS.get("anakAktif", "");
    return l.some((a) => a.id === id) ? id : (l[0] ? l[0].id : "");
  };
  const anakAktif = () => daftarAnak().find((a) => a.id === aktifId()) || null;
  const kosong = () => ({ target: [], obs: [], game: [], catatan: {}, bukaLevel: 1, dikuasai: [], favorit: [], stats: {}, rekaman: [], ucapDurasi: 5, updatedAt: 0 });
  const getA = (id = aktifId()) => Object.assign(kosong(), id ? LS.get("a:" + id, {}) : {});

  function saveA(a, id = aktifId(), skipPush = false) {
    if (!id) return;
    a.updatedAt = Date.now();
    LS.set("a:" + id, a);
    if (!skipPush && S && S.isConfigured()) {
      const prof = daftarAnak().find((x) => x.id === id);
      if (prof) S.schedulePush(prof, a);
    }
  }

  P.setChildHooks({
    getStats: () => (aktifId() ? (getA().stats || {}) : LS.get("stats", {})),
    saveStats: (st) => {
      if (aktifId()) { const a = getA(); a.stats = st; saveA(a); }
      else LS.set("stats", st);
    },
    getFavs: () => (aktifId() ? (getA().favorit || []) : LS.get("favs", [])),
    saveFavs: (fv) => {
      if (aktifId()) { const a = getA(); a.favorit = fv; saveA(a); }
      else LS.set("favs", fv);
    }
  });

  function tambahAnak(nama, catatan = "", kodeOverride = "") {
    const l = daftarAnak();
    const id = "k" + Date.now().toString(36);
    const kode = kodeOverride || (S ? S.buatKodeAnak() : ("AAC-" + Math.floor(1000 + Math.random() * 9000)));
    const prof = { id, kode, nama: nama.trim(), catatan: String(catatan || "").trim(), dibuat: Date.now() };
    l.push(prof);
    LS.set("anak", l); LS.set("anakAktif", id);
    if (S && S.isConfigured()) S.schedulePush(prof, getA(id));
    return id;
  }

  /* ===================== Sinkronisasi Online (Opt-in + Merge Per Catatan) ===================== */
  function updateCloudBadge() {
    const badge = $("#cloudBadge");
    const btnSync = $("#btnSyncNow");
    const cfg = !!(S && S.isConfigured());
    const online = S ? S.isOnline() : true;
    const pending = S ? S.pendingCount() : 0;

    if (badge) {
      badge.classList.remove("on", "warn");
      if (!cfg) {
        badge.textContent = "Offline (Lokal)";
        badge.title = "Data tersimpan lokal di perangkat. Sinkronisasi online bersifat opsional di Pendamping > Anak & Online.";
      } else if (!online) {
        badge.textContent = pending ? `Offline · ${pending} antre` : "Offline (AAC aktif)";
        badge.classList.add("warn");
      } else if (pending) {
        badge.textContent = `Mengunggah (${pending})…`;
        badge.classList.add("warn");
      } else {
        badge.textContent = "Online · Tersinkron";
        badge.classList.add("on");
      }
    }
    if (btnSync) {
      btnSync.hidden = !cfg;
      btnSync.disabled = !online;
      if (!online) btnSync.textContent = "Offline";
      else if (btnSync.textContent === "Offline") btnSync.textContent = "Sinkronkan";
    }
  }

  // B4.3: Gabung per catatan (obs, game, target, dikuasai, favorit, stats) — rekaman suara selalu lokal.
  function mergeChildData(local, remote) {
    const l = Object.assign(kosong(), local || {});
    const r = Object.assign(kosong(), remote || {});
    const obsMap = new Map();
    [...l.obs, ...r.obs].forEach((o) => { if (o && o.id) obsMap.set(`${o.t}|${o.id}`, o); });
    const gameMap = new Map();
    [...l.game, ...r.game].forEach((g) => { if (g) gameMap.set(`${g.t}|${g.lv}|${g.tahap}`, g); });
    const favMap = new Map();
    [...l.favorit, ...r.favorit].forEach((f) => { if (f) favMap.set((f.ids || []).join("|") || f.teks, f); });
    const stats = Object.assign({}, l.stats);
    Object.keys(r.stats || {}).forEach((k) => {
      const lv = stats[k] || { n: 0, last: 0 }, rv = r.stats[k] || { n: 0, last: 0 };
      stats[k] = { n: Math.max(lv.n || 0, rv.n || 0), last: Math.max(lv.last || 0, rv.last || 0) };
    });
    return {
      target: [...new Set([...l.target, ...r.target])].slice(0, 10),
      obs: [...obsMap.values()].sort((a, b) => a.t - b.t),
      game: [...gameMap.values()].sort((a, b) => a.t - b.t),
      catatan: Object.assign({}, r.catatan, l.catatan),
      bukaLevel: Math.max(l.bukaLevel || 1, r.bukaLevel || 1),
      dikuasai: [...new Set([...(l.dikuasai || []), ...(r.dikuasai || [])])],
      favorit: [...favMap.values()].slice(0, 50),
      stats,
      rekaman: l.rekaman || [],
      ucapDurasi: l.ucapDurasi || 5,
      updatedAt: Math.max(l.updatedAt || 0, r.updatedAt || 0)
    };
  }

  async function syncAktifNow(manual = false) {
    if (!S || !S.isConfigured()) {
      if (manual) alert("Sinkronisasi online belum diaktifkan. Buka tab Anak & Online untuk mengaktifkannya.");
      return;
    }
    if (!S.isOnline()) {
      updateCloudBadge();
      if (manual) alert("Sedang offline. Semua fitur lokal tetap berjalan — data akan otomatis diunggah saat online.");
      return;
    }
    const prof = anakAktif();
    if (!prof) return;
    const btn = $("#btnSyncNow");
    if (btn) btn.textContent = "Menyinkronkan…";
    await S.flushQueue();
    const local = getA(prof.id);
    const pulled = await S.pullChild(prof.kode);
    if (pulled.ok) {
      const merged = mergeChildData(local, pulled.data);
      saveA(merged, prof.id, true);
      await S.pushChild(prof, merged);
      if (currentView === "pend") renderPend();
      if (btn) btn.textContent = "Tersinkron";
      setTimeout(() => { if (btn && S.isOnline()) btn.textContent = "Sinkronkan"; }, 1800);
    } else if (pulled.notFound) {
      await S.pushChild(prof, local);
      if (btn) btn.textContent = "Diunggah";
      setTimeout(() => { if (btn && S.isOnline()) btn.textContent = "Sinkronkan"; }, 1800);
    } else {
      if (btn) btn.textContent = S.isOnline() ? "Sinkronkan" : "Offline";
      if (manual) alert(pulled.msg || "Gagal menyinkronkan.");
    }
    updateCloudBadge();
  }

  function autoPullAktif() { if (S && S.isConfigured() && anakAktif()) syncAktifNow(false); }
  function startPoll() {
    stopPoll();
    if (!S || !S.isConfigured()) return;
    syncPollTimer = setInterval(() => { if (currentView === "pend" && !document.hidden) syncAktifNow(false); }, 15000);
  }
  function stopPoll() { if (syncPollTimer) { clearInterval(syncPollTimer); syncPollTimer = null; } }

  /* ===================== PIN Pendamping (Hash + Kode Pemulihan + Rate-Limit) ===================== */
  let pinMode = "verify", afterPin = null;

  async function hashStr(str) {
    const salted = "aac-dtk-v1:" + str;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salted));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      }
    } catch { /* fallback untuk HTTP LAN */ }
    let h = 2166136261;
    for (let i = 0; i < salted.length; i++) { h ^= salted.charCodeAt(i); h = Math.imul(h, 16777619); }
    return "fnv-" + (h >>> 0).toString(16).padStart(8, "0");
  }

  function buatKodePemulihan() {
    const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i = 0; i < 8; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return s.slice(0, 4) + "-" + s.slice(4);
  }

  async function migrateLegacyPin() {
    const old = LS.get("pendPin", "");
    if (old && /^\d{4}$/.test(String(old))) {
      LS.set("pendPinHash", await hashStr(String(old)));
      LS.set("pendPin", "");
      if (!LS.get("pendRecHash", "")) {
        const rec = buatKodePemulihan();
        LS.set("pendRecHash", await hashStr(rec.replace("-", "")));
        LS.set("pendRecPlainOnce", rec);
      }
    }
  }
  const hasPin = () => !!LS.get("pendPinHash", "");

  function bukaDialogPin(mode, cb) {
    pinMode = mode; afterPin = cb;
    const err = $("#pinErr"); err.hidden = true; err.textContent = "";
    $("#pinInput").value = ""; $("#pinConfirm").value = "";
    const isSetup = mode === "setup" || mode === "change";
    $("#pinConfirmWrap").hidden = !isSetup;
    $("#pinConfirm").required = isSetup;
    $("#hPin").textContent = mode === "setup" ? "Buat PIN Pendamping" : mode === "change" ? "Ubah PIN Pendamping" : "Masukkan PIN Pendamping";
    $("#pinDesc").textContent = isSetup
      ? "Buat PIN 4 angka. Setelah disimpan, catat Kode Pemulihan yang muncul jika suatu saat lupa PIN."
      : "Masukkan PIN 4 angka untuk membuka menu Pendamping.";
    $("#pinSubmit").textContent = isSetup ? "Simpan PIN" : "Masuk";
    const lupa = $("#btnLupaPin");
    if (lupa) lupa.hidden = isSetup;
    $("#dlgPin").showModal();
    setTimeout(() => $("#pinInput").focus(), 60);
  }

  async function mintaAksesPendamping(lanjut) {
    await migrateLegacyPin();
    if (pinUnlocked) { resetIdleTimer(); lanjut(); return; }
    if (!hasPin()) {
      bukaDialogPin("setup", () => { pinUnlocked = true; resetIdleTimer(); lanjut(); });
    } else {
      bukaDialogPin("verify", () => { pinUnlocked = true; resetIdleTimer(); lanjut(); });
    }
  }

  /* ===================== Tanggal ===================== */
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const jamMenit = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const awalMinggu = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const awalBulan = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };
  const awalBulanLalu = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getTime(); };
  const tglPendek = (t) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  /* ===================== Skor target kata (B1: Hanya Recall + Tanggal Berbeda) ===================== */
  // Sesuai dokter: 2 = benar sempurna, 1 = belum sempurna ("nasi" -> "si"), 0 = belum mampu.
  // Lulus bila 3 penilaian RECALL terakhir semuanya skor 2 (100%) di minimal 2 tanggal berbeda.
  const obsKata = (a, id) => a.obs.filter((o) => o.id === id).sort((x, y) => x.t - y.t);
  const obsRecallKata = (a, id) => obsKata(a, id).filter((o) => !o.step || o.step === "Recall");

  function statKata(a, id) {
    const all = obsKata(a, id);
    const rec = obsRecallKata(a, id);
    const last = rec.slice(-3);
    const n = last.length;
    const persen = n ? Math.round(last.reduce((s, o) => s + o.s, 0) / (2 * n) * 100) : null;
    const unikTgl = new Set(last.map((o) => o.d || ymd(o.t))).size;
    return {
      n,
      persen,
      kuasai: n >= 3 && persen === 100 && unikTgl >= 2,
      butuhTglLain: n >= 3 && persen === 100 && unikTgl < 2,
      total: all.length,
      totalRecall: rec.length,
      lastObs: all[all.length - 1] || null
    };
  }
  const rataObs = (list) => list.length ? Math.round(list.reduce((s, o) => s + o.s, 0) / (2 * list.length) * 100) : null;

  /* ===================== Level (B2.4: 3 sesi >=80% di minimal 2 tanggal berbeda) ===================== */
  const sesiLevel = (a, no) => a.game.filter((g) => g.lv === no).sort((x, y) => x.t - y.t);
  const akurasi = (g) => g.total ? g.benar / g.total : 0;
  function lulusLevel(a, no) {
    const s = sesiLevel(a, no).slice(-3);
    if (s.length < 3) return false;
    const unikTgl = new Set(s.map((g) => ymd(g.t))).size;
    return unikTgl >= 2 && s.reduce((x, g) => x + akurasi(g), 0) / 3 >= 0.8;
  }
  const levelTerbuka = (a, no) => no === 1 || a.bukaLevel >= no || lulusLevel(a, no - 1);

  /* ===================== Beranda & menu anak ===================== */
  function renderBeranda() {
    updateCloudBadge();
    renderPintasan();
    const sel = $("#selAnak"), l = daftarAnak();
    sel.innerHTML = l.length ? l.map((a) => `<option value="${esc(a.id)}">${esc(a.nama)} (${esc(a.kode)})</option>`).join("")
      : '<option value="">(belum ada identitas anak)</option>';
    const akt = anakAktif();
    if (akt) sel.value = akt.id;
    const avatar = $("#anakAvatar");
    if (avatar) avatar.textContent = akt ? (akt.nama.trim()[0] || "A").toUpperCase() : "?";
    const kodeEl = $("#anakKodeBadge");
    const salinBtn = $("#btnSalinKodeBeranda");
    if (kodeEl) {
      if (akt && akt.kode) {
        kodeEl.hidden = false; kodeEl.textContent = "Kode: " + akt.kode;
        if (salinBtn) salinBtn.hidden = false;
      } else {
        kodeEl.hidden = true; if (salinBtn) salinBtn.hidden = true;
      }
    }
  }

  // Pintasan kategori + pratinjau kartu di tombol Anak (desain Figma).
  function renderPintasan() {
    const box = $("#katShortcuts");
    if (box) {
      box.innerHTML = "";
      P.urutKat(P.D.kategori).forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pintas";
        b.style.setProperty("--tc", P.figOf(k.id)[0]);
        b.innerHTML = `<span class="pi" aria-hidden="true">${esc(k.ikon)}</span><span>${esc(k.nama)}</span>`;
        b.onclick = () => { role = "anak"; P.state.kat = k.id; show("papan"); };
        box.appendChild(b);
      });
    }
    const mini = $("#anakMini");
    if (mini) {
      const all = P.allCards();
      mini.innerHTML = [["inti", "saya"], ["inti", "mau"], ["kegiatan", "main"]].map(([k, t]) => {
        const c = all.find((x) => x.kat === k && x.teks === t);
        return c ? `<span class="mini">${P.picHTML(c)}<b>${esc(c.teks)}</b></span>` : "";
      }).join("");
    }
  }

  function renderAnakMenu() {
    const a = anakAktif();
    $("#anakHalo").textContent = a ? `Halo, ${a.nama}!` : "Halo!";
  }

  function butuhAnak(lanjut) {
    if (anakAktif()) { lanjut(); return; }
    afterAnak = lanjut;
    $("#anakNama").value = ""; $("#anakCatatan").value = "";
    $("#dlgAnak").showModal();
  }

  /* ===================== Fitur A: Latihan Ucap (Sisi Anak + Cek Ucapan id-ID) ===================== */
  const U = { list: [], i: 0, coba: 0, recording: false, rec: null, stt: null, sttText: "", stream: null, timer: null, raf: null, actx: null, maxRms: 0, startT: 0 };

  function stopUcapAll() {
    if (U.timer) { clearInterval(U.timer); U.timer = null; }
    if (U.raf) { cancelAnimationFrame(U.raf); U.raf = null; }
    if (U.stt) { try { U.stt.abort(); } catch { /* abaikan */ } U.stt = null; }
    if (U.rec && U.rec.state === "recording") { try { U.rec.stop(); } catch { /* abaikan */ } }
    if (U.stream) { U.stream.getTracks().forEach((t) => t.stop()); U.stream = null; }
    if (U.actx) { U.actx.close().catch(() => {}); U.actx = null; }
    U.recording = false;
  }

  // Pencocokan ucapan anak terhadap kata target (mengembalikan saran skor 0 / 1 / 2)
  function normUcap(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  }
  function editDist(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }
  function evaluasiUcapan(targetRaw, transkripRaw, adaSuara) {
    const target = normUcap(targetRaw);
    const heard = normUcap(transkripRaw);
    if (!adaSuara && !heard) return { status: "hening", skorSaran: 0, heard: "" };
    if (!heard) return { status: "suara_saja", skorSaran: null, heard: "" };
    const words = heard.split(" ").filter(Boolean);
    // 1. Cocok persis (terdengar mengandung kata target penuh)
    if (heard === target || words.includes(target) || heard.includes(target)) {
      return { status: "benar", skorSaran: 2, heard };
    }
    // 2. Cek kemiripan huruf & kecocokan potongan suku kata (mis. "nasi" -> "si", "na", "naci")
    let bestSim = 0;
    let partialHit = false;
    for (const w of words) {
      const maxLen = Math.max(target.length, w.length) || 1;
      const sim = 1 - editDist(target, w) / maxLen;
      if (sim > bestSim) bestSim = sim;
      if (w.length >= 2 && (target.includes(w) || w.includes(target.slice(0, Math.max(2, Math.ceil(target.length / 2)))))) {
        partialHit = true;
      }
    }
    const fullSim = 1 - editDist(target, heard) / (Math.max(target.length, heard.length) || 1);
    bestSim = Math.max(bestSim, fullSim);
    if (bestSim >= 0.85) return { status: "benar", skorSaran: 2, heard };
    if (bestSim >= 0.45 || partialHit) return { status: "hampir", skorSaran: 1, heard };
    return { status: "belum", skorSaran: 0, heard };
  }

  async function bersihkanRekamanLama(idAnak) {
    if (!idAnak) return;
    const a = getA(idAnak);
    const batas = Date.now() - 90 * 86400 * 1000;
    const lama = (a.rekaman || []).filter((r) => r.t < batas);
    if (!lama.length) return;
    for (const r of lama) {
      try { await DB.del(`rek:${idAnak}:${r.id}`); } catch { /* abaikan */ }
    }
    a.rekaman = (a.rekaman || []).filter((r) => r.t >= batas);
    saveA(a, idAnak, true);
  }

  function bukaLatihanUcap() {
    if (!LS.get("consentUcap", false)) {
      $("#dlgConsentUcap").showModal();
      return;
    }
    mulaiLatihanUcap();
  }

  async function mulaiLatihanUcap() {
    const idAnak = aktifId();
    await bersihkanRekamanLama(idAnak);
    const a = getA(idAnak);
    const map = kartuById();
    let kataList = (a.target || []).map((id) => map.get(id)).filter((c) => c && !c.hidden).slice(0, 10);
    if (!kataList.length) {
      const defIds = ["makanan-nasi", "alatmakan-sendok", "alatmakan-piring", "tidur-bantal", "orang-mama"];
      kataList = defIds.map((id) => map.get(id)).filter(Boolean);
    }
    U.list = kataList; U.i = 0; U.coba = 0;
    show("ucap");
    renderUcapKata();
  }

  function renderUcapKata(pesanPositif = "", errMikrofon = "") {
    const c = U.list[U.i];
    if (!c) { renderUcapSelesai(); return; }
    const a = getA();
    const durasi = Math.max(3, Math.min(10, Number(a.ucapDurasi) || 5));
    const dots = U.list.map((_, k) => `<i class="${k < U.i ? "d" : k === U.i ? "n" : ""}"></i>`).join("");
    $("#ucapTitle").textContent = `Latihan Ucap (${U.i + 1}/${U.list.length})`;
    $("#ucapBody").innerHTML = `
      <div class="dots">${dots}</div>
      <div class="ucap-stage">
        <div class="besar">${P.picHTML(c)}</div>
        <h2 class="ucap-word">${esc(c.teks)}</h2>
        <div id="ucapFeedback" class="ucap-fb">${pesanPositif ? `<mark>${esc(pesanPositif)}</mark>` : "Dengarkan dulu, lalu tekan Giliranmu!"}</div>
        ${errMikrofon ? `<div class="edit-banner">${esc(errMikrofon)}</div>` : ""}
        <div id="ucapCountdown" class="ucap-count" hidden></div>
        <div id="ucapBarWrap" class="ucap-bar-wrap" hidden>
          <div class="bar"><i id="ucapBarFill" style="width:0%"></i></div>
          <small id="ucapBarLbl" class="muted">Merekam (${durasi} detik)…</small>
        </div>
        <div class="row" style="justify-content:center;margin-top:.8rem">
          <button type="button" class="btn big" id="uDengar">Dengar contoh</button>
          ${U.coba < 3 ? `<button type="button" class="btn btn-primary big" id="uGiliran">${U.coba ? `Coba lagi (${3 - U.coba}×)` : "Giliranmu"}</button>` : ""}
          <button type="button" class="btn big" id="uStop" hidden>Selesai rekam</button>
          ${U.coba > 0 ? `<button type="button" class="btn big" id="uLanjut">${U.i + 1 < U.list.length ? "Kata berikutnya" : "Selesai"}</button>` : ""}
        </div>
      </div>`;
    $("#uDengar").onclick = () => P.playCards([c]);
    const gBtn = $("#uGiliran");
    if (gBtn) gBtn.onclick = () => mulaiCountdownUcap(c, durasi);
    $("#uStop").onclick = () => { if (U.rec && U.rec.state === "recording") U.rec.stop(); };
    const lBtn = $("#uLanjut");
    if (lBtn) lBtn.onclick = () => { U.i++; U.coba = 0; renderUcapKata(); };
    if (!pesanPositif && !errMikrofon) setTimeout(() => P.playCards([c]), 250);
  }

  function mulaiCountdownUcap(card, durasi) {
    P.stopSpeech();
    const gBtn = $("#uGiliran"); if (gBtn) gBtn.disabled = true;
    const dBtn = $("#uDengar"); if (dBtn) dBtn.disabled = true;
    const cd = $("#ucapCountdown");
    cd.hidden = false;
    let n = 3;
    cd.textContent = String(n);
    const iv = setInterval(() => {
      n--;
      if (n > 0) {
        cd.textContent = String(n);
      } else {
        clearInterval(iv);
        cd.hidden = true;
        rekamUcap(card, durasi);
      }
    }, 800);
  }

  async function rekamUcap(card, durasi) {
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      renderUcapKata("", "Peramban ini belum mendukung perekaman mikrofon. Coba buka di Chrome atau APK Android.");
      return;
    }
    try {
      U.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      renderUcapKata("", "Izin mikrofon belum aktif. Izinkan akses mikrofon di pengaturan browser/HP (butuh HTTPS, localhost, atau APK), lalu coba lagi.");
      return;
    }

    // AnalyserNode sederhana untuk mendeteksi apakah ada suara atau hening
    U.maxRms = 0;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        U.actx = new AC();
        const src = U.actx.createMediaStreamSource(U.stream);
        const an = U.actx.createAnalyser();
        an.fftSize = 512;
        src.connect(an);
        const buf = new Uint8Array(an.fftSize);
        const sample = () => {
          if (!U.recording) return;
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          const rms = Math.sqrt(sum / buf.length);
          if (rms > U.maxRms) U.maxRms = rms;
          U.raf = requestAnimationFrame(sample);
        };
        U.recording = true;
        sample();
      }
    } catch { U.recording = true; }

    // Jalankan SpeechRecognition (id-ID) paralel jika didukung browser untuk mendeteksi benar / belum lengkap / belum cocok
    U.sttText = "";
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      try {
        U.stt = new SR();
        U.stt.lang = "id-ID";
        U.stt.interimResults = true;
        U.stt.continuous = true;
        U.stt.onresult = (ev) => {
          let txt = "";
          for (let i = 0; i < ev.results.length; i++) txt += " " + ev.results[i][0].transcript;
          U.sttText = txt.trim();
        };
        U.stt.onerror = () => {};
        U.stt.start();
      } catch { U.stt = null; }
    }

    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      .find((t) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
    const chunks = [];
    U.rec = new MediaRecorder(U.stream, mime ? { mimeType: mime } : undefined);
    U.rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    U.startT = Date.now();
    $("#ucapBarWrap").hidden = false;
    $("#uStop").hidden = false;
    const fill = $("#ucapBarFill"), lbl = $("#ucapBarLbl");
    U.timer = setInterval(() => {
      const elapsed = (Date.now() - U.startT) / 1000;
      const pct = Math.min(100, Math.round((elapsed / durasi) * 100));
      if (fill) fill.style.width = pct + "%";
      if (lbl) lbl.textContent = `Merekam… ${Math.max(0, Math.ceil(durasi - elapsed))} detik lagi`;
      if (elapsed >= durasi && U.rec && U.rec.state === "recording") U.rec.stop();
    }, 100);

    U.rec.onstop = async () => {
      const actualDur = Math.max(1, Math.round((Date.now() - U.startT) / 100) / 10);
      const adaSuara = U.maxRms > 0.015;
      const sttRef = U.stt;
      if (sttRef) { try { sttRef.stop(); } catch { /* abaikan */ } }
      // Beri jeda singkat 250ms agar hasil akhir SpeechRecognition masuk
      await new Promise((r) => setTimeout(r, 250));
      const heardText = U.sttText;
      const ev = evaluasiUcapan(card.ucap || card.teks, heardText, adaSuara);
      stopUcapAll();

      if (chunks.length) {
        const blob = new Blob(chunks, { type: (U.rec && U.rec.mimeType) || mime || "audio/webm" });
        const idAnak = aktifId();
        const rekId = "r" + Date.now().toString(36);
        try {
          await DB.set(`rek:${idAnak}:${rekId}`, blob);
          const a = getA(idAnak);
          a.rekaman = a.rekaman || [];
          a.rekaman.push({
            id: rekId,
            kataId: card.id,
            t: Date.now(),
            d: ymd(Date.now()),
            durasi: actualDur,
            adaSuara,
            transkrip: ev.heard,
            statusCek: ev.status,
            skorSaran: ev.skorSaran,
            skor: null,
            catatan: ""
          });
          saveA(a, idAnak, true); // lokal saja, tidak diunggah ke Supabase
        } catch { /* abaikan jika penuh */ }
      }
      U.coba++;
      let pesan = "Hebat, sudah mencoba!";
      if (ev.status === "benar") {
        nadaCeria("ok");
        pesan = `Hebat! Ucapan "${card.teks}" terdengar jelas!`;
      } else if (ev.status === "hampir") {
        pesan = `Bagus, hampir pas! ${ev.heard ? `(terdengar "${ev.heard}"). ` : ""}Yuk dengar contohnya lalu coba lagi.`;
      } else if (ev.status === "belum") {
        pesan = `Belum pas dengan "${card.teks}"${ev.heard ? ` (terdengar "${ev.heard}")` : ""}. Yuk dengar contohnya lalu coba lagi ya.`;
      } else if (ev.status === "hening") {
        pesan = "Suaramu belum terdengar. Dekatkan ke mikrofon lalu coba lagi ya.";
      } else {
        nadaCeria("ok");
        pesan = "Hebat, suaramu sudah terekam! Pendamping akan mendengarkannya.";
      }
      renderUcapKata(pesan);
      bicara(ev.status === "benar" ? "Hebat! Ucapanmu jelas sekali!" : ev.status === "hampir" ? "Bagus, hampir pas! Ayo coba lagi." : ev.status === "suara_saja" ? "Hebat, sudah mencoba!" : "Ayo coba lagi ya.");
    };
    U.rec.start();
  }

  function renderUcapSelesai() {
    nadaCeria("selesai");
    $("#ucapTitle").textContent = "Selesai!";
    $("#ucapBody").innerHTML = `
      <div class="hasil">
        <h2>Hebat sekali!</h2>
        <p class="muted">Semua kata latihan sudah dicoba. Rekaman tersimpan aman di perangkat untuk didengarkan pendamping.</p>
        <div class="row" style="justify-content:center;margin-top:1rem">
          <button type="button" class="btn btn-primary big" id="uUlangSemua">Latihan lagi</button>
          <button type="button" class="btn big" id="uSelesaiHome">Kembali</button>
        </div>
      </div>`;
    bicara("Hebat sekali! Latihan ucap selesai.");
    $("#uUlangSemua").onclick = () => mulaiLatihanUcap();
    $("#uSelesaiHome").onclick = () => show("anak");
  }

  /* ===================== Game 3 Tahap (B2: Soal manual konkret, tanggal berbeda) ===================== */
  const photoOK = {};
  function cekFoto(cards) {
    return Promise.all(cards.map((c) => new Promise((res) => {
      if (P.media.foto[c.id]) { photoOK[c.id] = true; return res(); }
      if (c.id in photoOK) return res();
      const src = P.cardPhotoSrc ? P.cardPhotoSrc(c) : `foto/${c.id}.jpg`;
      if (!src) { photoOK[c.id] = false; return res(); }
      const im = new Image();
      im.onload = () => { photoOK[c.id] = true; res(); };
      im.onerror = () => { photoOK[c.id] = false; res(); };
      im.src = src;
    })));
  }
  const kartuLevel = (no) => P.allCards().filter((c) => !c.hidden && B.meta[c.id] && B.meta[c.id].lv === no);
  const TAHAP = [
    { no: 1, nama: "Pelabelan (Mengenal benda)", info: "Dengar namanya lalu pilih gambarnya, atau lihat gambar lalu pilih katanya." },
    { no: 2, nama: "Pemahaman Fungsi (Untuk apa?)", info: "Dengar kegunaan benda lalu pilih gambar yang cocok." },
    { no: 3, nama: "Asosiasi Konsep Tinggi", info: "Pilih benda berdasarkan kelompok atau cirinya (mis. hewan yang bisa terbang)." }
  ];
  const G = { level: 1, tahap: 1, kel: "semua", soal: [], i: 0, benar: 0, kunci: false };

  function renderGameMenu() {
    const a = getA();
    $("#gameTitle").textContent = "Belajar & Main";
    $("#gameBody").innerHTML = `
      <div class="mascot"><svg class="kiki md" aria-hidden="true"><use href="#kiki"/></svg><div class="bubble">Halo ${esc((anakAktif() || {}).nama || "")}! Aku Kiki. Ayo main tebak gambar!</div></div>
      <div class="levels">${B.level.map((L) => {
        const buka = levelTerbuka(a, L.no);
        const s = sesiLevel(a, L.no).slice(-3);
        const prog = s.length ? `Sesi terakhir: ${s.map((g) => Math.round(akurasi(g) * 100) + "%").join(", ")}` : "Belum ada sesi";
        return `<div class="lvl ${buka ? "" : "terkunci"}">
          <h3>${buka ? "⭐" : "🔒"} Level ${L.no}: ${esc(L.nama)}</h3>
          <p class="muted">${esc(L.info)}</p>
          ${buka ? `<p class="muted">${esc(prog)}${lulusLevel(a, L.no) ? " · Lulus" : ""}</p>
            <div class="chips" data-lv="${L.no}">${["semua", ...L.kelompok].map((k) =>
              `<button class="chipk ${G.level === L.no && G.kel === k ? "on" : ""}" data-lv="${L.no}" data-k="${k}">${k === "semua" ? "Semua" : esc(B.kelompok[k].nama)}</button>`).join("")}</div>
            <div class="tahap">${TAHAP.map((t) => `<button class="btn big" data-start="${L.no}:${t.no}"><strong>Tahap ${t.no}: ${esc(t.nama)}</strong><br><small>${esc(t.info)}</small></button>`).join("")}</div>`
          : `<p>Selesaikan Level ${L.no - 1} dulu (rata-rata 80% pada 3 sesi di minimal 2 hari berbeda), atau minta pendamping membukanya.</p>`}
        </div>`;
      }).join("")}</div>`;
    document.querySelectorAll("#gameBody .chipk").forEach((b) => b.onclick = () => {
      G.level = Number(b.dataset.lv); G.kel = b.dataset.k; renderGameMenu();
    });
    document.querySelectorAll("#gameBody [data-start]").forEach((b) => b.onclick = () => {
      const [lv, th] = b.dataset.start.split(":").map(Number);
      if (G.level !== lv) G.kel = "semua";
      mulaiGame(lv, th);
    });
  }

  function buatSoalKhusus(lv, tahap, kel, semua, map) {
    const bank = (B.soalKhusus && B.soalKhusus["tahap" + tahap]) || [];
    const cocok = bank.filter((s) => s.lv === lv && (kel === "semua" || s.kel.includes(kel)));
    const hasil = [];
    for (const s of acak(cocok)) {
      const kandidatBenar = s.benar.map((id) => map.get(id)).filter(Boolean);
      if (!kandidatBenar.length) continue;
      const t = acak(kandidatBenar)[0];
      const kecuali = new Set(s.kecuali || s.benar);
      const pool = semua.filter((c) => !kecuali.has(c.id));
      const dist = []; const seen = new Set([t.emoji]);
      for (const c of acak(pool)) {
        if (!seen.has(c.emoji)) { seen.add(c.emoji); dist.push(c); }
        if (dist.length === 2) break;
      }
      if (dist.length === 2) {
        hasil.push({ t, mode: "A", prompt: s.prompt, pilih: acak([t, ...dist]), salah: 0 });
      }
    }
    return hasil;
  }

  function buatSoal(lv, tahap, kel) {
    const semua = kartuLevel(lv);
    const map = new Map(semua.map((c) => [c.id, c]));
    const target = kel === "semua" ? semua : semua.filter((c) => B.meta[c.id].k === kel);
    if (target.length < 3) return [];
    const dist = (t, boleh) => {
      let pool = semua.filter((c) => c.id !== t.id && boleh(c));
      if (pool.length < 2) pool = semua.filter((c) => c.id !== t.id);
      const uniq = []; const seen = new Set([t.emoji]);
      for (const c of acak(pool)) { if (!seen.has(c.emoji)) { seen.add(c.emoji); uniq.push(c); } if (uniq.length === 2) break; }
      return uniq;
    };

    const khusus = (tahap === 2 || tahap === 3) ? buatSoalKhusus(lv, tahap, kel, semua, map) : [];
    const sisa = Math.max(0, 8 - khusus.length);
    // Filter agar tidak muncul soal janggal ("kata sifat" di tahap 3 atau bocor jawaban)
    const targetAman = target.filter((t) => !(tahap === 3 && B.meta[t.id].k === "sifat"));
    const poolTarget = targetAman.length >= 3 ? targetAman : target;
    const urut = [];
    while (urut.length < sisa) urut.push(...acak(poolTarget));
    const reguler = urut.slice(0, sisa).map((t) => {
      const m = B.meta[t.id];
      let q;
      if (tahap === 1) {
        const mode = Math.random() < 0.5 ? "A" : "B";
        q = { t, mode, prompt: mode === "A" ? `Mana yang namanya ${t.ucap || t.teks}?` : "Ini apa?", pilih: [t, ...dist(t, () => true)] };
      } else if (tahap === 2) {
        q = { t, mode: "A", prompt: `Mana yang ${m.fungsi}?`, pilih: [t, ...dist(t, (c) => B.meta[c.id].k !== m.k)] };
      } else {
        q = { t, mode: "A", prompt: `Mana yang termasuk ${B.kelompok[m.k].kelas}?`, pilih: [t, ...dist(t, (c) => B.meta[c.id].k !== m.k)] };
      }
      q.pilih = acak(q.pilih); q.salah = 0;
      return q;
    }).filter((q) => q.pilih.length === 3);

    return acak([...khusus, ...reguler]).slice(0, 8);
  }

  async function mulaiGame(lv, tahap) {
    G.level = lv; G.tahap = tahap; G.i = 0; G.benar = 0; G.kunci = false;
    await cekFoto(kartuLevel(lv));
    G.soal = buatSoal(lv, tahap, G.kel);
    if (G.soal.length < 4) { alert("Kartu di pilihan ini belum cukup. Pilih 'Semua'."); return; }
    renderSoal();
  }

  // Kalimat tetap Kiki memakai rekaman (kalau ada); kalimat lain diucapkan suara otomatis.
  const kikiKartu = (t) => ({ id: B.kikiLines.some((l) => l.t === t) ? B.kikiId(t) : "_g", teks: t, ucap: "" });
  const bicara = (t) => P.playCards([kikiKartu(t)]);
  // "Mana yang namanya ..." = rekaman Kiki + rekaman nama benda (kata kartu).
  const bicaraSoal = (q) => {
    const awal = "Mana yang namanya ";
    if (q.t && q.prompt.startsWith(awal)) P.playCards([kikiKartu(awal.trim()), q.t]);
    else bicara(q.prompt);
  };
  const bubble = (t) => { const b = $("#gameBody .bubble"); if (b) b.textContent = t; };

  function nadaCeria(tipe = "ok") {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const notes = tipe === "selesai" ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = ctx.currentTime + i * 0.11;
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.08, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(start); osc.stop(start + 0.24);
      });
      setTimeout(() => ctx.close().catch(() => {}), 900);
    } catch { /* abaikan */ }
  }

  function renderSoal() {
    const q = G.soal[G.i];
    if (!q) return selesaiGame();
    G.kunci = false;
    $("#gameTitle").textContent = `Level ${G.level} · Tahap ${G.tahap}`;
    const dots = G.soal.map((_, k) => `<i class="${k < G.i ? "d" : k === G.i ? "n" : ""}"></i>`).join("");
    const modeB = G.tahap === 1 && q.mode === "B";
    $("#gameBody").innerHTML = `
      <div class="dots" aria-label="Soal ${G.i + 1} dari ${G.soal.length}">${dots}</div>
      <div class="mascot"><svg class="kiki md" aria-hidden="true"><use href="#kiki"/></svg><div class="bubble">${esc(q.prompt)}</div>
        <button class="btn" id="ulang" aria-label="Ulangi suara">Ulang</button></div>
      ${modeB ? `<div class="besar">${P.picHTML(q.t)}</div>` : ""}
      <div class="pilihan ${modeB ? "kata" : ""}">${q.pilih.map((c, k) => modeB
        ? `<button class="choice kata" data-k="${k}"><span class="lbl">${esc(c.teks)}</span></button>`
        : `<button class="choice" data-k="${k}" aria-label="${esc(c.teks)}"><span class="pic">${P.picHTML(c)}</span>${photoOK[c.id] ? "" : `<span class="lbl">${esc(c.teks)}</span>`}</button>`).join("")}</div>
      <div class="row end"><button class="btn" id="stopGame">Selesai</button></div>`;
    $("#ulang").onclick = () => bicaraSoal(q);
    $("#stopGame").onclick = () => { if (confirm("Berhenti dan kembali ke menu?")) { P.stopSpeech(); renderGameMenu(); } };
    document.querySelectorAll("#gameBody .choice").forEach((b) => b.onclick = () => jawab(q, q.pilih[Number(b.dataset.k)], b));
    setTimeout(() => bicaraSoal(q), 250);
  }

  function jawab(q, c, btn) {
    if (G.kunci) return;
    if (c.id === q.t.id) {
      G.kunci = true;
      btn.classList.add("ok");
      if (q.salah === 0) G.benar++;
      nadaCeria("ok");
      bubble("Pintar sekali! Hebat!"); bicara("Pintar sekali! Hebat!");
      setTimeout(() => { G.i++; renderSoal(); }, 1400);
    } else {
      q.salah++;
      btn.disabled = true;
      bubble("Hampir! Coba lagi ya!"); bicara("Hampir! Coba lagi ya!");
      if (q.salah >= 2) {
        const idx = q.pilih.findIndex((x) => x.id === q.t.id);
        document.querySelectorAll("#gameBody .choice")[idx].classList.add("petunjuk");
      }
    }
  }

  function selesaiGame() {
    const a = getA();
    const hasil = { t: Date.now(), lv: G.level, tahap: G.tahap, kel: G.kel, benar: G.benar, total: G.soal.length };
    const sebelum = levelTerbuka(a, G.level + 1);
    a.game.push(hasil); saveA(a);
    const baruBuka = !sebelum && levelTerbuka(a, G.level + 1);
    const pct = Math.round(akurasi(hasil) * 100);
    $("#gameTitle").textContent = "Selesai!";
    $("#gameBody").innerHTML = `
      <div class="mascot"><svg class="kiki md" aria-hidden="true"><use href="#kiki"/></svg><div class="bubble">${pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi."}</div></div>
      <div class="hasil">
        <p><strong>${hasil.benar} dari ${hasil.total}</strong> benar pada percobaan pertama.</p>
        ${baruBuka ? `<p class="buka">Level ${G.level + 1} terbuka!</p>` : ""}</div>
      <div class="row" style="justify-content:center"><button class="btn btn-primary big" id="lagi">Main lagi</button><button class="btn big" id="menu">Menu</button></div>`;
    nadaCeria("selesai");
    bicara(pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi.");
    $("#lagi").onclick = () => mulaiGame(G.level, G.tahap);
    $("#menu").onclick = renderGameMenu;
  }

  /* ===================== Pendamping ===================== */
  const TAB_PEND = [
    ["skor", "Skor & Grafik"],
    ["target", "Target & Nilai"],
    ["rekaman", "Rekaman Latihan"],
    ["level", "Level"],
    ["kartu", "Kartu & Suara"],
    ["studio", "Studio Rekam"],
    ["data", "Anak & Online"]
  ];
  let tabPend = "skor", periode = "minggu", tglPilih = "", tahapSesi = "Recall", lastToast = "";

  function renderPend() {
    if (window.STUDIO) window.STUDIO.stop();
    updateCloudBadge();
    const nav = $("#pendTabs");
    nav.innerHTML = "";
    const aData = anakAktif() ? getA() : null;
    const belumNilai = aData ? (aData.rekaman || []).filter((r) => r.skor === null).length : 0;
    TAB_PEND.forEach(([id, nama]) => {
      const b = document.createElement("button");
      b.className = "tab"; b.style.setProperty("--kc", "#1d2230");
      b.setAttribute("aria-selected", String(id === tabPend));
      b.textContent = id === "rekaman" && belumNilai ? `${nama} (${belumNilai})` : nama;
      b.onclick = () => { tabPend = id; renderPend(); };
      nav.appendChild(b);
    });
    const a = anakAktif();
    $("#pendTitle").textContent = a ? `Pendamping · ${a.nama} (${a.kode})` : "Pendamping";
    const body = $("#pendBody");
    if (!a && tabPend !== "data" && tabPend !== "studio") {
      body.innerHTML = '<p>Belum ada identitas anak. Buka tab <strong>Anak &amp; Online</strong> untuk menambah anak atau menautkan Kode Anak.</p>';
      return;
    }
    ({ skor: tabSkor, target: tabTarget, rekaman: tabRekaman, level: tabLevel, kartu: tabKartu, studio: (b) => window.STUDIO.render(b), data: tabData })[tabPend](body);
  }

  const kartuById = () => new Map(P.allCards().map((c) => [c.id, c]));
  const mini = (c) => c ? `<span class="mini">${P.picHTML(c)}</span>` : "";
  const bar = (p) => `<div class="bar"><i style="width:${p || 0}%"></i></div>`;

  function renderTrenChartSVG(tren) {
    const W = 560, H = 170, padL = 36, padR = 18, padT = 18, padB = 28;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const xAt = (i) => padL + (tren.length > 1 ? (i / (tren.length - 1)) * plotW : plotW / 2);
    const yAt = (v) => padT + plotH - (v / 100) * plotH;

    const gridLines = [0, 50, 100].map((v) => {
      const y = yAt(v);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#dcd7c8" stroke-dasharray="${v === 0 ? "" : "3,3"}" />
        <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#5b6475">${v}%</text>`;
    }).join("");
    const xLabels = tren.map((t, i) => `<text x="${xAt(i)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#5b6475">${esc(tglPendek(t.s))}</text>`).join("");
    const lineFor = (key, color) => {
      const pts = tren.map((t, i) => (t[key] === null ? null : { x: xAt(i), y: yAt(t[key]), v: t[key] })).filter(Boolean);
      if (!pts.length) return "";
      const poly = pts.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${pts.map((p) => `${p.x},${p.y}`).join(" ")}" />` : "";
      const dots = pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="${color}" stroke="#fff" stroke-width="1.5"><title>${p.v}%</title></circle>
        <text x="${p.x}" y="${Math.max(12, p.y - 8)}" text-anchor="middle" font-size="10" font-weight="600" fill="${color}">${p.v}%</text>`).join("");
      return poly + dots;
    };
    if (!tren.some((t) => t.o !== null || t.g !== null)) {
      return '<p class="muted">Grafik perkembangan akan tampil otomatis setelah ada penilaian target atau sesi game.</p>';
    }
    return `<div class="chart-box">
      <svg viewBox="0 0 ${W} ${H}" class="trend-svg" role="img" aria-label="Grafik tren persentase perkembangan 8 minggu">
        ${gridLines}${xLabels}${lineFor("g", "#e05a3a")}${lineFor("o", "#2563eb")}
      </svg>
      <div class="chart-legend">
        <span><i style="background:#2563eb"></i> Penilaian Terapis (%)</span>
        <span><i style="background:#e05a3a"></i> Akurasi Game (%)</span>
      </div>
    </div>`;
  }

  // B6.1: Cetak / PDF Laporan Terapis per anak
  function cetakLaporanTerapis() {
    const prof = anakAktif(); if (!prof) return;
    const a = getA(), map = kartuById(), now = Date.now();
    const dari = periode === "minggu" ? awalMinggu(now) : awalBulan(now);
    const obs = a.obs.filter((o) => o.t >= dari);
    const namaPeriode = periode === "minggu" ? "Minggu Ini" : "Bulan Ini";
    const rows = obs.slice().sort((x, y) => (x.d || "").localeCompare(y.d || "")).map((o) =>
      `<tr><td>${esc(o.d || ymd(o.t))}</td><td>${esc((map.get(o.id) || { teks: o.id }).teks)}</td><td>${esc(o.step || "Recall")}</td><td>${esc(o.sumber || "manual")}</td><td><strong>${o.s}/2</strong></td></tr>`
    ).join("");
    const lulus = [...new Set([...(a.dikuasai || []), ...a.target.filter((id) => statKata(a, id).kuasai)])]
      .map((id) => (map.get(id) || { teks: id }).teks).join(", ") || "Belum ada";
    const catList = Object.entries(a.catatan || {}).filter(([, v]) => v).slice(-5)
      .map(([d, v]) => `<li><strong>${esc(d)}:</strong> ${esc(v)}</li>`).join("");

    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) { alert("Izinkan popup di browser untuk mencetak laporan terapis."); return; }
    win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Terapis - ${esc(prof.nama)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#1b1f2a;padding:24px;max-width:780px;margin:0 auto}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:13px}th{background:#f3f3f3}.meta{color:#555;margin-bottom:16px}@media print{button{display:none}}</style></head><body>
      <button onclick="window.print()">Cetak / Simpan PDF</button>
      <h1>Laporan Perkembangan Komunikasi (AAC)</h1>
      <div class="meta">Anak: <strong>${esc(prof.nama)}</strong> (${esc(prof.kode)}) · Periode: <strong>${namaPeriode}</strong> · Dicetak: ${new Date().toLocaleDateString("id-ID")}</div>
      <p><strong>Persentase penilaian periode ini:</strong> ${rataObs(obs) === null ? "–" : rataObs(obs) + "%"} (${obs.length}× pengamatan)</p>
      <p><strong>Kata dikuasai (100% Recall):</strong> ${esc(lulus)}</p>
      <h3>Riwayat Penilaian</h3>
      ${rows ? `<table><thead><tr><th>Tanggal</th><th>Kata target</th><th>Tahap</th><th>Sumber</th><th>Skor</th></tr></thead><tbody>${rows}</tbody></table>` : "<p>Belum ada penilaian pada periode ini.</p>"}
      ${catList ? `<h3>Catatan Pengamatan</h3><ul>${catList}</ul>` : ""}
      <p style="font-size:12px;color:#666;margin-top:24px">Skor: 2 = benar sempurna, 1 = belum sempurna, 0 = belum mampu. Kelulusan: 3 penilaian Recall terakhir semuanya 2 di minimal 2 tanggal berbeda.</p>
    </body></html>`);
    win.document.close();
  }

  function tabSkor(body) {
    const a = getA(), now = Date.now();
    const dari = periode === "minggu" ? awalMinggu(now) : awalBulan(now);
    const obs = a.obs.filter((o) => o.t >= dari), gm = a.game.filter((g) => g.t >= dari);
    const gAcc = gm.length ? Math.round(gm.reduce((s, g) => s + akurasi(g), 0) / gm.length * 100) : null;
    const map = kartuById();
    const idKata = [...new Set(obs.map((o) => o.id))];
    const baris = idKata.map((id) => {
      const lst = obs.filter((o) => o.id === id), st = statKata(a, id);
      return `<div class="bar-row"><span>${mini(map.get(id))} ${esc((map.get(id) || { teks: id }).teks)} ${st.kuasai ? "· Lulus" : ""}</span><span>${rataObs(lst)}% <small>(${lst.length}×)</small></span>${bar(rataObs(lst))}</div>`;
    }).join("") || '<p class="muted">Belum ada penilaian pada periode ini.</p>';

    // B1.6: Perbandingan dengan bulan lalu & kata lulus bulan ini
    let bandingHtml = "";
    if (periode === "bulan") {
      const laluDari = awalBulanLalu(now), laluSampai = awalBulan(now);
      const obsLalu = a.obs.filter((o) => o.t >= laluDari && o.t < laluSampai);
      const rIni = rataObs(obs), rLalu = rataObs(obsLalu);
      const selisih = (rIni !== null && rLalu !== null) ? (rIni - rLalu) : null;
      const teksBanding = selisih === null
        ? "Belum ada data bulan lalu untuk dibandingkan."
        : selisih > 0 ? `Naik +${selisih}% dibanding bulan lalu (${rLalu}%).`
        : selisih < 0 ? `Turun ${selisih}% dibanding bulan lalu (${rLalu}%).`
        : `Sama dengan bulan lalu (${rLalu}%).`;
      const lulusBulanIni = a.target.filter((id) => {
        const st = statKata(a, id);
        return st.kuasai && st.lastObs && st.lastObs.t >= dari;
      }).map((id) => (map.get(id) || { teks: id }).teks);
      bandingHtml = `<div class="card-box">
        <h3>Ringkasan Evaluasi Bulanan</h3>
        <p style="margin:0 0 .35rem">${esc(teksBanding)}</p>
        <p class="muted" style="margin:0">Kata lulus bulan ini: <strong>${lulusBulanIni.length ? esc(lulusBulanIni.join(", ")) : "belum ada"}</strong></p>
      </div>`;
    }

    const tren = [];
    for (let k = 7; k >= 0; k--) {
      const d = new Date(awalMinggu(now)); d.setDate(d.getDate() - 7 * k);
      const s = d.getTime(), e = s + 7 * 864e5;
      const o = a.obs.filter((x) => x.t >= s && x.t < e), g = a.game.filter((x) => x.t >= s && x.t < e);
      tren.push({ s, o: rataObs(o), g: g.length ? Math.round(g.reduce((x, y) => x + akurasi(y), 0) / g.length * 100) : null, no: o.length, ng: g.length });
    }

    const riwayatObs = a.obs.slice().sort((x, y) => (y.d || "").localeCompare(x.d || "") || y.t - x.t).slice(0, 20);
    const riwayatRows = riwayatObs.map((o) => {
      const c = map.get(o.id);
      return `<tr><td>${esc(o.d || ymd(o.t))} <small class="muted">${jamMenit(o.t)}</small></td><td>${esc(c ? c.teks : o.id)}</td><td>${esc(o.step || "Recall")}</td><td>${esc(o.sumber || "manual")}</td><td><strong>${o.s}/2</strong></td></tr>`;
    }).join("");

    body.innerHTML = `
      <div class="row between" style="margin-bottom:.9rem">
        <div class="seg" style="margin:0"><button class="btn ${periode === "minggu" ? "btn-primary" : ""}" data-p="minggu">Minggu ini</button>
          <button class="btn ${periode === "bulan" ? "btn-primary" : ""}" data-p="bulan">Evaluasi Bulanan</button></div>
        <button type="button" class="btn" id="btnCetakLaporan">Cetak / PDF Laporan</button>
      </div>
      <div class="kpi">
        <div><b>${rataObs(obs) === null ? "–" : rataObs(obs) + "%"}</b><span>Skor penilaian (${obs.length}×)</span></div>
        <div><b>${gAcc === null ? "–" : gAcc + "%"}</b><span>Akurasi game (${gm.length} sesi)</span></div>
        <div><b>${(a.dikuasai || []).length + a.target.filter((id) => statKata(a, id).kuasai).length}</b><span>Kata dikuasai (100%)</span></div>
      </div>
      ${bandingHtml}
      <h3>Grafik perkembangan (8 minggu)</h3>
      ${renderTrenChartSVG(tren)}
      <h3>Per kata (${periode === "minggu" ? "minggu ini" : "bulan ini"})</h3>${baris}
      <h3>Lembar riwayat penilaian terapis</h3>
      ${riwayatRows ? `<table class="tbl"><thead><tr><th>Tanggal</th><th>Kata target</th><th>Tahap</th><th>Sumber</th><th>Skor</th></tr></thead><tbody>${riwayatRows}</tbody></table>` : '<p class="muted">Belum ada catatan pengamatan.</p>'}
      <h3>Tabel perkembangan per minggu</h3>
      <table class="tbl"><thead><tr><th>Minggu</th><th>Penilaian Terapis</th><th>Game Anak</th></tr></thead><tbody>${tren.map((t) =>
        `<tr><td>${tglPendek(t.s)}</td><td>${t.o === null ? "–" : t.o + "% (" + t.no + "×)"}</td><td>${t.g === null ? "–" : t.g + "% (" + t.ng + " sesi)"}</td></tr>`).join("")}</tbody></table>`;
    body.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { periode = b.dataset.p; renderPend(); });
    $("#btnCetakLaporan").onclick = cetakLaporanTerapis;
  }

  function saranPenggantiKata(a, lulusId) {
    const lv = (B.meta[lulusId] && B.meta[lulusId].lv) || 1;
    const sudah = new Set([...a.target, ...(a.dikuasai || [])]);
    return P.allCards().filter((c) => !c.hidden && !sudah.has(c.id) && B.meta[c.id] && B.meta[c.id].lv === lv).slice(0, 3);
  }

  function tabTarget(body) {
    const a = getA(), map = kartuById(), hariIni = ymd(Date.now());
    const hari = tglPilih || hariIni;
    const sudah = new Set(a.target);
    const opsi = P.D.kategori.map((k) => {
      const cs = P.allCards().filter((c) => c.kat === k.id && !c.hidden && !sudah.has(c.id));
      return cs.length ? `<optgroup label="${esc(k.nama)}">${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.teks)}</option>`).join("")}</optgroup>` : "";
    }).join("");
    const arsip = (a.dikuasai || []).map((id) => {
      const c = map.get(id);
      return `<span class="code-pill" style="margin:.15rem">${esc(c ? c.teks : id)}</span>`;
    }).join("");

    body.innerHTML = `
      ${lastToast ? `<div class="edit-banner" style="margin:0 0 .8rem">${esc(lastToast)}</div>` : ""}
      <p>Pilih <strong>5–10 kata target</strong>. Kelulusan (100% pass) dihitung hanya dari <strong>3 penilaian Recall terakhir bernilai 2 di minimal 2 tanggal berbeda</strong>.</p>
      <ul class="skor-legend">
        <li><strong>Skor 2</strong>: Menyebutkan/memahami kata target dengan benar sempurna.</li>
        <li><strong>Skor 1</strong>: Menyebutkan/memahami tetapi belum sempurna (mis. "Nasi" → "si").</li>
        <li><strong>Skor 0</strong>: Belum mampu menyebutkan/memahami sama sekali.</li>
      </ul>
      <div class="card-box">
        <div class="row">
          <div class="field grow-1" style="margin:0">
            <label for="inpTglObs">Tanggal pengamatan</label>
            <input id="inpTglObs" type="date" value="${esc(hari)}">
          </div>
          <div class="field grow-1" style="margin:0">
            <label for="selTahapSesi">Tahap pertemuan</label>
            <select id="selTahapSesi">
              <option value="Ajarkan" ${tahapSesi === "Ajarkan" ? "selected" : ""}>1. Ajarkan (baru)</option>
              <option value="Ulang" ${tahapSesi === "Ulang" ? "selected" : ""}>2. Mengulang</option>
              <option value="Recall" ${tahapSesi === "Recall" ? "selected" : ""}>3. Recall / Uji (dihitung lulus)</option>
            </select>
          </div>
        </div>
      </div>
      <div class="row"><select id="optTarget" ${a.target.length >= 10 ? "disabled" : ""}><option value="">Pilih kata target…</option>${opsi}</select>
        <button class="btn btn-primary" id="addTarget" ${a.target.length >= 10 ? "disabled" : ""}>+ Tambah</button></div>
      <p class="muted">${a.target.length}/10 kata target${a.target.length < 5 ? " (disarankan 5–10 kata target)" : ""}.</p>
      <div id="listTarget">${a.target.map((id) => {
        const c = map.get(id), st = statKata(a, id);
        const sesiTgl = a.obs.filter((o) => o.id === id && o.d === hari);
        const statusTgl = sesiTgl.length
          ? `${hari} (${sesiTgl.length}×): ${sesiTgl.map((o) => `${o.step || "Recall"} ${o.s}/2`).join(", ")}`
          : `${hari}: belum dinilai`;
        const saran = st.kuasai ? saranPenggantiKata(a, id) : [];
        return `<div class="trow ${st.kuasai ? "kuasai" : ""}" data-id="${esc(id)}">
          <div class="tinfo">${mini(c)}<div><strong>${esc(c ? c.teks : id)}</strong>
            <div class="muted">${st.n ? `Recall: ${st.persen}% (3 terakhir) · ${st.total}× total` : "Belum ada Recall"} ${st.kuasai ? "· Lulus (100%)" : st.butuhTglLain ? "· Uji di tanggal lain untuk lulus" : ""}</div>
            <div class="muted" style="font-size:.82rem">${esc(statusTgl)}</div>
            ${bar(st.persen)}
            ${saran.length ? `<div class="row" style="margin-top:.45rem"><small>Ganti dengan:</small>${saran.map((sc) => `<button type="button" class="btn btn-xs" data-swap="${esc(sc.id)}">${esc(sc.teks)}</button>`).join("")}</div>` : ""}
          </div></div>
          <div class="skor">
            <button class="btn btn-s0" data-s="0" aria-label="Beri Skor 0">Skor 0</button>
            <button class="btn btn-s1" data-s="1" aria-label="Beri Skor 1">Skor 1</button>
            <button class="btn btn-s2" data-s="2" aria-label="Beri Skor 2">Skor 2</button>
            ${sesiTgl.length ? `<button class="btn" data-undo="1" title="Batalkan penilaian terakhir pada ${esc(hari)}">Batal</button>` : ""}
            <button class="btn ${st.kuasai ? "btn-primary" : ""}" data-del="1">${st.kuasai ? "Arsipkan" : "Hapus"}</button>
          </div>
        </div>`;
      }).join("") || '<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Belum ada kata target.</p></div>'}</div>
      ${arsip ? `<div class="card-box" style="margin-top:.8rem"><h3>Kata Sudah Lulus (100% Pass)</h3><div>${arsip}</div></div>` : ""}
      <div class="field"><label for="catHari">Catatan pengamatan (${esc(hari)})</label>
        <textarea id="catHari" rows="2" placeholder="Misalnya: anak lebih fokus setelah makan pagi">${esc(a.catatan[hari] || "")}</textarea></div>`;
    lastToast = "";

    $("#inpTglObs").onchange = (e) => { tglPilih = e.target.value || hariIni; renderPend(); };
    $("#selTahapSesi").onchange = (e) => { tahapSesi = e.target.value; };
    $("#addTarget").onclick = () => {
      const v = $("#optTarget").value; if (!v) return;
      const x = getA(); if (x.target.length >= 10 || x.target.includes(v)) return;
      x.target.push(v); saveA(x); renderPend();
    };
    body.querySelectorAll(".trow").forEach((row) => {
      const id = row.dataset.id;
      row.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
        const x = getA(); const s = Number(b.dataset.s);
        const ts = hari === hariIni ? Date.now() : new Date(hari + "T12:00:00").getTime();
        x.obs.push({ t: ts, d: hari, step: tahapSesi, sumber: "manual", id, s });
        saveA(x);
        const c = map.get(id);
        lastToast = `Tersimpan: "${c ? c.teks : id}" — Skor ${s} (${tahapSesi}, ${hari}).`;
        renderPend();
      });
      const undoBtn = row.querySelector("[data-undo]");
      if (undoBtn) undoBtn.onclick = () => {
        const x = getA();
        for (let i = x.obs.length - 1; i >= 0; i--) {
          if (x.obs[i].id === id && x.obs[i].d === hari) { x.obs.splice(i, 1); break; }
        }
        saveA(x); lastToast = `Penilaian terakhir pada ${hari} dibatalkan.`; renderPend();
      };
      row.querySelectorAll("[data-swap]").forEach((b) => b.onclick = () => {
        const x = getA(), baru = b.dataset.swap;
        if (!x.dikuasai.includes(id)) x.dikuasai.push(id);
        x.target = x.target.filter((t) => t !== id);
        if (!x.target.includes(baru) && x.target.length < 10) x.target.push(baru);
        saveA(x); lastToast = "Kata lulus diarsipkan dan diganti kata baru."; renderPend();
      });
      row.querySelector("[data-del]").onclick = () => {
        const x = getA(); const kuasai = statKata(x, id).kuasai;
        if (!kuasai && !confirm("Hapus kata ini dari target aktif? Riwayat penilaian tetap tersimpan.")) return;
        if (kuasai && !x.dikuasai.includes(id)) x.dikuasai.push(id);
        x.target = x.target.filter((t) => t !== id); saveA(x); renderPend();
      };
    });
    $("#catHari").onchange = (e) => { const x = getA(); x.catatan[hari] = e.target.value.slice(0, 500); saveA(x); };
  }

  /* ===================== Tab Pendamping: Rekaman Latihan Ucap (A) ===================== */
  function tabRekaman(body) {
    const idAnak = aktifId(), a = getA(idAnak), map = kartuById();
    const list = (a.rekaman || []).slice().sort((x, y) => y.t - x.t);
    body.innerHTML = `
      <div class="card-box">
        <div class="row between">
          <div>
            <h3>Pengaturan Latihan Ucap</h3>
            <p class="muted" style="margin:0">Rekaman suara anak hanya disimpan di perangkat ini (tidak dikirim ke Supabase) dan otomatis dihapus setelah 90 hari.</p>
          </div>
          <div class="row">
            <label for="selDurasiUcap">Durasi rekam:</label>
            <select id="selDurasiUcap" style="width:auto">
              ${[3, 4, 5, 6, 8, 10].map((d) => `<option value="${d}" ${(a.ucapDurasi || 5) === d ? "selected" : ""}>${d} detik</option>`).join("")}
            </select>
            ${list.length ? '<button type="button" class="btn btn-danger" id="btnHapusSemuaRek">Hapus semua</button>' : ""}
          </div>
        </div>
      </div>
      ${list.map((r) => {
        const c = map.get(r.kataId);
        const saranTxt = r.skorSaran === 2 ? "Saran Skor 2 (Cocok)"
          : r.skorSaran === 1 ? "Saran Skor 1 (Belum sempurna)"
          : r.skorSaran === 0 ? (r.adaSuara ? "Saran Skor 0 (Belum cocok)" : "Saran Skor 0 (Hening)")
          : (r.adaSuara ? "Suara terdeteksi (nilai manual)" : "Hening (saran skor 0)");
        const transTxt = r.transkrip ? ` · Terdengar: "${esc(r.transkrip)}"` : "";
        const stSkor = r.skor === null ? "<mark>Belum dinilai</mark>" : `<strong>Skor ${r.skor}/2</strong>`;
        return `<div class="trow" data-rid="${esc(r.id)}">
          <div class="tinfo">${mini(c)}<div>
            <strong>${esc(c ? c.teks : r.kataId)}</strong> · ${stSkor}
            <div class="muted" style="font-size:.84rem">${esc(r.d)} ${jamMenit(r.t)} · ${r.durasi || 5} dtk · ${saranTxt}${transTxt}</div>
            <input type="text" class="rek-note" data-rnote="${esc(r.id)}" value="${esc(r.catatan || "")}" placeholder="Catatan pendamping (opsional)…" style="margin-top:.35rem;min-height:36px;font-size:.86rem">
          </div></div>
          <div class="skor">
            <button type="button" class="btn" data-rplay="${esc(r.id)}">Putar</button>
            <button type="button" class="btn ${r.skor === 0 ? "btn-primary" : ""}" data-rskor="0">Skor 0</button>
            <button type="button" class="btn ${r.skor === 1 ? "btn-primary" : ""}" data-rskor="1">Skor 1</button>
            <button type="button" class="btn ${r.skor === 2 ? "btn-primary" : ""}" data-rskor="2">Skor 2</button>
            <button type="button" class="btn" data-rdl="${esc(r.id)}">Unduh</button>
            <button type="button" class="btn btn-danger" data-rdel="${esc(r.id)}">Hapus</button>
          </div>
        </div>`;
      }).join("") || '<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Belum ada rekaman latihan ucap dari anak ini.</p></div>'}`;

    $("#selDurasiUcap").onchange = (e) => {
      const x = getA(idAnak); x.ucapDurasi = Number(e.target.value) || 5; saveA(x, idAnak, true);
    };
    const delAll = $("#btnHapusSemuaRek");
    if (delAll) delAll.onclick = async () => {
      if (!confirm("Hapus semua rekaman suara anak ini dari perangkat?")) return;
      const x = getA(idAnak);
      for (const r of (x.rekaman || [])) { try { await DB.del(`rek:${idAnak}:${r.id}`); } catch { /* abaikan */ } }
      x.rekaman = []; saveA(x, idAnak, true); renderPend();
    };
    body.querySelectorAll("[data-rplay]").forEach((b) => b.onclick = async () => {
      const blob = await DB.get(`rek:${idAnak}:${b.dataset.rplay}`);
      if (!blob) { alert("Berkas rekaman tidak ditemukan di perangkat ini."); return; }
      P.playBlob(blob);
    });
    body.querySelectorAll("[data-rdl]").forEach((b) => b.onclick = async () => {
      const blob = await DB.get(`rek:${idAnak}:${b.dataset.rdl}`);
      if (!blob) { alert("Berkas rekaman tidak ditemukan."); return; }
      const url = URL.createObjectURL(blob);
      const aEl = document.createElement("a"); aEl.href = url; aEl.download = `latihan-${b.dataset.rdl}.webm`;
      document.body.appendChild(aEl); aEl.click(); aEl.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    body.querySelectorAll("[data-rnote]").forEach((inp) => inp.onchange = () => {
      const x = getA(idAnak);
      const r = (x.rekaman || []).find((i) => i.id === inp.dataset.rnote);
      if (r) { r.catatan = inp.value.slice(0, 200); saveA(x, idAnak, true); }
    });
    body.querySelectorAll(".trow").forEach((row) => {
      const rid = row.dataset.rid;
      row.querySelectorAll("[data-rskor]").forEach((b) => b.onclick = () => {
        const s = Number(b.dataset.rskor);
        const x = getA(idAnak);
        const r = (x.rekaman || []).find((i) => i.id === rid);
        if (!r) return;
        r.skor = s;
        // Masuk ke a.obs dengan penanda sumber: "latihan", rekId, dan tahap Recall
        x.obs = x.obs.filter((o) => o.rekId !== rid);
        x.obs.push({ t: r.t, d: r.d, step: "Recall", sumber: "latihan", rekId: rid, id: r.kataId, s });
        saveA(x, idAnak);
        renderPend();
      });
      row.querySelector("[data-rdel]").onclick = async () => {
        if (!confirm("Hapus rekaman ini?")) return;
        try { await DB.del(`rek:${idAnak}:${rid}`); } catch { /* abaikan */ }
        const x = getA(idAnak);
        x.rekaman = (x.rekaman || []).filter((i) => i.id !== rid);
        saveA(x, idAnak, true); renderPend();
      };
    });
  }

  function tabLevel(body) {
    const a = getA();
    const rows = a.game.slice().sort((x, y) => y.t - x.t).slice(0, 10).map((g) =>
      `<tr><td>${new Date(g.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</td><td>L${g.lv}·T${g.tahap}</td><td>${g.kel === "semua" ? "Semua" : esc((B.kelompok[g.kel] || { nama: g.kel }).nama)}</td><td>${g.benar}/${g.total}</td></tr>`).join("");
    body.innerHTML = `
      <p>Level baru terbuka otomatis bila rata-rata akurasi <strong>≥ 80% pada 3 sesi terakhir di minimal 2 tanggal berbeda</strong>, atau dapat dibuka pendamping lebih cepat.</p>
      ${B.level.map((L) => {
        const buka = levelTerbuka(a, L.no), s = sesiLevel(a, L.no).slice(-3);
        return `<div class="lvl ${buka ? "" : "terkunci"}"><h3>Level ${L.no}: ${esc(L.nama)} ${lulusLevel(a, L.no) ? "· Lulus" : ""}</h3>
          <p class="muted">${esc(L.info)}. Sesi terakhir: ${s.length ? s.map((g) => Math.round(akurasi(g) * 100) + "%").join(", ") : "belum ada"}</p>
          ${!buka ? `<button class="btn" data-buka="${L.no}">Buka Level ${L.no} sekarang</button>` : ""}</div>`;
      }).join("")}
      <h3>Sesi game terakhir</h3>
      ${rows ? `<table class="tbl"><thead><tr><th>Tanggal</th><th>Level·Tahap</th><th>Kelompok</th><th>Benar</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">Belum ada sesi.</p>'}`;
    body.querySelectorAll("[data-buka]").forEach((b) => b.onclick = () => { const x = getA(); x.bukaLevel = Math.max(x.bukaLevel, Number(b.dataset.buka)); saveA(x); renderPend(); });
  }

  function tabKartu(body) {
    const jmlRekam = Object.keys(P.media.audio || {}).length;
    body.innerHTML = `
      <div class="menu small">
        <button class="menu-btn" id="pVoices"><span class="mt">Tambah / Ubah Suara</span><span class="ms">Default TTS aktif · ${jmlRekam} kartu pakai rekaman</span></button>
        <button class="menu-btn" id="pEdit"><span class="mt">Atur Kartu &amp; Foto</span><span class="ms">Ubah kata, tambah foto nyata / foto anak</span></button>
        <button class="menu-btn" id="pFav"><span class="mt">Kalimat Favorit</span><span class="ms">Daftar frasa yang sering dipakai anak</span></button>
        <button class="menu-btn" id="pCetak"><span class="mt">Cetak Papan A4</span><span class="ms">Template papan siap edit untuk anak &lt;2 th</span></button>
        <button class="menu-btn" id="pStat"><span class="mt">Statistik Papan</span><span class="ms">Kartu yang sering ditekan anak</span></button>
        <button class="menu-btn" id="pSet"><span class="mt">Pengaturan TTS</span><span class="ms">Suara Bahasa Indonesia, kecepatan, ukuran</span></button>
      </div>`;
    $("#pVoices").onclick = P.openVoiceManager;
    $("#pEdit").onclick = () => { role = "pend"; show("papan"); P.setEdit(true); };
    $("#pFav").onclick = P.openFavDialog;
    $("#pCetak").onclick = P.openPrintDialog;
    $("#pStat").onclick = P.openStats;
    $("#pSet").onclick = P.openSettings;
  }

  const csvCell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  function unduh(nama, isi, tipe) {
    const url = URL.createObjectURL(new Blob([isi], { type: tipe }));
    const el = document.createElement("a"); el.href = url; el.download = nama;
    document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function tabData(body) {
    const l = daftarAnak(), aktif = aktifId();
    const cfg = S ? S.getConfig() : { url: "", anonKey: "", enabled: false };
    const online = S && S.isConfigured();
    body.innerHTML = `
      <h3>Identitas Anak</h3>
      <p class="muted">Disarankan memakai <strong>nama panggilan atau inisial samaran</strong> demi privasi anak.</p>
      ${l.map((k) => `<div class="trow"><div class="tinfo">
        <div><strong>${esc(k.nama)}</strong> <span class="code-pill">${esc(k.kode)}</span> ${k.id === aktif ? "<span class='muted'>(aktif)</span>" : ""}
        ${k.catatan ? `<div class="muted" style="font-size:.85rem">${esc(k.catatan)}</div>` : ""}</div></div>
        <div class="skor">
          <button class="btn" data-akt="${esc(k.id)}">Pilih</button>
          <button class="btn" data-salin="${esc(k.kode)}">Salin Kode</button>
          <button class="btn" data-ubah="${esc(k.id)}">Ubah</button>
          <button class="btn btn-danger" data-hapus="${esc(k.id)}">Hapus</button>
        </div></div>`).join("") || '<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Belum ada identitas anak.</p></div>'}
      <div class="row" style="margin-bottom:1rem">
        <button class="btn btn-primary" id="tbAnak">+ Tambah anak</button>
        <button class="btn" id="tbPantau">Pantau Anak via Kode</button>
      </div>

      <div class="card-box">
        <h3>Sinkronisasi Online Multi-Perangkat (Opsional · Supabase)</h3>
        <p class="muted">Status: <strong>${online ? "Aktif (Opt-in)" : "Nonaktif (Mode Offline Lokal)"}</strong>. Kartu buatan, foto custom, suara kartu, dan rekaman Latihan Ucap <strong>tidak disinkronkan</strong> dan tetap hanya di perangkat ini.</p>
        <div class="field"><label for="sbUrl">Supabase Project URL</label>
          <input id="sbUrl" type="text" value="${esc(cfg.url)}" placeholder="https://xxxx.supabase.co"></div>
        <div class="field"><label for="sbKey">Supabase Publishable / Anon Key</label>
          <input id="sbKey" type="text" value="${esc(cfg.anonKey)}" placeholder="sb_publishable_... atau eyJ..."></div>
        <div class="row">
          <button type="button" class="btn btn-primary" id="sbSave">Aktifkan &amp; Uji Koneksi</button>
          ${online ? '<button type="button" class="btn" id="sbSyncAll">Sinkronkan Sekarang</button>' : ""}
          ${online ? '<button type="button" class="btn btn-danger" id="sbClear">Matikan Sinkron</button>' : ""}
        </div>
        <p id="sbMsg" class="muted" style="margin-top:.5rem"></p>
      </div>

      <div class="card-box">
        <h3>Keamanan PIN Pendamping</h3>
        <p class="muted">PIN disimpan sebagai hash dan terkunci otomatis setelah 5 menit tidak aktif.</p>
        <div class="row">
          <button type="button" class="btn" id="btnUbahPin">Ubah PIN</button>
          <button type="button" class="btn" id="btnBuatRec">Buat Kode Pemulihan Baru</button>
        </div>
      </div>

      <h3>Laporan &amp; Cadangan Offline</h3>
      <p class="muted">Ekspor CSV menyertakan tanggal, tahap pertemuan, dan sumber (manual/latihan). Cadangan JSON tidak menyertakan rekaman suara anak.</p>
      <div class="row"><button class="btn" id="expCsv">Laporan CSV</button><button class="btn" id="expJson">Cadangan JSON</button>
        <label class="btn">Impor JSON<input id="impJson" type="file" accept="application/json" hidden></label></div>`;

    $("#tbAnak").onclick = () => { afterAnak = renderPend; $("#anakNama").value = ""; $("#anakCatatan").value = ""; $("#dlgAnak").showModal(); };
    $("#tbPantau").onclick = () => {
      if (S && !S.isOnline()) { alert("Mode Pantau via Kode membutuhkan koneksi internet."); return; }
      $("#linkKode").value = ""; $("#linkMsg").textContent = ""; $("#dlgLink").showModal();
    };
    body.querySelectorAll("[data-akt]").forEach((b) => b.onclick = () => { LS.set("anakAktif", b.dataset.akt); renderPend(); });
    body.querySelectorAll("[data-salin]").forEach((b) => b.onclick = () => {
      const kode = b.dataset.salin;
      if (navigator.clipboard) navigator.clipboard.writeText(kode).then(() => alert(`Kode "${kode}" disalin!`)).catch(() => prompt("Salin kode:", kode));
      else prompt("Salin kode:", kode);
    });
    body.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => {
      const k = daftarAnak(); const o = k.find((x) => x.id === b.dataset.ubah);
      const n = prompt("Nama panggilan/samaran baru:", o.nama); if (n && n.trim()) { o.nama = n.trim().slice(0, 30); LS.set("anak", k); renderPend(); }
    });
    body.querySelectorAll("[data-hapus]").forEach((b) => b.onclick = async () => {
      const id = b.dataset.hapus;
      const prof = daftarAnak().find((x) => x.id === id);
      if (!confirm(`Hapus profil "${prof ? prof.nama : id}" beserta seluruh nilai dan rekaman suaranya di perangkat ini?`)) return;
      const x = getA(id);
      for (const r of (x.rekaman || [])) { try { await DB.del(`rek:${id}:${r.id}`); } catch { /* abaikan */ } }
      if (prof && S && S.isConfigured() && S.isOnline() && confirm("Hapus juga data profil ini dari server online (Supabase)?")) {
        await S.deleteChild(prof.kode);
      }
      LS.set("anak", daftarAnak().filter((k) => k.id !== id));
      try { localStorage.removeItem("papan:a:" + id); } catch { /* abaikan */ }
      renderPend();
    });

    $("#sbSave").onclick = async () => {
      if (!S) return;
      S.setConfig($("#sbUrl").value, $("#sbKey").value, true);
      $("#sbMsg").textContent = "Menguji koneksi ke Supabase…";
      const r = await S.testConnection();
      $("#sbMsg").textContent = r.msg;
      if (!r.ok) S.setConfig($("#sbUrl").value, $("#sbKey").value, false);
      updateCloudBadge();
      if (r.ok && anakAktif()) await syncAktifNow(false);
    };
    const syncBtn = $("#sbSyncAll");
    if (syncBtn) syncBtn.onclick = () => syncAktifNow(true);
    const clearBtn = $("#sbClear");
    if (clearBtn) clearBtn.onclick = () => {
      if (!confirm("Matikan sinkronisasi online di perangkat ini? Data lokal tetap aman.")) return;
      S.setConfig(cfg.url, cfg.anonKey, false); updateCloudBadge(); renderPend();
    };

    $("#btnUbahPin").onclick = () => bukaDialogPin("change", () => alert("PIN Pendamping berhasil diperbarui."));
    $("#btnBuatRec").onclick = async () => {
      const rec = buatKodePemulihan();
      LS.set("pendRecHash", await hashStr(rec.replace("-", "")));
      prompt("Catat Kode Pemulihan PIN ini di tempat aman (hanya ditampilkan sekali):", rec);
    };

    // B6.2: CSV lengkap dengan kolom tahap & sumber
    $("#expCsv").onclick = () => {
      const a = getA(), nm = (anakAktif() || {}).nama || "anak", map = kartuById();
      const rows = [["jenis", "tanggal", "waktu", "anak", "kata/level", "tahap", "sumber", "skor/benar", "maks/total"]];
      a.obs.forEach((o) => rows.push(["penilaian", o.d, jamMenit(o.t), nm, (map.get(o.id) || { teks: o.id }).teks, o.step || "Recall", o.sumber || "manual", o.s, 2]));
      a.game.forEach((g) => rows.push(["game", ymd(g.t), jamMenit(g.t), nm, `L${g.lv} T${g.tahap} ${g.kel}`, `Tahap ${g.tahap}`, "game", g.benar, g.total]));
      unduh(`laporan-${nm}.csv`, "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
    };
    $("#expJson").onclick = () => {
      const k = anakAktif(); if (!k) return;
      const safe = Object.assign({}, getA()); delete safe.rekaman;
      unduh(`cadangan-${k.nama}-${k.kode}.json`, JSON.stringify({ versi: 2, anak: k, data: safe }), "application/json");
    };
    $("#impJson").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j || !j.anak || !j.anak.id || !j.data) throw new Error();
        if (!confirm(`Impor data "${j.anak.nama}"? Data akan digabung dengan catatan yang ada.`)) return;
        const k = daftarAnak().filter((x) => x.id !== j.anak.id);
        k.push({ id: String(j.anak.id), kode: j.anak.kode || (S ? S.buatKodeAnak() : "AAC-1000"), nama: String(j.anak.nama).slice(0, 30), catatan: j.anak.catatan || "", dibuat: Date.now() });
        LS.set("anak", k);
        saveA(mergeChildData(getA(String(j.anak.id)), j.data), String(j.anak.id));
        LS.set("anakAktif", String(j.anak.id)); renderPend();
      } catch { alert("Berkas cadangan tidak valid."); }
    };
  }

  /* ===================== Panduan ===================== */
  function renderPanduan() {
    $("#panduanBody").innerHTML = `
      <div class="card-box">
        <div class="row between">
          <div>
            <h3 style="margin:0 0 .2rem">Panduan Interaktif</h3>
            <p class="muted" style="margin:0">Ingin melihat ulang ringkasan cara pakai dalam tampilan slide interaktif?</p>
          </div>
          <button type="button" class="btn btn-primary" id="btnReplayOb">Buka Panduan Interaktif</button>
        </div>
      </div>
      <h2>Apa ini?</h2>
      <p>Papan Komunikasi adalah media Komunikasi Augmentatif dan Alternatif (AAC) berbahasa Indonesia untuk anak dengan keterlambatan bicara atau kebutuhan khusus. Aplikasi ini <strong>bukan</strong> penerjemah suara otomatis dan tidak menggantikan layanan terapis.</p>
      <h2>Alur Anak &amp; Pendamping</h2>
      <ol>
        <li><strong>Anak</strong>: Papan Bicara bersuara, Belajar &amp; Main 3 tahap, dan <strong>Latihan Ucap</strong> (merekam suara anak secara lokal untuk didengarkan pendamping).</li>
        <li><strong>Pendamping</strong>: dilindungi PIN (hash + kunci otomatis 5 menit), memilih 5–10 target kata, menilai Skor 0/1/2 (kelulusan dari Recall di minimal 2 tanggal berbeda), meninjau Rekaman Latihan, mencetak Papan A4, dan mencetak laporan terapis.</li>
      </ol>`;
    const rep = $("#btnReplayOb");
    if (rep) rep.onclick = () => bukaOnboarding(true);
  }

  /* ===================== Pasang event ===================== */
  function wire() {
    document.querySelectorAll("[data-nav]").forEach((b) => b.onclick = () => show(b.dataset.nav));
    $("#btnHome").onclick = () => show(role === "anak" ? "anak" : role === "pend" ? "pend" : "beranda");
    $("#goAnak").onclick = () => butuhAnak(() => { role = "anak"; show("anak"); });
    $("#goPend").onclick = () => mintaAksesPendamping(() => { role = "pend"; show("pend"); });
    $("#goPanduan").onclick = () => { renderPanduan(); show("panduan"); };
    $("#goPapan").onclick = () => { role = "anak"; show("papan"); };
    $("#goGame").onclick = () => { show("game"); renderGameMenu(); kikiBicara("#gameBody .bubble", "Halo! Aku Kiki. Ayo main tebak gambar!"); };
    $("#goUcap").onclick = bukaLatihanUcap;
    $("#gameBack").onclick = () => { P.stopSpeech(); show("anak"); };
    $("#ucapBack").onclick = () => { stopUcapAll(); P.stopSpeech(); show("anak"); };
    $("#btnSetujuUcap").onclick = () => { LS.set("consentUcap", true); $("#dlgConsentUcap").close(); mulaiLatihanUcap(); };
    $("#btnSyncNow").onclick = () => syncAktifNow(true);
    $("#selAnak").onchange = (e) => { if (e.target.value) { LS.set("anakAktif", e.target.value); renderBeranda(); } };

    const salinBeranda = $("#btnSalinKodeBeranda");
    if (salinBeranda) salinBeranda.onclick = () => {
      const a = anakAktif(); if (!a || !a.kode) return;
      if (navigator.clipboard) navigator.clipboard.writeText(a.kode).then(() => alert(`Kode "${a.kode}" disalin!`)).catch(() => prompt("Salin kode:", a.kode));
      else prompt("Salin kode:", a.kode);
    };

    // B3.2: Lupa PIN memakai Kode Pemulihan (bukan soal penjumlahan)
    const lupaPin = $("#btnLupaPin");
    if (lupaPin) lupaPin.onclick = async () => {
      const input = prompt("Masukkan Kode Pemulihan 8 karakter yang dicatat saat membuat PIN (mis. ABCD-2345):");
      if (input === null) return;
      const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const h = await hashStr(clean);
      if (h && h === LS.get("pendRecHash", "")) {
        LS.set("pinFails", 0); LS.set("pinLockUntil", 0);
        $("#dlgPin").close();
        bukaDialogPin("setup", () => { pinUnlocked = true; resetIdleTimer(); if (afterPin) { const cb = afterPin; afterPin = null; cb(); } });
      } else {
        alert("Kode pemulihan tidak cocok. Jika kode hilang, reset PIN hanya bisa dilakukan dengan menghapus data aplikasi di Pengaturan perangkat.");
      }
    };

    $("#btnAnakBaru").onclick = () => { afterAnak = renderBeranda; $("#anakNama").value = ""; $("#anakCatatan").value = ""; $("#dlgAnak").showModal(); };
    $("#btnPantauKode").onclick = () => {
      if (S && !S.isOnline()) { alert("Mode Pantau via Kode membutuhkan koneksi internet."); return; }
      $("#linkKode").value = ""; $("#linkMsg").textContent = ""; $("#dlgLink").showModal();
    };

    $("#anakForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const n = $("#anakNama").value.trim(); if (!n) return;
      tambahAnak(n, $("#anakCatatan").value);
      $("#dlgAnak").close();
      const f = afterAnak; afterAnak = null; if (f) f(); else renderBeranda();
    });

    $("#linkForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = $("#linkMsg");
      if (!S || !S.isConfigured()) {
        msg.textContent = "Sinkronisasi online belum diaktifkan. Masuk ke Pendamping > Anak & Online untuk mengaktifkannya dulu.";
        return;
      }
      const kode = S.normalKode($("#linkKode").value);
      if (!kode) { msg.textContent = "Masukkan kode yang valid (mis. AAC-4829)."; return; }
      msg.textContent = "Mencari data anak di server…";
      const res = await S.pullChild(kode);
      if (!res.ok) { msg.textContent = res.msg || "Gagal menghubungkan."; return; }
      const l = daftarAnak();
      let existing = l.find((x) => x.kode === res.profile.kode);
      if (!existing) {
        const id = tambahAnak(res.profile.nama, res.profile.catatan, res.profile.kode);
        saveA(Object.assign(kosong(), res.data), id, true);
      } else {
        existing.nama = res.profile.nama;
        existing.catatan = res.profile.catatan || existing.catatan || "";
        LS.set("anak", l); LS.set("anakAktif", existing.id);
        saveA(mergeChildData(getA(existing.id), res.data), existing.id, true);
      }
      $("#dlgLink").close();
      renderBeranda();
      if (currentView === "pend") renderPend();
      alert(`Berhasil terhubung ke identitas "${res.profile.nama}" (${res.profile.kode})!`);
    });

    $("#pinForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const p1 = $("#pinInput").value.trim();
      const p2 = $("#pinConfirm").value.trim();
      const err = $("#pinErr");
      const lockUntil = Number(LS.get("pinLockUntil", 0));
      if (pinMode === "verify" && Date.now() < lockUntil) {
        const sisa = Math.ceil((lockUntil - Date.now()) / 1000);
        err.textContent = `Terlalu banyak percobaan salah. Tunggu ${sisa} detik lagi.`;
        err.hidden = false; return;
      }
      if (!/^\d{4}$/.test(p1)) { err.textContent = "PIN harus tepat 4 angka."; err.hidden = false; return; }
      if (pinMode === "setup" || pinMode === "change") {
        if (p1 !== p2) { err.textContent = "Ulangi PIN tidak sama."; err.hidden = false; return; }
        LS.set("pendPinHash", await hashStr(p1));
        LS.set("pendPin", "");
        const rec = buatKodePemulihan();
        LS.set("pendRecHash", await hashStr(rec.replace("-", "")));
        LS.set("pinFails", 0); LS.set("pinLockUntil", 0);
        $("#dlgPin").close();
        prompt("PIN tersimpan! Catat Kode Pemulihan ini jika suatu saat lupa PIN:", rec);
        if (afterPin) { const cb = afterPin; afterPin = null; cb(); }
      } else {
        const h = await hashStr(p1);
        if (h !== LS.get("pendPinHash", "")) {
          const fails = Number(LS.get("pinFails", 0)) + 1;
          LS.set("pinFails", fails);
          if (fails >= 5) {
            LS.set("pinLockUntil", Date.now() + 60000);
            LS.set("pinFails", 0);
            err.textContent = "5 kali salah. Menu Pendamping dikunci selama 1 menit.";
          } else {
            err.textContent = `PIN salah (${fails}/5 percobaan).`;
          }
          err.hidden = false; $("#pinInput").select(); return;
        }
        LS.set("pinFails", 0); LS.set("pinLockUntil", 0);
        $("#dlgPin").close();
        if (afterPin) { const cb = afterPin; afterPin = null; cb(); }
      }
    });

    const i1 = $("#btnInstall"), i2 = $("#btnInstall2");
    new MutationObserver(() => { i2.hidden = i1.hidden; }).observe(i1, { attributes: true, attributeFilter: ["hidden"] });
    i2.onclick = () => i1.click();
  }

  /* ===================== Onboarding Interaktif 4 Slide ===================== */
  let obIdx = 0;
  function renderObSlide() {
    const slides = document.querySelectorAll("#obSlides .ob-slide");
    const dots = document.querySelectorAll("#obDots .ob-dot");
    const last = slides.length - 1;
    slides.forEach((s, i) => { s.hidden = i !== obIdx; });
    dots.forEach((d, i) => d.classList.toggle("on", i === obIdx));
    $("#obPrev").hidden = obIdx === 0;
    $("#obNext").hidden = obIdx === last;
    $("#splashGo").hidden = obIdx !== last;
  }

  function bukaOnboarding(dariPanduan = false) {
    obIdx = 0;
    const splash = $("#splash");
    splash.hidden = false;
    splash.onclick = null;
    $("#splashHero").hidden = true;
    $("#splashIntro").hidden = false;
    $("#obSkip").hidden = false;
    renderObSlide();
    const selesai = () => {
      LS.set("sudahMulai", true);
      splash.hidden = true;
      show(dariPanduan ? "panduan" : "beranda");
    };
    $("#obPrev").onclick = () => { if (obIdx > 0) { obIdx--; renderObSlide(); } };
    $("#obNext").onclick = () => { obIdx = Math.min(3, obIdx + 1); renderObSlide(); };
    $("#obSkip").onclick = selesai;
    $("#splashGo").onclick = selesai;
    document.querySelectorAll("#obDots .ob-dot").forEach((d) => {
      d.onclick = () => { obIdx = Number(d.dataset.go); renderObSlide(); };
    });
    const box = $("#obSlides");
    let sx = 0;
    box.ontouchstart = (e) => { sx = e.touches[0].clientX; };
    box.ontouchend = (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      if (dx < -40 && obIdx < 3) { obIdx++; renderObSlide(); }
      else if (dx > 40 && obIdx > 0) { obIdx--; renderObSlide(); }
    };
  }

  async function mulai() {
    await migrateLegacyPin();
    wire();
    if (S && S.onStatusChange) {
      S.onStatusChange(() => { updateCloudBadge(); });
      if (S.isOnline() && S.isConfigured()) S.flushQueue();
    }
    updateCloudBadge();
    const splash = $("#splash");
    const start = $("#splashStart"), dots = $("#splashDots");
    $("#splashHero").hidden = false;
    $("#splashIntro").hidden = true;
    if (!LS.get("sudahMulai", false)) {
      // Pertama kali: sapaan Kiki dengan tombol, lalu panduan.
      dots.hidden = true;
      start.hidden = false;
      start.onclick = () => { bukaOnboarding(false); bicara("Halo! Aku Kiki. Yuk ngobrol pakai gambar."); };
    } else {
      // Pengguna lama: sapaan singkat, ketuk di mana saja untuk lanjut.
      start.hidden = true;
      dots.hidden = false;
      let selesai = false;
      const tutup = () => { if (selesai) return; selesai = true; splash.onclick = null; splash.hidden = true; show("beranda"); };
      splash.onclick = tutup;
      setTimeout(tutup, 1500);
    }
  }
  mulai();
})();
