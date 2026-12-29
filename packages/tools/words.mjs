// When is each word said? Puts script.md on the recorded voice, for captions and for cutting the pictures. No download, no service.
//   npm run vs -- words stories-001-lighthouse [--lang=tr]      shows every sentence with its times
//   npm run vs -- words stories-001-lighthouse --apply          also writes "words" and "durationInFrames" into video.json
//                                                               (for a cartoon also "mouths": the shape of the lips in every frame)
// The recording is "sound": { "voice": "voice.mp3", "voiceAt": 0.5 } in video.json. The script must say exactly what the voice
// says; headings (#), notes (>), [directions] and (remarks) are left out. The language: --lang, "language" in video.json or
// in me.local.json, else English. Latin, Cyrillic and Greek letters; for other scripts use `transcribe`.
import fs from "node:fs";
import path from "node:path";
import { align, readScript } from "./lib/align.mjs";
import { readAudio } from "./lib/audio.mjs";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { mouthsOf } from "./lib/mouths.mjs";
import { videoDir } from "./lib/public.mjs";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
if (!id) stop("Usage: npm run vs -- words <video-id> [--lang=tr] [--apply]");
const dir = path.join(root, "channels", videoDir(id));
const file = path.join(dir, "video.json");
if (!fs.existsSync(file)) stop(`No video.json for "${id}": npm run vs -- list`);
const cfg = readConfig(file);
const script = path.join(dir, "script.md");
if (!fs.existsSync(script)) stop(`${path.relative(root, script)} is missing: the text the voice says`);
if (!cfg.sound?.voice) stop('video.json does not name the recording yet: "sound": { "voice": "voice.mp3" }');
const me = path.join(root, "me.local.json");
const lang = args.find((a) => a.startsWith("--lang="))?.slice(7) ?? cfg.language ?? (fs.existsSync(me) ? readConfig(me).language : undefined) ?? "en";

const words = readScript(fs.readFileSync(script, "utf8"), lang);
if (!words.length) stop(`${path.relative(root, script)} has no spoken words in letters this tool can read`);
const x = readAudio(path.join(dir, cfg.sound.voice), 16000);
const seconds = x.length / 16000;
const pace = words.length / seconds;
let times;
try {
  times = align(x, words, lang);
} catch (e) {
  stop(e.message);
}
const start = cfg.sound.voiceAt ?? 0.5;
const frame = (s) => Math.round((s + start) * 30);
const timed = words.map((w, i) => ({ text: w.text, from: frame(times[i].from), to: Math.max(frame(times[i].from) + 1, frame(times[i].to)), line: w.line, ...(w.who ? { who: w.who.toLocaleLowerCase(lang) } : {}) }));

for (let line = 0; line <= words[words.length - 1].line; line++) {
  const own = timed.filter((w) => w.line === line);
  if (own.length) console.log(`${(own[0].from / 30).toFixed(2).padStart(7)} - ${(own[own.length - 1].to / 30).toFixed(2).padEnd(7)} ${own.map((w) => w.text).join(" ")}`);
}
const doubts = timed.filter((_, i) => times[i].doubt);
const last = timed[timed.length - 1].to;
const frames = Math.max(frame(seconds), last) + 45;
console.log(`\n${words.length} words in ${seconds.toFixed(1)} s (${lang}), ${pace.toFixed(1)} words a second`);
if (doubts.length) console.log(`LOOK  listen here, the time may be off: ${doubts.map((w) => `${w.text} (${(w.from / 30).toFixed(1)} s)`).join(", ")}`);
if (pace > 4.5 || pace < 0.8 || doubts.length > words.length / 5) console.log("LOOK  many words do not sit well: does the voice say exactly what script.md says, and is the language right (--lang)?");
if (args.includes("--apply")) {
  const mouths = cfg.template === "cartoon" ? { mouths: mouthsOf(words, times, { frames, start, lang }) } : {};
  writeConfig(file, { ...cfg, durationInFrames: frames, words: timed, ...mouths });
  console.log(`written to ${path.relative(root, file)}: ${timed.length} words, durationInFrames ${frames} (${(frames / 30).toFixed(1)} s)`);
} else console.log("nothing written yet; --apply puts the words into video.json and replaces the ones that are there");
