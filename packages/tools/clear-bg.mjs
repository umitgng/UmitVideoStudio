// Remove a fake "transparent" checkerboard (or plain white) background that an image generator painted into a PNG.
//   npm run vs -- clear-bg channels/example/001-hello-sun/images/sun.png [more.png ...]
//   --min-hole=<px>  enclosed light gaps at least this big are cleared too (default 3000); lower it if a gap stays white,
//                    raise it if white details (a diamond, an eye) get holes. Set CLEAR_BG_DEBUG=1 to list gap sizes.
//   --key=green|blue the background is a green or blue screen instead of white/checkerboard (also removes colour spill).
//   --trim           crop the empty margins away afterwards, so the object fills its box in the video.
//   --erode=<px>     pull the edge in by a few pixels, for a light rim that still shows when the object is shown big.
//   --band=<px>      how deep into the object light pixels are made see-through (default 6). Raise it (20-30) for fur
//                    or fibres with white pockets near the edge; white parts deeper inside (eyes) are not touched.
//   --outline        for comic art with a closed dark outline: clears everything from the border up to that outline (glow
//                    and motion marks too) and keeps only the biggest object. White inside the outline is never touched.
//   --outline=<tint> same, when coloured sparks cross the outline: also stop at coloured pixels whose lowest channel is
//                    under <tint> (120 for yellow art, 60 to keep a soft glow around the object).
// Input must be PNG; convert a JPG first (packages/tools/to-png.mjs does that and scales it down).
// The original is kept as images/orig/<name>.png (only the first time). Needs no extra packages.
//
// How: pixels that are light and grey (no colour) count as background-like. Every background-like region that
// touches the image border is cleared, plus large enclosed regions that are almost pure light grey/white
// (the hole of a ring, the gap inside a frame; see --min-hole). Edges get a 1-pixel soft fade.
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

// ---------- minimal PNG (8-bit RGB/RGBA, not interlaced) ----------
const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

export function readPng(file) {
  const b = readFileSync(file);
  if (!b.subarray(0, 8).equals(SIG)) throw new Error(`${file}: not a PNG`);
  let w = 0, h = 0, type = 0; const idat = [];
  for (let o = 8; o < b.length; ) {
    const len = b.readUInt32BE(o), name = b.toString("ascii", o + 4, o + 8), d = b.subarray(o + 8, o + 8 + len);
    if (name === "IHDR") {
      w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9];
      if (d[8] !== 8 || (type !== 2 && type !== 6) || d[12] !== 0) throw new Error(`${file}: only 8-bit RGB/RGBA, non-interlaced PNG is supported`);
    } else if (name === "IDAT") idat.push(d);
    o += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), bpp = type === 6 ? 4 : 3, stride = w * bpp;
  const px = Buffer.alloc(w * h * 4), prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) px[(y * w + x) * 4 + k] = k < bpp ? cur[x * bpp + k] : 255;
    cur.copy(prev);
  }
  return { w, h, px };
}

