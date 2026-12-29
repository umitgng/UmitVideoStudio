// What a template's starter.mjs works with: a tune, pictures and clips, all made here by code (our own, no download).
//   export default async ({ tune, picture, clip }) => ({ ...video.json without "template" })
// The files land in the new video's folder, so it renders at once; the user swaps them for a song and pictures of their own.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { writeConfig } from "./config.mjs";
import { root } from "./local.mjs";
import { remotion } from "./remotion.mjs";
import { writeWav } from "./sfx.mjs";

const SR = 44100;
const PEAK = 0.89; // -1 dBFS
const DRIVE = 1.6; // soft saturation: a tune comes out close to -14 LUFS under that peak (npm run vs -- qa)
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// C, A minor, F, G: a phrase of four notes per bar over them, never the same twice in a row
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
const FIGURES = [[0, 1, 2, 1], [2, 1, 0, 1], [0, 2, 1, 2], [1, 2, 2, 0]];

/**
 * A cheerful tune at 120 BPM with the first beat at 0, as samples. Without `phrases` ([second, four notes]) it plays its own.
 * The last 3 seconds hold a chord.
 */
const compose = (seconds, phrases) => {
  const pcm = new Float32Array(SR * seconds);
  const tone = (start, length, midi, level, bright = 1) => {
    const f = hz(midi);
    const n = Math.floor(length * SR);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.01) * Math.exp((-3 * t) / length) * Math.min(1, (length - t) / 0.05);
      const w = Math.sin(2 * Math.PI * f * t) + bright * (0.45 * Math.sin(4 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t));
      const k = Math.floor(start * SR) + i;
      if (k < pcm.length) pcm[k] += level * env * w;
    }
  };
  let seed = 7;
  const noise = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824 - 1;
  const tick = (start) => {
    for (let i = 0; i < SR * 0.03; i++) pcm[Math.floor(start * SR) + i] += 0.12 * noise() * Math.exp(-i / (SR * 0.006));
  };
  const end = seconds - 3;
  const own = Array.from({ length: Math.floor(end / 2) }, (_, bar) => [bar * 2, FIGURES[(bar + Math.floor(bar / 4)) % 4].map((n) => CHORDS[bar % 4][n] + 12)]);
  for (const [at, notes] of phrases ?? own) notes.forEach((m, i) => tone(at + i * 0.5, 0.48, m, 0.5));
  for (let b = 0; b < end * 2; b++) {
    const bass = phrases ? [48, 50, 52, 55][Math.floor(b / 4) % 4] : CHORDS[Math.floor(b / 4) % 4][0] - 12;
    tone(b * 0.5, 0.45, bass, 0.35, 0.3);
    tick(b * 0.5);
  }
  for (const m of [60, 64, 67, 72]) tone(end, 3, m, 0.28, 0.6);
  const peak = pcm.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
  return pcm.map((x) => (Math.tanh((DRIVE * x) / peak) / Math.tanh(DRIVE)) * PEAK);
};

const svg = (body, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

const kit = (dir) => {
  const at = (file) => {
    const p = path.join(dir, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    return p;
  };
  return {
    /** tune("song.wav", 16): that many seconds of music */
    tune: (file, seconds, phrases) => writeWav(at(file), compose(seconds, phrases), SR),
    /** picture("images/sun.png", <svg body>, 800, 800): transparent where nothing is drawn */
    picture: (file, body, w = 800, h = 800) => sharp(svg(body, w, h)).png().toFile(at(file)),
    /** clip("images/road.mp4", 3, (second) => <svg body>): a silent 1280x720 clip at 30 fps */
    clip: async (file, seconds, draw) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vs-clip-"));
      try {
        const frames = Array.from({ length: Math.round(seconds * 30) }, (_, i) => i);
        await Promise.all(
          Array.from({ length: 4 }, async () => {
            for (let i = frames.shift(); i !== undefined; i = frames.shift())
              await sharp(svg(draw(i / 30), 1280, 720)).jpeg({ quality: 92 }).toFile(path.join(tmp, `f${String(i).padStart(4, "0")}.jpg`));
          }),
        );
        const r = remotion(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(tmp, "f%04d.jpg"), "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", at(file)]);
        if (r.status !== 0) throw new Error(`could not make ${file}`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
  };
};

/** Fills a new video folder from a template's starter.mjs. The folder must not exist yet. */
export const startFrom = async (template, dir) => {
  const { default: starter } = await import(pathToFileURL(path.join(root, "templates", template, "starter.mjs")).href);
  fs.mkdirSync(path.join(dir, "images"), { recursive: true });
  try {
    writeConfig(path.join(dir, "video.json"), { template, ...(await starter(kit(dir))) });
  } catch (e) {
    fs.rmSync(dir, { recursive: true, force: true }); // made just above: a half-filled video must not stay behind
    throw e;
  }
};
