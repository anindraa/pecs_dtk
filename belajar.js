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

  /* ===================== Modal Kustom Pengganti alert/confirm/prompt ===================== */
  function showAppModal({ title = "Informasi", msg = "", mode = "alert", defaultValue = "", placeholder = "" }) {
    const dlg = $("#dlgAppModal");
    if (!dlg) {
      if (mode === "confirm") return Promise.resolve(window.confirm(msg));
      if (mode === "prompt") return Promise.resolve(window.prompt(msg, defaultValue));
      window.alert(msg);
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      $("#appModalTitle").textContent = title;
      $("#appModalMsg").textContent = msg;
      const inpWrap = $("#appModalInputWrap");
      const inp = $("#appModalInput");
      const btnCancel = $("#appModalCancel");
      const btnOk = $("#appModalOk");
      const btnClose = $("#appModalClose");

      const isPrompt = mode === "prompt";
      const isConfirm = mode === "confirm" || isPrompt;
      inpWrap.hidden = !isPrompt;
      btnCancel.hidden = !isConfirm;
      if (isPrompt) {
        inp.value = defaultValue || "";
        inp.placeholder = placeholder || "";
      }

      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        btnOk.onclick = null;
        btnCancel.onclick = null;
        btnClose.onclick = null;
        inp.onkeydown = null;
        dlg.oncancel = null;
        if (dlg.open) dlg.close();
        resolve(val);
      };

      btnOk.onclick = () => finish(isPrompt ? inp.value : true);
      btnCancel.onclick = () => finish(isPrompt ? null : false);
      btnClose.onclick = () => finish(isPrompt ? null : false);
      dlg.oncancel = (e) => { e.preventDefault(); finish(isPrompt ? null : false); };
      if (isPrompt) {
        inp.onkeydown = (e) => {
          if (e.key === "Enter") { e.preventDefault(); finish(inp.value); }
        };
      }
      dlg.showModal();
      if (isPrompt) setTimeout(() => { inp.focus(); inp.select(); }, 30);
      else setTimeout(() => btnOk.focus(), 30);
    });
  }
  const uiAlert = (msg, title = "Informasi") => showAppModal({ title, msg, mode: "alert" });
  const uiConfirm = (msg, title = "Konfirmasi") => showAppModal({ title, msg, mode: "confirm" });
  const uiPrompt = (msg, defaultValue = "", title = "Masukkan Data") => showAppModal({ title, msg, mode: "prompt", defaultValue });
  let toastTimer = null;
  function showToast(msg, ms = 2400) {
    const el = $("#appToast");
    if (!el) { uiAlert(msg); return; }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  window.UI_MODAL = { alert: uiAlert, confirm: uiConfirm, prompt: uiPrompt, toast: showToast };

  /* ===================== Tampilan, navigasi & auto-lock 5 menit ===================== */
  const VIEWS = ["beranda", "anak", "game", "ucap", "pend", "panduan", "papan", "print"];
  let role = "beranda", afterAnak = null, pinUnlocked = false, currentView = "beranda", prevView = "beranda", printReturnView = "pend", panduanReturnView = "beranda", papanFromShortcut = false;
  let syncPollTimer = null, idleTimer = null;
  const IDLE_MS = 5 * 60 * 1000;
  const isChildLocked = () => !!LS.get("childLock", false);
  function setChildLocked(on) {
    LS.set("childLock", !!on);
    document.body.classList.toggle("child-locked", !!on);
    const btnLock = $("#btnChildLock");
    const btnUnlock = $("#btnChildUnlock");
    if (btnLock) btnLock.hidden = !!on;
    if (btnUnlock) btnUnlock.hidden = !on;
  }

  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    if (!pinUnlocked) return;
    idleTimer = setTimeout(() => {
      pinUnlocked = false;
      if (currentView === "pend" || ((currentView === "papan" || currentView === "print") && (role === "wali" || role === "terapis"))) {
        role = "beranda";
        show("beranda");
        uiAlert("Menu Pendamping dikunci otomatis karena tidak aktif selama 5 menit.");
      }
    }, IDLE_MS);
  }
  ["click", "keydown", "touchstart"].forEach((ev) => {
    window.addEventListener(ev, () => { if (pinUnlocked) resetIdleTimer(); }, { passive: true });
  });

  function show(name) {
    if (isChildLocked() && name !== "papan") {
      name = "papan";
      role = "anak";
    }
    P.stopSpeech();
    if (window.STUDIO) window.STUDIO.stop();
    stopUcapAll();
    if (name !== currentView) {
      prevView = currentView;
      if (name === "panduan") panduanReturnView = currentView;
    }
    currentView = name;
    if (name === "beranda" || name === "anak" || name === "game" || name === "ucap") {
      if (role !== "wali" && role !== "terapis") { pinUnlocked = false; if (idleTimer) clearTimeout(idleTimer); }
    }
    VIEWS.forEach((v) => {
      const el = $("#view" + v[0].toUpperCase() + v.slice(1));
      if (el) el.hidden = v !== name;
    });
    document.body.classList.toggle("role-anak", name === "papan" && role === "anak");
    document.body.classList.toggle("child-locked", isChildLocked() && name === "papan");
    const btnLock = $("#btnChildLock");
    const btnUnlock = $("#btnChildUnlock");
    if (btnLock) btnLock.hidden = isChildLocked() || role !== "anak";
    if (btnUnlock) btnUnlock.hidden = !isChildLocked();
    document.body.classList.toggle("fig-navy", name === "beranda" || name === "papan");
    if (name === "beranda") { pinUnlocked = false; renderBeranda(); }
    if (name === "anak") renderAnakMenu();
    if (name === "pend") { resetIdleTimer(); renderPend(); autoPullAktif(); startPoll(); } else { stopPoll(); }
    if (name === "papan") {
      P.setEdit(role === "wali" && P.state.edit);
      P.renderTabs(); P.renderGrid(); P.renderStrip();
    }
    hideTutorialOverlayOnly();
    window.scrollTo(0, 0);
    if (["anak", "game", "pend", "panduan"].includes(name)) {
      if (name === "beranda" || name === "anak" || name === "panduan") kikiBicara(`#view${name[0].toUpperCase() + name.slice(1)} .bubble`);
    }
    scheduleAutoTutorial(name);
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
  const kunciSifat = (id) => "papanAnak:tampilSifat:" + id;
  const tampilSifat = (id = aktifId()) => !!id && LS.get(kunciSifat(id), false) === true;
  const kosong = () => ({ target: [], obs: [], observasiHarian: [], latihanRumah: {}, game: [], konflikResolusi: [], catatan: {}, bukaLevel: 1, dikuasai: [], favorit: [], stats: {}, rekaman: [], ucapDurasi: 5, updatedAt: 0 });
  const getA = (id = aktifId()) => Object.assign(kosong(), id ? LS.get("a:" + id, {}) : {});

  function buatMetaPeristiwa(jenis) {
    const dev = S && S.getDeviceId ? S.getDeviceId() : "dev-lokal";
    const pencatat = role === "terapis" ? "terapis" : "wali";
    const waktu = Date.now();
    const id_peristiwa = `${jenis}-${waktu.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    return { id_peristiwa, pencatat, perangkat: dev, waktu };
  }

  function kirimPeristiwa(prof, jenis, item) {
    if (!S || !S.isConfigured() || !prof || !prof.kode || !item || !item.id_peristiwa) return;
    const auth = role === "terapis" && prof.terapisInvite && prof.terapisInvite.code
      ? { inviteCode: prof.terapisInvite.code }
      : {};
    S.pushEvents(prof.kode, [{
      id_peristiwa: item.id_peristiwa,
      jenis,
      pencatat: item.pencatat || (role === "terapis" ? "terapis" : "wali"),
      perangkat: item.perangkat || (S.getDeviceId ? S.getDeviceId() : "dev-lokal"),
      waktu: item.waktu || item.t || Date.now(),
      payload: item
    }], auth);
  }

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
    showSifat: tampilSifat,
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

  if (P.setPrintHooks) {
    P.setPrintHooks({
      open: () => {
        if (currentView !== "print") printReturnView = currentView;
        show("print");
      },
      close: () => {
        show(printReturnView || "beranda");
      }
    });
  }

  function buatKodeTerapis() {
    const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "TRP-";
    for (let i = 0; i < 4; i++) out += ch[Math.floor(Math.random() * ch.length)];
    return out;
  }

  function tambahAnak(nama, catatan = "", kodeOverride = "", extra = {}) {
    const l = daftarAnak();
    const id = "k" + Date.now().toString(36);
    const kode = kodeOverride || (S ? S.buatKodeAnak() : ("AAC-" + Math.floor(1000 + Math.random() * 9000)));
    const prof = {
      id,
      kode,
      nama: String(nama || "Anak").trim(),
      catatan: String(catatan || "").trim(),
      bawah2Tahun: !!extra.bawah2Tahun,
      consentAt: extra.consentAt || Date.now(),
      terapisInvite: extra.terapisInvite || { code: "", active: false, izinObservasi: false, createdAt: 0, revokedAt: 0 },
      dibuat: Date.now()
    };
    l.push(prof);
    LS.set("anak", l); LS.set("anakAktif", id);
    if (S && S.isConfigured()) S.schedulePush(prof, getA(id));
    return id;
  }

  /* ===================== Sinkronisasi Online (Opt-in + Merge Per Catatan) ===================== */
  function formatLastSync(id) {
    const ts = Number(LS.get(id ? `lastSyncAt:${id}` : "lastSyncAt", 0)) || Number(LS.get("lastSyncAt", 0));
    if (!ts) return "Belum pernah sinkron";
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (sameDay) return `Terakhir sinkron: ${hm}`;
    return `Terakhir sinkron: ${d.toLocaleDateString("id-ID", { day: "numeric", month: "short" })} ${hm}`;
  }

  function recordLastSync(id) {
    const now = Date.now();
    LS.set("lastSyncAt", now);
    if (id) LS.set(`lastSyncAt:${id}`, now);
  }

  function refreshSyncIndicators() {
    const prof = anakAktif();
    const txt = formatLastSync(prof ? prof.id : "");
    const pending = S ? S.pendingCount() : 0;
    const extra = pending ? ` · ${pending} antrean offline` : "";
    const sbInfo = $("#sbSyncInfo");
    if (sbInfo) sbInfo.textContent = txt + extra;
    const tInfo = $("#terapisSyncInfo");
    if (tInfo) tInfo.textContent = txt + extra;
  }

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
        badge.title = "Data tersimpan lokal di perangkat. Sinkronisasi online bersifat opsional di Pendamping > Anak & Akses Terapis.";
      } else if (!online) {
        badge.textContent = pending ? `Offline · ${pending} antre` : "Offline (AAC aktif)";
        badge.classList.add("warn");
      } else if (pending) {
        badge.textContent = `Mengunggah (${pending})…`;
        badge.classList.add("warn");
      } else {
        badge.textContent = "Online (Tersinkron)";
        badge.classList.add("on");
      }
    }
    if (btnSync) {
      btnSync.hidden = !cfg;
      btnSync.disabled = !online;
      btnSync.title = formatLastSync(anakAktif() ? anakAktif().id : "");
      if (!online) btnSync.textContent = "Offline";
      else if (btnSync.textContent === "Offline") btnSync.textContent = "Sinkronkan";
    }
    refreshSyncIndicators();
  }

  // B4.3 + Tahap 4: Gabung append-only per id_peristiwa (tidak pernah saling menimpa) — rekaman suara selalu lokal.
  function mergeChildData(local, remote, remoteEvents = []) {
    const l = Object.assign(kosong(), local || {});
    const r = Object.assign(kosong(), remote || {});

    const evObs = [];
    const evObsHarian = [];
    const evGame = [];
    const evKonflik = [];
    (remoteEvents || []).forEach((ev) => {
      if (!ev || !ev.payload) return;
      const item = Object.assign({}, ev.payload, {
        id_peristiwa: ev.id_peristiwa || ev.payload.id_peristiwa,
        pencatat: ev.pencatat || ev.payload.pencatat,
        perangkat: ev.perangkat || ev.payload.perangkat,
        waktu: ev.waktu ? Date.parse(ev.waktu) : (ev.payload.waktu || ev.payload.t)
      });
      if (ev.jenis === "obs") evObs.push(item);
      else if (ev.jenis === "observasi") evObsHarian.push(item);
      else if (ev.jenis === "game") evGame.push(item);
      else if (ev.jenis === "konflik_resolusi") evKonflik.push(item);
    });

    const obsMap = new Map();
    [...l.obs, ...r.obs, ...evObs].forEach((o) => {
      if (!o || !o.id) return;
      const key = o.id_peristiwa || `${o.t}|${o.id}|${o.s}|${o.perangkat || ""}`;
      if (!obsMap.has(key)) obsMap.set(key, o);
    });

    const ohMap = new Map();
    [...(l.observasiHarian || []), ...(r.observasiHarian || []), ...evObsHarian].forEach((o) => {
      if (!o) return;
      const key = o.id_peristiwa || o.id || `${o.t}|${o.pesan || ""}`;
      if (!ohMap.has(key)) ohMap.set(key, o);
    });

    const gameMap = new Map();
    [...l.game, ...r.game, ...evGame].forEach((g) => {
      if (!g) return;
      const key = g.id_peristiwa || `${g.t}|${g.lv}|${g.tahap}|${g.perangkat || ""}`;
      if (!gameMap.has(key)) gameMap.set(key, g);
    });

    const konfMap = new Map();
    [...(l.konflikResolusi || []), ...(r.konflikResolusi || []), ...evKonflik].forEach((k) => {
      if (!k || !k.kunciKonflik) return;
      const key = k.id_peristiwa || `${k.kunciKonflik}|${k.waktu || 0}`;
      if (!konfMap.has(key)) konfMap.set(key, k);
    });

    const favMap = new Map();
    [...l.favorit, ...r.favorit].forEach((f) => { if (f) favMap.set((f.ids || []).join("|") || f.teks, f); });
    const stats = Object.assign({}, l.stats);
    Object.keys(r.stats || {}).forEach((k) => {
      const lv = stats[k] || { n: 0, last: 0 }, rv = r.stats[k] || { n: 0, last: 0 };
      stats[k] = { n: Math.max(lv.n || 0, rv.n || 0), last: Math.max(lv.last || 0, rv.last || 0) };
    });
    const rekMap = new Map();
    [...(r.rekaman || []), ...(l.rekaman || [])].forEach((rk) => {
      if (!rk || !rk.id) return;
      const prev = rekMap.get(rk.id) || {};
      rekMap.set(rk.id, Object.assign({}, prev, rk, {
        audioData: rk.audioData || prev.audioData || "",
        skor: rk.skor !== null && rk.skor !== undefined ? rk.skor : (prev.skor ?? null),
        catatan: rk.catatan || prev.catatan || ""
      }));
    });
    return {
      target: [...new Set([...l.target, ...r.target])].slice(0, 10),
      obs: [...obsMap.values()].sort((a, b) => a.t - b.t),
      observasiHarian: [...ohMap.values()].sort((a, b) => a.t - b.t),
      latihanRumah: Object.assign({}, r.latihanRumah || {}, l.latihanRumah || {}),
      game: [...gameMap.values()].sort((a, b) => a.t - b.t),
      konflikResolusi: [...konfMap.values()].sort((a, b) => (a.waktu || 0) - (b.waktu || 0)),
      catatan: Object.assign({}, r.catatan, l.catatan),
      bukaLevel: Math.max(l.bukaLevel || 1, r.bukaLevel || 1),
      dikuasai: [...new Set([...(l.dikuasai || []), ...(r.dikuasai || [])])],
      favorit: [...favMap.values()].slice(0, 50),
      stats,
      rekaman: [...rekMap.values()].sort((a, b) => (a.t || 0) - (b.t || 0)).slice(-30),
      ucapDurasi: l.ucapDurasi || 5,
      updatedAt: Math.max(l.updatedAt || 0, r.updatedAt || 0)
    };
  }

  async function syncAktifNow(manual = false) {
    if (!S || !S.isConfigured()) {
      if (manual) uiAlert("Sinkronisasi online belum diaktifkan. Buka tab Anak & Akses Terapis untuk mengaktifkannya.");
      return;
    }
    if (!S.isOnline()) {
      updateCloudBadge();
      if (manual) uiAlert("Sedang offline. Semua fitur lokal tetap berjalan — data akan otomatis diunggah saat online.");
      return;
    }
    const prof = anakAktif();
    if (!prof) return;
    const btn = $("#btnSyncNow");
    const btnTab = $("#sbSyncAll");
    const btnTrp = $("#btnTerapisSync");
    const setBtns = (label, disabled) => {
      if (btn) { btn.textContent = label; btn.disabled = !!disabled; }
      if (btnTab) { btnTab.textContent = label === "Sinkronkan" ? "Sinkronkan Sekarang" : label; btnTab.disabled = !!disabled; }
      if (btnTrp) { btnTrp.textContent = label === "Sinkronkan" ? "Sinkronkan Sekarang" : label; btnTrp.disabled = !!disabled; }
    };
    setBtns("Menyinkronkan…", true);
    const local = getA(prof.id);
    if (role !== "terapis") {
      let rekChanged = false;
      for (const rk of (local.rekaman || [])) {
        if (rk && rk.id && !rk.audioData) {
          try {
            const b = await DB.get(`rek:${prof.id}:${rk.id}`);
            if (b) {
              rk.audioData = await new Promise((res) => {
                const fr = new FileReader();
                fr.onload = () => res(typeof fr.result === "string" ? fr.result : "");
                fr.onerror = () => res("");
                fr.readAsDataURL(b);
              });
              if (rk.audioData) rekChanged = true;
            }
          } catch { /* abaikan */ }
        }
      }
      if (rekChanged) saveA(local, prof.id, true);
      await S.pushChild(prof, local);
    }
    await S.flushQueue();
    const auth = role === "terapis" && prof.terapisInvite && prof.terapisInvite.code
      ? { inviteCode: prof.terapisInvite.code }
      : {};
    const pulled = await S.pullChild(prof.kode, auth);
    if (pulled.unauthorized) {
      if (role === "terapis") {
        const pernahSinkron = !!Number(LS.get(`lastSyncAt:${prof.id}`, 0));
        if (pernahSinkron) {
          uiAlert(pulled.msg || "Akses Terapis telah dicabut oleh Wali.");
          role = "beranda"; pinUnlocked = false; show("beranda");
        } else {
          setBtns("Menunggu Wali", false);
          updateCloudBadge();
        }
        if (pernahSinkron) {
          setBtns("Sinkronkan", false);
          updateCloudBadge();
        }
        return;
      }
      // Untuk Wali: jika baru pertama kali diunggah, abaikan 401/403 pada pullChild
      recordLastSync(prof.id);
      setBtns("Diunggah", false);
      setTimeout(() => { if (S.isOnline()) setBtns("Sinkronkan", false); }, 1800);
      updateCloudBadge();
      return;
    }
    if (pulled.ok) {
      if (pulled.profile && pulled.profile.nama && pulled.profile.nama !== prof.kode) {
        const l = daftarAnak();
        const p = l.find((x) => x.id === prof.id);
        if (p && p.nama !== pulled.profile.nama) {
          p.nama = pulled.profile.nama;
          LS.set("anak", l);
        }
      }
      const merged = mergeChildData(local, pulled.data, pulled.events || []);
      saveA(merged, prof.id, true);
      if (role !== "terapis") {
        await S.pushChild(prof, merged);
      }
      recordLastSync(prof.id);
      if (currentView === "pend") renderPend();
      setBtns("Tersinkron", false);
      setTimeout(() => { if (S.isOnline()) setBtns("Sinkronkan", false); }, 1800);
    } else if (pulled.notFound) {
      if (role !== "terapis") {
        recordLastSync(prof.id);
        setBtns("Diunggah", false);
        setTimeout(() => { if (S.isOnline()) setBtns("Sinkronkan", false); }, 1800);
      } else {
        setBtns("Menunggu Wali", false);
      }
    } else {
      setBtns(S.isOnline() ? "Sinkronkan" : "Offline", !S.isOnline());
      if (manual) uiAlert(pulled.msg || "Gagal menyinkronkan.");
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
  const obsKata = (a, id) => {
    const resMap = new Map();
    (a.konflikResolusi || []).forEach((k) => {
      if (k && k.kunciKonflik && k.pilihIdPeristiwa) resMap.set(k.kunciKonflik, k.pilihIdPeristiwa);
    });
    const list = a.obs.filter((o) => o.id === id).sort((x, y) => x.t - y.t);
    const out = [];
    const seenGroup = new Set();
    for (const o of list) {
      const gk = `${o.id}|${o.d || ymd(o.t)}|${o.step || "Recall"}`;
      const chosenId = resMap.get(gk);
      if (chosenId) {
        if (o.id_peristiwa === chosenId && !seenGroup.has(gk)) {
          seenGroup.add(gk);
          out.push(o);
        }
      } else {
        out.push(o);
      }
    }
    return out;
  };
  const obsRecallKata = (a, id) => obsKata(a, id).filter((o) => !o.step || o.step === "Recall");

  function deteksiKonflikSkor(a) {
    const sudahSelesai = new Set((a.konflikResolusi || []).map((k) => k.kunciKonflik));
    const groups = new Map();
    (a.obs || []).forEach((o) => {
      if (!o || !o.id) return;
      const gk = `${o.id}|${o.d || ymd(o.t)}|${o.step || "Recall"}`;
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push(o);
    });
    const konflik = [];
    for (const [gk, items] of groups.entries()) {
      if (sudahSelesai.has(gk) || items.length < 2) continue;
      const skorUnik = new Set(items.map((x) => x.s));
      if (skorUnik.size > 1) {
        konflik.push({ kunci: gk, id: items[0].id, d: items[0].d || ymd(items[0].t), step: items[0].step || "Recall", items });
      }
    }
    return konflik;
  }

  function statKata(a, id) {
    const all = obsKata(a, id);
    const rec = obsRecallKata(a, id);
    const req = Math.max(1, Math.min(3, Number(a.aturanLulus) || 1));
    const last = rec.slice(-req);
    const n = last.length;
    const persen = n ? Math.round(last.reduce((s, o) => s + o.s, 0) / (2 * n) * 100) : null;
    const siapLulus = n >= req && last.every((o) => o.s === 2);
    const kuasai = (a.dikuasai || []).includes(id);
    return {
      n,
      req,
      persen,
      siapLulus,
      kuasai,
      total: all.length,
      totalRecall: rec.length,
      lastObs: all[all.length - 1] || null
    };
  }
  const rataObs = (list) => list.length ? Math.round(list.reduce((s, o) => s + o.s, 0) / (2 * list.length) * 100) : null;

  /* ===================== Level (Hanya dikontrol Terapis, game terpisah) ===================== */
  const sesiLevel = (a, no) => a.game.filter((g) => g.lv === no).sort((x, y) => x.t - y.t);
  const akurasi = (g) => g.total ? g.benar / g.total : 0;
  const lulusLevel = (a, no) => {
    const s = sesiLevel(a, no).slice(-3);
    if (s.length < 3) return false;
    const avg = s.reduce((sum, g) => sum + akurasi(g), 0) / s.length;
    const tgls = new Set(s.map((g) => ymd(g.t)));
    return avg >= 0.8 && tgls.size >= 2;
  };
  const levelTerbuka = (a, no) => no === 1 || (a.bukaLevel || 1) >= no;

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
    const usiaBanner = $("#usiaBanner");
    if (usiaBanner) usiaBanner.hidden = !(akt && akt.bawah2Tahun);
  }

  // Pintasan kategori + pratinjau kartu di tombol Anak (desain Figma).
  function renderPintasan() {
    const box = $("#katShortcuts");
    if (box) {
      box.innerHTML = "";
      P.childBoardKats().forEach((k) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pintas";
        b.style.setProperty("--tc", P.figOf(k.id)[0]);
        b.innerHTML = `<span class="pi" aria-hidden="true">${esc(k.ikon)}</span><span>${esc(k.nama)}</span>`;
        b.onclick = () => { papanFromShortcut = true; role = "anak"; P.state.kat = k.id; show("papan"); };
        box.appendChild(b);
      });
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
          const audioData = await new Promise((res) => {
            const fr = new FileReader();
            fr.onload = () => res(typeof fr.result === "string" ? fr.result : "");
            fr.onerror = () => res("");
            fr.readAsDataURL(blob);
          });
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
            catatan: "",
            audioData
          });
          saveA(a, idAnak, false);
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
          ${buka ? `<p class="muted">${esc(prog)}</p>
            <div class="chips" data-lv="${L.no}">${["semua", ...L.kelompok].map((k) =>
              `<button class="chipk ${G.level === L.no && G.kel === k ? "on" : ""}" data-lv="${L.no}" data-k="${k}">${k === "semua" ? "Semua" : esc(B.kelompok[k].nama)}</button>`).join("")}</div>
            <div class="tahap">${TAHAP.map((t) => `<button class="btn big" data-start="${L.no}:${t.no}"><strong>Tahap ${t.no}: ${esc(t.nama)}</strong><br><small>${esc(t.info)}</small></button>`).join("")}</div>`
          : `<p>Level ini dibuka oleh Terapis sesuai kesiapan anak.</p>`}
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

  function buatSoalKhusus(lv, tahap, kel, semua, map, jmlPilihan) {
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
        if (dist.length === jmlPilihan - 1) break;
      }
      if (dist.length === jmlPilihan - 1) {
        hasil.push({ t, mode: "A", prompt: s.prompt, pilih: acak([t, ...dist]), salah: 0 });
      }
    }
    return hasil;
  }

  function buatSoal(lv, tahap, kel) {
    const semua = kartuLevel(lv);
    const map = new Map(semua.map((c) => [c.id, c]));
    const target = kel === "semua" ? semua : semua.filter((c) => B.meta[c.id].k === kel);
    const jmlPilihan = Math.max(2, Math.min(4, Number(P.state.settings.gameChoices) || 3));
    const jmlSoal = Math.max(3, Math.min(15, Number(P.state.settings.gameCount) || 10));
    if (target.length < jmlPilihan) return [];
    const dist = (t, boleh) => {
      let pool = semua.filter((c) => c.id !== t.id && boleh(c));
      if (pool.length < jmlPilihan - 1) pool = semua.filter((c) => c.id !== t.id);
      const uniq = []; const seen = new Set([t.emoji]);
      for (const c of acak(pool)) { if (!seen.has(c.emoji)) { seen.add(c.emoji); uniq.push(c); } if (uniq.length === jmlPilihan - 1) break; }
      return uniq;
    };

    const khusus = (tahap === 2 || tahap === 3) ? buatSoalKhusus(lv, tahap, kel, semua, map, jmlPilihan) : [];
    const sisa = Math.max(0, jmlSoal - khusus.length);
    const targetAman = target.filter((t) => !(tahap === 3 && B.meta[t.id].k === "sifat"));
    const poolTarget = targetAman.length >= jmlPilihan ? targetAman : target;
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
    }).filter((q) => q.pilih.length === jmlPilihan);

    return acak([...khusus, ...reguler]).slice(0, jmlSoal);
  }

  async function mulaiGame(lv, tahap) {
    G.level = lv; G.tahap = tahap; G.i = 0; G.benar = 0; G.kunci = false;
    await cekFoto(kartuLevel(lv));
    G.soal = buatSoal(lv, tahap, G.kel);
    if (G.soal.length < 4) { uiAlert("Kartu di pilihan ini belum cukup. Pilih 'Semua'."); return; }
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
      <div class="pilihan ${modeB ? "kata" : ""}" id="gamePilihan" hidden>${q.pilih.map((c, k) => modeB
        ? `<button class="choice kata" data-k="${k}"><span class="lbl">${esc(c.teks)}</span></button>`
        : `<button class="choice" data-k="${k}" aria-label="${esc(c.teks)}"><span class="pic">${P.picHTML(c)}</span>${photoOK[c.id] ? "" : `<span class="lbl">${esc(c.teks)}</span>`}</button>`).join("")}</div>
      <div class="row end"><button class="btn" id="stopGame">Selesai</button></div>`;
    $("#ulang").onclick = () => bicaraSoal(q);
    $("#stopGame").onclick = () => { if (confirm("Berhenti dan kembali ke menu?")) { P.stopSpeech(); renderGameMenu(); } };
    document.querySelectorAll("#gameBody .choice").forEach((b) => b.onclick = () => jawab(q, q.pilih[Number(b.dataset.k)], b));
    // Suara instruksi diputar lebih dulu sebelum foto pilihan muncul
    const tampilkanPilihan = () => { const p = $("#gamePilihan"); if (p) p.hidden = false; };
    const timerAman = setTimeout(tampilkanPilihan, 3500);
    Promise.resolve(bicaraSoal(q)).finally(() => { clearTimeout(timerAman); tampilkanPilihan(); });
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
    const meta = buatMetaPeristiwa("game");
    const hasil = Object.assign({ t: meta.waktu, lv: G.level, tahap: G.tahap, kel: G.kel, benar: G.benar, total: G.soal.length }, meta);
    a.game.push(hasil); saveA(a);
    kirimPeristiwa(anakAktif(), "game", hasil);
    const pct = Math.round(akurasi(hasil) * 100);
    $("#gameTitle").textContent = "Selesai!";
    $("#gameBody").innerHTML = `
      <div class="mascot"><svg class="kiki md" aria-hidden="true"><use href="#kiki"/></svg><div class="bubble">${pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi."}</div></div>
      <div class="hasil">
        <p><strong>${hasil.benar} dari ${hasil.total}</strong> benar pada percobaan pertama.</p>
        <p class="muted">Hasil game tersimpan terpisah dari penilaian terapi.</p>
      </div>
      <div class="row" style="justify-content:center"><button class="btn btn-primary big" id="lagi">Main lagi</button><button class="btn big" id="menu">Menu</button></div>`;
    nadaCeria("selesai");
    bicara(pct >= 80 ? "Hebat sekali!" : "Bagus! Ayo coba lagi.");
    $("#lagi").onclick = () => mulaiGame(G.level, G.tahap);
    $("#menu").onclick = renderGameMenu;
  }

  /* ===================== Pendamping (Wali vs Terapis) ===================== */
  const TAB_WALI = [
    ["kartu", "Kartu & Cetak"],
    ["observasi", "Observasi Harian"],
    ["latihan", "Latihan Rumah"],
    ["rekaman", "Rekaman Latihan"],
    ["studio", "Studio Rekam"],
    ["laporan", "Laporan (Lihat)"],
    ["data", "Anak & Akses Terapis"]
  ];
  const TAB_TERAPIS = [
    ["skor", "Skor & Laporan"],
    ["target", "Target & Skor 0/1/2"],
    ["rekaman", "Rekaman Latihan"],
    ["level", "Level"],
    ["kartu", "Cetak & Suara"]
  ];
  let tabPend = "kartu", periode = "minggu", tglPilih = "", tahapSesi = "Recall", lastToast = "";

  function renderPend() {
    if (window.STUDIO) window.STUDIO.stop();
    updateCloudBadge();
    const tabs = role === "terapis" ? TAB_TERAPIS : TAB_WALI;
    if (!tabs.some(([id]) => id === tabPend)) tabPend = tabs[0][0];
    const nav = $("#pendTabs");
    nav.innerHTML = "";
    tabs.forEach(([id, nama]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tab"; b.style.setProperty("--kc", "#1d2230");
      b.setAttribute("aria-selected", String(id === tabPend));
      b.textContent = nama;
      b.onclick = () => { tabPend = id; renderPend(); };
      nav.appendChild(b);
    });
    const a = anakAktif();
    const labelRole = role === "terapis" ? "Terapis" : "Wali";
    $("#pendTitle").textContent = a
      ? (a.nama && a.nama !== a.kode ? `${labelRole} · ${a.nama} (${a.kode})` : `${labelRole} · ${a.kode}`)
      : labelRole;
    const body = $("#pendBody");
    body.innerHTML = "";
    if (!a && tabPend !== "data" && tabPend !== "studio") {
      body.innerHTML = '<p>Belum ada identitas anak. Buka tab <strong>Anak &amp; Akses Terapis</strong> untuk menambah anak.</p>';
      return;
    }
    const mapTab = {
      observasi: tabObservasi,
      latihan: tabLatihanRumah,
      laporan: tabLaporanWali,
      skor: tabSkor,
      target: tabTarget,
      rekaman: tabRekaman,
      level: tabLevel,
      kartu: tabKartu,
      studio: (b) => window.STUDIO.render(b),
      data: tabData
    };
    if (role === "terapis") {
      const syncBar = document.createElement("div");
      syncBar.className = "sync-status-bar";
      syncBar.innerHTML = `
        <div class="sync-status-text">
          <strong>Sinkronisasi Data Anak</strong>
          <small id="terapisSyncInfo" class="muted">${esc(formatLastSync(a ? a.id : ""))}</small>
        </div>
        <button type="button" class="btn btn-soft btn-xs" id="btnTerapisSync">Sinkronkan Sekarang</button>`;
      body.appendChild(syncBar);
      const tabContainer = document.createElement("div");
      body.appendChild(tabContainer);
      (mapTab[tabPend] || tabKartu)(tabContainer);
      const btnTrp = $("#btnTerapisSync");
      if (btnTrp) btnTrp.onclick = () => syncAktifNow(true);
      refreshSyncIndicators();
    } else {
      (mapTab[tabPend] || tabKartu)(body);
      refreshSyncIndicators();
    }
    if (window.enhanceAllSelects) window.enhanceAllSelects(body);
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

    const obsWali = (prof.terapisInvite && prof.terapisInvite.izinObservasi) ? (a.observasiHarian || []) : null;
    const obsWaliHtml = obsWali === null
      ? "<p><em>Observasi harian wali tidak dibagikan (memerlukan izin wali).</em></p>"
      : obsWali.length
        ? `<ul>${obsWali.slice(-10).map((o) => `<li><strong>${esc(o.d)}</strong> (${esc(o.konteks)}, ${esc(o.tujuan)}, ${esc(o.cara)}, ${esc(o.dukungan)}): ${esc(o.pesan)}</li>`).join("")}</ul>`
        : "<p>Belum ada observasi.</p>";

    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) { uiAlert("Izinkan popup di browser untuk mencetak laporan terapis."); return; }
    win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Terapis - ${esc(prof.nama)}</title>
      <style>body{font-family:system-ui,sans-serif;color:#1b1f2a;padding:24px;max-width:780px;margin:0 auto}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:13px}th{background:#f3f3f3}.meta{color:#555;margin-bottom:16px}@media print{button{display:none}}</style></head><body>
      <button onclick="window.print()">Cetak / Simpan PDF</button>
      <h1>Laporan Perkembangan Komunikasi (AAC)</h1>
      <div class="meta">Anak: <strong>${esc(prof.nama)}</strong> (${esc(prof.kode)}) · Periode: <strong>${namaPeriode}</strong> · Dicetak: ${new Date().toLocaleDateString("id-ID")}</div>
      <h3>1. Bagian Terapi</h3>
      <p><strong>Persentase penilaian periode ini:</strong> ${rataObs(obs) === null ? "–" : rataObs(obs) + "%"} (${obs.length}× pengamatan)</p>
      <p><strong>Kata dikuasai (terkonfirmasi terapis):</strong> ${esc(lulus)}</p>
      ${rows ? `<table><thead><tr><th>Tanggal</th><th>Kata target</th><th>Tahap</th><th>Sumber</th><th>Skor</th></tr></thead><tbody>${rows}</tbody></table>` : "<p>Belum ada penilaian pada periode ini.</p>"}
      ${catList ? `<h4>Catatan Pengamatan Terapis</h4><ul>${catList}</ul>` : ""}
      <h3>2. Bagian Game (Terpisah dari Skor Terapi)</h3>
      <p>Total sesi game pada periode ini: <strong>${a.game.filter((g) => g.t >= dari).length} sesi</strong>.</p>
      <h3>3. Bagian Observasi Harian Wali</h3>
      ${obsWaliHtml}
      <p style="font-size:12px;color:#666;margin-top:24px">Skor: 2 = benar mandiri, 1 = dengan bantuan/belum sempurna, 0 = belum mampu. Keputusan lulus dikonfirmasi manual oleh terapis.</p>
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

    const konflikList = deteksiKonflikSkor(a);
    const konflikHtml = konflikList.length ? `
      <div class="card-box" style="border-color:#e05a3a;background:#fff8f6">
        <h3>Konflik Catatan Offline (${konflikList.length})</h3>
        <p class="muted">Ditemukan catatan skor berbeda untuk kata dan tanggal yang sama dari sinkronisasi offline. Pilih catatan yang akan dipakai:</p>
        ${konflikList.map((kf) => {
          const c = map.get(kf.id);
          return `<div class="trow" style="flex-direction:column;align-items:stretch;gap:.45rem">
            <div><strong>${esc(c ? c.teks : kf.id)}</strong> · ${esc(kf.d)} (${esc(kf.step)})</div>
            ${kf.items.map((it) => `
              <div class="row between" style="background:#fff;padding:.45rem .6rem;border-radius:8px;border:1px solid #e5e7eb">
                <span><strong>Skor ${it.s}/2</strong> · ${esc(it.pencatat || "pendamping")} · <small class="muted">${esc(it.perangkat || "lokal")} · ${jamMenit(it.waktu || it.t)}</small></span>
                <button type="button" class="btn btn-primary btn-xs" data-pilih-konflik="${esc(kf.kunci)}" data-pilih-id="${esc(it.id_peristiwa || "")}">Pakai catatan ini</button>
              </div>`).join("")}
          </div>`;
        }).join("")}
      </div>` : "";

    body.innerHTML = `
      <div class="row between" style="margin-bottom:.9rem">
        <div class="seg" style="margin:0"><button class="btn ${periode === "minggu" ? "btn-primary" : ""}" data-p="minggu">Minggu ini</button>
          <button class="btn ${periode === "bulan" ? "btn-primary" : ""}" data-p="bulan">Evaluasi Bulanan</button></div>
        <button type="button" class="btn" id="btnCetakLaporan">Cetak / PDF Laporan</button>
      </div>
      ${konflikHtml}
      <div class="kpi">
        <div><b>${rataObs(obs) === null ? "–" : rataObs(obs) + "%"}</b><span>Skor penilaian (${obs.length}×)</span></div>
        <div><b>${gAcc === null ? "–" : gAcc + "%"}</b><span>Akurasi game (${gm.length} sesi)</span></div>
        <div><b>${(a.dikuasai || []).length + a.target.filter((id) => statKata(a, id).kuasai).length}</b><span>Kata dikuasai (100%)</span></div>
      </div>
      ${bandingHtml}
      <h3>Grafik perkembangan (8 minggu)</h3>
      ${renderTrenChartSVG(tren)}
      <h3>1. Terapi — Per kata (${periode === "minggu" ? "minggu ini" : "bulan ini"})</h3>${baris}
      <h3>Lembar riwayat penilaian terapis</h3>
      ${riwayatRows ? `<table class="tbl"><thead><tr><th>Tanggal</th><th>Kata target</th><th>Tahap</th><th>Sumber</th><th>Skor</th></tr></thead><tbody>${riwayatRows}</tbody></table>` : '<p class="muted">Belum ada catatan pengamatan.</p>'}
      <h3>2. Game — Tabel perkembangan per minggu (terpisah)</h3>
      <table class="tbl"><thead><tr><th>Minggu</th><th>Penilaian Terapis</th><th>Game Anak</th></tr></thead><tbody>${tren.map((t) =>
        `<tr><td>${tglPendek(t.s)}</td><td>${t.o === null ? "–" : t.o + "% (" + t.no + "×)"}</td><td>${t.g === null ? "–" : t.g + "% (" + t.ng + " sesi)"}</td></tr>`).join("")}</tbody></table>
      <h3>3. Observasi Harian Wali</h3>
      ${(() => {
        const prof = anakAktif();
        if (!prof || !prof.terapisInvite || !prof.terapisInvite.izinObservasi) {
          return '<p class="muted">Observasi wali tidak dibagikan (memerlukan izin dari Wali).</p>';
        }
        const list = a.observasiHarian || [];
        if (!list.length) return '<p class="muted">Belum ada observasi.</p>';
        return list.slice(-5).reverse().map((o) => `<div class="trow"><div class="tinfo"><div><strong>${esc(o.pesan)}</strong> · <span class="code-pill">${esc(o.konteks)}</span> <span class="muted">${esc(o.d)}</span><div class="muted" style="font-size:.85rem">${esc(o.tujuan)} · ${esc(o.cara)} · ${esc(o.dukungan)}</div></div></div></div>`).join("");
      })()}`;
    body.querySelectorAll("[data-p]").forEach((b) => b.onclick = () => { periode = b.dataset.p; renderPend(); });
    body.querySelectorAll("[data-pilih-konflik]").forEach((b) => b.onclick = () => {
      const kunciKonflik = b.dataset.pilihKonflik;
      const pilihIdPeristiwa = b.dataset.pilihId;
      if (!pilihIdPeristiwa) { uiAlert("Catatan lama tidak memiliki ID peristiwa unik."); return; }
      const x = getA();
      const meta = buatMetaPeristiwa("konflik_resolusi");
      const resItem = Object.assign({ kunciKonflik, pilihIdPeristiwa, t: meta.waktu }, meta);
      x.konflikResolusi = x.konflikResolusi || [];
      x.konflikResolusi.push(resItem);
      saveA(x);
      kirimPeristiwa(anakAktif(), "konflik_resolusi", resItem);
      renderPend();
    });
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
        <div class="terapis-filter-grid">
          <div class="field" style="margin:0">
            <label for="inpTglObs">Tanggal pengamatan</label>
            <input id="inpTglObs" type="date" value="${esc(hari)}">
          </div>
          <div class="field" style="margin:0">
            <label for="selTahapSesi">Tahap pertemuan</label>
            <select id="selTahapSesi">
              <option value="Ajarkan" ${tahapSesi === "Ajarkan" ? "selected" : ""}>1. Ajarkan (baru)</option>
              <option value="Ulang" ${tahapSesi === "Ulang" ? "selected" : ""}>2. Mengulang</option>
              <option value="Recall" ${tahapSesi === "Recall" ? "selected" : ""}>3. Recall / Uji (dihitung lulus)</option>
            </select>
          </div>
          <div class="field" style="margin:0">
            <label for="selAturanLulus">Aturan lulus kata</label>
            <select id="selAturanLulus">
              <option value="1" ${(Number(a.aturanLulus) || 1) === 1 ? "selected" : ""}>1× Recall skor 2 (bawaan)</option>
              <option value="2" ${Number(a.aturanLulus) === 2 ? "selected" : ""}>2× Recall skor 2 berturut-turut</option>
              <option value="3" ${Number(a.aturanLulus) === 3 ? "selected" : ""}>3× Recall skor 2 berturut-turut</option>
            </select>
          </div>
          <div class="field" style="margin:0">
            <label for="selRespons">Jenis respons</label>
            <select id="selRespons">
              <option value="Menyebut">Menyebut</option>
              <option value="Menunjuk">Menunjuk</option>
            </select>
          </div>
          <div class="field grow-1" style="margin:0">
            <label for="selBantuan">Bantuan (opsional)</label>
            <select id="selBantuan">
              <option value="Tidak ada">Tidak ada</option>
              <option value="Contoh ucapan">Contoh ucapan</option>
              <option value="Isyarat/petunjuk">Isyarat/petunjuk</option>
              <option value="Bantuan fisik">Bantuan fisik</option>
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
            <div class="muted">${st.n ? `Recall: ${st.persen}% (${st.n}/${st.req} terakhir) · ${st.total}× total` : "Belum ada Recall"} ${st.kuasai ? "· Lulus" : st.siapLulus ? "· Siap dikonfirmasi lulus" : ""}</div>
            <div class="muted" style="font-size:.82rem">${esc(statusTgl)}</div>
            ${bar(st.persen)}
            ${saran.length ? `<div class="row" style="margin-top:.45rem"><small>Ganti dengan:</small>${saran.map((sc) => `<button type="button" class="btn btn-xs" data-swap="${esc(sc.id)}">${esc(sc.teks)}</button>`).join("")}</div>` : ""}
          </div></div>
          <div class="skor">
            <button class="btn btn-s0" data-s="0" aria-label="Beri Skor 0">Skor 0</button>
            <button class="btn btn-s1" data-s="1" aria-label="Beri Skor 1">Skor 1</button>
            <button class="btn btn-s2" data-s="2" aria-label="Beri Skor 2">Skor 2</button>
            ${sesiTgl.length ? `<button class="btn" data-undo="1" title="Batalkan penilaian terakhir pada ${esc(hari)}">Batal</button>` : ""}
            ${st.siapLulus && !st.kuasai ? `<button class="btn btn-primary" data-konf="1">Konfirmasi Lulus</button>` : ""}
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
    $("#selAturanLulus").onchange = (e) => { const x = getA(); x.aturanLulus = Number(e.target.value) || 1; saveA(x); renderPend(); };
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
        const meta = buatMetaPeristiwa("obs");
        const obsItem = Object.assign({
          t: ts,
          d: hari,
          step: tahapSesi,
          respons: $("#selRespons") ? $("#selRespons").value : "Menyebut",
          bantuan: $("#selBantuan") ? $("#selBantuan").value : "Tidak ada",
          sumber: "manual",
          id,
          s
        }, meta);
        x.obs.push(obsItem);
        saveA(x);
        kirimPeristiwa(anakAktif(), "obs", obsItem);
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
      const konfBtn = row.querySelector("[data-konf]");
      if (konfBtn) konfBtn.onclick = () => {
        const x = getA();
        if (!x.dikuasai.includes(id)) x.dikuasai.push(id);
        saveA(x);
        lastToast = "Kata dikonfirmasi lulus oleh Terapis.";
        renderPend();
      };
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
        <div class="row between" style="align-items:flex-start;margin-bottom:.85rem">
          <div>
            <h3 style="margin:0 0 .25rem">Pengaturan Latihan Ucap</h3>
            <p class="muted" style="margin:0">Rekaman suara anak tersimpan aman &amp; tersinkron ke Terapis, serta otomatis dihapus setelah 90 hari.</p>
          </div>
          ${list.length ? '<button type="button" class="btn btn-danger" id="btnHapusSemuaRek">Hapus semua</button>' : ""}
        </div>
        <div class="terapis-filter-grid">
          <div class="field" style="margin:0">
            <label for="selDurasiUcap">Durasi rekam</label>
            <select id="selDurasiUcap">
              ${[3, 4, 5, 6, 8, 10].map((d) => `<option value="${d}" ${(a.ucapDurasi || 5) === d ? "selected" : ""}>${d} detik</option>`).join("")}
            </select>
          </div>
          ${role === "terapis" ? `<div class="field" style="margin:0">
            <label for="selAturanLulus">Aturan lulus kata</label>
            <select id="selAturanLulus">
              <option value="1" ${(Number(a.aturanLulus) || 1) === 1 ? "selected" : ""}>1× Recall skor 2 (bawaan)</option>
              <option value="2" ${Number(a.aturanLulus) === 2 ? "selected" : ""}>2× Recall skor 2 berturut-turut</option>
              <option value="3" ${Number(a.aturanLulus) === 3 ? "selected" : ""}>3× Recall skor 2 berturut-turut</option>
            </select>
          </div>
          <div class="field" style="margin:0">
            <label for="selRespons">Jenis respons</label>
            <select id="selRespons">
              <option value="Menyebut">Menyebut</option>
              <option value="Menunjuk">Menunjuk</option>
            </select>
          </div>
          <div class="field" style="margin:0">
            <label for="selBantuan">Bantuan (opsional)</label>
            <select id="selBantuan">
              <option value="Tidak ada">Tidak ada</option>
              <option value="Contoh ucapan">Contoh ucapan</option>
              <option value="Isyarat/petunjuk">Isyarat/petunjuk</option>
              <option value="Bantuan fisik">Bantuan fisik</option>
            </select>
          </div>` : ""}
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
            ${role === "terapis" ? `<button type="button" class="btn ${r.skor === 0 ? "btn-primary" : ""}" data-rskor="0">Skor 0</button>
            <button type="button" class="btn ${r.skor === 1 ? "btn-primary" : ""}" data-rskor="1">Skor 1</button>
            <button type="button" class="btn ${r.skor === 2 ? "btn-primary" : ""}" data-rskor="2">Skor 2</button>` : ""}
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
    const getRekBlob = async (rid) => {
      let blob = await DB.get(`rek:${idAnak}:${rid}`);
      if (blob) return blob;
      const recObj = (getA(idAnak).rekaman || []).find((r) => r.id === rid);
      if (recObj && recObj.audioData) {
        try {
          const res = await fetch(recObj.audioData);
          if (res.ok) return await res.blob();
        } catch { /* abaikan */ }
      }
      return null;
    };
    body.querySelectorAll("[data-rplay]").forEach((b) => b.onclick = async () => {
      const blob = await getRekBlob(b.dataset.rplay);
      if (!blob) { uiAlert("Berkas rekaman tidak ditemukan di perangkat ini."); return; }
      P.playBlob(blob);
    });
    body.querySelectorAll("[data-rdl]").forEach((b) => b.onclick = async () => {
      const blob = await getRekBlob(b.dataset.rdl);
      if (!blob) { uiAlert("Berkas rekaman tidak ditemukan."); return; }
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

  /* ===================== Tab Khusus Wali: Observasi Harian, Latihan Rumah, Laporan ===================== */
  function tabObservasi(body) {
    const a = getA(), list = (a.observasiHarian || []).slice().sort((x, y) => y.t - x.t);
    const hariIni = ymd(Date.now());
    body.innerHTML = `
      <div class="card-box">
        <h3>Observasi Komunikasi Harian (Tanpa Skor)</h3>
        <p class="muted">Catat peristiwa komunikasi nyata anak dalam aktivitas sehari-hari. Catatan ini terpisah dari skor terapi dan tidak menentukan kelulusan.</p>
        <div class="row">
          <div class="field grow-1"><label for="obsTgl">Tanggal</label><input id="obsTgl" type="date" value="${esc(hariIni)}"></div>
          <div class="field grow-1"><label for="obsKonteks">Konteks</label>
            <select id="obsKonteks"><option value="makan">Makan</option><option value="mandi">Mandi</option><option value="bermain">Bermain</option><option value="sekolah">Sekolah</option><option value="lainnya">Lainnya</option></select></div>
        </div>
        <div class="row">
          <div class="field grow-1"><label for="obsTujuan">Tujuan</label>
            <select id="obsTujuan"><option value="meminta">Meminta</option><option value="menolak">Menolak</option><option value="interaksi">Interaksi sosial</option><option value="informasi">Memberi/meminta info</option></select></div>
          <div class="field grow-1"><label for="obsCara">Cara komunikasi</label>
            <select id="obsCara"><option value="AAC">AAC</option><option value="gestur">Gestur</option><option value="ucapan">Ucapan</option><option value="gabungan">Gabungan</option><option value="lainnya">Lainnya</option></select></div>
        </div>
        <div class="row">
          <div class="field grow-1"><label for="obsPesan">Pesan / Kata (tanpa identitas pribadi)</label><input id="obsPesan" type="text" maxlength="80" placeholder="Mis. mau minum"></div>
          <div class="field grow-1"><label for="obsDukungan">Inisiatif / Dukungan</label>
            <select id="obsDukungan"><option value="spontan">Spontan</option><option value="menanggapi">Menanggapi</option><option value="dibantu">Setelah dicontohkan/dibantu</option><option value="tidak diketahui">Tidak diketahui</option></select></div>
        </div>
        <div class="field"><label for="obsCat">Catatan singkat (opsional)</label><input id="obsCat" type="text" maxlength="160" placeholder="Mis. wali memahami dan menanggapi"></div>
        <button type="button" class="btn btn-primary" id="btnSimpanObs">Simpan Observasi</button>
      </div>
      <h3>Riwayat Observasi (${list.length})</h3>
      ${list.map((o) => `<div class="trow"><div class="tinfo"><div>
        <strong>${esc(o.pesan || "(tanpa pesan)")}</strong> · <span class="code-pill">${esc(o.konteks)}</span> <span class="muted">${esc(o.d)}</span>
        <div class="muted" style="font-size:.85rem">Tujuan: ${esc(o.tujuan)} · Cara: ${esc(o.cara)} · Inisiatif: ${esc(o.dukungan)}${o.catatan ? " · " + esc(o.catatan) : ""}</div>
      </div></div></div>`).join("") || '<p class="muted">Belum ada catatan observasi harian.</p>'}`;

    $("#btnSimpanObs").onclick = () => {
      const pesan = $("#obsPesan").value.trim();
      if (!pesan) { uiAlert("Isi pesan/kata yang dikomunikasikan anak."); return; }
      const x = getA();
      x.observasiHarian = x.observasiHarian || [];
      const meta = buatMetaPeristiwa("observasi");
      const ohItem = Object.assign({
        id: "oh-" + Date.now().toString(36),
        t: meta.waktu,
        d: $("#obsTgl").value || hariIni,
        konteks: $("#obsKonteks").value,
        tujuan: $("#obsTujuan").value,
        pesan,
        cara: $("#obsCara").value,
        dukungan: $("#obsDukungan").value,
        catatan: $("#obsCat").value.trim()
      }, meta);
      x.observasiHarian.push(ohItem);
      saveA(x);
      kirimPeristiwa(anakAktif(), "observasi", ohItem);
      renderPend();
    };
  }

  function tabLatihanRumah(body) {
    const a = getA(), map = kartuById();
    const lr = a.latihanRumah || {};
    const contohIds = P.allCards().filter((c) => !c.hidden && B.meta[c.id] && B.meta[c.id].lv === 1).slice(0, 12);
    body.innerHTML = `
      <div class="card-box">
        <h3>Latihan Rumah Ringan (Tanpa Persentase Lulus)</h3>
        <p class="muted">Wali dapat mendampingi anak bermain Game Level 1 dan mencatat kata yang sudah bisa atau belum di rumah.</p>
        <button type="button" class="btn btn-primary" id="btnWaliGameL1">Buka Game Level 1</button>
      </div>
      <h3>Catatan Bisa / Belum (Rumah)</h3>
      ${contohIds.map((c) => {
        const st = lr[c.id] || "";
        return `<div class="trow"><div class="tinfo">${mini(c)}<div><strong>${esc(c.teks)}</strong><div class="muted">${st === "bisa" ? "Sudah bisa di rumah" : st === "belum" ? "Belum bisa" : "Belum dicatat"}</div></div></div>
          <div class="skor">
            <button type="button" class="btn ${st === "bisa" ? "btn-primary" : ""}" data-lr="${esc(c.id)}:bisa">Sudah bisa</button>
            <button type="button" class="btn ${st === "belum" ? "btn-primary" : ""}" data-lr="${esc(c.id)}:belum">Belum</button>
          </div></div>`;
      }).join("")}`;
    $("#btnWaliGameL1").onclick = () => { show("game"); renderGameMenu(); };
    body.querySelectorAll("[data-lr]").forEach((b) => b.onclick = () => {
      const [id, val] = b.dataset.lr.split(":");
      const x = getA(); x.latihanRumah = x.latihanRumah || {}; x.latihanRumah[id] = val; saveA(x); renderPend();
    });
  }

  function tabLaporanWali(body) {
    const a = getA(), map = kartuById();
    const lulus = [...new Set([...(a.dikuasai || []), ...a.target.filter((id) => statKata(a, id).kuasai)])]
      .map((id) => (map.get(id) || { teks: id }).teks);
    body.innerHTML = `
      <div class="card-box">
        <h3>Ringkasan Laporan (Hanya Lihat)</h3>
        <p class="muted">Penilaian skor 0/1/2 dan keputusan lulus dikelola oleh Terapis.</p>
        <p><strong>Kata sudah lulus (100% Recall):</strong> ${lulus.length ? esc(lulus.join(", ")) : "Belum ada"}</p>
        <p><strong>Total observasi harian wali:</strong> ${(a.observasiHarian || []).length} catatan</p>
        <p><strong>Total sesi game:</strong> ${(a.game || []).length} sesi</p>
      </div>`;
  }

  function tabKartu(body) {
    const jmlRekam = Object.keys(P.media.audio || {}).length;
    const id = aktifId();
    body.innerHTML = `
      ${role === "wali" ? `
        <div class="card-box">
          <h3>Tampilan Papan Anak</h3>
          <label class="row">
            <input id="pTampilSifat" type="checkbox" aria-describedby="pSifatBantuan" ${tampilSifat(id) ? "checked" : ""}>
            Tampilkan kategori Kata Sifat
          </label>
          <p id="pSifatBantuan" class="muted">Berlaku untuk profil aktif di perangkat ini. Gunakan Atur Kartu &amp; Foto untuk melengkapi foto kata sifat sesuai kebutuhan anak.</p>
        </div>` : ""}
      <div class="menu small">
        <button class="menu-btn" id="pVoices"><span class="mt">Tambah / Ubah Suara</span><span class="ms">Default TTS aktif · ${jmlRekam} kartu pakai rekaman</span></button>
        <button class="menu-btn" id="pEdit"><span class="mt">Atur Kartu &amp; Foto</span><span class="ms">Ubah kata, tambah foto nyata / foto anak</span></button>
        <button class="menu-btn" id="pFav"><span class="mt">Kalimat Favorit</span><span class="ms">Daftar frasa yang sering dipakai anak</span></button>
        <button class="menu-btn" id="pCetak"><span class="mt">Cetak Papan A4</span><span class="ms">Template papan siap edit untuk anak &lt;2 th</span></button>
        <button class="menu-btn" id="pStat"><span class="mt">Statistik Papan</span><span class="ms">Kartu yang sering ditekan anak</span></button>
        <button class="menu-btn" id="pSet"><span class="mt">Pengaturan TTS</span><span class="ms">Suara Bahasa Indonesia, kecepatan, ukuran</span></button>
      </div>`;
    const pilihanSifat = $("#pTampilSifat", body);
    if (pilihanSifat) pilihanSifat.onchange = () => LS.set(kunciSifat(id), pilihanSifat.checked);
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
      <div class="row" style="margin-bottom:.75rem">
        <button class="btn btn-primary" id="tbAnak">+ Tambah anak</button>
        <button class="btn" id="tbPantau">Pantau Anak via Kode</button>
      </div>

      <div class="guide-box" role="note" aria-label="Cara kerja Pantau Anak via Kode">
        <strong>Cara Kerja Pantau Anak via Kode</strong>
        <ol class="guide-steps">
          <li>Salin <strong>Kode Anak</strong> (contoh: <code>AAC-4829</code>) dari daftar di atas pada perangkat utama.</li>
          <li>Di perangkat kedua (HP Wali lain / pendamping), aktifkan Sinkronisasi Online lalu pilih <strong>Pantau via Kode</strong>.</li>
          <li>Masukkan Kode Anak tersebut untuk menghubungkan profil dan menarik catatan perkembangan terbaru.</li>
        </ol>
      </div>

      <div class="card-box">
        <h3>Akses Terapis (Kode Undangan Wali)</h3>
        ${(() => {
          const aktProf = anakAktif();
          if (!aktProf) return '<p class="muted">Pilih atau tambah anak terlebih dahulu.</p>';
          const inv = aktProf.terapisInvite || { code: "", active: false, izinObservasi: false };
          return `<p class="muted">Terapis hanya dapat masuk menggunakan kode undangan aktif. Wali selalu bisa mencabut akses terapis kapan saja.</p>
            <p>Status undangan: <strong>${inv.active && inv.code ? `Aktif (${esc(inv.code)})` : "Tidak aktif"}</strong></p>
            <div class="field check" style="margin:.4rem 0 .6rem">
              <label><input type="checkbox" id="chkIzinObs" ${inv.izinObservasi ? "checked" : ""}> Izinkan Terapis melihat Observasi Harian Wali</label>
            </div>
            <div class="row">
              <button type="button" class="btn btn-primary" id="btnBuatInvite">${inv.active ? "Buat Kode Baru" : "Buat Kode Undangan Terapis"}</button>
              ${inv.active && inv.code ? `<button type="button" class="btn" id="btnSalinInvite">Salin Kode (${esc(inv.code)})</button><button type="button" class="btn btn-danger" id="btnCabutInvite">Cabut Akses Terapis</button>` : ""}
            </div>`;
        })()}
      </div>

      <div class="card-box">
        <h3>Sinkronisasi Online Multi-Perangkat (Opsional)</h3>
        <p class="muted">Status: <strong>${online ? "Aktif" : "Nonaktif (Mode Offline Lokal)"}</strong>. Kartu buatan, foto custom, suara kartu, dan rekaman Latihan Ucap <strong>tidak disinkronkan</strong> dan tetap hanya di perangkat ini.</p>
        <div class="row" style="align-items:center;flex-wrap:wrap;gap:.5rem">
          <button type="button" class="btn ${online ? "btn-danger" : "btn-primary"}" id="sbToggle">${online ? "Matikan Sinkronisasi" : "Aktifkan Sinkronisasi Online"}</button>
          <button type="button" class="btn ${online ? "" : "btn-soft"}" id="sbSyncAll">Sinkronkan Sekarang</button>
        </div>
        <p id="sbSyncInfo" class="muted sync-time-label" style="margin:.45rem 0 0">${esc(formatLastSync(aktif))}</p>
        <p id="sbMsg" class="muted" style="margin-top:.35rem"></p>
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

    $("#tbAnak").onclick = () => { afterAnak = renderPend; $("#anakNama").value = ""; $("#anakCatatan").value = ""; if ($("#anakBawah2")) $("#anakBawah2").checked = false; if ($("#anakUsiaInfo")) $("#anakUsiaInfo").hidden = true; if ($("#anakConsent")) $("#anakConsent").checked = false; $("#dlgAnak").showModal(); };
    const btnBuatInv = $("#btnBuatInvite");
    if (btnBuatInv) btnBuatInv.onclick = () => {
      const l = daftarAnak(); const o = l.find((x) => x.id === aktifId()); if (!o) return;
      o.terapisInvite = Object.assign({}, o.terapisInvite || {}, { code: buatKodeTerapis(), active: true, createdAt: Date.now() });
      LS.set("anak", l); renderPend();
    };
    const btnSalinInv = $("#btnSalinInvite");
    if (btnSalinInv) btnSalinInv.onclick = () => {
      const o = anakAktif(); if (!o || !o.terapisInvite) return;
      const code = o.terapisInvite.code;
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => showToast(`Kode undangan "${code}" disalin!`)).catch(() => uiPrompt("Salin kode undangan:", code, "Salin Kode"));
      else uiPrompt("Salin kode undangan:", code, "Salin Kode");
    };
    const btnCabutInv = $("#btnCabutInvite");
    if (btnCabutInv) btnCabutInv.onclick = async () => {
      if (!confirm("Cabut akses Terapis untuk anak ini? Kode undangan lama tidak akan berlaku lagi.")) return;
      const l = daftarAnak(); const o = l.find((x) => x.id === aktifId()); if (!o) return;
      o.terapisInvite = Object.assign({}, o.terapisInvite || {}, { active: false, revokedAt: Date.now() });
      LS.set("anak", l);
      if (S && S.isConfigured() && S.isOnline()) {
        await S.revokeInvite(o.kode);
      }
      renderPend();
    };
    const chkIzinObs = $("#chkIzinObs");
    if (chkIzinObs) chkIzinObs.onchange = (e) => {
      const l = daftarAnak(); const o = l.find((x) => x.id === aktifId()); if (!o) return;
      o.terapisInvite = Object.assign({}, o.terapisInvite || {}, { izinObservasi: e.target.checked });
      LS.set("anak", l);
    };
    $("#tbPantau").onclick = () => {
      if (S && !S.isOnline()) { uiAlert("Mode Pantau via Kode membutuhkan koneksi internet."); return; }
      $("#linkKode").value = ""; $("#linkMsg").textContent = ""; $("#dlgLink").showModal();
    };
    body.querySelectorAll("[data-akt]").forEach((b) => b.onclick = () => { LS.set("anakAktif", b.dataset.akt); renderPend(); });
    body.querySelectorAll("[data-salin]").forEach((b) => b.onclick = () => {
      const kode = b.dataset.salin;
      if (navigator.clipboard) navigator.clipboard.writeText(kode).then(() => showToast(`Kode "${kode}" disalin!`)).catch(() => uiPrompt("Salin kode:", kode, "Salin Kode"));
      else uiPrompt("Salin kode:", kode, "Salin Kode");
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
      const sisa = daftarAnak().filter((k) => k.id !== id);
      LS.set("anak", sisa);
      if (LS.get("anakAktif", "") === id) LS.set("anakAktif", sisa[0] ? sisa[0].id : "");
      try { localStorage.removeItem("papan:a:" + id); } catch { /* abaikan */ }
      renderPend();
    });

    const sbToggle = $("#sbToggle");
    if (sbToggle) sbToggle.onclick = async () => {
      if (!S) return;
      if (online) {
        if (!(await uiConfirm("Matikan sinkronisasi online di perangkat ini? Data lokal tetap aman.", "Matikan Sinkronisasi"))) return;
        S.toggleEnabled(false);
        updateCloudBadge();
        renderPend();
        return;
      }
      S.toggleEnabled(true);
      updateCloudBadge();
      if (anakAktif()) await syncAktifNow(true);
      updateCloudBadge();
      renderPend();
    };
    const syncBtn = $("#sbSyncAll");
    if (syncBtn) syncBtn.onclick = () => syncAktifNow(true);

    $("#btnUbahPin").onclick = () => bukaDialogPin("change", () => uiAlert("PIN Pendamping berhasil diperbarui.", "PIN Diperbarui"));
    $("#btnBuatRec").onclick = async () => {
      const rec = buatKodePemulihan();
      LS.set("pendRecHash", await hashStr(rec.replace("-", "")));
      await uiPrompt("Catat Kode Pemulihan PIN ini di tempat aman (hanya ditampilkan sekali):", rec, "Kode Pemulihan PIN");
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
      } catch { uiAlert("Berkas cadangan tidak valid."); }
    };
  }

  /* ===================== Panduan & SOP ===================== */
  let tabPanduan = "tutorial";
  const TAB_PANDUAN = [
    ["tutorial", "Tutorial Anak"],
    ["wali", "SOP Wali"],
    ["terapis", "SOP Terapis"],
    ["teknis", "SOP Teknis"],
    ["faq", "FAQ & Lapor"]
  ];

  function renderPanduan() {
    const nav = $("#panduanTabs");
    if (nav) {
      nav.innerHTML = "";
      TAB_PANDUAN.forEach(([id, nama]) => {
        const b = document.createElement("button");
        b.className = "tab"; b.style.setProperty("--kc", "#1d2230");
        b.setAttribute("aria-selected", String(id === tabPanduan));
        b.textContent = nama;
        b.onclick = () => { tabPanduan = id; renderPanduan(); };
        nav.appendChild(b);
      });
    }
    const body = $("#panduanBody");
    if (tabPanduan === "tutorial") {
      body.innerHTML = `
        <div class="card-box">
          <h3>Tutorial Visual Anak (Opsional)</h3>
          <p class="muted">Tidak ada skor atau syarat selesai. Anak boleh langsung membuka Papan Bicara kapan saja.</p>
          <ol>
            <li><strong>Pilih 1 kartu</strong> di Papan Bicara.</li>
            <li><strong>Dengarkan suara</strong> kata yang muncul.</li>
            <li><strong>Susun pesan</strong> di kotak kalimat bagian atas lalu tekan <strong>Bicara</strong>.</li>
            <li><strong>Hapus</strong> satu kartu atau kosongkan semua bila ingin mengganti kalimat.</li>
          </ol>
          <div class="row">
            <button type="button" class="btn btn-primary" id="btnLewatiKePapan">Lewati ke Papan Bicara</button>
          </div>
        </div>`;
      $("#btnLewatiKePapan").onclick = () => { role = "anak"; show("papan"); };
    } else if (tabPanduan === "wali") {
      body.innerHTML = `
        <div class="card-box">
          <div class="row between">
            <div><h3 style="margin:0 0 .2rem">Panduan Interaktif &amp; Foto</h3><p class="muted" style="margin:0">Buka ulang slide pengenalan atau panduan foto nyata.</p></div>
            <div class="row">
              <button type="button" class="btn" id="btnPanduanFotoSop">Panduan Foto</button>
              <button type="button" class="btn btn-primary" id="btnReplayOb">Slide Pengenalan</button>
            </div>
          </div>
        </div>
        <h3>SOP Wali — Penggunaan Komunikasi Sehari-hari</h3>
        <ol>
          <li>Pastikan perangkat siap, suara sesuai, dan tersedia kartu fisik bila perangkat tidak digunakan.</li>
          <li>Contohkan penggunaan kartu sambil berbicara natural (<em>aided language modeling</em>) saat makan, mandi, atau bermain.</li>
          <li>Beri waktu anak merespons; akui pesan dari gambar, gestur, atau ucapan, dan hormati penolakan.</li>
          <li>Jangan memaksa latihan bila anak lelah atau tidak nyaman; papan komunikasi tetap tersedia.</li>
          <li>Catat peristiwa komunikasi nyata di menu <strong>Wali → Observasi Harian</strong> (tanpa skor).</li>
          <li>Untuk latihan rumah, gunakan Game Level 1; hasil game bukan kelulusan terapi.</li>
        </ol>`;
      $("#btnReplayOb").onclick = () => bukaOnboarding(true);
      $("#btnPanduanFotoSop").onclick = () => $("#dlgPanduanFoto").showModal();
    } else if (tabPanduan === "terapis") {
      body.innerHTML = `
        <h3>SOP Terapis — Latihan &amp; Tinjauan</h3>
        <ol>
          <li>Masuk menggunakan <strong>Kode Undangan</strong> aktif dari Wali anak.</li>
          <li>Pilih 5–10 kata target individual dan jalankan siklus <strong>Ajarkan → Ulang → Recall</strong>.</li>
          <li>Catat skor <strong>0 / 1 / 2</strong> per kata per pertemuan. Skor 2 hanya untuk respons mandiri.</li>
          <li>Tinjau hasil Recall dan konfirmasi kelulusan secara manual; kartu lulus diarsipkan dari set aktif namun tetap ada di papan.</li>
          <li>Pada evaluasi bulanan, tinjau skor terapi, game, dan observasi wali secara terpisah.</li>
        </ol>`;
    } else if (tabPanduan === "teknis") {
      body.innerHTML = `
        <h3>SOP Teknis — Perangkat &amp; Masalah Umum</h3>
        <table class="tbl">
          <thead><tr><th>Masalah</th><th>Tindakan yang Dipandu</th></tr></thead>
          <tbody>
            <tr><td>Suara tidak terdengar</td><td>Periksa volume perangkat, setelan TTS, atau gunakan suara rekaman.</td></tr>
            <tr><td>Tidak ada koneksi</td><td>Gunakan papan dan latihan lokal; catatan masuk antrean dan tersinkron saat online.</td></tr>
            <tr><td>Foto personal hilang</td><td>Foto personal hanya tersimpan lokal di perangkat wali, tidak diunggah ke server.</td></tr>
            <tr><td>Akses / PIN bermasalah</td><td>Gunakan Kode Pemulihan PIN; Wali dapat mencabut kode undangan terapis kapan saja.</td></tr>
          </tbody>
        </table>`;
    } else {
      body.innerHTML = `
        <h3>Pertanyaan Umum (FAQ)</h3>
        <div class="faq-list">
          <details class="faq-item">
            <summary>Bagaimana cara mengunci dan membuka Mode Anak?</summary>
            <p>Di Papan Komunikasi Mode Anak, ketuk tombol <strong>Kunci Anak</strong> untuk mengunci tampilan secara permanen. Saat terkunci, aplikasi langsung membuka Papan AAC meski ditutup paksa. Untuk membuka kembali, <strong>tahan tombol ••• di pojok kanan atas selama 3 detik</strong> lalu masukkan PIN Wali.</p>
          </details>
          <details class="faq-item">
            <summary>Bagaimana cara mengatur foto kartu agar rapi 1:1?</summary>
            <p>Masuk ke <strong>Mode Edit</strong> → ketuk kartu → pilih foto. Editor kotak 1:1 akan muncul: geser foto dan atur zoom sesuai keinginan. Saat disimpan, foto otomatis dipotong seragam berukuran 600×600 px.</p>
          </details>
          <details class="faq-item">
            <summary>Apakah aplikasi bisa dipakai tanpa internet (offline)?</summary>
            <p>Ya. Seluruh papan AAC, suara bawaan/rekaman, foto kartu, dan latihan berjalan penuh secara offline di perangkat Anda.</p>
          </details>
          <details class="faq-item">
            <summary>Mengapa suara tidak keluar di beberapa perangkat?</summary>
            <p>Pastikan volume media aktif dan mesin Text-to-Speech Bahasa Indonesia terpasang di setelan perangkat. Anda juga bisa merekam suara sendiri lewat tombol <strong>Tambah Suara</strong>.</p>
          </details>
        </div>
        <div class="card-box" style="margin-top:1rem">
          <h3>Lapor Masalah / Saran ke Pengembang</h3>
          <p class="muted">Temukan kendala atau punya saran fitur? Kirimkan langsung ke tim pengembang.</p>
          <div class="field">
            <label for="laporJenis">Jenis Laporan</label>
            <select id="laporJenis">
              <option value="Masalah / Bug">Masalah / Bug</option>
              <option value="Saran Fitur">Saran Fitur</option>
              <option value="Pertanyaan">Pertanyaan</option>
            </select>
          </div>
          <div class="field">
            <label for="laporPesan">Pesan Anda</label>
            <textarea id="laporPesan" rows="3" placeholder="Tuliskan kendala atau saran Anda di sini..."></textarea>
          </div>
          <div class="row">
            <button type="button" class="btn btn-primary" id="btnKirimLapor">Kirim via Email</button>
            <button type="button" class="btn" id="btnSalinLapor">Salin Teks Laporan</button>
          </div>
          <small class="muted" style="display:block;margin-top:.5rem">Tombol <strong>Kirim via Email</strong> akan membuka aplikasi email perangkat Anda ke <strong>sittymaharani6@gmail.com</strong>. Jika perangkat belum memiliki aplikasi email, gunakan tombol <strong>Salin Teks Laporan</strong> lalu kirim secara manual.</small>
        </div>`;
      const buatTeksLapor = () => {
        const jenis = ($("#laporJenis") && $("#laporJenis").value) || "Masalah / Bug";
        const pesan = ($("#laporPesan") && $("#laporPesan").value.trim()) || "(belum diisi)";
        return `[${jenis}] Papan Komunikasi AAC\n\nPesan:\n${pesan}\n\nInfo Perangkat: ${navigator.userAgent}`;
      };
      $("#btnKirimLapor").onclick = () => {
        const jenis = ($("#laporJenis") && $("#laporJenis").value) || "Masalah";
        const bodyTxt = encodeURIComponent(buatTeksLapor());
        const subj = encodeURIComponent(`[AAC] ${jenis}`);
        window.location.href = `mailto:sittymaharani6@gmail.com?subject=${subj}&body=${bodyTxt}`;
      };
      $("#btnSalinLapor").onclick = () => {
        const txt = buatTeksLapor();
        if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => showToast("Teks laporan disalin ke clipboard!")).catch(() => uiPrompt("Salin laporan:", txt, "Salin Laporan"));
        else uiPrompt("Salin laporan:", txt, "Salin Laporan");
      };
    }
  }

  /* ===================== Pasang event ===================== */
  function wire() {
    document.querySelectorAll("[data-nav]").forEach((b) => b.onclick = () => show(b.dataset.nav));
    $("#btnHome").onclick = () => {
      if (papanFromShortcut) {
        papanFromShortcut = false;
        show("beranda");
      } else {
        show(role === "anak" ? "anak" : (role === "wali" || role === "terapis") ? "pend" : "beranda");
      }
    };
    $("#goAnak").onclick = () => butuhAnak(() => { role = "anak"; show("anak"); });
    $("#goPend").onclick = () => mintaAksesPendamping(() => { role = "wali"; tabPend = "kartu"; show("pend"); });
    const goTerapis = $("#goTerapis");
    if (goTerapis) goTerapis.onclick = () => {
      const akt = anakAktif();
      if ($("#terapisAnakKode")) $("#terapisAnakKode").value = (akt && akt.kode) || "";
      $("#terapisKode").value = "";
      $("#terapisErr").hidden = true;
      $("#dlgTerapis").showModal();
    };
    const terapisForm = $("#terapisForm");
    if (terapisForm) terapisForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const err = $("#terapisErr");
      err.hidden = true;
      const rawAnak = ($("#terapisAnakKode") ? $("#terapisAnakKode").value : "").trim().toUpperCase();
      const kodeAnak = S && S.normalKode ? S.normalKode(rawAnak) : rawAnak;
      const inviteKode = $("#terapisKode").value.trim().toUpperCase();
      if (!kodeAnak || !inviteKode) {
        err.textContent = "Masukkan Kode Anak dan Kode Undangan Terapis.";
        err.hidden = false;
        return;
      }

      const match = daftarAnak().find((k) =>
        k.kode === kodeAnak && k.terapisInvite && k.terapisInvite.active && k.terapisInvite.code === inviteKode
      );
      if (match) {
        LS.set("anakAktif", match.id);
        $("#dlgTerapis").close();
        role = "terapis";
        pinUnlocked = true;
        tabPend = "skor";
        resetIdleTimer();
        show("pend");
        return;
      }

      if (S && S.isConfigured()) {
        if (!S.isOnline()) {
          err.textContent = "Koneksi internet diperlukan untuk menghubungkan profil anak dari perangkat Wali.";
          err.hidden = false;
          return;
        }
        const submitBtn = terapisForm.querySelector('button[type="submit"]');
        const oldTxt = submitBtn ? submitBtn.textContent : "Masuk";
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Menghubungkan…"; }
        try {
          const res = await S.pullChild(kodeAnak, { inviteCode: inviteKode });
          if (res.ok && res.profile) {
            const srvInv = res.profile.terapisInvite || {};
            if (!srvInv.active || srvInv.code !== inviteKode) {
              err.textContent = "Kode Undangan Terapis tidak cocok atau sudah dicabut oleh Wali.";
              err.hidden = false;
              return;
            }
            const l = daftarAnak();
            let prof = l.find((x) => x.kode === res.profile.kode);
            const invObj = Object.assign({}, res.profile.terapisInvite || {}, { code: inviteKode, active: true });
            if (!prof) {
              const id = tambahAnak(res.profile.nama, res.profile.catatan, res.profile.kode, { terapisInvite: invObj });
              saveA(mergeChildData(getA(id), res.data, res.events || []), id, true);
              LS.set("anakAktif", id);
              recordLastSync(id);
            } else {
              prof.nama = res.profile.nama;
              prof.catatan = res.profile.catatan || prof.catatan || "";
              prof.terapisInvite = invObj;
              LS.set("anak", l);
              saveA(mergeChildData(getA(prof.id), res.data, res.events || []), prof.id, true);
              LS.set("anakAktif", prof.id);
              recordLastSync(prof.id);
            }
            $("#dlgTerapis").close();
            role = "terapis";
            pinUnlocked = true;
            tabPend = "skor";
            resetIdleTimer();
            show("pend");
            return;
          }
          err.textContent = res.msg || "Kode Anak atau Kode Undangan tidak valid.";
          err.hidden = false;
        } catch (ex) {
          err.textContent = "Gagal masuk: " + (ex && ex.message ? ex.message : String(ex));
          err.hidden = false;
        } finally {
          if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = oldTxt; }
        }
        return;
      }

      err.textContent = "Kode Anak atau Kode Undangan tidak valid atau sudah dicabut oleh Wali.";
      err.hidden = false;
    });
    $("#goPanduan").onclick = () => { tabPanduan = "wali"; renderPanduan(); show("panduan"); };
    if ($("#panduanBack")) $("#panduanBack").onclick = () => show(panduanReturnView || prevView || "beranda");
    $("#goPapan").onclick = () => { papanFromShortcut = false; role = "anak"; show("papan"); };
    $("#goGame").onclick = () => { show("game"); renderGameMenu(); kikiBicara("#gameBody .bubble", "Halo! Aku Kiki. Ayo main tebak gambar!"); };
    const goUcap = $("#goUcap");
    if (goUcap) {
      goUcap.hidden = false;
      goUcap.onclick = () => {
        if (LS.get("consentUcap", false)) mulaiLatihanUcap();
        else $("#dlgConsentUcap").showModal();
      };
    }
    $("#gameBack").onclick = () => { P.stopSpeech(); show("anak"); };
    $("#ucapBack").onclick = () => { stopUcapAll(); P.stopSpeech(); show("anak"); };
    $("#btnSetujuUcap").onclick = () => { LS.set("consentUcap", true); $("#dlgConsentUcap").close(); mulaiLatihanUcap(); };
    $("#btnSyncNow").onclick = () => syncAktifNow(true);
    $("#selAnak").onchange = (e) => { if (e.target.value) { LS.set("anakAktif", e.target.value); renderBeranda(); } };

    const salinBeranda = $("#btnSalinKodeBeranda");
    if (salinBeranda) salinBeranda.onclick = () => {
      const a = anakAktif(); if (!a || !a.kode) return;
      if (navigator.clipboard) navigator.clipboard.writeText(a.kode).then(() => showToast(`Kode "${a.kode}" disalin!`)).catch(() => uiPrompt("Salin kode:", a.kode, "Salin Kode"));
      else uiPrompt("Salin kode:", a.kode, "Salin Kode");
    };

    // B3.2: Lupa PIN memakai Kode Pemulihan (bukan soal penjumlahan)
    const lupaPin = $("#btnLupaPin");
    if (lupaPin) lupaPin.onclick = async () => {
      const input = await uiPrompt("Masukkan Kode Pemulihan 8 karakter yang dicatat saat membuat PIN (mis. ABCD-2345):", "", "Lupa PIN Pendamping");
      if (input === null) return;
      const clean = input.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const h = await hashStr(clean);
      if (h && h === LS.get("pendRecHash", "")) {
        LS.set("pinFails", 0); LS.set("pinLockUntil", 0);
        $("#dlgPin").close();
        bukaDialogPin("setup", () => { pinUnlocked = true; resetIdleTimer(); if (afterPin) { const cb = afterPin; afterPin = null; cb(); } });
      } else {
        await uiAlert("Kode pemulihan tidak cocok. Jika kode hilang, reset PIN hanya bisa dilakukan dengan menghapus data aplikasi di Pengaturan perangkat.", "Kode Tidak Cocok");
      }
    };

    $("#btnAnakBaru").onclick = () => { afterAnak = renderBeranda; $("#anakNama").value = ""; $("#anakCatatan").value = ""; if ($("#anakBawah2")) $("#anakBawah2").checked = false; if ($("#anakUsiaInfo")) $("#anakUsiaInfo").hidden = true; if ($("#anakConsent")) $("#anakConsent").checked = false; $("#dlgAnak").showModal(); };
    const chkBawah2 = $("#anakBawah2");
    if (chkBawah2) chkBawah2.onchange = (e) => { const inf = $("#anakUsiaInfo"); if (inf) inf.hidden = !e.target.checked; };
    $("#btnPantauKode").onclick = () => {
      if (S && !S.isOnline()) { uiAlert("Mode Pantau via Kode membutuhkan koneksi internet."); return; }
      $("#linkKode").value = ""; $("#linkMsg").textContent = ""; $("#dlgLink").showModal();
    };

    $("#anakForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const consent = $("#anakConsent");
      if (consent && !consent.checked) {
        uiAlert("Persetujuan orang tua/wali wajib dicentang sebelum data anak disimpan.");
        return;
      }
      const n = $("#anakNama").value.trim(); if (!n) return;
      tambahAnak(n, $("#anakCatatan").value, "", {
        bawah2Tahun: !!($("#anakBawah2") && $("#anakBawah2").checked),
        consentAt: Date.now()
      });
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
      uiAlert(`Berhasil terhubung ke identitas "${res.profile.nama}" (${res.profile.kode})!`);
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
        await uiPrompt("PIN tersimpan! Catat Kode Pemulihan ini jika suatu saat lupa PIN:", rec, "Kode Pemulihan PIN");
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

    const btnPinClose = $("#btnPinClose");
    if (btnPinClose) btnPinClose.onclick = () => { $("#dlgPin").close(); };

    const btnChildLock = $("#btnChildLock");
    if (btnChildLock) btnChildLock.onclick = async () => {
      await migrateLegacyPin();
      if (!hasPin()) {
        bukaDialogPin("setup", () => {
          setChildLocked(true);
          role = "anak";
          show("papan");
        });
      } else {
        setChildLocked(true);
        role = "anak";
        show("papan");
      }
    };

    const btnChildUnlock = $("#btnChildUnlock");
    if (btnChildUnlock) {
      let holdTimer = null;
      const cancelHold = () => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        btnChildUnlock.classList.remove("holding");
      };
      btnChildUnlock.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        cancelHold();
        btnChildUnlock.classList.add("holding");
        holdTimer = setTimeout(() => {
          holdTimer = null;
          btnChildUnlock.classList.remove("holding");
          bukaDialogPin("verify", () => {
            setChildLocked(false);
            pinUnlocked = true;
            resetIdleTimer();
            role = "wali";
            show("papan");
          });
        }, 3000);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
        btnChildUnlock.addEventListener(ev, cancelHold);
      });
    }
  }

  /* ===================== Onboarding Interaktif 4 Slide ===================== */
  let obIdx = 0;
  function renderObSlide() {
    const slides = document.querySelectorAll("#obSlides .ob-slide");
    const dots = document.querySelectorAll("#obDots .ob-dot");
    const last = slides.length - 1;
    slides.forEach((s, i) => { s.hidden = i !== obIdx; });
    dots.forEach((d, i) => {
      const active = i === obIdx;
      d.classList.toggle("on", active);
      if (active) d.setAttribute("aria-current", "step");
      else d.removeAttribute("aria-current");
    });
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
    if (isChildLocked()) {
      $("#splash").hidden = true;
      setChildLocked(true);
      role = "anak";
      show("papan");
      return;
    }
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
  /* ---------- Tutorial Interaktif (Spotlight Walkthrough Per Halaman) ---------- */
  const TUT_KEY_PREFIX = "pecs_tut_done_";
  const TUT_PAGES = {
    beranda: [
      {
        sel: ".hero-banner",
        title: "Profil Anak Aktif",
        desc: "Pilih profil anak yang sedang berlatih, tambah profil baru, atau pantau perkembangan anak dari perangkat lain menggunakan kode."
      },
      {
        sel: "#goAnak",
        title: "Mode Anak (Tanpa PIN)",
        desc: "Ketuk kartu ini agar anak dapat langsung berkomunikasi dengan kartu gambar dan suara, serta bermain latihan kosakata."
      },
      {
        sel: "#goPend",
        title: "Mode Wali (PIN 4 Angka)",
        desc: "Khusus orang tua atau wali untuk menambah kartu foto pribadi, mencatat observasi harian, mengatur latihan rumah, dan mengundang terapis."
      },
      {
        sel: "#goTerapis",
        title: "Mode Terapis",
        desc: "Masuk menggunakan kode undangan dari Wali untuk menentukan target 5–10 kata, memberi skor 0/1/2, dan menyusun laporan."
      },
      {
        sel: "#goPanduan",
        title: "Panduan & SOP",
        desc: "Buka halaman ini kapan saja untuk membaca panduan penggunaan bagi anak, wali, dan terapis, atau ketuk ? Tur di bilah atas untuk memutar ulang tur."
      }
    ],
    anak: [
      {
        sel: "#goPapan",
        title: "Papan Bicara",
        desc: "Ketuk kartu ini untuk membuka papan komunikasi gambar dan menyusun kalimat bersuara."
      },
      {
        sel: "#goGame",
        title: "Belajar & Main",
        desc: "Latihan 3 tahap bersama Kiki untuk mengenal kata, fungsi benda, dan kelompok kosakata."
      },
      {
        sel: "#goUcap",
        title: "Latihan Ucap",
        desc: "Dengar contoh pengucapan kata lalu rekam suara anak agar pendamping dapat memantau perkembangannya."
      },
      {
        sel: "#btnTurMenuAnak",
        title: "Putar Ulang Tur",
        desc: "Ketuk tombol Cara Pakai? kapan saja jika ingin melihat panduan Menu Anak ini lagi."
      }
    ],
    ucap: [
      {
        sel: "#uDengar",
        title: "Dengar Contoh",
        desc: "Ketuk tombol ini untuk mendengarkan contoh pengucapan kata."
      },
      {
        sel: "#uGiliran",
        title: "Giliranmu",
        desc: "Ketuk Giliranmu untuk mulai merekam suara anak saat menirukan kata."
      }
    ],
    papan: [
      {
        sel: ".strip",
        title: "Strip Kalimat & Bicara",
        desc: "Kartu yang diketuk tersusun di sini. Tekan tombol Bicara untuk membacakan seluruh kalimat atau simpan ke Favorit."
      },
      {
        sel: "#tabs",
        title: "Kategori Kosakata",
        desc: "Pindah kategori kartu gambar di sini (Kata Inti, Makanan, Minuman, Perasaan, dan lainnya)."
      },
      {
        sel: "#grid",
        title: "Papan Kartu Gambar",
        desc: "Ketuk kartu untuk menambahkan kata ke strip kalimat dan langsung mendengar suaranya."
      },
      {
        sel: "#btnEdit",
        title: "Mode Edit Kartu",
        desc: "Aktifkan Mode Edit untuk menambah kartu baru, mengganti foto nyata 1:1, atau merekam suara sendiri."
      },
      {
        sel: "#btnPrint",
        title: "Studio Cetak Kartu",
        desc: "Cetak papan fisik A4/A5 atau simpan ke PDF lokal dengan pilihan foto bawaan maupun foto custom Papan AAC."
      },
      {
        sel: "#btnChildLock",
        title: "Kunci Mode Anak",
        desc: "Kunci layar agar anak fokus berkomunikasi tanpa keluar halaman. Tahan tombol kunci 3 detik dan masukkan PIN Wali untuk membuka kembali."
      }
    ],
    wali: [
      {
        sel: "#pendTabs",
        title: "Menu Tab Mode Wali",
        desc: "Pindah antar tab Wali: Kartu & Papan, Observasi Harian, Latihan Rumah, Ringkasan Laporan, Studio Foto, dan Anak & Akses Terapis."
      },
      {
        sel: "#pendBody",
        title: "Area Kerja Wali",
        desc: "Kelola kartu personal anak, catat observasi harian, buat kode undangan terapis, dan atur sinkronisasi online dari sini."
      },
      {
        sel: "#btnTurPend",
        title: "Putar Ulang Tur",
        desc: "Ketuk tombol ? Tur kapan saja untuk mengulang panduan halaman Mode Wali ini."
      }
    ],
    terapis: [
      {
        sel: "#pendTabs",
        title: "Menu Tab Mode Terapis",
        desc: "Akses tab Skor & Laporan, Target & Skor 0/1/2, Level, serta Cetak & Suara untuk sesi terapi."
      },
      {
        sel: "#btnTerapisSync",
        title: "Sinkronisasi Data Anak",
        desc: "Tekan Sinkronkan Sekarang untuk mengirim catatan offline dan menarik pembaruan terbaru dari perangkat Wali."
      },
      {
        sel: "#pendBody",
        title: "Evaluasi & Laporan Terapis",
        desc: "Pilih 5–10 kata target, beri skor 0/1/2 tiap pertemuan, pantau grafik perkembangan, dan ekspor laporan."
      }
    ]
  };

  let tutPage = "beranda";
  let tutActiveSteps = [];
  let tutIndex = 0;
  let tutAutoTimer = null;

  function tutStorageKey(page) {
    return TUT_KEY_PREFIX + page;
  }

  function isTutDone(page) {
    return localStorage.getItem(tutStorageKey(page)) === "1";
  }

  function markTutDone(page) {
    localStorage.setItem(tutStorageKey(page), "1");
    if (page === "beranda") localStorage.setItem("pecs_tutorial_done", "1");
  }

  function isElementVisible(el) {
    if (!el || el.hidden) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function hideTutorialOverlayOnly() {
    if (tutAutoTimer) { clearTimeout(tutAutoTimer); tutAutoTimer = null; }
    const ov = $("#tutorialOverlay");
    if (ov) ov.hidden = true;
  }

  function updateTutorialPos() {
    const ov = $("#tutorialOverlay");
    if (!ov || ov.hidden) return;
    const step = tutActiveSteps[tutIndex];
    if (!step) return;
    const target = $(step.sel);
    if (!target || !isElementVisible(target)) return;

    const rect = target.getBoundingClientRect();
    const pad = 6;
    const spot = $("#tutorialSpotlight");
    const topPos = Math.max(4, rect.top - pad);
    const leftPos = Math.max(4, rect.left - pad);
    const maxH = Math.min(rect.height + pad * 2, window.innerHeight - topPos - 8);
    spot.style.top = topPos + "px";
    spot.style.left = leftPos + "px";
    spot.style.width = Math.min(rect.width + pad * 2, window.innerWidth - leftPos - 8) + "px";
    spot.style.height = Math.max(36, maxH) + "px";

    const card = $("#tutorialCard");
    const cardW = Math.min(340, window.innerWidth - 32);
    const cardH = card.offsetHeight || 190;
    let top = rect.bottom + 14;
    if (top + cardH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - cardH - 14);
    }
    if (top + cardH > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - cardH - 16);
    }
    const left = Math.min(Math.max(16, rect.left), window.innerWidth - cardW - 16);
    card.style.top = top + "px";
    card.style.left = left + "px";
  }

  function positionTutorialStep() {
    const ov = $("#tutorialOverlay");
    if (!ov || ov.hidden) return;
    const step = tutActiveSteps[tutIndex];
    if (!step) { closeTutorial(); return; }
    const target = $(step.sel);
    if (!target) { closeTutorial(); return; }

    target.scrollIntoView({ block: "center", behavior: "instant" });
    $("#tutStepBadge").textContent = `Langkah ${tutIndex + 1} dari ${tutActiveSteps.length}`;
    $("#tutTitle").textContent = step.title;
    $("#tutDesc").textContent = step.desc;
    $("#tutPrev").disabled = tutIndex === 0;
    $("#tutNext").textContent = tutIndex === tutActiveSteps.length - 1 ? "Selesai" : "Lanjut";
    updateTutorialPos();
  }

  function closeTutorial() {
    const ov = $("#tutorialOverlay");
    if (ov) ov.hidden = true;
    markTutDone(tutPage);
  }

  function startTutorial(page, force = false) {
    const targetPage = page || (currentView === "pend" ? (role === "terapis" ? "terapis" : "wali") : currentView);
    if (!TUT_PAGES[targetPage]) return;
    if (!force && isTutDone(targetPage)) return;
    const ov = $("#tutorialOverlay");
    if (!ov) return;
    const splash = $("#splash");
    if (!force && splash && !splash.hidden) return;
    if (!force && isChildLocked()) return;

    const steps = TUT_PAGES[targetPage].filter((s) => isElementVisible($(s.sel)));
    if (!steps.length) return;

    tutPage = targetPage;
    tutActiveSteps = steps;
    tutIndex = 0;
    ov.hidden = false;
    setTimeout(positionTutorialStep, 80);
  }

  function scheduleAutoTutorial(viewName) {
    if (tutAutoTimer) { clearTimeout(tutAutoTimer); tutAutoTimer = null; }
    let pageKey = "";
    if (viewName === "beranda") pageKey = "beranda";
    else if (viewName === "anak") pageKey = "anak";
    else if (viewName === "ucap") pageKey = "ucap";
    else if (viewName === "papan") pageKey = "papan";
    else if (viewName === "pend") pageKey = role === "terapis" ? "terapis" : "wali";
    if (!pageKey || isTutDone(pageKey)) return;
    tutAutoTimer = setTimeout(() => {
      tutAutoTimer = null;
      if (currentView !== viewName) return;
      startTutorial(pageKey, false);
    }, 450);
  }

  if ($("#btnTurBeranda")) {
    $("#btnTurBeranda").addEventListener("click", () => startTutorial("beranda", true));
  }
  if ($("#btnTurMenuAnak")) {
    $("#btnTurMenuAnak").addEventListener("click", () => startTutorial("anak", true));
  }
  if ($("#btnTurUcap")) {
    $("#btnTurUcap").addEventListener("click", () => startTutorial("ucap", true));
  }
  if ($("#btnTurPapan")) {
    $("#btnTurPapan").addEventListener("click", () => startTutorial("papan", true));
  }
  if ($("#btnTurPend")) {
    $("#btnTurPend").addEventListener("click", () => startTutorial(role === "terapis" ? "terapis" : "wali", true));
  }
  if ($("#tutSkip")) $("#tutSkip").addEventListener("click", closeTutorial);
  if ($("#tutPrev")) {
    $("#tutPrev").addEventListener("click", () => {
      if (tutIndex > 0) { tutIndex--; positionTutorialStep(); }
    });
  }
  if ($("#tutNext")) {
    $("#tutNext").addEventListener("click", () => {
      if (tutIndex < tutActiveSteps.length - 1) {
        tutIndex++;
        positionTutorialStep();
      } else {
        closeTutorial();
      }
    });
  }
  window.addEventListener("resize", updateTutorialPos);
  window.addEventListener("scroll", updateTutorialPos, { passive: true, capture: true });

  mulai();
})();