export function writePng(file, { w, h, px }) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); // filter 0
  const chunk = (name, data) => { const n = Buffer.from(name, "ascii"), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(data.length); c.writeUInt32BE(crc(Buffer.concat([n, data]))); return Buffer.concat([l, n, data, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  writeFileSync(file, Buffer.concat([SIG, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]));
}

// ---------- background removal ----------
const LIGHT = 200, GREY = 22, ENCLOSED_PURE = 0.9, EXTRA = 8;

/**
 * minHole: smallest enclosed light region (pixels) that is cleared too; white details smaller than this are kept.
 * key: "white" for a white or checkerboard background, "green" for a green screen.
 */
export function clearBackground({ w, h, px }, minHole = 3000, key = "white", band = 6) {
  const n = w * h, bgLike = new Uint8Array(n), veryLight = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], hi = Math.max(r, g, b), lo = Math.min(r, g, b);
    if (key === "blue") {
      // blue screens from video generators are often cyan-ish with a lighter centre and a darker floor shadow,
      // so green can be high too; what no character colour has is blue far above red.
      if (px[i * 4 + 3] < 20 || (b - r >= 55 && b + 10 >= g)) bgLike[i] = 1;
      if (b - r >= 80 && b >= g) veryLight[i] = 1;
      continue;
    }
    if (key !== "white") {
      // screen colour: "veryLight" here means "clearly screen coloured"; the names stay so the region logic below is shared.
      const [c, o1, o2] = key === "green" ? [g, r, b] : [b, r, g];
      const lead = c - Math.max(o1, o2);
      if (px[i * 4 + 3] < 20 || (c >= 100 && lead >= 45)) bgLike[i] = 1;
      if (c >= 120 && lead >= 70) veryLight[i] = 1;
      continue;
    }
    if (px[i * 4 + 3] < 20 || (lo >= LIGHT && hi - lo <= GREY)) bgLike[i] = 1;
    if (lo >= 228 && hi - lo <= 12) veryLight[i] = 1;
  }
  // Core = background-like with a fully background-like (2R+1)^2 window: the fill cannot leak through gaps narrower than
  // that (e.g. along a white diamond edge that touches the background). Cleared regions are grown back R pixels afterwards.
  const R = 3, core = new Uint8Array(n), rowRun = new Uint16Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; rowRun[i] = bgLike[i] ? (x > 0 ? rowRun[i - 1] : 0) + 1 : 0; }
  for (let y = R; y < h - R; y++) for (let x = 2 * R; x < w; x++) { let ok = true; for (let dy = -R; dy <= R && ok; dy++) ok = rowRun[(y + dy) * w + x] > 2 * R; if (ok) core[y * w + x - R] = 1; }
  const onBorder = (x, y) => x <= R || y <= R || x >= w - 1 - R || y >= h - 1 - R;
  // label connected core regions (4-neighbour)
  const label = new Int32Array(n).fill(-1), clear = new Uint8Array(n), stack = new Int32Array(n);
  let cleared = 0;
  for (let s = 0; s < n; s++) {
    if (!core[s] || label[s] >= 0) continue;
    let top = 0, size = 0, light = 0, border = false; const members = [];
    stack[top++] = s; label[s] = s;
    while (top) {
      const i = stack[--top], x = i % w, y = (i - x) / w; members.push(i); size++; light += veryLight[i];
      if (onBorder(x, y)) border = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
        if (j >= 0 && core[j] && label[j] < 0) { label[j] = s; stack[top++] = j; }
    }
    if (process.env.CLEAR_BG_DEBUG && !border && size >= 300) console.log(`  enclosed ${size}px light=${(light / size).toFixed(2)} at ${s % w},${Math.floor(s / w)}`);
    if (border || (size >= minHole && light / size >= ENCLOSED_PURE)) { for (const i of members) clear[i] = 1; cleared += size; }
  }
  // grow back: R rounds into background-like neighbours (also covers the thin border strip the core skipped)
  // then a few more rounds into very light grey only, to reach the narrow wedges between feathers, fingers, ropes
  for (let r = 0; r < R + 1 + EXTRA; r++) { const ok = r <= R ? bgLike : veryLight, add = []; for (let i = 0; i < n; i++) { if (clear[i] || !ok[i]) continue; const x = i % w, y = (i - x) / w;
    if ((x > 0 && clear[i - 1]) || (x < w - 1 && clear[i + 1]) || (y > 0 && clear[i - w]) || (y < h - 1 && clear[i + w])) add.push(i); } for (const i of add) clear[i] = 1; cleared += add.length; }
  // halo: JPG edges and soft fur leave a light, slightly tinted rim that is not grey enough for bgLike; eat 2 more rings of it
  if (key === "white") for (let r = 0; r < 2; r++) { const add = []; for (let i = 0; i < n; i++) { if (clear[i]) continue;
    const x = i % w, y = (i - x) / w, lo = Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
    if (lo >= 175 && ((x > 0 && clear[i - 1]) || (x < w - 1 && clear[i + 1]) || (y > 0 && clear[i - w]) || (y < h - 1 && clear[i + w]))) add.push(i); }
    for (const i of add) clear[i] = 1; cleared += add.length; }
  for (let i = 0; i < n; i++) if (clear[i]) px[i * 4 + 3] = 0;
  // soft matte for fur and hair: in a band near the cleared area, light pixels are part white background.
  // Make them see-through in proportion to how light they are and take the white out of their colour.
  if (key === "white") {
    const BAND = band, near = new Uint8Array(n); let ring = []; for (let i = 0; i < n; i++) if (clear[i]) ring.push(i);
    for (let d = 1; d <= BAND; d++) { const next = []; for (const i of ring) { const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && !clear[j] && !near[j]) { near[j] = d; next.push(j); } } ring = next; }
    for (let i = 0; i < n; i++) {
      if (!near[i]) continue; const lo = Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
      if (lo < 150) continue;
      const m = Math.max(0.05, Math.min(1, (255 - lo) / 105)); // lo 150 -> opaque, white -> nearly clear
      for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.max(0, Math.min(255, Math.round((px[i * 4 + k] - 255 * (1 - m)) / m)));
      px[i * 4 + 3] = Math.round(px[i * 4 + 3] * m);
    }
  }
  // soft edge: kept pixels next to cleared ones fade a little
  for (let i = 0; i < n; i++) {
    if (clear[i]) continue; const x = i % w, y = (i - x) / w;
    const k = (x > 0 && clear[i - 1]) + (x < w - 1 && clear[i + 1]) + (y > 0 && clear[i - w]) + (y < h - 1 && clear[i + w]);
    if (k) px[i * 4 + 3] = Math.round(px[i * 4 + 3] * (1 - 0.18 * k));
  }
  // screen spill: the screen tints edges and see-through parts (wings) with its colour; pull that channel down to the others
  if (key !== "white") { const ch = key === "green" ? 1 : 2; for (let i = 0; i < n; i++) {
    if (clear[i]) continue; const others = [0, 1, 2].filter((k) => k !== ch).map((k) => px[i * 4 + k]), cap = Math.max(...others) + 10;
    if (px[i * 4 + ch] > cap) px[i * 4 + ch] = cap;
  } }
  return cleared / n;
}

