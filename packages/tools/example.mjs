// A small example video for a fresh install: npm run vs -- example
// Writes channels/example/001-hello-sun/ a song-words video.json, a 12 s tune and
// three pictures, all made here from code (our own, no download), so a new machine has something to render:
//   npm run vs -- example
//   npm run vs -- render example-001-hello-sun
// Adds only: an existing folder is left as it is.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { writeConfig } from "./lib/config.mjs";
import { places } from "./lib/local.mjs";
import { writeWav } from "./lib/sfx.mjs";

const dir = path.join(places().channels, "example", "001-hello-sun");
if (fs.existsSync(dir)) {
  console.log(`${dir} is already there, left as it is.`);
  process.exit(0);
}
fs.mkdirSync(path.join(dir, "images"), { recursive: true });

// ---- the tune: 120 BPM, a phrase every 2 s, a held chord at the end; deterministic, mono 16-bit WAV
const SR = 44100;
const SECONDS = 12;
const PEAK = 0.89; // -1 dBFS
const DRIVE = 1.6; // soft saturation: the tune measures -13.9 LUFS under that peak (npm run vs -- qa)
const pcm = new Float32Array(SR * SECONDS);
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const tone = (start, length, midi, level, bright = 1) => {
  const f = hz(midi);
  const n = Math.floor(length * SR);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.01) * Math.exp(-3 * t / length) * Math.min(1, (length - t) / 0.05);
    const w = Math.sin(2 * Math.PI * f * t) + bright * (0.45 * Math.sin(4 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t));
    const k = Math.floor(start * SR) + i;
    if (k < pcm.length) pcm[k] += level * env * w;
  }
};
let seed = 7;
const noise = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824) - 1;
const tick = (start) => {
  for (let i = 0; i < SR * 0.03; i++) pcm[Math.floor(start * SR) + i] += 0.12 * noise() * Math.exp(-i / (SR * 0.006));
};
// C major: sun (C E G), star (D F A), moon (E G C), sleep tight (G E C), good night (C chord)
const phrases = [
  [1, [72, 76, 79, 76]],
  [3, [74, 77, 81, 77]],
  [5, [76, 79, 84, 79]],
  [7, [79, 76, 72, 72]],
];
for (const [at, notes] of phrases) notes.forEach((m, i) => tone(at + i * 0.5, 0.48, m, 0.5));
for (let b = 0; b < 18; b++) {
  const t = 0.0 + b * 0.5;
  tone(t, 0.45, [48, 48, 50, 50, 52, 52, 55, 55][Math.floor(b / 2) % 8], 0.35, 0.3);
  tick(t);
}
for (const m of [60, 64, 67, 72]) tone(9, 3, m, 0.28, 0.6);

const peak = pcm.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
writeWav(path.join(dir, "song.wav"), pcm.map((x) => (Math.tanh((DRIVE * x) / peak) / Math.tanh(DRIVE)) * PEAK), SR);

// ---- the pictures: simple friendly shapes, transparent PNG
const face = (cx, cy, s, sleepy = false) =>
  sleepy
    ? `<path d="M${cx - 60 * s} ${cy - 10 * s} q ${25 * s} ${18 * s} ${50 * s} 0 M${cx + 10 * s} ${cy - 10 * s} q ${25 * s} ${18 * s} ${50 * s} 0" stroke="#3b2a4a" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>
       <path d="M${cx - 30 * s} ${cy + 45 * s} q ${30 * s} ${22 * s} ${60 * s} 0" stroke="#3b2a4a" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${cx - 40 * s}" cy="${cy - 15 * s}" r="${16 * s}" fill="#3b2a4a"/><circle cx="${cx + 40 * s}" cy="${cy - 15 * s}" r="${16 * s}" fill="#3b2a4a"/>
       <path d="M${cx - 45 * s} ${cy + 35 * s} q ${45 * s} ${45 * s} ${90 * s} 0" stroke="#3b2a4a" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>`;
const rays = [...Array(12)].map((_, i) => `<rect x="388" y="40" width="24" height="110" rx="12" fill="#ffb020" transform="rotate(${i * 30} 400 400)"/>`).join("");
const star = [...Array(10)].map((_, i) => {
  const r = i % 2 ? 150 : 330;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${(400 + r * Math.cos(a)).toFixed(1)},${(420 + r * Math.sin(a)).toFixed(1)}`;
});
const svgs = {
  "sun.png": `${rays}<circle cx="400" cy="400" r="220" fill="#ffd23f" stroke="#f29e00" stroke-width="16"/>${face(400, 410, 1.3)}`,
  "star.png": `<polygon points="${star.join(" ")}" fill="#ffe66d" stroke="#f0a500" stroke-width="18" stroke-linejoin="round"/>${face(400, 440, 1)}`,
  "moon.png": `<path d="M470 110 A 300 300 0 1 0 470 690 A 380 380 0 0 1 470 110 Z" fill="#f6f0c4" stroke="#cbbf7a" stroke-width="16" stroke-linejoin="round"/>${face(215, 400, 0.8, true)}`,
};
for (const [name, body] of Object.entries(svgs)) {
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">${body}</svg>`)).png().toFile(path.join(dir, "images", name));
}

writeConfig(path.join(dir, "video.json"), {
  template: "song-words",
  audio: "song.wav",
  orientation: "portrait",
  palette: ["#4fc3f7", "#ffb74d", "#7e57c2", "#ff8a65"],
  timingIsDraft: false,
  cues: [
    { at: 0, text: "Hello, sun!", image: "sun.png" },
    { at: 2.9, text: "Hello, star!", image: "star.png" },
    { at: 4.9, text: "Good night, moon!", image: "moon.png" },
    { at: 6.9, text: "Sleep tight!", image: "moon.png" },
    { at: 8.9, text: "Good night!", image: "star.png" },
  ],
});
console.log(`channels/example/001-hello-sun: video.json, song.wav (${SECONDS} s), images/sun.png, star.png, moon.png
Next: npm run vs -- render example-001-hello-sun`);
