// Sound files in and out, with the small ffmpeg that comes with Remotion: nothing else has to be installed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { remotion } from "./remotion.mjs";

/** The samples (-1..1) of any sound file, at `sr` Hz; two channels come interleaved. */
export const readAudio = (file, sr = 48000, channels = 1) => {
  if (!fs.existsSync(file)) throw new Error(`no such sound file: ${file}`);
  const tmp = path.join(os.tmpdir(), `vs-audio-${process.pid}-${Math.random().toString(36).slice(2)}.wav`);
  try {
    const r = remotion(["ffmpeg", "-y", "-loglevel", "error", "-i", path.resolve(file), "-vn", "-ac", String(channels), "-ar", String(sr), "-c:a", "pcm_s16le", tmp], { quiet: true });
    if (r.status !== 0) throw new Error(`cannot read ${path.basename(file)} as sound: ${(r.stderr || r.stdout).trim().split("\n").pop()}`);
    const b = fs.readFileSync(tmp);
    let p = 12;
    while (b.toString("ascii", p, p + 4) !== "data") p += 8 + b.readUInt32LE(p + 4);
    const n = Math.min(b.readUInt32LE(p + 4), b.length - p - 8) >> 1;
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = b.readInt16LE(p + 8 + i * 2) / 32768;
    return x;
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};

/** Writes samples as a 16-bit WAV file; two channels are given interleaved. */
export const writeWav = (file, x, sr = 48000, channels = 1) => {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(sr, 24);
  b.writeUInt32LE(sr * 2 * channels, 28);
  b.writeUInt16LE(2 * channels, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(file, b);
};