/**
 * Comic art: flood from the border through everything that is not dark, stop at the outline, keep the biggest object.
 * tint: also stop at coloured pixels (lowest channel under this), and turn the pale rest (a glow) into see-through colour.
 */
export function clearToOutline({ w, h, px }, tint = 0, dark = 110) {
  const n = w * h, lum = new Uint8Array(n), clear = new Uint8Array(n), stack = new Int32Array(n);
  for (let i = 0; i < n; i++) lum[i] = Math.round(0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]);
  const open = (i) => lum[i] > dark && Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) >= tint;
  const around = (i) => { const x = i % w; return [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w < n ? i + w : -1]; };
  let top = 0;
  for (let i = 0; i < n; i++) { const x = i % w, y = (i - x) / w; if ((x === 0 || y === 0 || x === w - 1 || y === h - 1) && open(i)) { clear[i] = 1; stack[top++] = i; } }
  while (top) for (const j of around(stack[--top])) if (j >= 0 && !clear[j] && open(j)) { clear[j] = 1; stack[top++] = j; }
  // biggest connected object; loose marks around it go away
  const label = new Int32Array(n).fill(-1);
  let best = -1, bestSize = 0;
  for (let s = 0; s < n; s++) {
    if (clear[s] || label[s] >= 0) continue;
    let size = 0; top = 0; stack[top++] = s; label[s] = s;
    while (top) { const i = stack[--top]; size++; for (const j of around(i)) if (j >= 0 && !clear[j] && label[j] < 0) { label[j] = s; stack[top++] = j; } }
    if (size > bestSize) { bestSize = size; best = s; }
  }
  // the glow: pale colour that touches the object (not the rims of loose marks)
  const share = (i) => 1 - Math.min(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) / 255; // share of colour over white
  const glow = new Uint8Array(n);
  if (tint) {
    top = 0;
    const spread = (i) => { for (const j of around(i)) if (j >= 0 && clear[j] && !glow[j] && share(j) >= 0.06) { glow[j] = 1; stack[top++] = j; } };
    for (let i = 0; i < n; i++) if (label[i] === best) spread(i);
    while (top) spread(stack[--top]);
  }
  let cleared = 0;
  for (let i = 0; i < n; i++) {
    if (label[i] === best) continue;
    cleared++;
    const a = glow[i] ? share(i) : 0;
    px[i * 4 + 3] = Math.round(a * 255);
    if (a > 0) for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.max(0, Math.round((px[i * 4 + k] - 255 * (1 - a)) / a));
  }
  // the outermost outline pixels mix ink and background: turn the mix into alpha and the colour into ink
  for (let i = 0; i < n; i++) if (label[i] === best && lum[i] <= dark && around(i).some((j) => j >= 0 && label[j] !== best)) {
    px[i * 4 + 3] = 255 - lum[i];
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.min(px[i * 4 + k], 20);
  }
  return cleared / n;
}

