/* Studio Rekam: merekam suara asli untuk semua kartu dan kalimat Kiki, satu per satu.
   Alur: Rekam > Dengar > Simpan & lanjut. Rekaman dirapikan otomatis (potong hening, ratakan volume, mono 22 kHz WAV),
   disimpan di perangkat (IndexedDB) dan, bila aplikasi dibuka dari komputer pengembang (localhost),
   juga disalin ke folder proyek assets/Suara agar ikut terpasang di aplikasi. */
(() => {
  "use strict";
  const P = window.PAPAN, B = window.BELAJAR;
  const { DB, esc, media } = P;
  const $ = (s, r = document) => r.querySelector(s);
  const SR = 22050;

  const S = {
    i: 0, filter: "belum", stream: null, rec: null, chunks: [], t0: 0, tick: null, meter: null, ctx: null,
    pending: null, sibuk: false, info: "", diProyek: {}
  };

  /* ---------- Daftar kalimat ---------- */
  function daftar() {
    const kiki = (B.kikiLines || []).map((l) => ({ id: B.kikiId(l.t), teks: l.t, grup: "Kiki", hint: l.h, kiki: true }));
    const kartu = P.allCards().filter((c) => !c.hidden).map((c) => ({
      id: c.id, teks: c.ucap || c.teks, grup: P.katOf(c.kat).nama, card: c,
      hint: "Ucapkan satu kata dengan jelas dan ceria."
    }));
    return kiki.concat(kartu);
  }
  const sudah = (it) => !!media.audio[it.id] || !!P.bundled[it.id];
  function tampil() {
    const all = daftar();
    if (S.filter === "semua") return all;
    if (S.filter === "belum") return all.filter((it) => !sudah(it));
    return all.filter((it) => it.grup === S.filter);
  }

  /* ---------- Olah audio: mono, potong hening, ratakan volume, WAV 16-bit ---------- */
  async function olah(blob) {
    const ab = await blob.arrayBuffer();
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const buf = await ctx.decodeAudioData(ab);
    ctx.close();
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * SR)), SR);
    const src = off.createBufferSource();
    src.buffer = buf; src.connect(off.destination); src.start();
    const out = (await off.startRendering()).getChannelData(0);
    let peak = 0;
    for (let k = 0; k < out.length; k++) { const v = Math.abs(out[k]); if (v > peak) peak = v; }
    if (peak < 0.01) throw new Error("hening");
    const th = Math.max(0.01, peak * 0.06);
    let a = 0, z = out.length - 1;
    while (a < z && Math.abs(out[a]) < th) a++;
    while (z > a && Math.abs(out[z]) < th) z--;
    a = Math.max(0, a - Math.round(SR * 0.12));
    z = Math.min(out.length - 1, z + Math.round(SR * 0.22));
    const n = z - a + 1;
    const gain = Math.min(8, 0.89 / peak);
    const pcm = new Int16Array(n);
    for (let k = 0; k < n; k++) pcm[k] = Math.max(-1, Math.min(1, out[a + k] * gain)) * 32767;
    return wav(pcm);
  }
  function wav(pcm) {
    const b = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(b);
    const w = (o, s) => { for (let k = 0; k < s.length; k++) v.setUint8(o + k, s.charCodeAt(k)); };
    w(0, "RIFF"); v.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, "data"); v.setUint32(40, pcm.length * 2, true);
    new Int16Array(b, 44).set(pcm);
    return new Blob([b], { type: "audio/wav" });
  }

  /* ---------- Rekam ---------- */
  function bersihkan() {
    clearInterval(S.tick); clearInterval(S.meter);
    if (S.rec && S.rec.state === "recording") { S.rec.onstop = null; try { S.rec.stop(); } catch { /* abaikan */ } }
    if (S.stream) S.stream.getTracks().forEach((t) => t.stop());
    if (S.ctx) { try { S.ctx.close(); } catch { /* abaikan */ } }
    S.rec = null; S.stream = null; S.ctx = null;
  }
  async function mulaiRekam() {
    P.stopSpeech();
    if (!navigator.mediaDevices || !window.MediaRecorder) { S.info = "Perekaman tidak didukung di peramban ini."; return render(); }
    try {
      S.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch {
      S.info = "Izin mikrofon ditolak. Izinkan mikrofon di peramban (gunakan localhost atau HTTPS)."; return render();
    }
    const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    S.chunks = []; S.pending = null; S.info = "";
    S.rec = new MediaRecorder(S.stream, mime ? { mimeType: mime } : undefined);
    S.rec.ondataavailable = (e) => { if (e.data && e.data.size) S.chunks.push(e.data); };
    S.rec.onstop = selesaiRekam;
    S.rec.start();
    S.t0 = Date.now();
    // Pengukur volume agar terlihat mikrofon bekerja
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      S.ctx = new AC();
      const an = S.ctx.createAnalyser(); an.fftSize = 512;
      S.ctx.createMediaStreamSource(S.stream).connect(an);
      const data = new Uint8Array(an.fftSize);
      S.meter = setInterval(() => {
        an.getByteTimeDomainData(data);
        let m = 0; for (const x of data) m = Math.max(m, Math.abs(x - 128));
        const bar = $("#srMeter i"); if (bar) bar.style.width = Math.min(100, m / 90 * 100) + "%";
      }, 60);
    } catch { /* pengukur opsional */ }
    S.tick = setInterval(() => {
      const t = $("#srTime"); if (t) t.textContent = ((Date.now() - S.t0) / 1000).toFixed(1) + " dtk";
      if (Date.now() - S.t0 > 12000) stopRekam();
    }, 100);
    render();
  }
  function stopRekam() { if (S.rec && S.rec.state === "recording") S.rec.stop(); }
  async function selesaiRekam() {
    const tipe = (S.rec && S.rec.mimeType) || "audio/webm";
    clearInterval(S.tick); clearInterval(S.meter);
    if (S.stream) S.stream.getTracks().forEach((t) => t.stop());
    if (S.ctx) { try { S.ctx.close(); } catch { /* abaikan */ } }
    S.stream = null; S.ctx = null; S.rec = null;
    S.sibuk = true; render();
    try {
      S.pending = await olah(new Blob(S.chunks, { type: tipe }));
      S.info = "";
      P.playBlob(S.pending);
    } catch (e) {
      S.pending = null;
      S.info = e && e.message === "hening" ? "Suara tidak terdengar. Coba lagi lebih dekat ke mikrofon." : "Rekaman gagal diolah. Coba lagi.";
    }
    S.sibuk = false; render();
  }

  /* ---------- Simpan ---------- */
  async function kirimKeProyek(id, blob) {
    try {
      const r = await fetch("/api/suara/" + encodeURIComponent(id), { method: blob ? "POST" : "DELETE", body: blob || undefined });
      S.diProyek[id] = r.ok && !!blob;
      if (r.ok && blob) P.bundled[id] = "assets/Suara/" + id + ".wav";
      if (r.ok && !blob) delete P.bundled[id];
    } catch { S.diProyek[id] = false; }
  }
  async function simpan(it) {
    if (!S.pending) return;
    await DB.set("audio:" + it.id, S.pending);
    media.audio[it.id] = S.pending;
    await kirimKeProyek(it.id, S.pending);
    S.pending = null;
    if (S.filter === "belum") { /* daftar menyusut sendiri; tetap di indeks yang sama */ } else S.i++;
    S.info = "";
    P.renderGrid();
    render();
  }
  async function hapus(it) {
    if (!confirm(`Hapus rekaman "${it.teks}"? Setelah itu kata ini diucapkan suara otomatis lagi.`)) return;
    try { await DB.del("audio:" + it.id); } catch { /* abaikan */ }
    delete media.audio[it.id];
    await kirimKeProyek(it.id, null);
    S.pending = null;
    P.renderGrid();
    render();
  }

  /* ---------- ZIP (tanpa kompresi) untuk dikirim ke pengembang ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let k = 0; k < u8.length; k++) c = CRC[(c ^ u8[k]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function unduhZip() {
    const ids = new Set(daftar().map((it) => it.id));
    const files = [];
    for (const id of Object.keys(media.audio)) {
      if (!ids.has(id)) continue;
      const blob = media.audio[id];
      const ext = /wav/.test(blob.type) ? "wav" : /mp4|aac/.test(blob.type) ? "m4a" : "webm";
      files.push({ name: `${id}.${ext}`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    if (!files.length) { alert("Belum ada rekaman untuk diunduh."); return; }
    const enc = new TextEncoder(), parts = [], central = [];
    let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), crc = crc32(f.data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint32(14, crc, true); h.setUint32(18, f.data.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
      parts.push(h.buffer, nm, f.data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint32(16, crc, true); c.setUint32(20, f.data.length, true); c.setUint32(24, f.data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      central.push(c.buffer, nm);
      off += 30 + nm.length + f.data.length;
    }
    const csize = central.reduce((s, x) => s + (x.byteLength || x.length), 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    const url = URL.createObjectURL(new Blob([...parts, ...central, e.buffer], { type: "application/zip" }));
    const a = document.createElement("a");
    a.href = url; a.download = "rekaman-suara-papan-komunikasi.zip"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  /* ---------- Tampilan ---------- */
  let host = null;
  function render(body) {
    if (body) host = body;
    if (!host || !host.isConnected) return;
    const all = daftar();
    const total = all.length, selesai = all.filter(sudah).length;
    const vis = tampil();
    if (S.i >= vis.length) S.i = Math.max(0, vis.length - 1);
    const it = vis[S.i];
    const grup = ["semua", "belum", ...new Set(all.map((x) => x.grup))];
    const rekam = !!S.rec, ada = it && sudah(it);
    const nama = (g) => g === "semua" ? "Semua" : g === "belum" ? `Belum direkam (${total - selesai})` : g;

    host.innerHTML = `
      <div class="sr-head">
        <div class="sr-prog"><b>${selesai}</b> dari ${total} sudah direkam<div class="sr-bar"><i style="width:${Math.round(selesai / total * 100)}%"></i></div></div>
        <div class="row" style="gap:.5rem;flex-wrap:wrap">
          <select id="srFilter" aria-label="Tampilkan">${grup.map((g) => `<option value="${esc(g)}" ${g === S.filter ? "selected" : ""}>${esc(nama(g))}</option>`).join("")}</select>
          <button class="btn" id="srZip" type="button">Unduh semua rekaman (.zip)</button>
        </div>
      </div>
      ${it ? `
      <div class="sr-stage">
        <div class="sr-pic">${it.kiki ? '<svg class="kiki lg" aria-hidden="true"><use href="#kiki"/></svg>' : P.picHTML(it.card)}</div>
        <div class="sr-text">
          <small class="muted">${esc(it.grup)} · ${S.i + 1} dari ${vis.length}</small>
          <h2>${esc(it.teks)}</h2>
          <p class="muted">${esc(it.hint || "")}</p>
          ${S.info ? `<p class="err-msg">${esc(S.info)}</p>` : ""}
          ${rekam ? `<div class="sr-meter" id="srMeter"><i></i></div><p class="sr-live"><span class="sr-dot"></span> Merekam… <span id="srTime">0.0 dtk</span></p>` : ""}
          ${S.sibuk ? '<p class="muted">Merapikan rekaman…</p>' : ""}
          ${!rekam && !S.sibuk && ada && !S.pending ? `<p class="sr-ok">Sudah direkam${S.diProyek[it.id] ? " dan tersimpan di folder proyek" : P.bundled[it.id] ? " (suara bawaan)" : ""}.</p>` : ""}
        </div>
        <div class="sr-actions">
          ${rekam ? '<button class="btn btn-primary big" id="srStop" type="button">Selesai</button>'
            : S.sibuk ? ""
            : S.pending ? `<button class="btn big" id="srPlay" type="button">Dengar</button><button class="btn big" id="srRedo" type="button">Ulangi</button><button class="btn btn-primary big" id="srSave" type="button">Simpan &amp; lanjut</button>`
            : `<button class="btn btn-primary big" id="srRec" type="button">${ada ? "Rekam ulang" : "Rekam"}</button>${ada ? '<button class="btn big" id="srPlay" type="button">Dengar</button><button class="btn" id="srDel" type="button">Hapus</button>' : ""}`}
        </div>
        <div class="row sr-nav">
          <button class="btn" id="srPrev" type="button" ${S.i === 0 ? "disabled" : ""}>Sebelumnya</button>
          <span class="spacer"></span>
          <button class="btn" id="srNext" type="button" ${S.i >= vis.length - 1 ? "disabled" : ""}>Lewati</button>
        </div>
      </div>` : `<div class="empty"><svg class="kiki sm" aria-hidden="true"><use href="#kiki"/></svg><p class="muted">Semua sudah direkam. Hebat! Unduh .zip atau lanjut ke kelompok lain.</p></div>`}
      <h3 class="sr-h">Daftar</h3>
      <div class="sr-list">${vis.map((x, k) => `<button type="button" class="sr-chip ${sudah(x) ? "ok" : ""} ${k === S.i ? "now" : ""}" data-k="${k}">${esc(x.teks.length > 26 ? x.teks.slice(0, 24) + "…" : x.teks)}</button>`).join("")}</div>
      <p class="muted sr-note">Tips: ruangan sepi, mulut 10-15 cm dari mikrofon, nada ceria seperti guru TK. Rekaman dirapikan otomatis. Kata yang belum direkam tetap diucapkan suara otomatis.</p>`;

    const pilih = (id, fn) => { const el = $("#" + id, host); if (el) el.onclick = fn; };
    $("#srFilter", host).onchange = (e) => { bersihkan(); S.filter = e.target.value; S.i = 0; S.pending = null; S.info = ""; render(); };
    pilih("srZip", unduhZip);
    pilih("srRec", mulaiRekam);
    pilih("srStop", stopRekam);
    pilih("srPlay", () => P.playBlob(S.pending || media.audio[it.id]));
    pilih("srRedo", () => { S.pending = null; mulaiRekam(); });
    pilih("srSave", () => simpan(it));
    pilih("srDel", () => hapus(it));
    pilih("srPrev", () => { bersihkan(); S.i = Math.max(0, S.i - 1); S.pending = null; S.info = ""; render(); });
    pilih("srNext", () => { bersihkan(); S.i = Math.min(vis.length - 1, S.i + 1); S.pending = null; S.info = ""; render(); });
    host.querySelectorAll(".sr-chip").forEach((b) => b.onclick = () => { bersihkan(); S.i = Number(b.dataset.k); S.pending = null; S.info = ""; render(); });
  }

  window.STUDIO = {
    render,
    stop() { bersihkan(); S.pending = null; S.sibuk = false; }
  };
})();
