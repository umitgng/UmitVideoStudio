// Quick visual check: bundle once, open one browser, render chosen frames and a contact sheet.
//   npm run vs -- frames <composition-id> <frames> [--scale=0.4] [--cols=3] [--reuse]
//   <frames>: "0,30,90" or a range with step "0-359:30"
// Output: .remotion/frames/<id>/f<frame>.jpg and .remotion/frames/<id>/sheet.jpg (local, regenerable; not synced)
// --tag=<name> writes to .remotion/frames/<id>-<name> instead, to keep an earlier check.
// --jobs=<n> frames drawn side by side in the one browser (default: half the processor threads, 2 to 8). Prefer this to several processes: with --reuse those
//   fight over the same media link.
// --media=<video id>[,...] also links that video's media: for a "lab-..." still that shows its clips.
// --reuse skips bundling and uses the last bundle in .remotion/check (only when no code changed). Renders use .remotion/bundle, so frames can be drawn meanwhile.
import { existsSync, mkdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import sharp from "sharp";
import { chromiumOptions } from "./lib/browser.mjs";
import { checkBundle, checkPublic, clearBundle, root, scopedPublicDir } from "./lib/public.mjs";

const args = process.argv.slice(2);
const flag = (name, def) => {
  const a = args.find((x) => x.startsWith(`--${name}`));
  if (!a) return def;
  const [, v] = a.split("=");
  return v === undefined ? true : v;
};
const [id, spec] = args.filter((a) => !a.startsWith("--"));
if (!id || !spec) {
  console.error('Usage: npm run vs -- frames <composition-id> <"0,30,90" | "0-359:30"> [--scale=0.4] [--cols=3] [--jobs=8] [--reuse] [--tag=a]');
  process.exit(1);
}

const parseFrames = (s) =>
  s.split(",").flatMap((part) => {
    const m = part.match(/^(\d+)-(\d+)(?::(\d+))?$/);
    if (!m) return [Number(part)];
    const [a, b, step] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 1)];
    return Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
  });
const frames = parseFrames(spec);
const scale = Number(flag("scale", 0.4));
const cols = Number(flag("cols", 3));
const media = String(flag("media", "")).split(",").filter(Boolean);
const jobs = Math.max(1, Number(flag("jobs", Math.min(8, Math.max(2, Math.floor(os.availableParallelism() / 2))))));
const outDir = path.join(root, ".remotion", "frames", flag("tag", "") ? `${id}-${flag("tag", "")}` : id);
const t0 = Date.now();
let serveUrl = checkBundle;
if (!flag("reuse", false) || !existsSync(checkBundle)) {
  clearBundle(checkBundle);
  // keep in step with remotion.config.ts (the programmatic API does not read it)
  serveUrl = await bundle({
    entryPoint: path.join(root, "studio", "index.ts"),
    publicDir: scopedPublicDir([id, ...media], checkPublic), // links to this video's media only: nothing is copied
    outDir: checkBundle,
    onSymlinkDetected: () => {}, // the links are intended
  });
} else {
  scopedPublicDir([id, ...media], path.join(checkBundle, "public")); // same code, point the bundle at this video's media
}
const tBundle = Date.now();

const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions, logLevel: "error" });
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const wanted = frames.filter((frame) => {
  if (frame < composition.durationInFrames) return true;
  console.warn(`skip ${frame}: composition has ${composition.durationInFrames} frames`);
  return false;
});
const fileOf = (frame) => path.join(outDir, `f${String(frame).padStart(4, "0")}.jpg`);
const files = wanted.map(fileOf);
const queue = [...wanted];
await Promise.all(
  Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    while (queue.length) {
      const frame = queue.shift();
      await renderStill({ serveUrl, composition, frame, output: fileOf(frame), imageFormat: "jpeg", scale, puppeteerInstance: browser, chromiumOptions, logLevel: "error" });
    }
  }),
);
await browser.close({ silent: true });
const tFrames = Date.now();

// contact sheet, frame number in the corner of each tile
if (files.length) {
  const meta = await sharp(files[0]).metadata();
  const w = Math.min(meta.width, 640);
  const h = Math.round((meta.height * w) / meta.width);
  const rows = Math.ceil(files.length / cols);
  const tiles = await Promise.all(
    files.map(async (f, i) => {
      const label = Buffer.from(
        `<svg width="${w}" height="${h}"><rect x="6" y="6" width="96" height="34" rx="6" fill="rgba(0,0,0,0.65)"/>` +
          `<text x="14" y="31" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#fff">${path.basename(f, ".jpg").replace(/^f0*/, "") || "0"}</text></svg>`,
      );
      const input = await sharp(f).resize(w, h).composite([{ input: label }]).toBuffer();
      return { input, left: (i % cols) * w, top: Math.floor(i / cols) * h };
    }),
  );
  await sharp({ create: { width: w * Math.min(cols, files.length), height: h * rows, channels: 3, background: "#000" } })
    .composite(tiles)
    .jpeg({ quality: 85 })
    .toFile(path.join(outDir, "sheet.jpg"));
}

const sec = (ms) => (ms / 1000).toFixed(1);
console.log(
  `${files.length} frames -> ${path.relative(root, outDir)}${path.sep}sheet.jpg  (bundle ${sec(tBundle - t0)} s, frames ${sec(tFrames - tBundle)} s, ${sec((tFrames - tBundle) / Math.max(1, files.length))} s/frame)`,
);
