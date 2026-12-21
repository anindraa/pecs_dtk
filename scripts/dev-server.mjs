import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT) || 8080;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "www");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon"
};

// Studio Rekam menyimpan file suara langsung ke assets/Suara (hanya dari komputer ini, bukan dari HP lain).
const PROJECT = path.resolve(ROOT, "..");
const SUARA_DIRS = [path.join(PROJECT, "assets", "Suara"), path.join(ROOT, "assets", "Suara")];
const LOKAL = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
function tulisIndeks() {
  const idx = {};
  for (const f of fs.readdirSync(SUARA_DIRS[0])) {
    if (/\.(wav|mp3|ogg)$/i.test(f)) idx[f.replace(/\.[^.]+$/, "")] = "assets/Suara/" + f;
  }
  for (const dir of SUARA_DIRS) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.json"), JSON.stringify(idx, null, 1));
  }
}
function tanganiSuara(req, res) {
  const id = decodeURIComponent((req.url || "").split("?")[0].slice("/api/suara/".length));
  const ok = (code, msg) => { res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" }); res.end(msg); };
  if (!LOKAL.has(req.socket.remoteAddress)) return ok(403, "Hanya dari komputer ini");
  if (!/^[a-z0-9_-]{1,120}$/.test(id)) return ok(400, "ID tidak valid");
  fs.mkdirSync(SUARA_DIRS[0], { recursive: true });
  if (req.method === "DELETE") {
    for (const dir of SUARA_DIRS) fs.rmSync(path.join(dir, id + ".wav"), { force: true });
    tulisIndeks();
    return ok(200, "dihapus");
  }
  const chunks = []; let size = 0;
  req.on("data", (c) => { size += c.length; if (size > 3_000_000) { req.destroy(); } else chunks.push(c); });
  req.on("end", () => {
    if (size > 3_000_000 || !size) return ok(400, "Ukuran tidak valid");
    for (const dir of SUARA_DIRS) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, id + ".wav"), Buffer.concat(chunks)); }
    tulisIndeks();
    ok(200, "tersimpan");
  });
}

const server = http.createServer((req, res) => {
  if ((req.url || "").startsWith("/api/suara/") && (req.method === "POST" || req.method === "DELETE")) return tanganiSuara(req, res);
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, "");
  let filePath = path.join(ROOT, safePath === "/" ? "index.html" : safePath);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`Buka di HP (1 Wi-Fi / Hotspot): http://${net.address}:${PORT}`);
      }
    }
  }
});
