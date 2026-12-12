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
      { size: "sedang", rate: 0.85, speakOnTap: true, voiceURI: "" },
      LS.get("settings", {})
    ),
    custom: LS.get("custom", []),   // kartu buatan pengguna
    edits: LS.get("edits", {}),     // perubahan pada kartu bawaan
    stats: LS.get("stats", {}),     // id -> {n, last}
    strip: [],                      // id kartu pada kalimat
    kat: D.kategori[0].id,
    edit: false
  };
  const media = { foto: {}, audio: {} }; // id -> objectURL (foto) / Blob (audio)

  const katOf = (id) => D.kategori.find((k) => k.id === id) || D.kategori[0];

  function allCards() {
    const base = D.kartu.map(([kat, teks, emoji, ucap]) => ({
      id: kat + "-" + slug(teks), kat, teks, emoji, ucap: ucap || "", builtin: true
    }));
    const merged = base.concat(state.custom.map((c) => ({ ...c, builtin: false })));
    return merged.map((c) => (state.edits[c.id] ? { ...c, ...state.edits[c.id] } : c));
  }

  /* ===================== Suara ===================== */
  let playToken = 0;
  let currentAudio = null;

  function pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    const vs = speechSynthesis.getVoices();
    return vs.find((v) => v.voiceURI === state.settings.voiceURI)
      || vs.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("id"))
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

  function speakText(text) {
    const n = getNativeTTS();
    if (n) {
      return n.speak({
        text, lang: "id-ID", rate: Number(state.settings.rate) || 0.85, pitch: 1.0, volume: 1.0, queueStrategy: 0
      }).catch((e) => { console.warn("TTS native gagal", e); });
    }
    return new Promise((res) => {
      if (!("speechSynthesis" in window)) return res();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "id-ID";
      u.rate = Number(state.settings.rate) || 0.85;
      const v = pickVoice();
      if (v) u.voice = v;
      u.onend = u.onerror = () => res();
      speechSynthesis.speak(u);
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

  function stopSpeech() {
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
      const blob = media.audio[c.id];
      if (blob) { await flush(); if (my !== playToken) return; await playBlob(blob); }
      else buf.push(c.ucap || c.teks);
    }
    if (my === playToken) await flush();
  }

  /* ===================== Render ===================== */
  function renderTabs() {
    const nav = $("#tabs");
    nav.innerHTML = "";
    nav.setAttribute("role", "tablist");
    D.kategori.forEach((k) => {
      const b = document.createElement("button");
      b.className = "tab";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(k.id === state.kat));
      b.style.setProperty("--kc", k.warna);
      b.textContent = `${k.ikon} ${k.nama}`;
      b.onclick = () => { state.kat = k.id; renderTabs(); renderGrid(); };
      nav.appendChild(b);
    });
  }

  // Urutan: foto dari Mode Edit > file foto/<id>.jpg (jika ada) > emoji.
  const punyaBerkasFoto = (c) => !!(c.builtin && window.BELAJAR && window.BELAJAR.meta[c.id]);
  function picHTML(c) {
    if (media.foto[c.id]) return `<img src="${media.foto[c.id]}" alt="">`;
    const emo = esc(c.emoji || "🔲");
    if (punyaBerkasFoto(c)) {
      return `<img class="berkas" src="foto/${esc(c.id)}.jpg" alt="" data-emoji="${emo}">`;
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
    b.dataset.id = c.id;
    b.setAttribute("aria-label", c.teks + (c.hidden ? " (disembunyikan)" : ""));
    b.innerHTML = `<span class="pic">${picHTML(c)}</span><span class="label">${esc(c.teks)}</span>`
      + (media.audio[c.id] ? '<span class="badge" title="Ada suara rekaman">🎙️</span>' : "");
    b.addEventListener("click", () => (state.edit ? openCardDialog(c.id) : tapCard(c)));
    return b;
  }

  function renderGrid() {
    const g = $("#grid");
    g.innerHTML = "";
    $("#editBanner").hidden = !state.edit;
    const list = allCards().filter((c) => c.kat === state.kat && (state.edit || !c.hidden));
    list.forEach((c) => g.appendChild(cardEl(c)));
    if (state.edit) {
      const add = document.createElement("button");
      add.className = "card add";
      add.style.setProperty("--kc", katOf(state.kat).warna);
      add.innerHTML = '<span class="pic"><span class="emoji">＋</span></span><span class="label">Tambah</span>';
      add.onclick = () => openCardDialog(null);
      g.appendChild(add);
    }
  }

  function renderStrip() {
    const box = $("#stripItems");
    const map = new Map(allCards().map((c) => [c.id, c]));
    box.innerHTML = "";
    if (!state.strip.length) {
      box.innerHTML = '<span class="strip-empty">Ketuk kartu untuk menyusun kalimat…</span>';
      return;
    }
    state.strip.forEach((id) => {
      const c = map.get(id);
      if (!c) return;
      const el = document.createElement("div");
      el.className = "s-item";
      el.style.setProperty("--kc", katOf(c.kat).warna);
      el.innerHTML = picHTML(c) + `<span class="t">${esc(c.teks)}</span>`;
      box.appendChild(el);
    });
    box.scrollLeft = box.scrollWidth;
  }

  /* ===================== Interaksi kartu ===================== */
  function bump(id) {
    const s = state.stats[id] || { n: 0, last: 0 };
    s.n++; s.last = Date.now();
    state.stats[id] = s;
    LS.set("stats", state.stats);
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
        ? "Rekaman tersimpan di perangkat ini."
        : "Belum ada rekaman — akan memakai suara otomatis.";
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
      alert("Perekaman suara tidak didukung di peramban ini.");
      return;
    }
    try {
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      alert("Izin mikrofon ditolak atau mikrofon tidak tersedia. Perekaman butuh koneksi HTTPS (atau localhost).");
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

  function resizeImage(file, max = 320) {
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
        c.toBlob((b) => (b ? res(b) : rej(new Error("gagal"))), "image/jpeg", 0.8);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Gambar tidak valid")); };
      img.src = url;
    });
  }

  /* ===================== Catatan penggunaan ===================== */
  function statsItems() {
    return allCards()
      .map((c) => ({ c, n: (state.stats[c.id] || {}).n || 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n);
  }

  function renderStats() {
    const items = statsItems();
    const body = $("#statsBody");
    if (!items.length) {
      body.innerHTML = '<p class="muted">Belum ada catatan. Mulai dengan mengetuk beberapa kartu.</p>';
      return;
    }
    const total = items.reduce((s, x) => s + x.n, 0);
    const max = items[0].n;
    body.innerHTML = `<p><strong>${total}</strong> ketukan kartu · <strong>${items.length}</strong> kartu berbeda</p>`
      + items.slice(0, 10).map(({ c, n }) => `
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
    statsItems().forEach(({ c, n }) => {
      rows.push([c.teks, katOf(c.kat).nama, n, new Date(state.stats[c.id].last).toLocaleString("id-ID")]);
    });
    const csv = "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "catatan-papan-komunikasi.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ===================== Cetak ===================== */
  function openPrintDialog() {
    $("#printCats").innerHTML = D.kategori.map((k) =>
      `<label><input type="checkbox" value="${k.id}" checked> ${esc(k.ikon + " " + k.nama)}</label>`).join("");
    $("#dlgPrint").showModal();
  }

  function doPrint() {
    const chosen = [...document.querySelectorAll("#printCats input:checked")].map((i) => i.value);
    if (!chosen.length) return;
    const cards = allCards().filter((c) => chosen.includes(c.kat) && !c.hidden);
    $("#printArea").innerHTML = cards.map((c) => `
      <div class="pcard" style="--kc:${katOf(c.kat).warna}">
        ${picHTML(c)}
        <span class="label">${esc(c.teks)}</span>
      </div>`).join("");
    $("#dlgPrint").close();
    document.body.classList.add("printing");
    setTimeout(() => window.print(), 100);
  }

  window.addEventListener("afterprint", () => {
    document.body.classList.remove("printing");
    $("#printArea").innerHTML = "";
  });

  /* ===================== Pengaturan ===================== */
  function applySettings() {
    document.documentElement.dataset.size = state.settings.size;
    $("#setSize").value = state.settings.size;
    $("#setRate").value = state.settings.rate;
    $("#rateVal").textContent = Number(state.settings.rate).toFixed(2) + "×";
    $("#setTap").checked = !!state.settings.speakOnTap;
  }

  function infoSuara() {
    const n = getNativeTTS();
    if (n) return "Mesin suara: TTS bawaan Android (aplikasi). Jika tidak bersuara, buka Setelan perangkat > Bahasa > Output text-to-speech, pilih mesin Google dan pasang suara Bahasa Indonesia.";
    if (!("speechSynthesis" in window)) return "Mesin suara: tidak didukung browser ini. Gunakan rekaman suara lewat Mode Edit.";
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
      sel.innerHTML = '<option value="">Otomatis (suara Android)</option>';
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
    sel.innerHTML = '<option value="">Otomatis (bahasa Indonesia)</option>'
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

    $("#btnSpeak").onclick = () => { const c = stripCards(); if (c.length) playCards(c); };
    $("#btnBack").onclick = () => { state.strip.pop(); renderStrip(); stopSpeech(); };
    $("#btnClear").onclick = () => { state.strip = []; renderStrip(); stopSpeech(); };

    $("#btnEdit").onclick = (e) => {
      state.edit = !state.edit;
      e.currentTarget.setAttribute("aria-pressed", String(state.edit));
      renderGrid();
    };
    $("#btnStats").onclick = () => { renderStats(); $("#dlgStats").showModal(); };
    $("#btnPrint").onclick = openPrintDialog;
    $("#btnSettings").onclick = () => { populateVoices(); applySettings(); $("#dlgSettings").showModal(); };

    $("#setSize").onchange = (e) => { state.settings.size = e.target.value; saveSettings(); };
    $("#setRate").oninput = (e) => { state.settings.rate = Number(e.target.value); saveSettings(); };
    $("#setVoice").onchange = (e) => { state.settings.voiceURI = e.target.value; saveSettings(); };
    $("#setTap").onchange = (e) => { state.settings.speakOnTap = e.target.checked; saveSettings(); };
    $("#btnTestVoice").onclick = () => playCards([{ id: "_tes", teks: "Halo, saya siap membantu berbicara", ucap: "" }]);
    $("#btnResetAll").onclick = async () => {
      if (!confirm("Hapus SEMUA data (kartu buatan, foto, rekaman, catatan, pengaturan) di perangkat ini?")) return;
      Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
      try { await DB.clear(); } catch { /* abaikan */ }
      location.reload();
    };

    $("#cardForm").addEventListener("submit", saveCard);
    $("#cDelete").onclick = deleteCard;
    $("#aRec").onclick = toggleRecord;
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
      if (!confirm("Reset semua catatan penggunaan?")) return;
      state.stats = {}; LS.set("stats", state.stats); renderStats();
    };
    $("#doPrint").onclick = doPrint;

    if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = populateVoices;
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
    LS, DB, esc, slug, state, media, D,
    allCards, katOf, picHTML, playCards, playBlob, speakText, stopSpeech,
    renderTabs, renderGrid, renderStrip, renderStats, openPrintDialog, populateVoices, applySettings, infoSuara,
    setEdit(on) { state.edit = !!on; $("#btnEdit").setAttribute("aria-pressed", String(state.edit)); renderGrid(); },
    openSettings() { populateVoices(); applySettings(); $("#dlgSettings").showModal(); },
    openStats() { renderStats(); $("#dlgStats").showModal(); },
    pilihKategori(id) { state.kat = id; renderTabs(); renderGrid(); }
  };

  init();
})();
