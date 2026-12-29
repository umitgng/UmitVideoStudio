// The shared sound library: channels/_sounds, never in git. Most sound licences allow use inside a film, not handing the files out.
//   library.json  { name: { file, raw, kind, seconds, hit, tags, prompt, source, added } }   raw/  the untouched downloads
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { root } from "./local.mjs";
import { FFMPEG } from "./media.mjs";

export const LIB = path.join(root, "channels", "_sounds");
const INDEX = path.join(LIB, "library.json");
export const readIndex = () => (fs.existsSync(INDEX) ? JSON.parse(fs.readFileSync(INDEX, "utf8")) : {});
export const writeIndex = (index) => fs.writeFileSync(INDEX, JSON.stringify(index, null, 2) + "\n");

/** mono samples of a sound file */
export const samples = (file, sr = 48000) => {
  const b = execFileSync(FFMPEG, ["-v", "error", "-i", file, "-ac", "1", "-ar", String(sr), "-f", "f32le", "-"], { maxBuffer: 1 << 29 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length & ~3)));
};

/** writes mono samples as a 16-bit WAV file */
export const writeWav = (file, x, sr = 48000) => {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(x.length * 2, 40);
  x.forEach((q, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, q)) * 32767), 44 + i * 2));
  fs.writeFileSync(file, b);
};

const rms = (x, a, b) => {
  let s = 0;
  for (let i = a; i < b; i++) s += x[i] * x[i];
  return Math.sqrt(s / Math.max(1, b - a));
};

/** Cuts the silence off both ends, fades the edges and sets the level: a hit by its loudest 50 ms, a bed by its average. */
export const clean = (x, sr, { kind = "hit", from = 0, to = Infinity } = {}) => {
  let y = x.slice(Math.round(from * sr), Math.min(x.length, Math.round(to * sr)));
  const w = Math.round(0.005 * sr), level = [];
  for (let i = 0; i + w <= y.length; i += w) level.push(rms(y, i, i + w));
  const top = Math.max(...level), first = level.findIndex((q) => q > top * 0.05), last = level.findLastIndex((q) => q > top * 0.01);
  y = y.slice(Math.max(0, (first - 1) * w), Math.min(y.length, (last + 6) * w));
  const W = Math.round(0.05 * sr);
  let loud = 0, hit = 0;
  for (let i = 0; i + W <= y.length; i += w) {
    const q = rms(y, i, i + W);
    if (q > loud) [loud, hit] = [q, i / sr];
  }
  let peak = 0;
  for (const q of y) peak = Math.max(peak, Math.abs(q));
  const gain = kind === "bed" ? 0.1 / rms(y, 0, y.length) : Math.min(0.3 / loud, 0.95 / peak);
  const fin = Math.round((kind === "bed" ? 0.3 : 0.002) * sr), out = Math.round(Math.min(kind === "bed" ? 0.5 : 0.12, y.length / sr / 4) * sr);
  y = y.map((q, i) => q * gain * Math.min(1, i / fin, (y.length - 1 - i) / out));
  return { y, hit: +hit.toFixed(3) };
};

/** sound(name) -> samples at sr;  sound.hit(name) -> second of its loudest moment */
export const openLibrary = (sr = 48000) => {
  const index = readIndex(), kept = new Map();
  const get = (name) => {
    if (!index[name]) throw new Error(`no sound "${name}" in the library: ${Object.keys(index).join(", ")}`);
    if (!kept.has(name)) kept.set(name, samples(path.join(LIB, index[name].file), sr));
    return kept.get(name);
  };
  get.hit = (name) => (get(name), index[name].hit);
  return get;
};