/** Pull the visible edge in by `px` pixels (each pixel takes the lowest alpha around it): removes a thin light rim. */
export function erodeAlpha({ w, h, px }, radius) {
  for (let r = 0; r < radius; r++) {
    const a = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) a[i] = px[i * 4 + 3];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let m = a[i];
      if (x > 0) m = Math.min(m, a[i - 1]); if (x < w - 1) m = Math.min(m, a[i + 1]); if (y > 0) m = Math.min(m, a[i - w]); if (y < h - 1) m = Math.min(m, a[i + w]);
      px[i * 4 + 3] = Math.round((a[i] + m) / 2); } // half step per round keeps the edge soft
  }
}

/** Crop to the visible pixels plus a small margin, so the object fills the box it is shown in. */
export function trimTransparent({ w, h, px }, margin = 12) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { w, h, px };
  x0 = Math.max(0, x0 - margin); y0 = Math.max(0, y0 - margin); x1 = Math.min(w - 1, x1 + margin); y1 = Math.min(h - 1, y1 + margin);
  const nw = x1 - x0 + 1, nh = y1 - y0 + 1, out = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) px.copy(out, y * nw * 4, ((y + y0) * w + x0) * 4, ((y + y0) * w + x1 + 1) * 4);
  return { w: nw, h: nh, px: out };
}

// ---------- CLI ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), files = args.filter((a) => !a.startsWith("--"));
  const minHole = Number(args.find((a) => a.startsWith("--min-hole="))?.split("=")[1] ?? 3000);
  const key = args.find((a) => a.startsWith("--key="))?.split("=")[1] ?? "white";
  if (!files.length || !(minHole >= 0) || !["white", "green", "blue"].includes(key)) { console.error("Usage: npm run vs -- clear-bg [--min-hole=3000] [--key=white|green|blue] [--outline] [--trim] [--erode=px] <image.png> [...]"); process.exit(1); }
  for (const f of files) {
    const orig = path.join(path.dirname(f), "orig", path.basename(f));
    if (!existsSync(orig)) { mkdirSync(path.dirname(orig), { recursive: true }); copyFileSync(f, orig); }
    const img = readPng(orig); // always start from the original, so re-running is safe
    const band = Number(args.find((a) => a.startsWith("--band="))?.split("=")[1] ?? 6);
    const outline = args.find((a) => /^--outline(=|$)/.test(a));
    const share = outline ? clearToOutline(img, Number(outline.split("=")[1] ?? 0)) : clearBackground(img, minHole, key, band);
    const erode = Number(args.find((a) => a.startsWith("--erode="))?.split("=")[1] ?? 0);
    if (erode > 0) erodeAlpha(img, erode);
    writePng(f, args.includes("--trim") ? trimTransparent(img) : img);
    console.log(`${f}: ${(share * 100).toFixed(0)}% cleared (original: ${path.relative(process.cwd(), orig)})`);
  }
}
