(() => {
  "use strict";

  const D = window.PICTA;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
  const slug = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  /* ===================== Penyimpanan ===================== */
  const PREFIX = "papan:";
  const LS = {
    get(k, d) {
      try { const v = localStorage.getItem(PREFIX + k); return v === null ? d : JSON.parse(v); }
      catch { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); }
      catch (e) { console.warn("Gagal menyimpan", k, e); }
    }
  };

  // IndexedDB kecil untuk foto & rekaman suara (blob)
  const DB = (() => {
    let db;
    const open = () => new Promise((res, rej) => {
      if (db) return res(db);
      const r = indexedDB.open("papan-komunikasi", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("blobs");
      r.onsuccess = () => { db = r.result; res(db); };
      r.onerror = () => rej(r.error);
    });
    const tx = (mode, fn) => open().then((d) => new Promise((res, rej) => {
      const t = d.transaction("blobs", mode);
      const req = fn(t.objectStore("blobs"));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    }));
    return {
      get: (k) => tx("readonly", (s) => s.get(k)),
      set: (k, v) => tx("readwrite", (s) => s.put(v, k)),
      del: (k) => tx("readwrite", (s) => s.delete(k)),
      keys: () => tx("readonly", (s) => s.getAllKeys()),
      clear: () => tx("readwrite", (s) => s.clear())
    };
  })();

  /* ===================== State ===================== */
  const state = {
    settings: Object.assign(
      { size: "sedang", rate: 0.85, speakOnTap: true, voiceURI: "", gaya: "ceria" },
      LS.get("settings", {})
    ),
    custom: LS.get("custom", []),   // kartu buatan pengguna
    edits: LS.get("edits", {}),     // perubahan pada kartu bawaan
    stats: LS.get("stats", {}),     // fallback statistik bila belum ada anak aktif
    strip: [],                      // id kartu pada kalimat
    kat: D.kategori[0].id,
    levelFilter: "semua",
    edit: false
  };
  const media = { foto: {}, audio: {} }; // id -> objectURL (foto) / Blob (audio)
  const bundled = {};                   // id -> URL rekaman bawaan di assets/Suara (daftar di assets/Suara/index.json)

  // Hook opsional dari belajar.js agar favorit & statistik tersimpan per profil anak & tersinkron online
  let childHooks = {
    getStats: () => state.stats,
    saveStats: (st) => { state.stats = st; LS.set("stats", st); },
    getFavs: () => LS.get("favs", []),
    saveFavs: (fv) => { LS.set("favs", fv); }
  };

  // Warna desain Figma per kategori: tab (pastel), tepi kartu (sedang), urutan tab.
  const FIG = {
    inti: ["#c9b8ff", "#8a77d4"], kebutuhan: ["#ffb98a", "#cb794a"], perasaan: ["#ffa9c6", "#ce6489"],
    kegiatan: ["#93c7ff", "#518bc8"], makanan: ["#a8dc85", "#6aa04f"], orang: ["#79d7cc", "#429a92"],
    tempat: ["#e3c08e", "#a9844e"], sekolah: ["#ffdd66", "#b59733"], sehat: ["#ff9e99", "#cd605b"],
    tidur: ["#aab4f5", "#7079c7"], mandi: ["#8cdcf5", "#4c9bb6"], alatmakan: ["#7fd3a4", "#479a6f"],
    hewan: ["#ffc069", "#be8235"], sifat: ["#d8c4f5", "#9a78c9"]
  };
  const FIG_URUT = Object.keys(FIG);
  const figOf = (id) => FIG[id] || ["#dfe6f0", "#8794ab"];
  const urutKat = (l) => l.slice().sort((a, b) => {
    const x = FIG_URUT.indexOf(a.id), y = FIG_URUT.indexOf(b.id);
    return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
  });
  // Contoh kalimat per kategori (ditampilkan di akhir papan, ketuk untuk mencoba).
  const CONTOH = {
    inti: ["saya", "mau", "lagi"], kebutuhan: ["saya", "haus"], perasaan: ["saya", "senang"],
    kegiatan: ["saya", "mau", "main"], makanan: ["saya", "mau", "apel"], orang: ["saya", "sayang", "ibu"],
    tempat: ["saya", "suka", "taman"], sekolah: ["tolong", "buka", "tas"], sehat: ["saya", "sakit perut"],
    tidur: ["saya", "mau", "boneka"], mandi: ["saya", "mau", "handuk"], alatmakan: ["saya", "mau", "sendok"],
    hewan: ["saya", "suka", "kucing"]
  };
  const katOf = (id) => D.kategori.find((k) => k.id === id) || D.kategori[0];

  function allCards() {
    const base = D.kartu.map(([kat, teks, emoji, ucap]) => ({
      id: kat + "-" + slug(teks), kat, teks, emoji, ucap: ucap || "", builtin: true
    }));
    const merged = base.concat(state.custom.map((c) => ({ ...c, builtin: false })));
    return merged.map((c) => (state.edits[c.id] ? { ...c, ...state.edits[c.id] } : c));
  }

  /* ===================== Suara (Default Langsung Bersuara) ===================== */
  let playToken = 0;
  let currentAudio = null;

  function pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    const vs = speechSynthesis.getVoices();
    if (!vs || !vs.length) return null;
    const isId = (v) => v.lang && v.lang.toLowerCase().replace("_", "-").startsWith("id");
    // Utamakan suara perempuan yang natural (Edge "Gadis Online", Google), karena paling hangat untuk anak.
    return vs.find((v) => v.voiceURI === state.settings.voiceURI)
      || vs.find((v) => isId(v) && /gadis/i.test(v.name) && /natural|online/i.test(v.name))
      || vs.find((v) => isId(v) && /google/i.test(v.name))
      || vs.find((v) => isId(v) && /gadis|damayanti|female|perempuan/i.test(v.name))
      || vs.find(isId)
      || null;
  }

  // Di APK Android, Web Speech API di WebView sering tidak bersuara -> pakai TTS bawaan Android lewat plugin.
  let nativeTTS;
  function getNativeTTS() {
    if (nativeTTS !== undefined) return nativeTTS;
    nativeTTS = null;
    try {
      const C = window.Capacitor;
      if (C && C.isNativePlatform && C.isNativePlatform() && C.registerPlugin) {
        nativeTTS = C.registerPlugin("TextToSpeech");
      }
    } catch (e) { console.warn("TTS native tidak tersedia", e); }
    return nativeTTS;
  }

  /* Gaya suara "ceria": nada lebih tinggi dan naik-turun seperti guru TK/SD yang bercerita kepada murid.
     Kalimat dipecah per tanda baca; tanda ? dan ! diberi nada lebih tinggi supaya terdengar hidup. */
  function gayaSuara(chunk) {
    const base = Number(state.settings.rate) || 0.85;
    if (state.settings.gaya === "biasa") return { rate: base, pitch: 1.0 };
    const akhir = chunk.trim().slice(-1);
    let pitch = 1.4, rate = Math.min(1.3, base * 1.06);
    if (akhir === "!") { pitch = 1.6; rate = Math.min(1.3, rate * 1.05); }
    else if (akhir === "?") { pitch = 1.55; }
    else if (akhir === ",") { pitch = 1.45; }
    return { rate, pitch: Math.min(2, pitch) };
  }
  function pecahKalimat(text) {
    const parts = String(text).replace(/\s+/g, " ").trim().match(/[^.!?,;]+[.!?,;]*/g) || [String(text)];
    return parts.map((p) => p.trim()).filter((p) => /[\p{L}\p{N}]/u.test(p));
  }

  function speakWeb(text) {
    return new Promise((res) => {
      if (!("speechSynthesis" in window)) return res();
      try { speechSynthesis.resume(); } catch { /* abaikan */ }
      const chunks = pecahKalimat(text);
      if (!chunks.length) return res();
      const v = pickVoice();
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      // Pengaman jika browser tidak memicu onend
      setTimeout(fin, Math.max(3000, text.length * 170 + chunks.length * 300));
      chunks.forEach((c, i) => {
        const g = gayaSuara(c);
        const u = new SpeechSynthesisUtterance(c);
        u.lang = "id-ID";
        u.rate = g.rate;
        u.pitch = g.pitch;
        u.volume = 1.0;
        if (v) u.voice = v;
        if (i === chunks.length - 1) { u.onend = fin; u.onerror = fin; }
        speechSynthesis.speak(u);
      });
    });
  }

  async function speakText(text) {
    if (!text || !String(text).trim()) return;
    const n = getNativeTTS();
    if (n) {
      try {
        for (const c of pecahKalimat(text)) {
          const g = gayaSuara(c);
          await n.speak({ text: c, lang: "id-ID", rate: g.rate, pitch: g.pitch, volume: 1.0, queueStrategy: 1 });
        }
        return;
      } catch (e) {
        console.warn("TTS native gagal, coba fallback browser:", e);
      }
    }
    await speakWeb(String(text));
  }

  function playUrl(url) {
    return new Promise((res) => {
      const a = new Audio(url);
      currentAudio = a;
      const done = () => { if (currentAudio === a) currentAudio = null; res(); };
      a.onended = done; a.onerror = done;
      a.play().catch(done);
    });
  }

  function playBlob(blob) {
    return new Promise((res) => {
      const url = URL.createObjectURL(blob);
      const a = new Audio(url);
      currentAudio = a;
      const done = () => { URL.revokeObjectURL(url); if (currentAudio === a) currentAudio = null; res(); };
      a.onended = done; a.onerror = done;
      a.play().catch(done);
    });
  }

  function setSpeaking(on) {
    document.body.classList.toggle("bicara", on);
    const b = $("#btnSpeak");
    if (!b) return;
    const sp = b.querySelector("span"), use = b.querySelector("use");
    if (sp) sp.textContent = on ? "Berhenti" : "Bicara";
    if (use) use.setAttribute("href", on ? "#i-stop" : "#i-speaker");
  }

  function stopSpeech() {
    setSpeaking(false);
    playToken++;
    try { const n = getNativeTTS(); if (n) n.stop().catch(() => {}); } catch { /* abaikan */ }
    try { if ("speechSynthesis" in window) speechSynthesis.cancel(); } catch { /* abaikan */ }
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  }

  // Kata yang punya rekaman diputar dari rekaman; sisanya digabung dan diucapkan suara otomatis.
  async function playCards(cards) {
    stopSpeech();
    const my = playToken;
    let buf = [];
    const flush = async () => {
      if (!buf.length) return;
      const t = buf.join(" "); buf = [];
      await speakText(t);
    };
    for (const c of cards) {
      if (my !== playToken) return;
      // Urutan: rekaman buatan pengguna > rekaman bawaan (assets/Suara) > suara otomatis.
      const blob = media.audio[c.id];
      const url = !blob && bundled[c.id];
      if (blob || url) { await flush(); if (my !== playToken) return; await (blob ? playBlob(blob) : playUrl(encodeURI(url))); }
      else buf.push(c.ucap || c.teks);
    }
    if (my === playToken) await flush();
  }

  /* ===================== Render ===================== */
  const LEVEL_KATS = {
    "1": ["orang", "makanan", "alatmakan", "mandi", "tidur", "sekolah"],
    "2": ["hewan", "sifat", "perasaan", "tempat", "makanan"]
  };

  function visibleKats() {
    if (state.levelFilter === "semua") return urutKat(D.kategori);
    const allow = LEVEL_KATS[state.levelFilter] || [];
    return urutKat(D.kategori.filter((k) => allow.includes(k.id)));
  }

  function renderTabs() {
    const nav = $("#tabs");
    nav.innerHTML = '<button type="button" class="tab-home" id="tabHome"><svg class="ico" aria-hidden="true"><use href="#i-home"/></svg><span>Beranda</span></button>';
    $("#tabHome").onclick = () => $("#btnHome").click();
    nav.setAttribute("role", "tablist");
    const kats = visibleKats();
    if (!kats.some((k) => k.id === state.kat) && kats.length) state.kat = kats[0].id;
    kats.forEach((k) => {
      const b = document.createElement("button");
      b.className = "tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(k.id === state.kat));
      b.style.setProperty("--kc", k.warna);
      b.style.setProperty("--tc", figOf(k.id)[0]);
      b.innerHTML = `<span class="tico" aria-hidden="true">${esc(k.ikon)}</span><span class="tn">${esc(k.nama)}</span>`;
      b.onclick = () => { state.kat = k.id; renderTabs(); renderGrid(); };
      nav.appendChild(b);
    });
    const papan = $("#viewPapan");
    if (papan) {
      papan.style.setProperty("--tc", figOf(state.kat)[0]);
      papan.style.setProperty("--kb", figOf(state.kat)[1]);
    }
  }

  // Urutan: foto dari Mode Edit > foto nyata di assets/Foto/ > file foto/<id>.jpg > emoji sementara.
  function cardPhotoSrc(c) {
    if (D.fotoAssets && D.fotoAssets[c.id]) return encodeURI(D.fotoAssets[c.id]);
    if (c.builtin && window.BELAJAR && window.BELAJAR.meta[c.id]) return `foto/${c.id}.jpg`;
    return "";
  }
  function picHTML(c) {
    if (media.foto[c.id]) return `<img src="${media.foto[c.id]}" alt="${esc(c.teks)}">`;
    const emo = esc(c.emoji || "🔲");
    const src = cardPhotoSrc(c);
    if (src) {
      return `<img class="berkas" src="${esc(src)}" alt="${esc(c.teks)}" data-emoji="${emo}">`;
    }
    return `<span class="emoji" aria-hidden="true">${emo}</span>`;
  }
  // Jika berkas foto tidak ada, ganti dengan emoji pengganti.
  document.addEventListener("error", (e) => {
    const t = e.target;
    if (t && t.tagName === "IMG" && t.classList.contains("berkas")) {
      const sp = document.createElement("span");
      sp.className = "emoji";
      sp.setAttribute("aria-hidden", "true");
      sp.textContent = t.dataset.emoji || "🔲";
      t.replaceWith(sp);
    }
  }, true);

  function cardEl(c) {
    const b = document.createElement("button");
    b.className = "card" + (c.hidden ? " is-hidden" : "");
    b.style.setProperty("--kc", katOf(c.kat).warna);
    b.style.setProperty("--kb", figOf(c.kat)[1]);
    b.dataset.id = c.id;
    b.setAttribute("aria-label", c.teks + (c.hidden ? " (disembunyikan)" : ""));
    b.innerHTML = `<span class="pic">${picHTML(c)}</span><span class="label">${esc(c.teks)}</span>`
      + (media.audio[c.id] ? '<span class="badge" title="Memakai suara rekaman">🎙️</span>' : "");
    b.addEventListener("click", () => (state.edit ? openCardDialog(c.id) : tapCard(c)));
    return b;
  }

  function renderGrid() {
    const g = $("#grid");
    g.innerHTML = "";
    $("#editBanner").hidden = !state.edit;
    const list = allCards().filter((c) => c.kat === state.kat && (state.edit || !c.hidden));
    list.forEach((c) => g.appendChild(cardEl(c)));
    renderCore();
    if (!state.edit) addContoh(g);
    if (state.edit) {
      const add = document.createElement("button");
      add.className = "card add";
      add.style.setProperty("--kc", katOf(state.kat).warna);
      add.innerHTML = '<span class="pic"><span class="emoji">＋</span></span><span class="label">Tambah</span>';
      add.onclick = () => openCardDialog(null);
      g.appendChild(add);
    }
  }

  // Baris kata inti yang selalu tampak di atas kartu.
  function renderCore() {
    const row = $("#coreRow");
    if (!row) return;
    row.innerHTML = "";
    row.hidden = state.edit;
    if (state.edit) return;
    ["saya", "kamu", "mau", "tidak mau", "suka", "tolong", "lagi", "selesai", "ya", "tidak"].forEach((t) => {
      const c = allCards().find((x) => x.kat === "inti" && x.teks === t && !x.hidden);
      if (!c) return;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "core";
      b.setAttribute("aria-label", c.teks);
      b.innerHTML = `<span class="pic">${picHTML(c)}</span><span class="label">${esc(c.teks)}</span>`;
      b.onclick = () => tapCard(c);
      row.appendChild(b);
    });
  }

  function addContoh(g) {
    const kata = CONTOH[state.kat];
    if (!kata) return;
    const all = allCards().filter((c) => !c.hidden);
    const cards = kata.map((t) => all.find((c) => c.kat === state.kat && c.teks === t) || all.find((c) => c.kat === "inti" && c.teks === t)).filter(Boolean);
    if (cards.length < 2) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "contoh";
    b.setAttribute("aria-label", "Coba contoh kalimat: " + cards.map((c) => c.teks).join(" "));
    b.innerHTML = `<small>Contoh kalimat</small><span class="mini-row">${cards.map((c) => `<span class="mini">${picHTML(c)}</span>`).join("")}</span><strong>${esc(cards.map((c) => c.teks).join(" "))}</strong>`;
    b.onclick = () => { state.strip = cards.map((c) => c.id); renderStrip(); playCards(cards); };
    g.appendChild(b);
  }

  function renderStrip() {
    const box = $("#stripItems");
    const map = new Map(allCards().map((c) => [c.id, c]));
    box.innerHTML = "";
    const saveBtn = $("#btnSaveFav");
    if (saveBtn) saveBtn.disabled = !state.strip.length;
    const slots = (n) => '<span class="slot" aria-hidden="true"></span>'.repeat(Math.max(0, n));
    if (!state.strip.length) {
      box.innerHTML = '<span class="strip-empty">Ketuk kartu untuk menyusun kalimat</span>' + slots(4);
      return;
    }
    state.strip.forEach((id, idx) => {
      const c = map.get(id);
      if (!c) return;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "s-item";
      el.title = "Ketuk untuk menghapus kata ini";
      el.style.setProperty("--kc", katOf(c.kat).warna);
      el.innerHTML = picHTML(c) + `<span class="t">${esc(c.teks)}</span>`;
      el.onclick = () => { state.strip.splice(idx, 1); renderStrip(); };
      box.appendChild(el);
    });
    box.insertAdjacentHTML("beforeend", slots(8 - state.strip.length));
    const lastItems = box.querySelectorAll(".s-item");
    const li = lastItems[lastItems.length - 1];
    if (li) box.scrollLeft = Math.max(0, li.offsetLeft + li.offsetWidth - box.clientWidth + 8);
  }

  /* ===================== Interaksi kartu ===================== */
  function bump(id) {
    const st = Object.assign({}, childHooks.getStats());
    const s = Object.assign({ n: 0, last: 0 }, st[id] || {});
    s.n++; s.last = Date.now();
    st[id] = s;
    childHooks.saveStats(st);
  }

  function tapCard(c) {
    state.strip.push(c.id);
    renderStrip();
    bump(c.id);
    if (state.settings.speakOnTap) playCards([c]);
  }

  function stripCards() {
    const map = new Map(allCards().map((c) => [c.id, c]));
    return state.strip.map((id) => map.get(id)).filter(Boolean);
  }

  /* ===================== Kalimat Favorit (Menu Catatan PDF 2.1) ===================== */
  function saveCurrentFav() {
    const cards = stripCards();
    if (!cards.length) return;
    const ids = cards.map((c) => c.id);
    const teks = cards.map((c) => c.teks).join(" ");
    const favs = [...childHooks.getFavs()];
    const key = ids.join("|");
    if (favs.some((f) => (f.ids || []).join("|") === key)) {
      alert(`Kalimat "${teks}" sudah ada di Favorit.`);
      return;
    }
    favs.unshift({ id: "fv-" + Date.now().toString(36), ids, teks, t: Date.now() });
    childHooks.saveFavs(favs.slice(0, 50));
    const btn = $("#btnSaveFav");
    if (btn) {
      const old = btn.textContent;
      btn.textContent = "✅";
      setTimeout(() => { btn.textContent = old; }, 900);
    }
  }

  function renderFavs() {
    const body = $("#favBody");
    const favs = childHooks.getFavs();
    const map = new Map(allCards().map((c) => [c.id, c]));
    if (!favs.length) {
      body.innerHTML = '<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Belum ada kalimat favorit. Susun kalimat di papan bicara lalu ketuk tombol <strong>⭐</strong> untuk menyimpannya.</p></div>';
      return;
    }
    body.innerHTML = favs.map((f, idx) => {
      const cards = (f.ids || []).map((id) => map.get(id)).filter(Boolean);
      const minis = cards.map((c) => `<span class="mini" title="${esc(c.teks)}">${picHTML(c)}</span>`).join("");
      const teks = cards.length ? cards.map((c) => c.teks).join(" ") : (f.teks || "");
      return `<div class="trow" data-fidx="${idx}">
        <div class="tinfo">
          <div class="fav-minis">${minis}</div>
          <div><strong>${esc(teks)}</strong></div>
        </div>
        <div class="skor">
          <button type="button" class="btn btn-primary" data-fplay="${idx}">🔊 Putar</button>
          <button type="button" class="btn" data-fload="${idx}">📥 Muat</button>
          <button type="button" class="btn btn-danger" data-fdel="${idx}" aria-label="Hapus favorit">🗑</button>
        </div>
      </div>`;
    }).join("");

    body.querySelectorAll("[data-fplay]").forEach((b) => b.onclick = () => {
      const f = favs[Number(b.dataset.fplay)];
      const cards = (f.ids || []).map((id) => map.get(id)).filter(Boolean);
      if (cards.length) playCards(cards);
      else if (f.teks) speakText(f.teks);
    });
    body.querySelectorAll("[data-fload]").forEach((b) => b.onclick = () => {
      const f = favs[Number(b.dataset.fload)];
      state.strip = (f.ids || []).filter((id) => map.has(id));
      renderStrip();
      $("#dlgFav").close();
    });
    body.querySelectorAll("[data-fdel]").forEach((b) => b.onclick = () => {
      if (!confirm("Hapus kalimat ini dari Favorit?")) return;
      const next = favs.filter((_, i) => i !== Number(b.dataset.fdel));
      childHooks.saveFavs(next);
      renderFavs();
    });
  }

  function openFavDialog() {
    renderFavs();
    $("#dlgFav").showModal();
  }

  /* ===================== Kelola / Tambah Suara Kartu ===================== */
  let vmRec = null, vmStream = null, vmTimer = null, vmRecId = null, vmUploadId = null;

  function stopVmRecording() {
    clearTimeout(vmTimer);
    if (vmRec && vmRec.state === "recording") vmRec.stop();
  }

  async function startVmRecord(cardId, cardLabel) {
    if (vmRec && vmRec.state === "recording") {
      const same = vmRecId === cardId;
      stopVmRecording();
      if (same) return;
    }
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      alert("Perekaman suara tidak didukung di peramban ini. Gunakan tombol Unggah audio.");
      return;
    }
    try {
      vmStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      alert("Izin mikrofon ditolak atau tidak tersedia. Pastikan izin mikrofon aktif (HTTPS/APK).");
      return;
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      .find((t) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
    const chunks = [];
    vmRecId = cardId;
    vmRec = new MediaRecorder(vmStream, mime ? { mimeType: mime } : undefined);
    vmRec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    vmRec.onstop = async () => {
      if (vmStream) vmStream.getTracks().forEach((t) => t.stop());
      const id = vmRecId;
      vmRecId = null;
      const st = $("#vRecStatus");
      if (st) st.hidden = true;
      if (id && chunks.length) {
        const blob = new Blob(chunks, { type: vmRec.mimeType || mime || "audio/webm" });
        try {
          await DB.set("audio:" + id, blob);
          media.audio[id] = blob;
          renderGrid();
          renderVoiceList();
          playBlob(blob);
        } catch (e) {
          alert("Gagal menyimpan rekaman suara.");
        }
      } else {
        renderVoiceList();
      }
    };
    vmRec.start();
    vmTimer = setTimeout(stopVmRecording, 8000);
    const st = $("#vRecStatus");
    if (st) {
      st.hidden = false;
      st.innerHTML = `<strong>🎙️ Sedang merekam untuk “${esc(cardLabel)}”…</strong> Ucapkan kata dengan jelas (maks. 8 detik), lalu tekan <strong>⏹️ Berhenti</strong>.`;
    }
    renderVoiceList();
  }

  function renderVoiceList() {
    const listEl = $("#vList");
    const katVal = $("#vFilterKat").value;
    const q = ($("#vSearch").value || "").trim().toLowerCase();
    const cards = allCards().filter((c) => {
      if (c.hidden) return false;
      if (katVal !== "semua" && c.kat !== katVal) return false;
      if (q && !c.teks.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!cards.length) {
      listEl.innerHTML = '<p class="muted">Tidak ada kartu yang cocok.</p>';
      return;
    }
    listEl.innerHTML = cards.map((c) => {
      const custom = !!media.audio[c.id];
      const isRec = vmRecId === c.id;
      return `<div class="trow" data-vid="${esc(c.id)}">
        <div class="tinfo">
          <span class="mini">${picHTML(c)}</span>
          <div>
            <strong>${esc(c.teks)}</strong>
            <div class="muted">${custom ? "🎙️ Memakai suara rekaman sendiri" : "🤖 Suara bawaan otomatis (TTS)"}</div>
          </div>
        </div>
        <div class="skor">
          <button type="button" class="btn" data-vplay="${esc(c.id)}" title="Dengar suara sekarang">🔊 Dengar</button>
          <button type="button" class="btn ${isRec ? "btn-danger" : "btn-primary"}" data-vrec="${esc(c.id)}">${isRec ? "⏹️ Berhenti" : "⏺️ Rekam"}</button>
          <button type="button" class="btn" data-vup="${esc(c.id)}" title="Unggah file audio">📁 Unggah</button>
          ${custom ? `<button type="button" class="btn" data-vdel="${esc(c.id)}" title="Kembalikan ke suara otomatis">↩️ Bawaan</button>` : ""}
        </div>
      </div>`;
    }).join("");

    const map = new Map(cards.map((c) => [c.id, c]));
    listEl.querySelectorAll("[data-vplay]").forEach((b) => b.onclick = () => {
      const c = map.get(b.dataset.vplay);
      if (c) playCards([c]);
    });
    listEl.querySelectorAll("[data-vrec]").forEach((b) => b.onclick = () => {
      const c = map.get(b.dataset.vrec);
      if (c) startVmRecord(c.id, c.teks);
    });
    listEl.querySelectorAll("[data-vup]").forEach((b) => b.onclick = () => {
      vmUploadId = b.dataset.vup;
      $("#vFileUpload").value = "";
      $("#vFileUpload").click();
    });
    listEl.querySelectorAll("[data-vdel]").forEach((b) => b.onclick = async () => {
      const id = b.dataset.vdel;
      try { await DB.del("audio:" + id); } catch { /* abaikan */ }
      delete media.audio[id];
      renderGrid();
      renderVoiceList();
    });
  }

  function openVoiceManager() {
    const sel = $("#vFilterKat");
    sel.innerHTML = '<option value="semua">Semua kategori</option>'
      + D.kategori.map((k) => `<option value="${k.id}">${esc(k.ikon + " " + k.nama)}</option>`).join("");
    $("#vSearch").value = "";
    $("#vRecStatus").hidden = true;
    renderVoiceList();
    $("#dlgVoices").showModal();
  }

  /* ===================== Dialog ubah / tambah kartu ===================== */
  let editing = null;
  let rec = null;
  let recStream = null;
  let recTimer = null;

  const fTeks = $("#fTeks"), fUcap = $("#fUcap"), fEmoji = $("#fEmoji"), fKat = $("#fKat");
  const fFoto = $("#fFoto"), fFotoPrev = $("#fFotoPrev");

  function hasAudio() {
    return !!(editing && (editing.audioBlob || (media.audio[editing.id] && !editing.audioDel)));
  }
  function currentFotoURL() {
    if (!editing) return "";
    if (editing.fotoBlob) return editing.prevURL || "";
    if (editing.fotoDel) return "";
    return media.foto[editing.id] || "";
  }

  function updateFotoUI() {
    const url = currentFotoURL();
    fFotoPrev.hidden = !url;
    if (url) fFotoPrev.src = url;
    $("#fFotoDel").disabled = !url;
  }

  function updateAudioUI() {
    const recording = rec && rec.state === "recording";
    $("#aRec").textContent = recording ? "⏹️ Berhenti" : "⏺️ Rekam";
    $("#aPlay").disabled = !hasAudio() || recording;
    $("#aDel").disabled = !hasAudio() || recording;
    $("#aInfo").textContent = recording
      ? "Merekam… (maksimal 8 detik)"
      : hasAudio()
        ? "Memakai suara rekaman/unggulan khusus (tersimpan di perangkat ini)."
        : "Memakai suara bawaan otomatis (TTS Bahasa Indonesia).";
  }

  function openCardDialog(id) {
    const c = id ? allCards().find((x) => x.id === id) : null;
    editing = {
      id: id || "x-" + Date.now().toString(36),
      isNew: !c,
      builtin: c ? c.builtin : false,
      hidden: c ? !!c.hidden : false,
      fotoBlob: null, fotoDel: false, prevURL: "",
      audioBlob: null, audioDel: false
    };
    fKat.innerHTML = D.kategori.map((k) => `<option value="${k.id}">${esc(k.ikon + " " + k.nama)}</option>`).join("");
    $("#cardTitle").textContent = c ? "Ubah kartu" : "Kartu baru";
    fTeks.value = c ? c.teks : "";
    fUcap.value = c ? c.ucap || "" : "";
    fEmoji.value = c ? c.emoji || "" : "";
    fKat.value = c ? c.kat : state.kat;
    fFoto.value = "";
    const aFile = $("#aFile"); if (aFile) aFile.value = "";
    const del = $("#cDelete");
    del.hidden = !c;
    del.textContent = c && c.builtin ? (editing.hidden ? "Tampilkan kembali" : "Sembunyikan kartu") : "Hapus kartu";
    updateFotoUI();
    updateAudioUI();
    $("#dlgCard").showModal();
  }

  function stopRecording() {
    clearTimeout(recTimer);
    if (rec && rec.state === "recording") rec.stop();
  }

  async function toggleRecord() {
    if (rec && rec.state === "recording") { stopRecording(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      alert("Perekaman suara tidak didukung di peramban ini. Gunakan Unggah audio.");
      return;
    }
    try {
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      alert("Izin mikrofon ditolak atau mikrofon tidak tersedia. Perekaman butuh koneksi HTTPS (atau localhost/APK).");
      return;
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
      .find((t) => window.MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
    const chunks = [];
    rec = new MediaRecorder(recStream, mime ? { mimeType: mime } : undefined);
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      recStream.getTracks().forEach((t) => t.stop());
      if (editing && chunks.length) {
        editing.audioBlob = new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" });
        editing.audioDel = false;
      }
      updateAudioUI();
    };
    rec.start();
    recTimer = setTimeout(stopRecording, 8000);
    updateAudioUI();
  }

  async function persistMedia() {
    const id = editing.id;
    if (editing.fotoBlob) {
      await DB.set("foto:" + id, editing.fotoBlob);
      if (media.foto[id]) URL.revokeObjectURL(media.foto[id]);
      media.foto[id] = URL.createObjectURL(editing.fotoBlob);
    } else if (editing.fotoDel && media.foto[id]) {
      await DB.del("foto:" + id);
      URL.revokeObjectURL(media.foto[id]);
      delete media.foto[id];
    }
    if (editing.audioBlob) {
      await DB.set("audio:" + id, editing.audioBlob);
      media.audio[id] = editing.audioBlob;
    } else if (editing.audioDel && media.audio[id]) {
      await DB.del("audio:" + id);
      delete media.audio[id];
    }
  }

  async function saveCard(ev) {
    ev.preventDefault();
    const teks = fTeks.value.trim();
    if (!teks) { fTeks.focus(); return; }
    const data = { teks, ucap: fUcap.value.trim(), emoji: fEmoji.value.trim(), kat: fKat.value };
    const id = editing.id;
    if (editing.isNew) {
      state.custom.push({ id, ...data });
      LS.set("custom", state.custom);
    } else if (editing.builtin) {
      state.edits[id] = { ...(state.edits[id] || {}), ...data };
      LS.set("edits", state.edits);
    } else {
      const i = state.custom.findIndex((c) => c.id === id);
      if (i >= 0) { state.custom[i] = { ...state.custom[i], ...data }; LS.set("custom", state.custom); }
    }
    try { await persistMedia(); }
    catch (e) { console.warn(e); alert("Foto/rekaman gagal disimpan (penyimpanan peramban mungkin dinonaktifkan)."); }
    state.kat = data.kat;
    $("#dlgCard").close();
    renderTabs(); renderGrid(); renderStrip();
  }

  async function deleteCard() {
    const id = editing.id;
    if (editing.builtin) {
      state.edits[id] = { ...(state.edits[id] || {}), hidden: !editing.hidden };
      LS.set("edits", state.edits);
    } else {
      if (!confirm("Hapus kartu ini?")) return;
      state.custom = state.custom.filter((c) => c.id !== id);
      LS.set("custom", state.custom);
      delete state.edits[id];
      LS.set("edits", state.edits);
      try {
        await DB.del("foto:" + id); await DB.del("audio:" + id);
      } catch (e) { console.warn(e); }
      if (media.foto[id]) { URL.revokeObjectURL(media.foto[id]); delete media.foto[id]; }
      delete media.audio[id];
      state.strip = state.strip.filter((s) => s !== id);
    }
    $("#dlgCard").close();
    renderGrid(); renderStrip();
  }

  function resizeImage(file, max = 480) {
    return new Promise((res, rej) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? res(b) : rej(new Error("gagal"))), "image/jpeg", 0.84);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Gambar tidak valid")); };
      img.src = url;
    });
  }

  /* ===================== Statistik penggunaan ===================== */
  function statsItems() {
    const st = childHooks.getStats();
    return allCards()
      .map((c) => ({ c, n: (st[c.id] || {}).n || 0, last: (st[c.id] || {}).last || 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n);
  }

  function renderStats() {
    const items = statsItems();
    const body = $("#statsBody");
    if (!items.length) {
      body.innerHTML = '<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Belum ada catatan ketukan. Mulai dengan mengetuk beberapa kartu di papan bicara.</p></div>';
      return;
    }
    const total = items.reduce((s, x) => s + x.n, 0);
    const max = items[0].n;
    body.innerHTML = `<p><strong>${total}</strong> ketukan kartu · <strong>${items.length}</strong> kartu berbeda</p>`
      + items.slice(0, 12).map(({ c, n }) => `
        <div class="bar-row" style="--kc:${katOf(c.kat).warna}">
          <span class="name">${esc(c.emoji || "")} ${esc(c.teks)}</span>
          <span class="num">${n}×</span>
          <div class="bar"><i style="width:${Math.max(4, Math.round((n / max) * 100))}%"></i></div>
        </div>`).join("");
  }

  function csvCell(v) {
    let s = String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah rumus di spreadsheet
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function exportCSV() {
    const rows = [["kartu", "kategori", "jumlah_ditekan", "terakhir_dipakai"]];
    statsItems().forEach(({ c, n, last }) => {
      rows.push([c.teks, katOf(c.kat).nama, n, last ? new Date(last).toLocaleString("id-ID") : ""]);
    });
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "statistik-papan-komunikasi.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ===================== Cetak Papan Komunikasi Interaktif (Template A4 + Edit Gambar/Teks) ===================== */
  let printSelected = new Set();
  let printCatFilter = "semua";
  let printOverrides = {}; // id -> { teks?, imgUrl? }
  let printEditId = null;

  function printCols() {
    const sel = $("#printTpl");
    return sel ? Number(sel.value) || 6 : 6;
  }
  function printFrameColor() {
    const sel = $("#printFrame");
    return sel ? sel.value : "#0ca6d8";
  }
  function printCardHTML(c) {
    const ov = printOverrides[c.id] || {};
    const pic = ov.imgUrl ? `<img src="${ov.imgUrl}" alt="${esc(ov.teks || c.teks)}">` : picHTML(c);
    const label = ov.teks !== undefined ? ov.teks : c.teks;
    return `${pic}<span class="pb-lbl">${esc(label)}</span>`;
  }

  function applyPrintPreset(preset) {
    const visible = allCards().filter((c) => !c.hidden);
    if (preset === "custom") return;
    printSelected.clear();
    if (preset === "komunikasi") {
      const prioritas = [
        "inti-ya", "inti-tidak", "inti-tolong", "inti-berhenti", "inti-mau", "inti-tidak-mau", "inti-suka", "inti-tidak-suka",
        "perasaan-senang", "perasaan-sedih", "perasaan-marah", "perasaan-bingung", "perasaan-takut", "perasaan-bosan", "kebutuhan-mengantuk", "perasaan-lelah",
        "perasaan-sayang", "kebutuhan-haus", "kebutuhan-lapar", "kebutuhan-sakit", "kegiatan-mandi", "kebutuhan-ke-toilet", "kegiatan-pakai-baju", "kebutuhan-butuh-bantuan",
        "kegiatan-menyanyi", "kegiatan-nonton", "kebutuhan-mau-main", "kegiatan-jalan", "kebutuhan-mau-pulang", "makanan-nasi", "makanan-air-putih", "makanan-susu"
      ];
      prioritas.forEach((id) => { if (visible.some((c) => c.id === id)) printSelected.add(id); });
    } else if (preset === "level1") {
      visible.filter((c) => window.BELAJAR && window.BELAJAR.meta[c.id] && window.BELAJAR.meta[c.id].lv === 1)
        .slice(0, 30).forEach((c) => printSelected.add(c.id));
    } else if (preset === "level2") {
      visible.filter((c) => window.BELAJAR && window.BELAJAR.meta[c.id] && window.BELAJAR.meta[c.id].lv === 2)
        .slice(0, 30).forEach((c) => printSelected.add(c.id));
    }
  }

  function openPrintCellEditor(id) {
    const c = allCards().find((x) => x.id === id);
    if (!c) return;
    printEditId = id;
    const ov = printOverrides[id] || {};
    $("#pceText").value = ov.teks !== undefined ? ov.teks : c.teks;
    $("#pceImg").value = "";
    $("#printCellEditor").hidden = false;
    $("#pceText").focus();
    updatePrintUI();
  }

  function updatePrintUI() {
    const visible = allCards().filter((c) => !c.hidden);
    const selectedCards = visible.filter((c) => printSelected.has(c.id));
    const cols = printCols();
    const frame = printFrameColor();
    $("#printCount").textContent = `${selectedCards.length} kartu di papan`;
    $("#doPrint").disabled = !selectedCards.length;

    const list = printCatFilter === "semua" ? visible : visible.filter((c) => c.kat === printCatFilter);
    $("#printCards").innerHTML = list.map((c) => `
      <label class="pcheck ${printSelected.has(c.id) ? "on" : ""}">
        <input type="checkbox" value="${esc(c.id)}" ${printSelected.has(c.id) ? "checked" : ""}>
        <span class="mini">${picHTML(c)}</span>
        <span>${esc(c.teks)}</span>
      </label>`).join("");
    $("#printCards").querySelectorAll("input").forEach((inp) => inp.onchange = () => {
      if (inp.checked) printSelected.add(inp.value);
      else printSelected.delete(inp.value);
      $("#printPreset").value = "custom";
      updatePrintUI();
    });

    const prev = $("#printPreview");
    prev.style.setProperty("--board-bg", frame);
    prev.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    prev.innerHTML = selectedCards.length
      ? selectedCards.map((c) => `
          <button type="button" class="pb-cell ${printEditId === c.id ? "editing" : ""}" data-edit-cell="${esc(c.id)}" title="Ketuk untuk edit teks atau gambar">
            ${printCardHTML(c)}
          </button>`).join("")
      : '<p class="muted" style="grid-column:1/-1;background:#fff;padding:1rem;border-radius:10px;text-align:center">Belum ada kartu di papan. Pilih template atau centang kartu di atas.</p>';
    prev.querySelectorAll("[data-edit-cell]").forEach((b) => {
      b.onclick = () => openPrintCellEditor(b.dataset.editCell);
    });
  }

  function openPrintDialog() {
    if (!printSelected.size) {
      $("#printPreset").value = "komunikasi";
      applyPrintPreset("komunikasi");
    }
    printEditId = null;
    $("#printCellEditor").hidden = true;
    printCatFilter = "semua";
    const cats = $("#printCats");
    cats.innerHTML = `<button type="button" class="chipk on" data-pkat="semua">Semua</button>`
      + D.kategori.map((k) => `<button type="button" class="chipk" data-pkat="${k.id}">${esc(k.ikon + " " + k.nama)}</button>`).join("");
    cats.querySelectorAll("[data-pkat]").forEach((b) => b.onclick = () => {
      printCatFilter = b.dataset.pkat;
      cats.querySelectorAll("[data-pkat]").forEach((x) => x.classList.toggle("on", x === b));
      updatePrintUI();
    });
    updatePrintUI();
    $("#dlgPrint").showModal();
  }

  function doPrint() {
    const cards = allCards().filter((c) => printSelected.has(c.id) && !c.hidden);
    if (!cards.length) return;
    const cols = printCols();
    const frame = printFrameColor();
    const area = $("#printArea");
    area.dataset.cols = String(cols);
    area.style.setProperty("--board-bg", frame);
    area.innerHTML = cards.map((c) => `<div class="pcard-board">${printCardHTML(c)}</div>`).join("");
    $("#dlgPrint").close();
    document.body.classList.add("printing");
    setTimeout(() => window.print(), 120);
  }

  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing");
    $("#printArea").innerHTML = "";
  });

  /* ===================== Pengaturan ===================== */
  function applySettings() {
    document.documentElement.dataset.size = state.settings.size;
    $("#setSize").value = state.settings.size;
    $("#setGaya").value = state.settings.gaya;
    $("#setRate").value = state.settings.rate;
    $("#rateVal").textContent = Number(state.settings.rate).toFixed(2) + "×";
    $("#setTap").checked = !!state.settings.speakOnTap;
  }

  function infoSuara() {
    const n = getNativeTTS();
    if (n) return "Mesin suara: TTS bawaan Android (aktif otomatis). Jika belum berbahasa Indonesia, pasang di Setelan HP > Bahasa > Output text-to-speech > Google.";
    if (!("speechSynthesis" in window)) return "Mesin suara: tidak didukung browser ini. Gunakan fitur Tambah Suara untuk merekam suara.";
    const vs = speechSynthesis.getVoices();
    const idn = vs.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("id")).length;
    return `Mesin suara: browser (Web Speech). Terdeteksi ${vs.length} suara, ${idn} berbahasa Indonesia.`;
  }

  function populateVoices() {
    const hint = $("#voiceHint");
    const sel = $("#setVoice");
    const info = $("#voiceInfo");
    if (info) info.textContent = infoSuara();
    if (getNativeTTS()) {
      sel.innerHTML = '<option value="">Otomatis (suara Android Bahasa Indonesia)</option>';
      sel.disabled = true; hint.hidden = true;
      return;
    }
    if (!("speechSynthesis" in window)) {
      sel.innerHTML = '<option value="">Tidak didukung</option>';
      hint.hidden = false;
      return;
    }
    const vs = speechSynthesis.getVoices();
    const isId = (v) => v.lang.toLowerCase().replace("_", "-").startsWith("id");
    const sorted = [...vs].sort((a, b) => (Number(isId(b)) - Number(isId(a))) || a.name.localeCompare(b.name));
    sel.innerHTML = '<option value="">Otomatis (Bahasa Indonesia)</option>'
      + sorted.map((v) => `<option value="${esc(v.voiceURI)}">${esc(v.name)} (${esc(v.lang)})</option>`).join("");
    sel.value = state.settings.voiceURI;
    hint.hidden = vs.length === 0 ? false : vs.some(isId);
  }

  function saveSettings() { LS.set("settings", state.settings); applySettings(); }

  /* ===================== Pemasangan event ===================== */
  function wire() {
    document.querySelectorAll("[data-close]").forEach((b) => {
      b.addEventListener("click", () => b.closest("dialog").close());
    });

    $("#btnSpeak").onclick = async () => {
      if (document.body.classList.contains("bicara")) { stopSpeech(); return; }
      const c = stripCards();
      if (!c.length) return;
      const jalan = playCards(c);   // bagian awalnya sinkron: token sudah baru setelah baris ini
      setSpeaking(true);
      const my = playToken;
      await jalan;
      if (playToken === my) setSpeaking(false);
    };
    $("#btnSaveFav").onclick = saveCurrentFav;
    $("#btnBack").onclick = () => { state.strip.pop(); renderStrip(); stopSpeech(); };
    $("#btnClear").onclick = () => { state.strip = []; renderStrip(); stopSpeech(); };

    $("#btnFav").onclick = openFavDialog;
    $("#btnVoices").onclick = openVoiceManager;
    $("#btnEdit").onclick = (e) => {
      state.edit = !state.edit;
      e.currentTarget.setAttribute("aria-pressed", String(state.edit));
      renderGrid();
    };
    $("#btnStats").onclick = () => { renderStats(); $("#dlgStats").showModal(); };
    $("#btnPrint").onclick = openPrintDialog;
    $("#btnSettings").onclick = () => { populateVoices(); applySettings(); $("#dlgSettings").showModal(); };
    $("#btnOpenVoicesFromSet").onclick = () => { $("#dlgSettings").close(); openVoiceManager(); };

    $("#vFilterKat").onchange = renderVoiceList;
    $("#vSearch").oninput = renderVoiceList;
    $("#vOpenTtsSet").onclick = () => { $("#dlgVoices").close(); populateVoices(); applySettings(); $("#dlgSettings").showModal(); };
    $("#vFileUpload").onchange = async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !vmUploadId) return;
      try {
        await DB.set("audio:" + vmUploadId, f);
        media.audio[vmUploadId] = f;
        renderGrid();
        renderVoiceList();
        playBlob(f);
      } catch { alert("File audio gagal disimpan."); }
      vmUploadId = null;
    };
    $("#dlgVoices").addEventListener("close", () => {
      stopVmRecording();
      if (vmStream) vmStream.getTracks().forEach((t) => t.stop());
      stopSpeech();
    });

    $("#setSize").onchange = (e) => { state.settings.size = e.target.value; saveSettings(); };
    $("#setGaya").onchange = (e) => { state.settings.gaya = e.target.value; saveSettings(); };
    $("#setRate").oninput = (e) => { state.settings.rate = Number(e.target.value); saveSettings(); };
    $("#setVoice").onchange = (e) => { state.settings.voiceURI = e.target.value; saveSettings(); };
    $("#setTap").onchange = (e) => { state.settings.speakOnTap = e.target.checked; saveSettings(); };
    $("#btnTestVoice").onclick = () => playCards([{ id: "_tes", teks: "Halo, teman-teman! Ayo kita ngobrol bareng. Kamu mau makan apa?", ucap: "" }]);
    $("#btnResetAll").onclick = async () => {
      if (!confirm("Hapus SEMUA data (profil anak, kartu buatan, foto, rekaman, catatan, pengaturan) di perangkat ini?")) return;
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      try { await DB.clear(); } catch { /* abaikan */ }
      location.reload();
    };

    $("#cardForm").addEventListener("submit", saveCard);
    $("#cDelete").onclick = deleteCard;
    $("#aRec").onclick = toggleRecord;
    $("#aFile").onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f || !editing) return;
      editing.audioBlob = f;
      editing.audioDel = false;
      updateAudioUI();
    };
    $("#aPlay").onclick = () => {
      const b = editing && (editing.audioBlob || media.audio[editing.id]);
      if (b) playBlob(b);
    };
    $("#aDel").onclick = () => { editing.audioBlob = null; editing.audioDel = true; updateAudioUI(); };
    $("#fFotoDel").onclick = () => {
      if (editing.prevURL) { URL.revokeObjectURL(editing.prevURL); editing.prevURL = ""; }
      editing.fotoBlob = null; editing.fotoDel = true; fFoto.value = ""; updateFotoUI();
    };
    fFoto.onchange = async () => {
      const f = fFoto.files && fFoto.files[0];
      if (!f) return;
      try {
        const blob = await resizeImage(f);
        if (editing.prevURL) URL.revokeObjectURL(editing.prevURL);
        editing.fotoBlob = blob; editing.fotoDel = false;
        editing.prevURL = URL.createObjectURL(blob);
        updateFotoUI();
      } catch (e) { alert(e.message || "Foto tidak bisa dibaca."); }
    };
    $("#dlgCard").addEventListener("close", () => {
      stopRecording();
      if (recStream) recStream.getTracks().forEach((t) => t.stop());
      if (editing && editing.prevURL) URL.revokeObjectURL(editing.prevURL);
      stopSpeech();
    });

    $("#btnCsv").onclick = exportCSV;
    $("#btnResetStats").onclick = () => {
      if (!confirm("Reset semua statistik penggunaan papan anak ini?")) return;
      childHooks.saveStats({});
      renderStats();
    };
    $("#printAll").onclick = () => {
      const list = allCards().filter((c) => !c.hidden && (printCatFilter === "semua" || c.kat === printCatFilter));
      list.forEach((c) => printSelected.add(c.id));
      updatePrintUI();
    };
    $("#printNone").onclick = () => {
      if (printCatFilter === "semua") printSelected.clear();
      else allCards().filter((c) => c.kat === printCatFilter).forEach((c) => printSelected.delete(c.id));
      updatePrintUI();
    };
    document.querySelectorAll("#levelFilter [data-lf]").forEach((b) => {
      b.onclick = () => {
        state.levelFilter = b.dataset.lf;
        document.querySelectorAll("#levelFilter [data-lf]").forEach((x) => x.classList.toggle("on", x === b));
        renderTabs(); renderGrid();
      };
    });

    $("#printPreset").onchange = (e) => {
      applyPrintPreset(e.target.value);
      if (e.target.value === "custom") $("#printPickerBox").open = true;
      updatePrintUI();
    };
    $("#printTpl").onchange = updatePrintUI;
    $("#printFrame").onchange = updatePrintUI;
    $("#pceClose").onclick = () => { printEditId = null; $("#printCellEditor").hidden = true; updatePrintUI(); };
    $("#pceSave").onclick = async () => {
      if (!printEditId) return;
      const ov = Object.assign({}, printOverrides[printEditId] || {});
      ov.teks = $("#pceText").value.trim();
      const f = $("#pceImg").files && $("#pceImg").files[0];
      if (f) {
        try {
          const blob = await resizeImage(f, 480);
          if (ov.imgUrl) URL.revokeObjectURL(ov.imgUrl);
          ov.imgUrl = URL.createObjectURL(blob);
        } catch { alert("Gambar tidak bisa dibaca."); }
      }
      printOverrides[printEditId] = ov;
      printEditId = null;
      $("#printCellEditor").hidden = true;
      updatePrintUI();
    };
    $("#pceReset").onclick = () => {
      if (!printEditId) return;
      if (printOverrides[printEditId] && printOverrides[printEditId].imgUrl) URL.revokeObjectURL(printOverrides[printEditId].imgUrl);
      delete printOverrides[printEditId];
      printEditId = null;
      $("#printCellEditor").hidden = true;
      updatePrintUI();
    };
    $("#pceRemove").onclick = () => {
      if (!printEditId) return;
      printSelected.delete(printEditId);
      printEditId = null;
      $("#printCellEditor").hidden = true;
      updatePrintUI();
    };
    $("#doPrint").onclick = doPrint;

    if ("speechSynthesis" in window) {
      speechSynthesis.onvoiceschanged = populateVoices;
      speechSynthesis.getVoices(); // pancing pemuatan suara lebih awal
    }
  }

  /* ===================== Mulai ===================== */
  async function loadMedia() {
    try {
      const keys = await DB.keys();
      for (const k of keys) {
        const i = k.indexOf(":");
        const type = k.slice(0, i), id = k.slice(i + 1);
        const blob = await DB.get(k);
        if (!blob) continue;
        if (type === "foto") media.foto[id] = URL.createObjectURL(blob);
        else if (type === "audio") media.audio[id] = blob;
      }
    } catch (e) { console.warn("Penyimpanan media tidak tersedia:", e); }
    try {
      const r = await fetch("assets/Suara/index.json", { cache: "no-cache" });
      if (r.ok) Object.assign(bundled, await r.json());
    } catch { /* belum ada rekaman bawaan */ }
  }

  async function init() {
    document.title = D.appName;
    $("#appName").textContent = D.appName;

    const seen = new Set();
    allCards().forEach((c) => { if (seen.has(c.id)) console.warn("ID kartu ganda:", c.id); seen.add(c.id); });

    applySettings();
    wire();
    await loadMedia();
    renderTabs();
    renderStrip();
    renderGrid();

    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    // Tombol "Pasang Aplikasi" (Chrome/Edge/Android). Di iPhone: Bagikan > Tambah ke Layar Utama.
    let promptPasang = null;
    const btnInstall = $("#btnInstall");
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      promptPasang = e;
      btnInstall.hidden = false;
    });
    btnInstall.onclick = async () => {
      if (!promptPasang) return;
      promptPasang.prompt();
      await promptPasang.userChoice.catch(() => {});
      promptPasang = null;
      btnInstall.hidden = true;
    };
    window.addEventListener("appinstalled", () => { btnInstall.hidden = true; });

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  window.PAPAN = {
    LS, DB, esc, slug, state, media, bundled, D,
    allCards, katOf, figOf, urutKat, cardPhotoSrc, picHTML, playCards, playBlob, playUrl, speakText, stopSpeech,
    renderTabs, renderGrid, renderStrip, renderStats, openPrintDialog, openVoiceManager, openFavDialog,
    populateVoices, applySettings, infoSuara,
    setChildHooks(h) { childHooks = Object.assign(childHooks, h); },
    setEdit(on) { state.edit = !!on; $("#btnEdit").setAttribute("aria-pressed", String(state.edit)); renderGrid(); },
    openSettings() { populateVoices(); applySettings(); $("#dlgSettings").showModal(); },
    openStats() { renderStats(); $("#dlgStats").showModal(); },
    openCardDialog
  };

  init();
})();
