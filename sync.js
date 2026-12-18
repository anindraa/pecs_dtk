/*
  Sinkronisasi Offline-First + Online Multi-Perangkat (Supabase REST API).
  - Saat offline: semua data tetap tersimpan lokal dan masuk antrean pending (`syncQueue`).
  - Saat jaringan kembali online: antrean otomatis diunggah ke Supabase tanpa mengganggu pemakaian AAC.
  - Fitur yang membutuhkan internet (Pantau via Kode / Sinkronkan) otomatis mendeteksi status jaringan.
*/
(() => {
  "use strict";

  const PREFIX = "papan:";
  const LS = {
    get(k, d) {
      try { const v = localStorage.getItem(PREFIX + k); return v === null ? d : JSON.parse(v); }
      catch { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); }
      catch { /* abaikan */ }
    }
  };

  // Sinkronisasi online bersifat OPT-IN demi keamanan data anak (B4.1).
  // Pendamping dapat mengaktifkan sinkronisasi & memasukkan kredensial Supabase di Pendamping > Anak & Online.
  const DEFAULT_CFG = { url: "", anonKey: "", enabled: false };
  const listeners = new Set();

  function cleanUrl(u) {
    return String(u || "").trim().replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
  }

  function getConfig() {
    const saved = LS.get("cloudCfg", null);
    const url = cleanUrl((saved && saved.url) || DEFAULT_CFG.url || "");
    const anonKey = ((saved && saved.anonKey) || DEFAULT_CFG.anonKey || "").trim();
    const enabled = saved ? !!saved.enabled : !!DEFAULT_CFG.enabled;
    return { url, anonKey, enabled };
  }

  function setConfig(url, anonKey, enabled = true) {
    const cu = cleanUrl(url);
    const ck = String(anonKey || "").trim();
    LS.set("cloudCfg", { url: cu, anonKey: ck, enabled: !!(enabled && cu && ck) });
    notify();
  }

  function isConfigured() {
    const c = getConfig();
    return !!(c.enabled && c.url && c.anonKey);
  }

  function isOnline() {
    return typeof navigator === "undefined" ? true : navigator.onLine !== false;
  }

  function getQueue() {
    return LS.get("syncQueue", {});
  }
  function saveQueue(q) {
    LS.set("syncQueue", q);
    notify();
  }
  function enqueue(profile, data) {
    if (!profile || !profile.kode) return;
    const kode = normalKode(profile.kode);
    if (!kode) return;
    const q = getQueue();
    q[kode] = {
      profile: { kode, nama: String(profile.nama || "Anak").slice(0, 40), catatan: String(profile.catatan || "").slice(0, 200) },
      data: Object.assign({}, data, { updatedAt: data.updatedAt || Date.now() }),
      queuedAt: Date.now()
    };
    saveQueue(q);
  }
  function dequeue(kode) {
    const k = normalKode(kode);
    const q = getQueue();
    if (k in q) { delete q[k]; saveQueue(q); }
  }
  function pendingCount() {
    return Object.keys(getQueue()).length;
  }

  function notify() {
    const info = {
      configured: isConfigured(),
      online: isOnline(),
      pending: pendingCount()
    };
    listeners.forEach((fn) => { try { fn(info); } catch { /* abaikan */ } });
  }
  function onStatusChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function buatKodeAnak() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "AAC-";
    for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function normalKode(kode) {
    const clean = String(kode || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return "";
    if (clean.startsWith("AAC") && clean.length >= 7) return "AAC-" + clean.slice(3, 7);
    if (clean.length === 4) return "AAC-" + clean;
    return clean;
  }

  function headers(cfg, extra = {}) {
    const base = {
      apikey: cfg.anonKey,
      "Content-Type": "application/json"
    };
    // Key JWT lama (eyJ...) membutuhkan header Authorization Bearer; key sb_publishable_ cukup apikey.
    if (cfg.anonKey.startsWith("eyJ")) base.Authorization = "Bearer " + cfg.anonKey;
    return Object.assign(base, extra);
  }

  async function testConnection() {
    if (!isOnline()) return { ok: false, offline: true, msg: "Perangkat sedang offline. Sambungkan ke internet untuk menguji koneksi." };
    if (!isConfigured()) return { ok: false, msg: "URL dan Anon Key Supabase belum diisi." };
    const cfg = getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?select=kode&limit=1`, {
        headers: headers(cfg)
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        return { ok: false, msg: `Gagal (${res.status}): ${txt.slice(0, 120) || "Periksa URL, Key, dan tabel aac_children."}` };
      }
      return { ok: true, msg: "Terhubung ke Supabase! Sinkronisasi multi-perangkat siap dipakai." };
    } catch {
      return { ok: false, offline: true, msg: "Tidak dapat menghubungi server (periksa koneksi internet)." };
    }
  }

  async function pushChild(profile, data) {
    if (!profile || !profile.kode) return { ok: false };
    const kode = normalKode(profile.kode);
    if (!isConfigured()) return { ok: false, unconfigured: true };
    // Privasi (A): jangan pernah mengirim metadata rekaman suara anak ke server online
    const safeData = Object.assign({}, data, { updatedAt: data.updatedAt || Date.now() });
    delete safeData.rekaman;
    if (!isOnline()) {
      enqueue(profile, safeData);
      return { ok: false, offline: true, queued: true };
    }
    const cfg = getConfig();
    const body = {
      kode,
      nama: String(profile.nama || "Anak").slice(0, 40),
      catatan: String(profile.catatan || "").slice(0, 200),
      payload: safeData,
      updated_at: new Date().toISOString()
    };
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?on_conflict=kode`, {
        method: "POST",
        headers: headers(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }),
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        enqueue(profile, safeData);
        return { ok: false, status: res.status, queued: true };
      }
      dequeue(kode);
      return { ok: true, updatedAt: safeData.updatedAt };
    } catch {
      enqueue(profile, safeData);
      return { ok: false, offline: true, queued: true };
    }
  }

  async function deleteChild(kodeInput) {
    if (!isConfigured() || !isOnline()) return { ok: false, offline: true };
    const kode = normalKode(kodeInput);
    if (!kode) return { ok: false };
    const cfg = getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?kode=eq.${encodeURIComponent(kode)}`, {
        method: "DELETE",
        headers: headers(cfg)
      });
      dequeue(kode);
      return { ok: res.ok };
    } catch {
      return { ok: false, offline: true };
    }
  }

  async function pullChild(kodeInput) {
    if (!isOnline()) return { ok: false, offline: true, msg: "Sedang offline. Fitur ini membutuhkan koneksi internet." };
    if (!isConfigured()) return { ok: false, msg: "Konfigurasi Supabase belum diisi." };
    const kode = normalKode(kodeInput);
    if (!kode) return { ok: false, msg: "Kode anak tidak valid." };
    const cfg = getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?kode=eq.${encodeURIComponent(kode)}&select=*&limit=1`, {
        headers: headers(cfg)
      });
      if (!res.ok) return { ok: false, msg: `Gagal mengambil data (${res.status}).` };
      const rows = await res.json();
      if (!rows || !rows.length) return { ok: false, notFound: true, msg: `Kode "${kode}" tidak ditemukan di server.` };
      const row = rows[0];
      return {
        ok: true,
        profile: { kode: row.kode, nama: row.nama, catatan: row.catatan || "" },
        data: row.payload || {},
        updatedAt: row.updated_at ? Date.parse(row.updated_at) : Date.now()
      };
    } catch {
      return { ok: false, offline: true, msg: "Tidak bisa terhubung ke internet." };
    }
  }

  let flushing = false;
  async function flushQueue() {
    if (flushing || !isConfigured() || !isOnline()) return { uploaded: 0, remaining: pendingCount() };
    const q = getQueue();
    const keys = Object.keys(q);
    if (!keys.length) return { uploaded: 0, remaining: 0 };
    flushing = true;
    let uploaded = 0;
    try {
      for (const k of keys) {
        const item = q[k];
        if (!item) continue;
        const r = await pushChild(item.profile, item.data);
        if (r.ok) uploaded++;
      }
    } finally {
      flushing = false;
      notify();
    }
    return { uploaded, remaining: pendingCount() };
  }

  // Debounce push per kode agar tidak spam request; saat offline langsung masuk antrean lokal
  const timers = {};
  function schedulePush(profile, data) {
    if (!isConfigured() || !profile || !profile.kode) return;
    if (!isOnline()) {
      enqueue(profile, data);
      return;
    }
    const key = normalKode(profile.kode);
    clearTimeout(timers[key]);
    timers[key] = setTimeout(() => { pushChild(profile, data); }, 1200);
  }

  if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
      notify();
      flushQueue();
    });
    window.addEventListener("offline", () => {
      notify();
    });
  }

  window.AAC_SYNC = {
    getConfig,
    setConfig,
    isConfigured,
    isOnline,
    pendingCount,
    onStatusChange,
    buatKodeAnak,
    normalKode,
    testConnection,
    pushChild,
    pullChild,
    deleteChild,
    flushQueue,
    schedulePush
  };
})();
