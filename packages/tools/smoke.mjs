// Does every video still draw? One frame of each, compared with the frame accepted last time.
//   npm run vs -- smoke                       every video (about 3 s each)
//   npm run vs -- smoke example            one channel, or one video id
//   npm run vs -- smoke --accept              take the last drawn frames as the ones to compare with
// Run it before and after a package update, or after a change in packages/ or in a template that several films use.
// Files: .remotion/smoke/new, .remotion/smoke/accepted, .remotion/smoke/sheet.jpg (local, regenerable). It has its own bundle,
// so it does not disturb `frames` or `render`. Exit code 1 when a video does not draw; a changed picture is only reported.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { chromiumOptions } from "./lib/browser.mjs";
import { root } from "./lib/local.mjs";
import { scopedPublicDir } from "./lib/public.mjs";
import { listVideos } from "./lib/videos.mjs";

const AT = 0.4; // where in the film the frame is taken
const CHANGED = 1; // mean difference (0-255) that counts as another picture; the same code gives 0 to 0.3
const dir = path.join(root, ".remotion", "smoke");
const fresh = path.join(dir, "new");
const accepted = path.join(dir, "accepted");

const args = process.argv.slice(2);
const arg = args.find((a) => !a.startsWith("--"));

const pictures = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".png")) : []);
const accept = () => {
  fs.mkdirSync(accepted, { recursive: true });
  for (const f of pictures(fresh)) fs.copyFileSync(path.join(fresh, f), path.join(accepted, f));
};
if (args.includes("--accept")) {
  if (!pictures(fresh).length) {
    console.error("Nothing drawn yet: npm run vs -- smoke");
    process.exit(1);
  }
  accept();
  console.log(`${pictures(fresh).length} frames accepted`);
  process.exit(0);
}

const videos = listVideos().filter((v) => !arg || v.id === arg || v.channel === arg);
if (!videos.length) {
  console.error(`No video${arg ? ` matches "${arg}"` : "s yet"}: npm run vs -- list`);
  process.exit(1);
}
fs.rmSync(fresh, { recursive: true, force: true });
fs.mkdirSync(fresh, { recursive: true });
const t0 = Date.now();
const sec = (t) => `${((Date.now() - t) / 1000).toFixed(1)} s`;
const failed = [];
const drawn = async (id, draw) => {
  const t = Date.now();
  const file = path.join(fresh, `${id}.png`);
  try {
    await draw(file);
    const old = path.join(accepted, `${id}.png`);
    let note = "new, nothing to compare with";
    if (fs.existsSync(old)) {
      const [a, b] = await Promise.all([old, file].map((f) => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
      if (a.data.length !== b.data.length) note = `CHANGED size ${a.info.width}x${a.info.height} -> ${b.info.width}x${b.info.height}`;
      else {
        let sum = 0;
        for (let i = 0; i < a.data.length; i++) sum += Math.abs(a.data[i] - b.data[i]);
        const mean = sum / a.data.length;
        note = `${mean > CHANGED ? "CHANGED" : "same"} (difference ${mean.toFixed(2)})`;
      }
    }
    console.log(`ok    ${id}  ${sec(t)}  ${note}`);
  } catch (e) {
    failed.push(id);
    console.log(`FAIL  ${id}  ${String(e?.message ?? e).split("\n")[0].slice(0, 300)}`);
  }
};

const remotion = async (list) => {
  if (!list.length) return;
  const { bundle } = await import("@remotion/bundler");
  const { openBrowser, renderStill, selectComposition } = await import("@remotion/renderer");
  const outDir = path.join(dir, "bundle");
  fs.rmSync(outDir, { recursive: true, force: true }); // removes the media links, does not follow them
  const serveUrl = await bundle({
    entryPoint: path.join(root, "studio", "index.ts"),
    publicDir: scopedPublicDir(list.map((v) => v.id), path.join(dir, "public")),
    outDir,
    onSymlinkDetected: () => {},
  });
  console.log(`bundle ${sec(t0)}`);
  const browser = await openBrowser("chrome", { chromiumOptions });
  const quiet = { puppeteerInstance: browser, chromiumOptions, logLevel: "error" };
  const queue = [...list];
  await Promise.all(
    Array.from({ length: Math.min(3, queue.length) }, async () => {
      while (queue.length) {
        const v = queue.shift();
        await drawn(v.id, async (output) => {
          const composition = await selectComposition({ serveUrl, id: v.id, ...quiet });
          const frame = Math.floor(composition.durationInFrames * AT);
          await renderStill({ serveUrl, composition, frame, output, imageFormat: "png", scale: 0.3, timeoutInMilliseconds: 60000, ...quiet });
        });
      }
    }),
  );
  await browser.close({ silent: true });
  for (const d of [outDir, path.join(dir, "public")]) fs.rmSync(d, { recursive: true, force: true }); // the media links go, the media stays
};

await remotion(videos);

const files = pictures(fresh).sort();
if (files.length) {
  const [w, h, cols] = [220, 330, Math.min(7, files.length)];
  const tiles = await Promise.all(
    files.map(async (f, i) => ({
      input: await sharp(path.join(fresh, f)).resize(w, h, { fit: "contain", background: "#222" }).toBuffer(),
      left: (i % cols) * w,
      top: Math.floor(i / cols) * h,
    })),
  );
  await sharp({ create: { width: w * cols, height: h * Math.ceil(files.length / cols), channels: 3, background: "#222" } })
    .composite(tiles)
    .jpeg({ quality: 85 })
    .toFile(path.join(dir, "sheet.jpg"));
}
if (!pictures(accepted).length && !failed.length) {
  accept();
  console.log("first run: these frames are now the accepted ones");
}
console.log(`\n${files.length} of ${videos.length} videos draw, ${sec(t0)}  ${path.relative(root, path.join(dir, "sheet.jpg"))}`);
if (failed.length) {
  console.log(`do not draw: ${failed.join(", ")}`);
  process.exit(1);
}
