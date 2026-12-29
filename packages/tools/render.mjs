// Render videos to out/<channel>/<no-name>.mp4 (id "example-001-hello-sun" -> out/example/001-hello-sun.mp4).
//   npm run vs -- render example-001-hello-sun   one video
//   npm run vs -- render example                  every video of a channel
//   npm run vs -- render lab-<name>              an experiment in Studio's "lab" folder -> out/lab/<name>.mp4
// Options:
//   --crf=<n>     x264 quality (lower = better and bigger). Default below.
//   --out=<file>  another output file (one video only), e.g. a draft that must not replace an approved render
//   --keep-sound  leave the sound as mixed. Otherwise a film that is not at -14 LUFS (YouTube's level) or peaks too high is
//                 set right after the render; the picture is not touched. Labs are left alone.
// A video with a plan (npm run vs -- plan) goes to out/<channel>/_drafts/ until its draft has a yes, and a film that has a yes
// moves to out/<channel>/_versions/ before a new one takes its place.
// The project is bundled once and every video renders from that bundle. The bundle links to the media of
// the videos being rendered (nothing is copied).
import fs from "node:fs";
import { readAudio } from "./lib/audio.mjs";
import { lufs } from "./lib/loudness.mjs";
import { hasFfmpeg, levelFilm } from "./lib/media.mjs";
import { agreed, outputFile, readPlan } from "./lib/plan.mjs";
import { remotion } from "./lib/remotion.mjs";
import { bundleDir, clearBundle, scopedPublicDir, splitId } from "./lib/public.mjs";
import { listLabs, listVideos } from "./lib/videos.mjs";

const CRF = 21; // Remotion's default is 18; 23 measured SSIM 0.99 against it at half the size

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const arg = args.find((a) => !a.startsWith("--"));
const crf = Number(option("crf") ?? CRF);
const outOverride = option("out");
if (!arg || !/^[a-z0-9-]+$/.test(arg) || !Number.isInteger(crf) || crf < 1 || crf > 51) {
  console.error("Usage: npm run vs -- render <video-id | channel | lab-id> [--crf=21] [--out=file.mp4] [--keep-sound]");
  process.exit(1);
}

const all = listVideos();
const ids = [...all.map((v) => v.id), ...listLabs()];
const targets = ids.includes(arg) ? [arg] : all.filter((v) => v.channel === arg).map((v) => v.id);
if (targets.length === 0) {
  console.error(`No video matches "${arg}". Known: ${ids.join(", ")}`);
  process.exit(1);
}
if (outOverride && targets.length > 1) {
  console.error("--out works with one video only.");
  process.exit(1);
}

const run = (cmd) => {
  const t = Date.now();
  const r = remotion(cmd);
  if (r.status !== 0) process.exit(r.status ?? 1);
  return (Date.now() - t) / 1000;
};

console.log(`== bundle -> ${bundleDir}`);
clearBundle();
const publicDir = scopedPublicDir(targets);
const bundleSec = run(["bundle", "--out-dir", bundleDir, "--public-dir", publicDir]);
const times = [`bundle ${bundleSec.toFixed(1)} s`];

for (const id of targets) {
  const [channel, name] = splitId(id);
  const isLab = id.startsWith("lab-");
  const outFile = outOverride ?? (isLab ? `out/${channel}/${name}.mp4` : outputFile(id));
  if (!outOverride && !isLab && agreed(readPlan(id), "film") && fs.existsSync(outFile)) {
    // an agreed film is never overwritten
    const old = `out/${channel}/_versions`;
    fs.mkdirSync(old, { recursive: true });
    let v = 1;
    while (fs.existsSync(`${old}/${name}-v${v}.mp4`)) v++;
    fs.renameSync(outFile, `${old}/${name}-v${v}.mp4`);
    console.log(`the agreed film moved to ${old}/${name}-v${v}.mp4`);
  }
  console.log(`\n== ${id} -> ${outFile} (crf ${crf})`);
  times.push(`${id} ${run(["render", bundleDir, id, outFile, `--crf=${crf}`]).toFixed(1)} s`);
  if (id.startsWith("lab-") || args.includes("--keep-sound")) continue;
  if (!hasFfmpeg()) {
    const level = lufs(readAudio(outFile, 48000, 2));
    const off = Number.isFinite(level) && Math.abs(level + 14) > 1;
    console.log(`sound ${level.toFixed(1)} LUFS${off ? "; YouTube plays at -14, and setting it needs a full ffmpeg (docs/commands.md)" : ""}`);
    continue;
  }
  const { before, after } = levelFilm(outFile);
  if (before) console.log(`sound ${before.lufs} LUFS, peak ${before.peak} dBFS${after ? ` -> ${after.lufs} LUFS, peak ${after.peak} dBFS` : ", left as it is"}`);
}
console.log(`\n${times.join("\n")}`);
