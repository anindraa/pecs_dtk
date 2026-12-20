/*
 * Generator PDF Lokal Offline (Murni JavaScript, tanpa dependensi eksternal / CDN).
 * Merender setiap halaman cetak (A4/A5, portrait/landscape, margin jilid, tab bernomor,
 * foto object-fit: contain, label teks, garis potong, mode hemat tinta) ke canvas
 * lalu membungkusnya menjadi berkas PDF 1.4 biner yang kompatibel dengan browser & Android WebView/APK.
 */
(function () {
  "use strict";

  const PAGE_MM = {
    a4: { w: 210, h: 297 },
    a5: { w: 148, h: 210 }
  };

  function blobToDataUrl(blob) {
    return new Promise((resolve) => {
      if (!blob || !blob.size) { resolve(null); return; }
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      try {
        reader.readAsDataURL(blob);
      } catch {
        resolve(null);
      }
    });
  }

  function xhrLoadBlob(url) {
    return new Promise((resolve) => {
      try {
        const xhr = new XMLHttpRequest();
        xhr.open("GET", url, true);
        xhr.responseType = "blob";
        xhr.onload = () => {
          const ok = (xhr.status >= 200 && xhr.status < 300) || xhr.status === 0;
          if (ok && xhr.response && xhr.response.size > 0) resolve(xhr.response);
          else resolve(null);
        };
        xhr.onerror = () => resolve(null);
        xhr.ontimeout = () => resolve(null);
        xhr.send();
      } catch {
        resolve(null);
      }
    });
  }

  function isImageCanvasSafe(img) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    try {
      const c = document.createElement("canvas");
      c.width = 2;
      c.height = 2;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, 2, 2);
      c.toDataURL("image/png");
      return true;
    } catch {
      return false;
    }
  }

  function loadImgElement(url, useCors) {
    return new Promise((resolve) => {
      const img = new Image();
      if (useCors) img.crossOrigin = "anonymous";
      img.onload = async () => {
        try {
          if (typeof img.decode === "function") await img.decode();
        } catch {
          // Abaikan jika decode() ditolak; gambar sudah onload
        }
        resolve(img.naturalWidth > 0 ? img : null);
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async function resolveSafeDataUrl(src, cache) {
    if (!src) return null;
    if (cache && cache.has(src)) return cache.get(src);
    if (src.startsWith("data:")) {
      if (cache) cache.set(src, src);
      return src;
    }

    // 1. Muat lewat fetch(url) -> blob() -> FileReader.readAsDataURL()
    try {
      const res = await fetch(src);
      if (res.ok || res.status === 0) {
        const blob = await res.blob();
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl) {
          if (cache) cache.set(src, dataUrl);
          return dataUrl;
        }
      }
    } catch {
      // Lanjut ke fallback XHR (berguna pada file:// dan Android WebView)
    }

    // 2. Fallback XMLHttpRequest -> Blob -> FileReader.readAsDataURL()
    const xhrBlob = await xhrLoadBlob(src);
    if (xhrBlob) {
      const dataUrl = await blobToDataUrl(xhrBlob);
      if (dataUrl) {
        if (cache) cache.set(src, dataUrl);
        return dataUrl;
      }
    }

    if (cache) cache.set(src, null);
    return null;
  }

  async function loadImage(src, cache) {
    if (!src) return null;

    // Utamakan Data URL agar gambar 100% aman digambar ke canvas (anti tainted canvas)
    const dataUrl = await resolveSafeDataUrl(src, cache);
    if (dataUrl) {
      const img = await loadImgElement(dataUrl, false);
      if (img) return { img, revoke: null };
    }

    // Fallback aman untuk blob: URL atau gambar yang mendukung CORS
    if (src.startsWith("blob:")) {
      const imgBlob = await loadImgElement(src, false);
      if (imgBlob && isImageCanvasSafe(imgBlob)) return { img: imgBlob, revoke: null };
    }

    const isFileProto = typeof location !== "undefined" && location.protocol === "file:";
    if (!isFileProto) {
      const imgCors = await loadImgElement(src, true);
      if (imgCors && isImageCanvasSafe(imgCors)) return { img: imgCors, revoke: null };
    }

    const imgPlain = await loadImgElement(src, false);
    if (imgPlain && isImageCanvasSafe(imgPlain)) return { img: imgPlain, revoke: null };

    return null;
  }

  function wrapText(ctx, text, maxW) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [""];
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + " " + words[i];
      if (ctx.measureText(test).width <= maxW) {
        cur = test;
      } else {
        lines.push(cur);
        cur = words[i];
      }
    }
    lines.push(cur);
    return lines.slice(0, 2);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function hexToSoftTint(hex, ratio = 0.14) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return "#eef6fb";
    const num = parseInt(m[1], 16);
    const r = Math.round(255 * (1 - ratio) + ((num >> 16) & 255) * ratio);
    const g = Math.round(255 * (1 - ratio) + ((num >> 8) & 255) * ratio);
    const b = Math.round(255 * (1 - ratio) + (num & 255) * ratio);
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawCoverSquareImage(ctx, img, x, y, w, h, inkSaver, radius = 0) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const side = Math.min(w, h);
    if (side <= 0) return;
    const bx = x + (w - side) / 2;
    const by = y + (h - side) / 2;
    const srcSide = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - srcSide) / 2;
    const sy = (img.naturalHeight - srcSide) / 2;
    ctx.save();
    try {
      if (radius > 0) {
        roundRectPath(ctx, bx, by, side, side, radius);
        ctx.clip();
      }
      if (inkSaver) ctx.filter = "grayscale(100%) contrast(1.08)";
      ctx.drawImage(img, sx, sy, srcSide, srcSide, bx, by, side, side);
    } catch {
      // Abaikan jika gambar tidak bisa digambar ke canvas
    }
    ctx.restore();
  }

  async function renderPageToJpeg(page, cfg, scalePxPerMm, imgCache) {
    const base = PAGE_MM[cfg.paper] || PAGE_MM.a4;
    const wMm = cfg.orientation === "landscape" ? base.h : base.w;
    const hMm = cfg.orientation === "landscape" ? base.w : base.h;

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(wMm * scalePxPerMm);
    canvas.height = Math.round(hMm * scalePxPerMm);
    const ctx = canvas.getContext("2d");

    // Latar putih bersih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const mm = (v) => v * scalePxPerMm;
    const marginBind = Number(cfg.marginBind || 0);
    const pad = 8;
    const left = mm(pad + marginBind);
    const top = mm(pad);
    const usableW = canvas.width - left - mm(pad);
    const usableH = canvas.height - top - mm(pad);

    const headAccent = cfg.inkSaver ? "#333333" : (page.frameColor || cfg.frameColor || "#1d6fb8");

    // Header halaman: pil tab membulat lembut dengan warna kategori lembut
    const headerH = mm(11.5);
    const softBg = cfg.inkSaver ? "#f3f4f6" : hexToSoftTint(headAccent, 0.13);
    const softBorder = cfg.inkSaver ? "#d1d5db" : hexToSoftTint(headAccent, 0.38);

    // Garis pemisah tipis di bawah header
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = mm(0.3);
    ctx.beginPath();
    ctx.moveTo(left, top + headerH);
    ctx.lineTo(left + usableW, top + headerH);
    ctx.stroke();

    // Pil tab membulat lembut
    const pillText = page.tabLabel || `Hal ${page.pageNum}`;
    ctx.font = `bold ${mm(3.7)}px sans-serif`;
    const dotR = mm(1.25);
    const pillPadX = mm(3.6);
    const pillH = mm(8.4);
    const pillY = top + (headerH - pillH) / 2 - mm(0.4);
    const pillW = Math.min(usableW * 0.65, ctx.measureText(pillText).width + pillPadX * 2 + dotR * 2 + mm(2.2));
    roundRectPath(ctx, left, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = softBg;
    ctx.fill();
    ctx.strokeStyle = softBorder;
    ctx.lineWidth = mm(0.4);
    ctx.stroke();

    // Titik warna kategori di dalam pil
    ctx.beginPath();
    ctx.arc(left + pillPadX + dotR, pillY + pillH / 2, dotR, 0, Math.PI * 2);
    ctx.fillStyle = headAccent;
    ctx.fill();

    // Label pil ringkas (mis. Beranda / Tab 1 · Perasaan)
    ctx.fillStyle = "#1e293b";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(pillText, left + pillPadX + dotR * 2 + mm(2), pillY + pillH / 2);

    // Subjudul singkat opsional (jika ada)
    if (page.title) {
      ctx.fillStyle = "#475467";
      ctx.font = `600 ${mm(3.4)}px sans-serif`;
      ctx.textAlign = "left";
      ctx.fillText(page.title, left + pillW + mm(3.2), pillY + pillH / 2);
    }

    // Penanda halaman / Beranda di kanan
    if (page.homeRef) {
      ctx.fillStyle = "#64748b";
      ctx.font = `600 ${mm(3.1)}px sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText(page.homeRef, left + usableW - mm(1), pillY + pillH / 2);
    }

    let curY = top + headerH + mm(3);
    let remH = usableH - headerH - mm(3);

    // Strip inti opsional di halaman folder
    if (page.coreStrip && page.coreStrip.length) {
      const stripH = mm(22);
      const sCols = page.coreStrip.length;
      const gap = mm(2);
      const sw = (usableW - gap * (sCols - 1)) / sCols;
      for (let i = 0; i < sCols; i++) {
        const sc = page.coreStrip[i];
        const sx = left + i * (sw + gap);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx, curY, sw, stripH);
        ctx.strokeStyle = cfg.inkSaver ? "#666666" : (sc.frameColor || "#94a3b8");
        ctx.lineWidth = mm(0.45);
        ctx.strokeRect(sx, curY, sw, stripH);
        const loaded = await loadImage(sc.imgSrc, imgCache);
        if (loaded && loaded.img) {
          drawCoverSquareImage(ctx, loaded.img, sx + mm(1), curY + mm(1), sw - mm(2), stripH - mm(6.5), cfg.inkSaver, mm(1.2));
          if (loaded.revoke) loaded.revoke();
        }
        ctx.fillStyle = "#111827";
        ctx.font = `bold ${mm(2.8)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(sc.label, sx + sw / 2, curY + stripH - mm(1));
      }
      curY += stripH + mm(3);
      remH -= stripH + mm(3);
    }

    // Grid kartu utama
    const cols = page.cols || 4;
    const rows = page.rows || 3;
    const gap = mm(cfg.preset === "kartu" ? 2.5 : 1.6);
    const cellW = (usableW - gap * (cols - 1)) / cols;
    const cellH = (remH - gap * (rows - 1)) / rows;

    const textMode = cfg.textSize || cfg.labelSize || "sedang";
    const labelScale = textMode === "kecil" ? 0.78 : textMode === "besar" ? 1.24 : 1.0;
    const labelH = Math.min(cellH * 0.28, mm(7.5 * labelScale));
    const fontSize = Math.max(mm(2.6), Math.min(mm(4.6 * labelScale), labelH * 0.56));
    const imgPadMm = cfg.labelSize === "besar" ? 1.2 : cfg.labelSize === "kecil" ? 2.6 : 1.8;

    const cards = page.cards || [];
    for (let idx = 0; idx < cards.length; idx++) {
      const c = cards[idx];
      const r = Math.floor(idx / cols);
      const col = idx % cols;
      if (r >= rows) break;

      const x = left + col * (cellW + gap);
      const y = curY + r * (cellH + gap);

      // Bingkai kartu
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, cellW, cellH);

      const cardBorder = cfg.inkSaver
        ? "#333333"
        : (cfg.useCategoryColor && c.frameColor ? c.frameColor : (cfg.frameColor || "#0ca6d8"));

      if (cfg.preset === "kartu") {
        ctx.save();
        ctx.setLineDash([mm(1.5), mm(1.5)]);
        ctx.strokeStyle = cfg.inkSaver ? "#64748b" : cardBorder;
        ctx.lineWidth = mm(0.45);
        ctx.strokeRect(x, y, cellW, cellH);
        ctx.restore();
      } else {
        ctx.strokeStyle = cardBorder;
        ctx.lineWidth = mm(0.8);
        ctx.strokeRect(x, y, cellW, cellH);
      }

      // Foto nyata seragam kotak 1:1 (cover, terpusat)
      const imgPad = mm(imgPadMm);
      const loaded = await loadImage(c.imgSrc, imgCache);
      if (loaded && loaded.img) {
        drawCoverSquareImage(ctx, loaded.img, x + imgPad, y + imgPad, cellW - imgPad * 2, cellH - labelH - imgPad * 2, cfg.inkSaver, mm(1.8));
        if (loaded.revoke) loaded.revoke();
      }

      // Label teks
      ctx.fillStyle = "#111827";
      ctx.font = `bold ${fontSize}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = wrapText(ctx, c.label, cellW - mm(3));
      const lineStep = fontSize * 1.15;
      const startY = y + cellH - labelH / 2 - ((lines.length - 1) * lineStep) / 2;
      lines.forEach((ln, li) => {
        ctx.fillText(ln, x + cellW / 2, startY + li * lineStep);
      });
    }

    let dataUrl;
    try {
      dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    } catch (err) {
      throw new Error("Canvas terkunci keamanan browser (tainted canvas) saat membuka lewat file://. Jalankan melalui server lokal (http://localhost) atau gunakan tombol Cetak / Simpan PDF browser.");
    }
    const base64 = dataUrl.split(",")[1];
    const binStr = atob(base64);
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);

    return {
      bytes,
      pxW: canvas.width,
      pxH: canvas.height,
      ptW: +(wMm * 2.83465).toFixed(2),
      ptH: +(hMm * 2.83465).toFixed(2)
    };
  }

  function buildPdfBlob(renderedPages) {
    const enc = new TextEncoder();
    const chunks = [];
    const offsets = [0]; // obj 0
    let pos = 0;

    function pushBytes(u8) {
      chunks.push(u8);
      pos += u8.length;
    }
    function pushStr(s) {
      pushBytes(enc.encode(s));
    }

    pushStr("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

    const n = renderedPages.length;
    // Objek 1: Catalog, Objek 2: Pages
    // Setiap halaman punya 3 objek: Page (3 + i*3), Image (4 + i*3), Content (5 + i*3)
    const pageObjIds = [];
    for (let i = 0; i < n; i++) pageObjIds.push(3 + i * 3);

    offsets[1] = pos;
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    offsets[2] = pos;
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => id + " 0 R").join(" ")}] /Count ${n} >>\nendobj\n`);

    for (let i = 0; i < n; i++) {
      const p = renderedPages[i];
      const pageId = 3 + i * 3;
      const imgId = 4 + i * 3;
      const contId = 5 + i * 3;
      const contentStream = `q\n${p.ptW} 0 0 ${p.ptH} 0 0 cm\n/Im0 Do\nQ\n`;

      offsets[pageId] = pos;
      pushStr(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.ptW} ${p.ptH}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contId} 0 R >>\nendobj\n`
      );

      offsets[imgId] = pos;
      pushStr(
        `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`
      );
      pushBytes(p.bytes);
      pushStr("\nendstream\nendobj\n");

      offsets[contId] = pos;
      pushStr(`${contId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
    }

    const xrefPos = pos;
    const totalObjs = 3 + n * 3;
    pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
    for (let i = 1; i < totalObjs; i++) {
      const off = String(offsets[i]).padStart(10, "0");
      pushStr(`${off} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(chunks, { type: "application/pdf" });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  window.PrintPDF = {
    async exportPages(pages, cfg, filename) {
      if (!pages || !pages.length) return false;
      const scale = 5; // ~127 DPI: tajam untuk A4/A5 dan ringan di WebView/APK
      const imgCache = new Map();
      const rendered = [];
      for (let i = 0; i < pages.length; i++) {
        rendered.push(await renderPageToJpeg(pages[i], cfg, scale, imgCache));
      }
      const blob = buildPdfBlob(rendered);
      triggerDownload(blob, filename || "papan-komunikasi-aac.pdf");
      return true;
    }
  };
})();
