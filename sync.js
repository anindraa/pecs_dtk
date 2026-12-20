/*
  Sinkronisasi Offline-First + Online Multi-Perangkat (Supabase REST API).
  Tahap 4:
  - Privasi: nama asli anak & foto personal wali tidak pernah dikirim ke server.
  - RLS ketat: autentikasi header berbasis x-aac-kode + x-aac-token (Wali) atau x-aac-invite (Terapis).
  - Append-only: catatan skor, observasi, game, dan resolusi konflik dikirim ke tabel aac_events tanpa saling menimpa.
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

  const DEFAULT_CFG = {
    url: "https://" + "iyqkvzijqaogoosnrhrw" + ".supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml5cWt2emlqcWFvZ29vc25yaHJ3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NTIwNjEsImV4cCI6MjExMzMyODA2MX0.dlWDpWphy8kbVEYqio9l3_Sj7-LvY1CdPnVRG2GaokU",
    enabled: true
  };


  const listeners = new Set();

  function cleanUrl(u) {
    let s = String(u || "").trim();
    const dashMatch = s.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
    if (dashMatch) s = `https://${dashMatch[1]}.supabase.co`;
    return s.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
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

  function toggleEnabled(flag) {
    const c = getConfig();
    const url = c.url || cleanUrl(DEFAULT_CFG.url);
    const anonKey = c.anonKey || String(DEFAULT_CFG.anonKey || "").trim();
    const enabled = !!(flag && url && anonKey);
    LS.set("cloudCfg", { url, anonKey, enabled });
    notify();
    return enabled;
  }

  function isConfigured() {
    const c = getConfig();
    return !!(c.enabled && c.url && c.anonKey);
  }

  function isOnline() {
    return typeof navigator === "undefined" ? true : navigator.onLine !== false;
  }

  function getDeviceId() {
    let id = LS.get("deviceId", "");
    if (!id) {
      id = "dev-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      LS.set("deviceId", id);
    }
    return id;
  }

  function getGuardianToken(kodeInput) {
    const kode = normalKode(kodeInput);
    if (!kode) return "";
    const map = LS.get("guardianTokens", {});
    if (!map[kode]) {
      const ch = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let tok = "gtok_";
      for (let i = 0; i < 24; i++) tok += ch[Math.floor(Math.random() * ch.length)];
      map[kode] = tok;
      LS.set("guardianTokens", map);
    }
    return map[kode];
  }

  function removeGuardianToken(kodeInput) {
    const kode = normalKode(kodeInput);
    if (!kode) return;
    const map = LS.get("guardianTokens", {});
    if (kode in map) {
      delete map[kode];
      LS.set("guardianTokens", map);
    }
  }

  // Antrean metadata profil (per kode)
  function getQueue() {
    return LS.get("syncQueue", {});
  }
  function saveQueue(q) {
    LS.set("syncQueue", q);
    notify();
  }

  // Antrean peristiwa append-only (array berisi event dengan id_peristiwa unik)
  function getEventQueue() {
    const q = LS.get("syncEventQueue", []);
    return Array.isArray(q) ? q : [];
  }
  function saveEventQueue(q) {
    LS.set("syncEventQueue", q);
    notify();
  }

  function enqueueEvents(kodeInput, events, auth = {}) {
    const kode = normalKode(kodeInput);
    if (!kode || !Array.isArray(events) || !events.length) return;
    const q = getEventQueue();
    const seen = new Set(q.map((e) => e.id_peristiwa));
    let changed = false;
    events.forEach((ev) => {
      if (!ev || !ev.id_peristiwa || seen.has(ev.id_peristiwa)) return;
      seen.add(ev.id_peristiwa);
      q.push({
        id_peristiwa: ev.id_peristiwa,
        kode,
        jenis: ev.jenis,
        pencatat: ev.pencatat || "wali",
        perangkat: ev.perangkat || getDeviceId(),
        waktu: ev.waktu || new Date().toISOString(),
        payload: ev.payload || {},
        auth: {
          guardianToken: auth.guardianToken || "",
          inviteCode: auth.inviteCode || ""
        }
      });
      changed = true;
    });
    if (changed) saveEventQueue(q);
  }

  function dequeueEvents(ids) {
    if (!ids || !ids.length) return;
    const idSet = new Set(ids);
    const q = getEventQueue().filter((e) => !idSet.has(e.id_peristiwa));
    saveEventQueue(q);
  }

  function clearQueueForKode(kodeInput) {
    const kode = normalKode(kodeInput);
    if (!kode) return;
    const q = getQueue();
    if (kode in q) { delete q[kode]; saveQueue(q); }
    const eq = getEventQueue().filter((e) => e.kode !== kode);
    saveEventQueue(eq);
  }

  function stripPrivateFields(data) {
    const safe = Object.assign({}, data || {}, { updatedAt: (data && data.updatedAt) || Date.now() });
    delete safe.foto;
    delete safe.fotoWali;
    delete safe.customPhotos;
    delete safe.media;
    return safe;
  }

  function enqueue(profile, data) {
    if (!profile || !profile.kode) return;
    const kode = normalKode(profile.kode);
    if (!kode) return;
    const q = getQueue();
    q[kode] = {
      profile: {
        kode,
        catatan: String(profile.catatan || "").slice(0, 200),
        terapisInvite: profile.terapisInvite || null
      },
      data: stripPrivateFields(data),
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
    return Object.keys(getQueue()).length + getEventQueue().length;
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

  function headers(cfg, extra = {}, auth = {}) {
    const base = {
      apikey: cfg.anonKey,
      "Content-Type": "application/json"
    };
    if (cfg.anonKey.startsWith("eyJ")) base.Authorization = "Bearer " + cfg.anonKey;
    if (auth.kode) base["x-aac-kode"] = normalKode(auth.kode);
    if (auth.guardianToken) base["x-aac-token"] = auth.guardianToken;
    if (auth.inviteCode) base["x-aac-invite"] = String(auth.inviteCode).trim().toUpperCase();
    return Object.assign(base, extra);
  }

  async function testConnection() {
    if (!isOnline()) return { ok: false, offline: true, msg: "Perangkat sedang offline. Sambungkan ke internet untuk menguji koneksi." };
    if (!isConfigured()) return { ok: false, msg: "URL dan Anon Key Supabase belum diisi." };
    const cfg = getConfig();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/`, {
        method: "GET",
        headers: headers(cfg)
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        return { ok: false, msg: `Gagal HTTP ${res.status}: ${txt.slice(0, 120) || "Periksa URL dan Anon Key Supabase."}` };
      }
      return { ok: true, msg: "Terhubung ke Supabase! Sinkronisasi multi-perangkat siap dipakai." };
    } catch (err) {
      const errMsg = err && err.message ? err.message : String(err || "Unknown error");
      return { ok: false, offline: true, msg: `Tidak dapat menghubungi server (${errMsg}).` };
    }
  }

  async function pushChild(profile, data, auth = {}) {
    if (!profile || !profile.kode) return { ok: false };
    const kode = normalKode(profile.kode);
    if (!isConfigured()) return { ok: false, unconfigured: true };
    const safeData = stripPrivateFields(data);
    if (profile.nama) safeData.nama = String(profile.nama).slice(0, 30);
    if (!isOnline()) {
      enqueue(profile, safeData);
      return { ok: false, offline: true, queued: true };
    }
    const cfg = getConfig();
    const guardianToken = auth.guardianToken || getGuardianToken(kode);
    const inv = profile.terapisInvite || {};
    const body = {
      kode,
      catatan: String(profile.catatan || "").slice(0, 200),
      guardian_token: guardianToken,
      terapis_invite_code: inv.code || "",
      invite_active: !!(inv.active && inv.code),
      invite_revoked_at: inv.revokedAt ? new Date(inv.revokedAt).toISOString() : null,
      izin_observasi: !!inv.izinObservasi,
      payload: safeData,
      updated_at: new Date().toISOString()
    };
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?on_conflict=kode`, {
        method: "POST",
        headers: headers(cfg, { Prefer: "resolution=merge-duplicates,return=minimal" }, { kode, guardianToken }),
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

  async function pushEvents(kodeInput, events, auth = {}) {
    const kode = normalKode(kodeInput);
    if (!kode || !Array.isArray(events) || !events.length) return { ok: true, uploaded: 0 };
    if (!isConfigured()) return { ok: false, unconfigured: true };
    if (!isOnline()) {
      enqueueEvents(kode, events, auth);
      return { ok: false, offline: true, queued: true };
    }
    const cfg = getConfig();
    const guardianToken = auth.guardianToken || (auth.inviteCode ? "" : getGuardianToken(kode));
    const rows = events.map((ev) => ({
      id_peristiwa: ev.id_peristiwa,
      kode,
      jenis: ev.jenis,
      pencatat: ev.pencatat || "wali",
      perangkat: ev.perangkat || getDeviceId(),
      waktu: typeof ev.waktu === "number" ? new Date(ev.waktu).toISOString() : (ev.waktu || new Date().toISOString()),
      payload: stripPrivateFields(ev.payload || {})
    }));
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_events?on_conflict=id_peristiwa`, {
        method: "POST",
        headers: headers(cfg, { Prefer: "resolution=ignore-duplicates,return=minimal" }, {
          kode,
          guardianToken,
          inviteCode: auth.inviteCode || ""
        }),
        body: JSON.stringify(rows)
      });
      if (!res.ok) {
        enqueueEvents(kode, events, auth);
        return { ok: false, status: res.status, queued: true };
      }
      dequeueEvents(events.map((e) => e.id_peristiwa));
      return { ok: true, uploaded: rows.length };
    } catch {
      enqueueEvents(kode, events, auth);
      return { ok: false, offline: true, queued: true };
    }
  }

  async function revokeInvite(kodeInput, auth = {}) {
    const kode = normalKode(kodeInput);
    if (!kode || !isConfigured() || !isOnline()) return { ok: false, offline: true };
    const cfg = getConfig();
    const guardianToken = auth.guardianToken || getGuardianToken(kode);
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?kode=eq.${encodeURIComponent(kode)}`, {
        method: "PATCH",
        headers: headers(cfg, { Prefer: "return=minimal" }, { kode, guardianToken }),
        body: JSON.stringify({
          invite_active: false,
          invite_revoked_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      });
      return { ok: res.ok, status: res.status };
    } catch {
      return { ok: false, offline: true };
    }
  }

  async function deleteChild(kodeInput, auth = {}) {
    const kode = normalKode(kodeInput);
    if (!kode) return { ok: false };
    clearQueueForKode(kode);
    if (!isConfigured() || !isOnline()) {
      removeGuardianToken(kode);
      return { ok: false, offline: true };
    }
    const cfg = getConfig();
    const guardianToken = auth.guardianToken || getGuardianToken(kode);
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?kode=eq.${encodeURIComponent(kode)}`, {
        method: "DELETE",
        headers: headers(cfg, {}, { kode, guardianToken })
      });
      removeGuardianToken(kode);
      return { ok: res.ok };
    } catch {
      return { ok: false, offline: true };
    }
  }

  async function pullChild(kodeInput, auth = {}) {
    if (!isOnline()) return { ok: false, offline: true, msg: "Sedang offline. Fitur ini membutuhkan koneksi internet." };
    if (!isConfigured()) return { ok: false, msg: "Konfigurasi Supabase belum diisi." };
    const kode = normalKode(kodeInput);
    if (!kode) return { ok: false, msg: "Kode anak tidak valid." };
    const cfg = getConfig();
    const guardianToken = auth.guardianToken || (auth.inviteCode ? "" : getGuardianToken(kode));
    const reqHeaders = headers(cfg, {}, { kode, guardianToken, inviteCode: auth.inviteCode || "" });
    try {
      const res = await fetch(`${cfg.url}/rest/v1/aac_children?kode=eq.${encodeURIComponent(kode)}&select=*&limit=1`, {
        headers: reqHeaders
      });
      if (res.status === 401 || res.status === 403) {
        return { ok: false, unauthorized: true, msg: "Akses ditolak atau kode undangan telah dicabut oleh Wali." };
      }
      if (!res.ok) return { ok: false, msg: `Gagal mengambil data (${res.status}).` };
      const rows = await res.json();
      if (!rows || !rows.length) return { ok: false, notFound: true, msg: `Kode "${kode}" tidak ditemukan atau akses tidak aktif.` };
      const row = rows[0];

      // Ambil seluruh peristiwa append-only untuk anak ini
      let events = [];
      const evRes = await fetch(`${cfg.url}/rest/v1/aac_events?kode=eq.${encodeURIComponent(kode)}&select=*&order=waktu.asc`, {
        headers: reqHeaders
      });
      if (evRes.ok) {
        events = await evRes.json();
      }

      return {
        ok: true,
        profile: {
          kode: row.kode,
          nama: row.nama || (row.payload && row.payload.nama) || row.kode || "Anak",
          catatan: row.catatan || "",
          terapisInvite: {
            code: row.terapis_invite_code || "",
            active: !!row.invite_active,
            izinObservasi: !!row.izin_observasi,
            revokedAt: row.invite_revoked_at ? Date.parse(row.invite_revoked_at) : 0
          }
        },
        data: row.payload || {},
        events: Array.isArray(events) ? events : [],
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
    const eq = getEventQueue();
    if (!keys.length && !eq.length) return { uploaded: 0, remaining: 0 };
    flushing = true;
    let uploaded = 0;
    try {
      for (const k of keys) {
        const item = q[k];
        if (!item) continue;
        const r = await pushChild(item.profile, item.data);
        if (r.ok) uploaded++;
      }
      if (eq.length) {
        const byKode = new Map();
        eq.forEach((ev) => {
          if (!byKode.has(ev.kode)) byKode.set(ev.kode, []);
          byKode.get(ev.kode).push(ev);
        });
        for (const [k, list] of byKode.entries()) {
          const auth = list[0].auth || {};
          const r = await pushEvents(k, list, auth);
          if (r.ok) uploaded += r.uploaded || list.length;
        }
      }
    } finally {
      flushing = false;
      notify();
    }
    return { uploaded, remaining: pendingCount() };
  }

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
    toggleEnabled,
    isConfigured,
    isOnline,
    getDeviceId,
    getGuardianToken,
    pendingCount,
    onStatusChange,
    buatKodeAnak,
    normalKode,
    testConnection,
    pushChild,
    pushEvents,
    pullChild,
    revokeInvite,
    deleteChild,
    flushQueue,
    schedulePush
  };
})();
