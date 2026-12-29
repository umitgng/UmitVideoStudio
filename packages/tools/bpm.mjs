// Measure a song's tempo and first beat from the audio itself (prompt BPMs are often off).
//   npm run vs -- bpm example-001-hello-sun            prints bpm, beatOffset and a drift check
//   npm run vs -- bpm example-001-hello-sun --apply    also writes "bpm" and "beatOffset" into video.json
//   npm run vs -- bpm path/to/song.mp3
// Method: onset strength (rise in low-band and full-band energy), autocorrelation for the tempo,
// then a fine grid search over tempo and phase that maximises onset energy on the beat grid.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { videoDir } from "./lib/public.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
if (!target) {
  console.error("Usage: npm run vs -- bpm <video-id | audio file> [--apply] [--min=80] [--max=180]");
  process.exit(1);
}
const opt = (n, d) => Number(args.find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d);
const MIN_BPM = opt("min", 80);
const MAX_BPM = opt("max", 180);

let audioFile = target;
let configFile;
if (!/\.(mp3|wav|m4a|ogg|flac)$/i.test(target)) {
  const dir = path.join(ROOT, "channels", videoDir(target));
  configFile = path.join(dir, "video.json");
  if (!existsSync(configFile)) throw new Error(`No video.json in ${dir}`);
  audioFile = path.join(dir, readConfig(configFile).audio ?? "song.mp3");
}

// ---------- decode to mono 11025 Hz 16-bit WAV ----------
const SR = 11025;
const wav = path.join(tmpdir(), `bpm-${process.pid}.wav`);
const r = spawnSync(`npx remotion ffmpeg -y -loglevel error -i "${audioFile}" -ac 1 -ar ${SR} -c:a pcm_s16le "${wav}"`, {
  cwd: ROOT,
  shell: true,
  stdio: "inherit",
});
if (r.status !== 0) process.exit(1);
const buf = readFileSync(wav);
rmSync(wav);
let p = 12;
while (buf.toString("ascii", p, p + 4) !== "data") p += 8 + buf.readUInt32LE(p + 4);
const n = buf.readUInt32LE(p + 4) / 2;
const pcm = new Float32Array(n);
for (let i = 0; i < n; i++) pcm[i] = buf.readInt16LE(p + 8 + i * 2) / 32768;

// ---------- onset strength ----------
const HOP = 128; // ~11.6 ms
const WIN = 512;
const ENV_RATE = SR / HOP;
const low = new Float32Array(n);
const a = Math.exp((-2 * Math.PI * 150) / SR); // one-pole low-pass ~150 Hz: kick drum
for (let i = 1; i < n; i++) low[i] = (1 - a) * pcm[i] + a * low[i - 1];
const frames = Math.floor((n - WIN) / HOP);
const onset = new Float32Array(frames);
let prevL = 0;
let prevF = 0;
for (let f = 0; f < frames; f++) {
  let el = 0;
  let ef = 0;
  for (let i = f * HOP; i < f * HOP + WIN; i++) {
    el += low[i] * low[i];
    ef += pcm[i] * pcm[i];
  }
  const l = Math.log1p(el * 100);
  const fu = Math.log1p(ef * 100);
  onset[f] = Math.max(0, l - prevL) * 2 + Math.max(0, fu - prevF);
  prevL = l;
  prevF = fu;
}
// remove slow trend so loud sections do not dominate
const mean = onset.reduce((s, v) => s + v, 0) / frames;
for (let f = 0; f < frames; f++) onset[f] = Math.max(0, onset[f] - mean);

// ---------- coarse tempo: autocorrelation ----------
let best = { bpm: 0, score: -1 };
for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += 0.5) {
  const lag = (60 / bpm) * ENV_RATE;
  let s = 0;
  for (const k of [1, 2, 4]) {
    const L = Math.round(lag * k);
    for (let f = 0; f + L < frames; f++) s += onset[f] * onset[f + L];
  }
  if (s > best.score) best = { bpm, score: s };
}

// ---------- fine tempo + phase: beat grid search ----------
const at = (t) => {
  const x = t * ENV_RATE;
  const i = Math.floor(x);
  if (i < 0 || i + 1 >= frames) return 0;
  // small window: max of neighbours, tolerant to ~1 envelope step
  return Math.max(onset[i], onset[i + 1], i > 0 ? onset[i - 1] : 0);
};
const duration = n / SR;
const gridScore = (bpm, phase, from = 0, to = duration) => {
  const period = 60 / bpm;
  let s = 0;
  const k0 = Math.ceil((from - phase) / period);
  for (let t = phase + k0 * period; t < to; t += period) s += at(t);
  return s;
};
let fine = { bpm: best.bpm, phase: 0, score: -1 };
for (let bpm = best.bpm - 1.5; bpm <= best.bpm + 1.5; bpm += 0.01) {
  const period = 60 / bpm;
  for (let phase = 0; phase < period; phase += 0.004) {
    const s = gridScore(bpm, phase);
    if (s > fine.score) fine = { bpm, phase, score: s };
  }
}

// drift check: best phase in each third of the song with the global tempo
const period = 60 / fine.bpm;
const thirds = [0, 1, 2].map((k) => {
  const from = (duration * k) / 3;
  const to = (duration * (k + 1)) / 3;
  let b = { phase: 0, s: -1 };
  for (let ph = 0; ph < period; ph += 0.004) {
    const s = gridScore(fine.bpm, ph, from, to);
    if (s > b.s) b = { phase: ph, s };
  }
  let d = b.phase - fine.phase;
  d -= Math.round(d / period) * period;
  return d;
});

const bpm = Math.round(fine.bpm * 100) / 100;
const beatOffset = Math.round(fine.phase * 1000) / 1000;
console.log(`file        ${path.relative(ROOT, audioFile)} (${duration.toFixed(2)} s)`);
console.log(`bpm         ${bpm}  (coarse ${best.bpm}, beat every ${(60 / bpm).toFixed(3)} s = ${((60 / bpm) * 30).toFixed(2)} frames at 30 fps)`);
console.log(`beatOffset  ${beatOffset} s (first beat)`);
console.log(`drift       ${thirds.map((d) => `${d >= 0 ? "+" : ""}${(d * 1000).toFixed(0)} ms`).join("  ")}  (per third; under ~40 ms is fine)`);

if (args.includes("--apply")) {
  if (!configFile) throw new Error("--apply needs a video id, not an audio file");
  const cfg = readConfig(configFile);
  cfg.bpm = bpm;
  cfg.beatOffset = beatOffset;
  writeConfig(configFile, cfg);
  console.log(`written to ${path.relative(ROOT, configFile)}`);
}
