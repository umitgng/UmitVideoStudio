// The finished sound of a narrated video: the voice on top, music under it, effects at their moment.
//   npm run vs -- mix stories-001-lighthouse
// Reads "sound" in video.json (files in the video's folder; everything but the voice may be missing):
//   "sound": { "voice": "voice.mp3", "voiceAt": 0.5, "music": "music.wav", "musicLevel": -18, "effects": [{ "file": "door.wav", "at": 4.2, "level": -8 }] }
//     voiceAt     second the recording starts
//     musicLevel  dB under the voice while it speaks; in the pauses the music comes up by 6 dB
//     effects     `at` in seconds, `level` in dB against the voice; "sounds:<name>" takes one from your sound library,
//                 "synth:<name>" one made here by code (lib/synth.mjs): boing, whoosh, pop, thunk, slap, splat, cheer, bell...
// Writes mix.wav at -14 LUFS, the loudness YouTube plays at, and names it as "audio" in video.json. A song that was named
// there stays untouched next to it.
import fs from "node:fs";
import path from "node:path";
import { pausesOf } from "./lib/align.mjs";
import { readAudio, writeWav } from "./lib/audio.mjs";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { limit, lufs } from "./lib/loudness.mjs";
import { videoDir } from "./lib/public.mjs";
import { LIB, readIndex } from "./lib/sfx.mjs";
import { SYNTH_NAMES, synth } from "./lib/synth.mjs";

const id = process.argv[2];
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
if (!id) stop("Usage: npm run vs -- mix <video-id>");
const dir = path.join(root, "channels", videoDir(id));
const file = path.join(dir, "video.json");
if (!fs.existsSync(file)) stop(`No video.json for "${id}": npm run vs -- list`);
const cfg = readConfig(file);
const s = cfg.sound;
if (!s?.voice && !s?.music) stop('video.json has no "sound" yet, for example:\n  "sound": { "voice": "voice.mp3", "music": "music.wav" }');
const audio = "mix.wav";
if ([s.voice, s.music, ...(s.effects ?? []).map((e) => e.file)].includes(audio)) stop('"sound" uses mix.wav itself: give that file another name, the mix would replace it');

const SR = 48000;
const db = (v) => 10 ** (v / 20);
const load = (name) => {
  const made = name.match(/^synth:(.+)$/)?.[1];
  if (made) {
    if (!SYNTH_NAMES.includes(made)) stop(`no sound "${made}" is made by code; there are: ${SYNTH_NAMES.join(", ")}`);
    return synth(made, SR);
  }
  const lib = name.match(/^sounds:(.+)$/)?.[1];
  if (lib && !readIndex()[lib]) stop(`"${lib}" is not in your sound library: npm run vs -- sfx list`);
  const f = lib ? path.join(LIB, readIndex()[lib].file) : path.join(dir, name);
  if (!fs.existsSync(f)) stop(`${path.relative(root, f)} is missing`);
  return readAudio(f, SR, 2);
};
/** scaled to a loudness, so that a quiet and a loud recording sit alike */
const levelled = (x, target) => {
  const l = lufs(x);
  return Number.isFinite(l) ? x.map((v) => v * db(target - l)) : x;
};

const VOICE = -17;
const voiceAt = Math.round((s.voiceAt ?? 0.5) * SR);
const voice = s.voice ? levelled(load(s.voice), VOICE) : new Float32Array(0);
const frames = cfg.durationInFrames ?? Math.ceil(((voiceAt + voice.length / 2) / SR + 1.5) * 30);
const n = Math.round((frames / 30) * SR);
const out = new Float32Array(n * 2);
for (let i = 0; i < voice.length && voiceAt * 2 + i < out.length; i++) out[voiceAt * 2 + i] = voice[i];
if (voiceAt + voice.length / 2 > n) console.warn(`LOOK  the voice is ${((voiceAt + voice.length / 2 - n) / SR).toFixed(1)} s longer than the video (durationInFrames ${frames}): npm run vs -- words ${id}`);

if (s.music) {
  const m = levelled(load(s.music), VOICE);
  const len = m.length / 2;
  const fade = Math.min(SR * 1.5, len / 4);
  // where the voice speaks, in steps of 10 ms; the music goes down a little before and comes up slowly after
  const mono = new Float32Array(Math.ceil(n / 3));
  for (let i = 0; i < mono.length; i++) mono[i] = out[i * 6] || 0;
  const silent = s.voice ? pausesOf(mono) : new Uint8Array(Math.ceil(n / 480)).fill(1);
  const steps = Math.ceil(n / 480);
  const under = db(s.musicLevel ?? -18);
  const duck = new Float32Array(steps + 1);
  let g = under * 2;
  for (let t = 0; t <= steps; t++) {
    const speaks = !silent[Math.min(silent.length - 1, t + 15)] && t + 15 < silent.length;
    const aim = s.voice ? (speaks ? under : under * 2) : 1;
    g += (aim - g) * (aim < g ? 0.08 : 0.012);
    duck[t] = s.voice ? g : 1;
  }
  for (let i = 0; i < n; i++) {
    const ends = Math.min(1, i / (SR * 0.8)) * Math.min(1, (n - i) / (SR * 2));
    const q = i / 480;
    const level = duck[Math.floor(q)] * (1 - (q % 1)) + duck[Math.floor(q) + 1] * (q % 1);
    // a short piece starts again, its beginning laid over its end
    const span = len - fade;
    const round = len >= n ? 0 : Math.floor(i / span);
    const at = i - round * span;
    for (let c = 0; c < 2; c++) {
      let v = (m[at * 2 + c] ?? 0) * (round && at < fade ? at / fade : 1);
      if (round && at < fade) v += (m[(at + span) * 2 + c] ?? 0) * (1 - at / fade);
      out[i * 2 + c] += v * level * ends;
    }
  }
}
for (const e of s.effects ?? []) {
  const x = load(e.file);
  let peak = 1e-9;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const k = (0.7 * db(e.level ?? -8)) / peak;
  const at = Math.round(e.at * SR) * 2;
  if (at >= out.length) console.warn(`LOOK  ${e.file} at ${e.at} s is after the end`);
  for (let i = 0; i < x.length && at + i < out.length; i++) out[at + i] += x[i] * k;
}

let final = out;
for (let round = 0; round < 3; round++) {
  const l = lufs(final);
  if (!Number.isFinite(l)) stop("the mix is silent");
  final = limit(final.map((v) => v * db(-14 - l)));
}
writeWav(path.join(dir, audio), final, SR, 2);
if (cfg.audio !== audio) {
  writeConfig(file, { ...cfg, audio });
  if (cfg.audio) console.log(`"audio" in video.json was ${cfg.audio}, now ${audio}`);
}
const at = (name) => `${name}${s[name] ? ` ${s[name]}` : ": none"}`;
console.log(`${path.relative(root, path.join(dir, audio))}  ${(n / SR).toFixed(1)} s, ${lufs(final).toFixed(1)} LUFS  (${at("voice")}, ${at("music")}, ${(s.effects ?? []).length} effects)`);
