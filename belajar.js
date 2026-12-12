/* Beranda, peran (Anak / Pendamping), game belajar, target & skor, panduan. Berjalan di atas app.js (window.PAPAN). */
(() => {
  "use strict";
  const P = window.PAPAN, B = window.BELAJAR;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = P.esc, LS = P.LS;
  const pad = (n) => String(n).padStart(2, "0");

  /* ===================== Navigasi ===================== */
  const VIEWS = ["beranda", "anak", "game", "pend", "panduan", "papan"];
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  let role = "beranda";
  function show(name) {
    VIEWS.forEach((v) => { $("#view" + cap(v)).hidden = v !== name; });
    document.body.classList.toggle("role-anak", name === "papan" && role === "anak");
    P.stopSpeech();
    window.scrollTo(0, 0);
    if (name === "beranda") renderBeranda();
    if (name === "anak") renderAnakMenu();
    if (name === "pend") renderPend();
    if (name === "papan") { P.setEdit(false); P.renderTabs(); P.renderGrid(); P.renderStrip(); }
  }

  /* ===================== Data anak ===================== */
  const daftarAnak = () => LS.get("anak", []);
  const aktifId = () => { const l = daftarAnak(); const id = LS.get("anakAktif", null); return l.some((a) => a.id === id) ? id : (l[0] && l[0].id) || null; };
  const anakAktif = () => daftarAnak().find((a) => a.id === aktifId()) || null;
  const kosong = () => ({ target: [], obs: [], game: [], catatan: {}, bukaLevel: 1, dikuasai: [] });
  const getA = (id = aktifId()) => Object.assign(kosong(), id ? LS.get("a:" + id, {}) : {});
  const saveA = (a, id = aktifId()) => { if (id) LS.set("a:" + id, a); };

  function tambahAnak(nama) {
    const l = daftarAnak();
    const id = "k" + Date.now().toString(36);
    l.push({ id, nama: nama.trim(), dibuat: Date.now() });
    LS.set("anak", l); LS.set("anakAktif", id);
    return id;
  }

  /* ===================== Tanggal ===================== */
  const ymd = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const awalMinggu = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const awalBulan = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };
  const tglPendek = (t) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  /* ===================== Skor target kata ===================== */
  // Skor tiap penilaian: 2 = sendiri, 1 = dengan bantuan, 0 = belum bisa. Dikuasai bila 3 penilaian terakhir semuanya 2 (100%).
  const obsKata = (a, id) => a.obs.filter((o) => o.id === id).sort((x, y) => x.t - y.t);
  function statKata(a, id) {
    const last = obsKata(a, id).slice(-3);
    const n = last.length;
    const persen = n ? Math.round(last.reduce((s, o) => s + o.s, 0) / (2 * n) * 100) : null;
    return { n, persen, kuasai: n >= 3 && persen === 100, total: obsKata(a, id).length };
  }
  const rataObs = (list) => list.length ? Math.round(list.reduce((s, o) => s + o.s, 0) / (2 * list.length) * 100) : null;

  /* ===================== Level ===================== */
  const sesiLevel = (a, no) => a.game.filter((g) => g.lv === no).sort((x, y) => x.t - y.t);
  const akurasi = (g) => g.total ? g.benar / g.total : 0;
  function lulusLevel(a, no) {
    const s = sesiLevel(a, no).slice(-3);
    return s.length >= 3 && s.reduce((x, g) => x + akurasi(g), 0) / 3 >= 0.8;
  }
  const levelTerbuka = (a, no) => no === 1 || a.bukaLevel >= no || lulusLevel(a, no - 1);

  /* ===================== Beranda & menu anak ===================== */
  function renderBeranda() {
    const sel = $("#selAnak"), l = daftarAnak();
    sel.innerHTML = l.length ? l.map((a) => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join("")
      : '<option value="">(belum ada anak)</option>';
    sel.value = aktifId() || "";
  }
  function renderAnakMenu() {
    const a = anakAktif();
    $("#anakHalo").textContent = a ? `Halo, ${a.nama}!` : "Halo!";
  }
  function butuhAnak(lanjut) {
    if (aktifId()) return lanjut();
    afterAnak = lanjut;
    $("#anakNama").value = "";
    $("#dlgAnak").showModal();
  }
  let afterAnak = null;

  /* ===================== Game ===================== */
  const acak = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const photoOK = {};
  function cekFoto(cards) {
    return Promise.all(cards.map((c) => new Promise((res) => {
      if (P.media.foto[c.id]) { photoOK[c.id] = true; return res(); }
      if (c.id in photoOK) return res();
      const im = new Image();
      im.onload = () => { photoOK[c.id] = true; res(); };
      im.onerror = () => { photoOK[c.id] = false; res(); };
      im.src = `foto/${c.id}.jpg`;
    })));
  }
  const kartuLevel = (no) => P.allCards().filter((c) => !c.hidden && B.meta[c.id] && B.meta[c.id].lv === no);
  const TAHAP = [
    { no: 1, nama: "Mengenal benda", info: "Dengar namanya, pilih gambarnya. Juga: lihat gambar, pilih katanya." },
    { no: 2, nama: "Untuk apa?", info: "Dengar fungsi atau cirinya, pilih gambar yang cocok." },
    { no: 3, nama: "Kelompok", info: "Pilih gambar yang termasuk satu kelompok." }
  ];
  const G = { level: 1, tahap: 1, kel: "semua", soal: [], i: 0, benar: 0, kunci: false };

  function renderGameMenu() {
    const a = getA();
    $("#gameTitle").textContent = "Belajar & Main";
    $("#gameBody").innerHTML = `
      <div class="mascot"><span class="mc">🐤</span><div class="bubble">Halo ${esc((anakAktif() || {}).nama || "")}! Aku Kiki. Ayo main tebak gambar!</div></div>
      <div class="levels">${B.level.map((L) => {
        const buka = levelTerbuka(a, L.no);
        const s = sesiLevel(a, L.no).slice(-3);
        const prog = s.length ? `Sesi terakhir: ${s.map((g) => Math.round(akurasi(g) * 100) + "%").join(", ")}` : "Belum ada sesi";
        return `<div class="lvl ${buka ? "" : "terkunci"}">
          <h3>${buka ? "⭐" : "🔒"} Level ${L.no}: ${esc(L.nama)}</h3>
          <p class="muted">${esc(L.info)}</p>
          ${buka ? `<p class="muted">${esc(prog)}${lulusLevel(a, L.no) ? " ✅" : ""}</p>
            <div class="chips" data-lv="${L.no}">${["semua", ...L.kelompok].map((k) =>
              `<button class="chipk ${G.level === L.no && G.kel === k ? "on" : ""}" data-lv="${L.no}" data-k="${k}">${k === "semua" ? "Semua" : esc(B.kelompok[k].ikon + " " + B.kelompok[k].nama)}</button>`).join("")}</div>
            <div class="tahap">${TAHAP.map((t) => `<button class="btn big" data-start="${L.no}:${t.no}"><strong>Tahap ${t.no}: ${esc(t.nama)}</strong><br><small>${esc(t.info)}</small></button>`).join("")}</div>`
          : `<p>Selesaikan Level ${L.no - 1} dulu (rata-rata 80% pada 3 sesi terakhir), atau minta pendamping membukanya.</p>`}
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

  function buatSoal(lv, tahap, kel) {
    const semua = kartuLevel(lv);
    const target = kel === "semua" ? semua : semua.filter((c) => B.meta[c.id].k === kel);
    if (target.length < 3) return [];
    const dist = (t, boleh) => {
      let pool = semua.filter((c) => c.id !== t.id && boleh(c));
      const uniq = []; const seen = new Set([t.emoji]);
      for (const c of acak(pool)) { if (!seen.has(c.emoji)) { seen.add(c.emoji); uniq.push(c); } if (uniq.length === 2) break; }
      return uniq;
    };
    const urut = [];
    while (urut.length < 10) urut.push(...acak(target));
    return urut.slice(0, 10).map((t) => {
      const m = B.meta[t.id];
      let q;
      if (tahap === 1) {
        const mode = Math.random() < 0.5 ? "A" : "B";
        q = { t, mode, prompt: mode === "A" ? `Mana yang namanya ${t.ucap || t.teks}?` : "Ini apa?", pilih: [t, ...dist(t, () => true)] };
      } else if (tahap === 2) {
        q = { t, mode: "A", prompt: `Mana yang ${m.fungsi}?`, pilih: [t, ...dist(t, () => true)] };
      } else {
        q = { t, mode: "A", prompt: `Mana yang termasuk ${B.kelompok[m.k].kelas}?`, pilih: [t, ...dist(t, (c) => B.meta[c.id].k !== m.k)] };
      }
      q.pilih = acak(q.pilih); q.salah = 0;
      return q;
    }).filter((q) => q.pilih.length === 3);
  }

  async function mulaiGame(lv, tahap) {
    G.level = lv; G.tahap = tahap; G.i = 0; G.benar = 0; G.kunci = false;
    await cekFoto(kartuLevel(lv));
    G.soal = buatSoal(lv, tahap, G.kel);
    if (G.soal.length < 5) { alert("Kartu di pilihan ini belum cukup. Pilih 'Semua' atau tambahkan kartu."); return; }
    renderSoal();
  }

  const bicara = (t) => P.playCards([{ id: "_g", teks: t, ucap: "" }]);
  const bubble = (t) => { const b = $("#gameBody .bubble"); if (b) b.textContent = t; };

  function renderSoal() {
    const q = G.soal[G.i];
    if (!q) return selesaiGame();
    G.kunci = false;
    $("#gameTitle").textContent = `Level ${G.level} · Tahap ${G.tahap}`;
    const dots = G.soal.map((_, k) => `<i class="${k < G.i ? "d" : k === G.i ? "n" : ""}"></i>`).join("");
    const modeB = G.tahap === 1 && q.mode === "B";
    $("#gameBody").innerHTML = `
      <div class="dots" aria-label="Soal ${G.i + 1} dari ${G.soal.length}">${dots}</div>
      <div class="mascot"><span class="mc">🐤</span><div class="bubble">${esc(q.prompt)}</div>
        <button class="btn" id="ulang" aria-label="Ulangi suara">🔊</button></div>
      ${modeB ? `<div class="besar ${""}">${P.picHTML(q.t)}</div>` : ""}
      <div class="pilihan ${modeB ? "kata" : ""}">${q.pilih.map((c, k) => modeB
        ? `<button class="choice kata" data-k="${k}"><span class="lbl">${esc(c.teks)}</span></button>`
        : `<button class="choice" data-k="${k}" aria-label="${esc(c.teks)}"><span class="pic">${P.picHTML(c)}</span>${photoOK[c.id] ? "" : `<span class="lbl">${esc(c.teks)}</span>`}</button>`).join("")}</div>
      <div class="row end"><button class="btn" id="stopGame">Selesai</button></div>`;
    $("#ulang").onclick = () => bicara(q.prompt);
    $("#stopGame").onclick = () => { if (confirm("Berhenti dan kembali ke menu?")) { P.stopSpeech(); renderGameMenu(); } };
    document.querySelectorAll("#gameBody .choice").forEach((b) => b.onclick = () => jawab(q, q.pilih[Number(b.dataset.k)], b));
    setTimeout(() => bicara(q.prompt), 250);
  }

  function jawab(q, c, btn) {
    if (G.kunci) return;
    if (c.id === q.t.id) {
      G.kunci = true;
      btn.classList.add("ok");
      if (q.salah === 0) G.benar++;
      bubble("Pintar!"); bicara("Pintar!");
      setTimeout(() => { G.i++; renderSoal(); }, 1500);
    } else {
      q.salah++;
      btn.classList.add("salah"); btn.disabled = true;
      bubble("Coba lagi ya"); bicara("Coba lagi ya");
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
    const bintang = pct >= 80 ? "🌟🌟🌟" : pct >= 50 ? "🌟🌟" : "🌟";
    $("#gameTitle").textContent = "Selesai!";
    $("#gameBody").innerHTML = `
      <div class="mascot"><span class="mc">🐤</span><div class="bubble">${pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi."}</div></div>
      <div class="hasil"><div class="bintang">${bintang}</div>
        <p><strong>${hasil.benar} dari ${hasil.total}</strong> benar pada percobaan pertama.</p>
        ${baruBuka ? `<p class="buka">🎉 Level ${G.level + 1} terbuka!</p>` : ""}</div>
      <div class="row"><button class="btn btn-primary big" id="lagi">Main lagi</button><button class="btn big" id="menu">Menu</button></div>`;
    bicara(pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi.");
    $("#lagi").onclick = () => mulaiGame(G.level, G.tahap);
    $("#menu").onclick = renderGameMenu;
  }

  /* ===================== Pendamping ===================== */
  const TAB_PEND = [["skor", "📊 Skor"], ["target", "🎯 Target & Nilai"], ["level", "🎮 Level"], ["kartu", "🗂️ Kartu"], ["data", "👶 Anak & Data"]];
  let tabPend = "skor", periode = "minggu";

  function renderPend() {
    const nav = $("#pendTabs");
    nav.innerHTML = "";
    TAB_PEND.forEach(([id, nama]) => {
      const b = document.createElement("button");
      b.className = "tab"; b.style.setProperty("--kc", "#1864ab");
      b.setAttribute("aria-selected", String(id === tabPend));
      b.textContent = nama;
      b.onclick = () => { tabPend = id; renderPend(); };
      nav.appendChild(b);
    });
    const a = anakAktif();
    $("#pendTitle").textContent = a ? `Pendamping · ${a.nama}` : "Pendamping";
    const body = $("#pendBody");
    if (!a && tabPend !== "data") {
      body.innerHTML = '<p>Belum ada anak. Buka tab <strong>Anak &amp; Data</strong> untuk menambah anak terlebih dahulu.</p>';
      return;
    }
    ({ skor: tabSkor, target: tabTarget, level: tabLevel, kartu: tabKartu, data: tabData })[tabPend](body);
  }

  const kartuById = () => new Map(P.allCards().map((c) => [c.id, c]));
  const mini = (c) => c ? `<span class="mini">${P.picHTML(c)}</span>` : "";
  const bar = (p) => `<div class="bar"><i style="width:${p || 0}%"></i></div>`;

  function tabSkor(body) {
    const a = getA(), now = Date.now();
    const dari = periode === "minggu" ? awalMinggu(now) : awalBulan(now);
    const obs = a.obs.filter((o) => o.t >= dari), gm = a.game.filter((g) => g.t >= dari);
    const gAcc = gm.length ? Math.round(gm.reduce((s, g) => s + akurasi(g), 0) / gm.length * 100) : null;
    const map = kartuById();
    const idKata = [...new Set(obs.map((o) => o.id))];
    const baris = idKata.map((id) => {
      const lst = obs.filter((o) => o.id === id), st = statKata(a, id);
      return `<div class="bar-row"><span>${mini(map.get(id))} ${esc((map.get(id) || { teks: id }).teks)} ${st.kuasai ? "✅" : ""}</span><span>${rataObs(lst)}% <small>(${lst.length}×)</small></span>${bar(rataObs(lst))}</div>`;
    }).join("") || '<p class="muted">Belum ada penilaian pada periode ini.</p>';

    // tren 8 minggu
    const tren = [];
    for (let k = 7; k >= 0; k--) {
      const d = new Date(awalMinggu(now)); d.setDate(d.getDate() - 7 * k);
      const s = d.getTime(), e = s + 7 * 864e5;
      const o = a.obs.filter((x) => x.t >= s && x.t < e), g = a.game.filter((x) => x.t >= s && x.t < e);
      tren.push({ s, o: rataObs(o), g: g.length ? Math.round(g.reduce((x, y) => x + akurasi(y), 0) / g.length * 100) : null, no: o.length, ng: g.length });
    }
    body.innerHTML = `
      <div class="seg"><button class="btn ${periode === "minggu" ? "btn-primary" : ""}" data-p="minggu">Minggu ini</button>
        <button class="btn ${periode === "bulan" ? "btn-primary" : ""}" data-p="bulan">Bulan ini</button></div>
      <div class="kpi">
        <div><b>${rataObs(obs) === null ? "–" : rataObs(obs) + "%"}</b><span>Nilai penilaian (${obs.length}×)</span></div>
        <div><b>${gAcc === null ? "–" : gAcc + "%"}</b><span>Akurasi game (${gm.length} sesi)</span></div>
        <div><b>${(a.dikuasai || []).length + a.target.filter((id) => statKata(a, id).kuasai).length}</b><span>Kata dikuasai</span></div>
      </div>
      <h3>Per kata</h3>${baris}
      <h3>Perkembangan per minggu</h3>
      <table class="tbl"><thead><tr><th>Minggu</th><th>Nilai</th><th>Game</th></tr></thead><tbody>${tren.map((t) =>
        `<tr><td>${tglPendek(t.s)}</td><td>${t.o === null ? "–" : t.o + "% (" + t.no + "×)"}</td><td>${t.g === null ? "–" : t.g + "% (" + t.ng + " sesi)"}</td></tr>`).join("")}</tbody></table>
      <p class="muted">Nilai penilaian = jumlah skor ÷ (2 × jumlah penilaian). Akurasi game = jawaban benar pada percobaan pertama.</p>`;
    body.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { periode = b.dataset.p; renderPend(); });
  }

  function tabTarget(body) {
    const a = getA(), map = kartuById(), hari = ymd(Date.now());
    const sudah = new Set(a.target);
    const opsi = P.D.kategori.map((k) => {
      const cs = P.allCards().filter((c) => c.kat === k.id && !c.hidden && !sudah.has(c.id));
      return cs.length ? `<optgroup label="${esc(k.nama)}">${cs.map((c) => `<option value="${esc(c.id)}">${esc(c.emoji + " " + c.teks)}</option>`).join("")}</optgroup>` : "";
    }).join("");
    body.innerHTML = `
      <p>Pilih <strong>5–10 kata target</strong>, lalu nilai setiap sesi: <strong>2</strong> = bisa sendiri, <strong>1</strong> = dengan bantuan, <strong>0</strong> = belum bisa.
      Kata dianggap <strong>dikuasai</strong> bila 3 penilaian terakhir semuanya 2 (100%).</p>
      <div class="row"><select id="optTarget" ${a.target.length >= 10 ? "disabled" : ""}><option value="">Pilih kata…</option>${opsi}</select>
        <button class="btn btn-primary" id="addTarget" ${a.target.length >= 10 ? "disabled" : ""}>+ Tambah</button></div>
      <p class="muted">${a.target.length}/10 kata target${a.target.length < 5 ? " (disarankan minimal 5)" : ""}.</p>
      <div id="listTarget">${a.target.map((id) => {
        const c = map.get(id), st = statKata(a, id);
        const hariIni = a.obs.find((o) => o.id === id && o.d === hari);
        return `<div class="trow ${st.kuasai ? "kuasai" : ""}" data-id="${esc(id)}">
          <div class="tinfo">${mini(c)}<div><strong>${esc(c ? c.teks : id)}</strong>
            <div class="muted">${st.n ? `${st.persen}% (3 terakhir) · ${st.total}× dinilai` : "Belum dinilai"} ${st.kuasai ? "· ✅ Dikuasai" : ""}</div>${bar(st.persen)}</div></div>
          <div class="skor">${[0, 1, 2].map((s) => `<button class="btn ${hariIni && hariIni.s === s ? "btn-primary" : ""}" data-s="${s}" aria-label="Skor ${s}">${s}</button>`).join("")}
            <button class="btn" data-del="1" aria-label="${st.kuasai ? "Selesai, ganti kata" : "Hapus dari target"}">${st.kuasai ? "Ganti" : "✖"}</button></div>
        </div>`;
      }).join("") || '<p class="muted">Belum ada target.</p>'}</div>
      <div class="field"><label for="catHari">Catatan hari ini (${esc(hari)})</label>
        <textarea id="catHari" rows="2" placeholder="Misalnya: anak lebih fokus setelah makan pagi">${esc(a.catatan[hari] || "")}</textarea></div>`;
    $("#addTarget").onclick = () => {
      const v = $("#optTarget").value; if (!v) return;
      const x = getA(); if (x.target.length >= 10 || x.target.includes(v)) return;
      x.target.push(v); saveA(x); renderPend();
    };
    body.querySelectorAll(".trow").forEach((row) => {
      const id = row.dataset.id;
      row.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
        const x = getA(); const s = Number(b.dataset.s);
        x.obs = x.obs.filter((o) => !(o.id === id && o.d === hari));
        x.obs.push({ t: Date.now(), d: hari, id, s }); saveA(x); renderPend();
      });
      row.querySelector("[data-del]").onclick = () => {
        const x = getA(); const kuasai = statKata(x, id).kuasai;
        if (!kuasai && !confirm("Hapus kata ini dari target? Riwayat penilaian tetap tersimpan.")) return;
        if (kuasai && !x.dikuasai.includes(id)) x.dikuasai.push(id);
        x.target = x.target.filter((t) => t !== id); saveA(x); renderPend();
      };
    });
    $("#catHari").onchange = (e) => { const x = getA(); x.catatan[hari] = e.target.value.slice(0, 500); saveA(x); };
  }

  function tabLevel(body) {
    const a = getA();
    const rows = a.game.slice().sort((x, y) => y.t - x.t).slice(0, 10).map((g) =>
      `<tr><td>${new Date(g.t).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</td><td>L${g.lv}·T${g.tahap}</td><td>${g.kel === "semua" ? "Semua" : esc((B.kelompok[g.kel] || { nama: g.kel }).nama)}</td><td>${g.benar}/${g.total}</td></tr>`).join("");
    body.innerHTML = `
      <p>Level baru terbuka otomatis bila rata-rata akurasi <strong>≥ 80% pada 3 sesi terakhir</strong> di level sebelumnya. Pendamping boleh membuka level lebih cepat.</p>
      ${B.level.map((L) => {
        const buka = levelTerbuka(a, L.no), s = sesiLevel(a, L.no).slice(-3);
        return `<div class="lvl ${buka ? "" : "terkunci"}"><h3>${buka ? "⭐" : "🔒"} Level ${L.no}: ${esc(L.nama)} ${lulusLevel(a, L.no) ? "✅" : ""}</h3>
          <p class="muted">${esc(L.info)}. Sesi terakhir: ${s.length ? s.map((g) => Math.round(akurasi(g) * 100) + "%").join(", ") : "belum ada"}</p>
          ${!buka ? `<button class="btn" data-buka="${L.no}">Buka Level ${L.no} sekarang</button>` : ""}</div>`;
      }).join("")}
      <h3>Sesi game terakhir</h3>
      ${rows ? `<table class="tbl"><thead><tr><th>Tanggal</th><th>Level·Tahap</th><th>Kelompok</th><th>Benar</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">Belum ada sesi.</p>'}`;
    body.querySelectorAll("[data-buka]").forEach((b) => b.onclick = () => { const x = getA(); x.bukaLevel = Math.max(x.bukaLevel, Number(b.dataset.buka)); saveA(x); renderPend(); });
  }

  function tabKartu(body) {
    body.innerHTML = `
      <div class="menu small">
        <button class="menu-btn" id="pEdit"><span class="mi">✏️</span><span class="mt">Atur kartu</span><span class="ms">Ubah kata, tambah foto, rekam suara</span></button>
        <button class="menu-btn" id="pCetak"><span class="mi">🖨️</span><span class="mt">Cetak kartu</span><span class="ms">Untuk anak di bawah 2 tahun atau tanpa gawai</span></button>
        <button class="menu-btn" id="pStat"><span class="mi">📈</span><span class="mt">Catatan papan</span><span class="ms">Kartu yang sering ditekan</span></button>
        <button class="menu-btn" id="pSet"><span class="mi">⚙️</span><span class="mt">Pengaturan</span><span class="ms">Suara, kecepatan, ukuran kartu</span></button>
      </div>
      <p class="muted">Foto asli benda: simpan sebagai <code>foto/&lt;id-kartu&gt;.jpg</code> di repo (daftar di FOTO_DAFTAR.md), atau tambahkan lewat Atur kartu. Satu foto = satu benda, latar polos.</p>`;
    $("#pEdit").onclick = () => { role = "pend"; show("papan"); P.setEdit(true); };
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
    body.innerHTML = `
      <h3>Anak</h3>
      ${l.map((k) => `<div class="trow"><div class="tinfo"><strong>${esc(k.nama)}</strong> ${k.id === aktif ? "<span class='muted'>(aktif)</span>" : ""}</div>
        <div class="skor"><button class="btn" data-akt="${esc(k.id)}">Pilih</button><button class="btn" data-ubah="${esc(k.id)}">Ubah nama</button><button class="btn btn-danger" data-hapus="${esc(k.id)}">Hapus</button></div></div>`).join("") || '<p class="muted">Belum ada anak.</p>'}
      <div class="row"><button class="btn btn-primary" id="tbAnak">+ Tambah anak</button></div>
      <h3>Laporan &amp; cadangan</h3>
      <p class="muted">Data tersimpan di perangkat ini. Untuk memindahkan ke perangkat lain atau dibagikan ke terapis, gunakan ekspor.</p>
      <div class="row"><button class="btn" id="expCsv">⬇️ Laporan CSV</button><button class="btn" id="expJson">⬇️ Cadangan JSON</button>
        <label class="btn">⬆️ Impor JSON<input id="impJson" type="file" accept="application/json" hidden></label></div>`;
    $("#tbAnak").onclick = () => { afterAnak = renderPend; $("#anakNama").value = ""; $("#dlgAnak").showModal(); };
    body.querySelectorAll("[data-akt]").forEach((b) => b.onclick = () => { LS.set("anakAktif", b.dataset.akt); renderPend(); });
    body.querySelectorAll("[data-ubah]").forEach((b) => b.onclick = () => {
      const k = daftarAnak(); const o = k.find((x) => x.id === b.dataset.ubah);
      const n = prompt("Nama baru:", o.nama); if (n && n.trim()) { o.nama = n.trim().slice(0, 30); LS.set("anak", k); renderPend(); }
    });
    body.querySelectorAll("[data-hapus]").forEach((b) => b.onclick = () => {
      if (!confirm("Hapus anak ini beserta semua nilai dan skornya?")) return;
      const id = b.dataset.hapus; LS.set("anak", daftarAnak().filter((x) => x.id !== id));
      try { localStorage.removeItem("papan:a:" + id); } catch { /* abaikan */ }
      renderPend();
    });
    $("#expCsv").onclick = () => {
      const a = getA(), nm = (anakAktif() || {}).nama || "anak", map = kartuById();
      const rows = [["jenis", "tanggal", "anak", "kata/level", "skor/benar", "maks/total"]];
      a.obs.forEach((o) => rows.push(["penilaian", o.d, nm, (map.get(o.id) || { teks: o.id }).teks, o.s, 2]));
      a.game.forEach((g) => rows.push(["game", ymd(g.t), nm, `L${g.lv} T${g.tahap} ${g.kel}`, g.benar, g.total]));
      unduh(`laporan-${nm}.csv`, rows.map((r) => r.map(csvCell).join(",")).join("\n"), "text/csv");
    };
    $("#expJson").onclick = () => {
      const k = anakAktif(); if (!k) return;
      unduh(`cadangan-${k.nama}.json`, JSON.stringify({ versi: 1, anak: k, data: getA() }), "application/json");
    };
    $("#impJson").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j || j.versi !== 1 || !j.anak || !j.anak.id || !j.data) throw new Error();
        if (!confirm(`Impor data "${j.anak.nama}"? Data anak yang sama di perangkat ini akan diganti.`)) return;
        const k = daftarAnak().filter((x) => x.id !== j.anak.id); k.push({ id: String(j.anak.id), nama: String(j.anak.nama).slice(0, 30), dibuat: Date.now() });
        LS.set("anak", k); saveA(Object.assign(kosong(), j.data), String(j.anak.id)); LS.set("anakAktif", String(j.anak.id)); renderPend();
      } catch { alert("Berkas tidak valid."); }
    };
  }

  /* ===================== Panduan ===================== */
  function renderPanduan() {
    $("#panduanBody").innerHTML = `
      <h2>Apa ini?</h2>
      <p>Papan Komunikasi adalah alat bantu komunikasi bergambar berbahasa Indonesia untuk anak dengan keterlambatan bicara atau kebutuhan khusus (misalnya autisme). Aplikasi ini <strong>bukan</strong> penerjemah suara otomatis dan tidak menggantikan terapi.</p>
      <h2>Memulai</h2>
      <ol><li>Di Beranda, tambah anak (nama panggilan saja).</li><li>Pilih <strong>Anak</strong> atau <strong>Pendamping</strong>. Keduanya memakai data anak yang sama pada perangkat ini, sehingga nilai dari game anak langsung terlihat oleh pendamping.</li></ol>
      <h2>Untuk anak</h2>
      <ul><li><strong>Papan Bicara</strong>: ketuk gambar, kartu masuk ke baris kalimat dan terdengar suaranya. Tombol <em>Bicara</em> membacakan seluruh kalimat. ⌫ menghapus kartu terakhir, ✖ mengosongkan.</li>
      <li><strong>Belajar &amp; Main</strong> bersama Kiki. Ada 3 tahap: (1) mengenal benda, (2) untuk apa benda itu, (3) kelompok benda. Salah menjawab tidak apa-apa: Kiki mengajak mencoba lagi dan menunjukkan jawabannya.</li>
      <li>Level 1: benda untuk tidur, mandi, makan, dan sekolah. Level 2: hewan, buah, tempat, perasaan. Level 2 terbuka bila hasil Level 1 stabil.</li></ul>
      <h2>Untuk pendamping (orang tua, guru, terapis)</h2>
      <ul><li><strong>Target &amp; Nilai</strong>: pilih 5–10 kata target, nilai tiap sesi 2 / 1 / 0. Kata dikuasai bila 3 penilaian terakhir semuanya 2.</li>
      <li><strong>Skor</strong>: ringkasan minggu ini, bulan ini, dan tren 8 minggu (penilaian dan game).</li>
      <li><strong>Level</strong>: lihat kemajuan, buka level lebih cepat bila perlu.</li>
      <li><strong>Kartu</strong>: ubah kata, tambah foto sendiri, rekam suara orang terdekat, cetak kartu untuk digunting.</li>
      <li><strong>Anak &amp; Data</strong>: kelola anak, ekspor laporan CSV, cadangan atau pindahkan data dengan JSON.</li></ul>
      <h2>Tips</h2>
      <ul><li>Foto yang baik: satu benda, latar polos, jelas. Foto asli lebih mudah dipahami anak daripada gambar abstrak.</li>
      <li>Anak di bawah 2 tahun sebaiknya memakai kartu cetak; aplikasi ini pelengkap.</li>
      <li>Aplikasi bekerja tanpa internet setelah dipasang. Data hanya tersimpan di perangkat ini.</li>
      <li>Jika suara belum keluar: buka Kartu &gt; Pengaturan, lihat keterangan mesin suara, atau rekam suara sendiri pada kartu.</li></ul>
      <h2>Catatan</h2>
      <p>Susunan tahap dan level mengikuti pendekatan pengajaran bahasa reseptif (mengenal nama, fungsi, lalu kelompok) dan masih berupa prototipe akademik; belum divalidasi klinis. Rujukan ada di berkas SUMBER.md di repositori.</p>`;
  }

  /* ===================== Pasang event ===================== */
  function wire() {
    document.querySelectorAll("[data-nav]").forEach((b) => b.onclick = () => show(b.dataset.nav));
    $("#btnHome").onclick = () => show(role === "anak" ? "anak" : role === "pend" ? "pend" : "beranda");
    $("#goAnak").onclick = () => butuhAnak(() => { role = "anak"; show("anak"); });
    $("#goPend").onclick = () => { role = "pend"; show("pend"); };
    $("#goPanduan").onclick = () => { renderPanduan(); show("panduan"); };
    $("#goPapan").onclick = () => { role = "anak"; show("papan"); };
    $("#goGame").onclick = () => { show("game"); renderGameMenu(); };
    $("#gameBack").onclick = () => { P.stopSpeech(); show("anak"); };
    $("#selAnak").onchange = (e) => { if (e.target.value) LS.set("anakAktif", e.target.value); };
    $("#btnAnakBaru").onclick = () => { afterAnak = renderBeranda; $("#anakNama").value = ""; $("#dlgAnak").showModal(); };
    $("#anakForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const n = $("#anakNama").value.trim(); if (!n) return;
      tambahAnak(n); $("#dlgAnak").close();
      const f = afterAnak; afterAnak = null; if (f) f(); else renderBeranda();
    });
    // salinan tombol pasang aplikasi di Beranda
    const i1 = $("#btnInstall"), i2 = $("#btnInstall2");
    new MutationObserver(() => { i2.hidden = i1.hidden; }).observe(i1, { attributes: true, attributeFilter: ["hidden"] });
    i2.onclick = () => i1.click();
  }

  function mulai() {
    wire();
    const splash = $("#splash");
    const masuk = () => { splash.hidden = true; show("beranda"); };
    if (!LS.get("sudahMulai", false)) {
      $("#splashIntro").hidden = false;
      $("#splashGo").onclick = () => { LS.set("sudahMulai", true); masuk(); };
    } else {
      setTimeout(masuk, 1400);
    }
  }
  mulai();
})();
