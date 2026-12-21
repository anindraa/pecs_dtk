/* Service worker: membuat web bisa dibuka offline setelah dimuat sekali.
   Strategi: tampilkan dari cache dulu, perbarui di latar belakang (versi baru muncul pada pemuatan berikutnya). */
const CACHE = "papan-komunikasi-v13-tanpa-baris-inti";
const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "assets/fonts/fraunces-latin-700-normal.woff2",
  "sync.js",
  "print-pdf.js",
  "app.js",
  "data.js",
  "belajar-data.js",
  "belajar.js",
  "studio.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(e.request);
      const net = fetch(e.request)
        .then((res) => {
          if (res && res.ok) cache.put(e.request, res.clone());
          return res;
        })
        .catch(() => null);
      return hit || (await net) || cache.match("index.html");
    })
  );
});
