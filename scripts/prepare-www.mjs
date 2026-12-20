// Menyalin file web ke folder www/ (yang dibungkus Capacitor menjadi APK).
import { cpSync, rmSync, mkdirSync, existsSync } from "node:fs";

const files = ["index.html", "style.css", "sync.js", "print-pdf.js", "app.js", "data.js", "belajar-data.js", "belajar.js", "studio.js", "manifest.webmanifest", "sw.js"];
rmSync("www", { recursive: true, force: true });
mkdirSync("www", { recursive: true });
for (const f of files) {
  if (!existsSync(f)) throw new Error("File tidak ditemukan: " + f);
  cpSync(f, "www/" + f);
}
cpSync("icons", "www/icons", { recursive: true });
if (existsSync("foto")) cpSync("foto", "www/foto", { recursive: true });
if (existsSync("assets")) cpSync("assets", "www/assets", { recursive: true });
console.log("www/ siap:", files.join(", "), "+ icons/ + assets/");
