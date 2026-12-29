// Music made by code: our own, free to use anywhere. A stand-in for a song, or a quiet bed under a voice.
//   npm run vs -- tune stories-001-lighthouse --mood=calm [--seconds=60] [--out=music.wav]
// Moods: happy (120 BPM, first beat at 0), calm, night. Without --seconds as long as the video.
import fs from "node:fs";
import path from "node:path";
import { writeWav } from "./lib/audio.mjs";
import { readConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { videoDir } from "./lib/public.mjs";
import { MOODS, TUNE_RATE, compose } from "./lib/tune.mjs";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const option = (name, def) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? def;
const mood = option("mood", "calm");
const dir = id && path.join(root, "channels", videoDir(id));
if (!dir || !fs.existsSync(dir) || !MOODS.includes(mood)) {
  console.error(`Usage: npm run vs -- tune <video-id> [--mood=${MOODS.join("|")}] [--seconds=60] [--out=music.wav]${dir && !fs.existsSync(dir) ? `\nNo video "${id}".` : ""}`);
  process.exit(1);
}
const cfg = path.join(dir, "video.json");
const frames = fs.existsSync(cfg) ? readConfig(cfg).durationInFrames : undefined;
const seconds = Number(option("seconds", frames ? Math.ceil(frames / 30) : 60));
if (!(seconds >= 6 && seconds <= 1200)) {
  console.error("--seconds must be between 6 and 1200");
  process.exit(1);
}
const out = path.join(dir, path.basename(option("out", "music.wav")));
if (fs.existsSync(out) && !args.includes("--force")) {
  console.error(`${path.relative(root, out)} is already there: another --out, or --force to replace it`);
  process.exit(1);
}
writeWav(out, compose(seconds, { mood }), TUNE_RATE);
console.log(`${path.relative(root, out)}  ${seconds} s, ${mood}`);
