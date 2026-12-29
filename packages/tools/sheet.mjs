// The whole finished film at a glance: one settled frame per scene on one sheet, taken just before each cut.
//   npm run vs -- sheet example-001-hello-sun     the film in out/<channel>/
//   npm run vs -- sheet some/file.mp4 [--count=12] [--at=4.2,13.8] [--cols=6] [--threshold=0.12]
// --count: evenly spaced frames instead of one per scene (also used when fewer than 3 cuts are found). --at: chosen
// seconds. --threshold: how much of the picture must change to count as a cut (lower finds more).
// Output: .remotion/frames/_sheets/<name>.jpg (regenerable). What to look for: docs/craft.md. The idea of judging a
// film from one frame per scene is from digitalsamba/agent-video-toolkit (MIT).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { root } from "./lib/local.mjs";
import { FFMPEG, findCuts, hasFfmpeg, probe } from "./lib/media.mjs";
import { finishedFilm } from "./lib/videos.mjs";

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const arg = args.find((a) => !a.startsWith("--"));
if (!arg) {
  console.error("Usage: npm run vs -- sheet <video-id | file.mp4> [--count=12] [--at=4.2,13.8] [--cols=6] [--threshold=0.12]");
  process.exit(1);
}
const { file } = finishedFilm(arg);
if (!fs.existsSync(file)) {
  console.error(`No file ${file}`);
  process.exit(1);
}

if (!hasFfmpeg()) {
  console.error("This page needs the free program ffmpeg: docs/commands.md says how to get it. Until then look at `frames`.");
  process.exit(1);
}

const MIN_SCENE = 1; // seconds: cuts closer together (a flash, a fast transition) are one
const LONG_SCENE = 4; // seconds one frame can stand for
const MAX_TILES = 60;
const info = probe(file);
const last = info.seconds - 0.5; // the sound can run past the last picture
const evenly = (n) => Array.from({ length: n }, (_, i) => +(((i + 0.5) * last) / n).toFixed(2));
let times;
let how;
if (option("at")) {
  times = option("at").split(",").map(Number).filter((t) => t >= 0 && t <= last);
  how = "chosen seconds";
} else if (option("count")) {
  times = evenly(Math.max(1, Math.min(MAX_TILES, Number(option("count")) || 12)));
  how = "evenly spaced";
} else {
  const ends = findCuts(file, { threshold: Number(option("threshold") ?? 0.12) }).filter((c, i, all) => c - (all[i - 1] ?? 0) >= MIN_SCENE);
  // a scene without a cut can still show many pictures (a flying camera): long ones get frames in between
  times = [...ends.map((c) => c - 0.3), last].flatMap((t, i) => {
    const from = ends[i - 1] ?? 0;
    const n = Math.max(1, Math.ceil((t - from) / LONG_SCENE));
    return Array.from({ length: n }, (_, k) => +(from + ((t - from) * (k + 1)) / n).toFixed(2));
  });
  how = `one per scene, ${ends.length} cuts, more in long scenes`;
  if (ends.length < 3 || times.length > MAX_TILES) {
    times = evenly(ends.length < 3 ? 12 : MAX_TILES);
    how = `evenly spaced (${ends.length} cuts found)`;
  }
}
if (!times.length) {
  console.error("No frame inside the film to show.");
  process.exit(1);
}

const w = info.width > info.height ? 480 : 270;
const h = Math.round((w * info.height) / info.width);
const grab = (t) =>
  new Promise((resolve, reject) => {
    const p = spawn(FFMPEG, ["-v", "error", "-ss", String(t), "-i", file, "-frames:v", "1", "-vf", `scale=${w}:${h}`, "-f", "image2pipe", "-c:v", "png", "-"]);
    const out = [];
    let err = "";
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.on("close", (code) => (code || !out.length ? reject(new Error(`frame at ${t} s: ${err.slice(-300) || "no picture"}`)) : resolve(Buffer.concat(out))));
  });
const shots = new Array(times.length);
const queue = times.map((_, i) => i);
await Promise.all(
  Array.from({ length: Math.min(4, os.availableParallelism()) }, async () => {
    while (queue.length) {
      const i = queue.shift();
      shots[i] = await grab(times[i]);
    }
  }),
);

const cols = Math.min(times.length, Math.max(1, Number(option("cols")) || (w === 480 ? 4 : 6)));
const gap = 6;
const label = (t) => {
  const text = `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  return Buffer.from(
    `<svg width="${w}" height="${h}"><rect x="6" y="6" width="74" height="26" rx="5" fill="rgba(0,0,0,0.65)"/>` +
      `<text x="13" y="25" font-family="Arial, sans-serif" font-size="17" font-weight="bold" fill="#fff">${text}</text></svg>`,
  );
};
const tiles = await Promise.all(
  shots.map(async (shot, i) => ({
    input: await sharp(shot).composite([{ input: label(times[i]) }]).png().toBuffer(),
    left: (i % cols) * (w + gap),
    top: Math.floor(i / cols) * (h + gap),
  })),
);
const dir = path.join(root, ".remotion", "frames", "_sheets");
fs.mkdirSync(dir, { recursive: true });
const out = path.join(dir, `${/\.\w+$/.test(arg) ? path.basename(file, path.extname(file)) : arg}.jpg`);
await sharp({ create: { width: cols * (w + gap) - gap, height: Math.ceil(times.length / cols) * (h + gap) - gap, channels: 3, background: "#000" } })
  .composite(tiles)
  .jpeg({ quality: 85 })
  .toFile(out);
console.log(`${times.length} frames (${how}) -> ${path.relative(root, out)}`);
