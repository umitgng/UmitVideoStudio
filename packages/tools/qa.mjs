// Check a finished video: length, frames, size, loudness, true peak, frozen and black stretches.
//   npm run vs -- qa example-001-hello-sun      the render in out/<channel>/<no-name>.mp4
//   npm run vs -- qa some/file.mp4 [--freeze=4] [--black=0.5] [--lufs=-14]
// --freeze: seconds of an unchanged picture that count as a problem (default 4: a still ending must not stay longer).
// --black: seconds of black picture that count (default 0.5: a dip to black at a cut is shorter). --lufs: the loudness
// target (YouTube plays at -14).
// A Short (vertical, up to 3 minutes) also gets its opening measured; LOOK lines are to weigh, not problems.
// Exit code 1 when a problem is found. Nothing is changed.
import fs from "node:fs";
import path from "node:path";
import { checkFilm, checkOpening, hasFfmpeg } from "./lib/media.mjs";
import { root } from "./lib/local.mjs";
import { finishedFilm } from "./lib/videos.mjs";

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const arg = args.find((a) => !a.startsWith("--"));
if (!arg) {
  console.error("Usage: npm run vs -- qa <video-id | file.mp4> [--freeze=4] [--black=0.5] [--lufs=-14]");
  process.exit(1);
}

const expect = { freeze: 4, black: 0.5 };
const { file, video } = finishedFilm(arg);
if (!fs.existsSync(file)) {
  console.error(`No file ${file}${video ? "" : " (and no video with that id: npm run vs -- list)"}`);
  process.exit(1);
}
if (!hasFfmpeg()) {
  console.error("Checking a film needs the free program ffmpeg: docs/commands.md says how to get it. Until then look at `frames`.");
  process.exit(1);
}
if (option("freeze")) expect.freeze = Number(option("freeze"));
if (option("black")) expect.black = Number(option("black"));
if (option("lufs")) expect.lufs = Number(option("lufs"));

const q = checkFilm(file, expect);
const i = q.info;
console.log(`${path.relative(root, file)}`);
console.log(`  ${i.seconds.toFixed(2)} s, ${i.frames} frames at ${+i.fps.toFixed(3)} fps, ${i.width}x${i.height}, ${(i.bytes / 1048576).toFixed(1)} MB`);
console.log(`  sound ${i.audio ? `${q.lufs} LUFS, true peak ${q.peak} dBFS` : "none"}`);
const words = {
  frozen: (p) => `picture frozen for ${expect.freeze} s or more from ${p.at} s`,
  black: (p) => `black picture for ${p.seconds} s from ${p.at} s`,
  frames: (p) => `${p.found} frames, expected ${p.expected}`,
  size: (p) => `size ${p.found}, expected ${p.expected}`,
  loudness: (p) => `loudness ${p.found} LUFS, target ${p.expected} ±1 (${p.found > p.expected ? "YouTube turns it down" : "plays quieter than other videos; YouTube does not turn it up"})`,
  peak: (p) => `true peak ${p.found} dBFS (above -0.5 can distort after encoding)`,
  silent: () => "no sound",
};
for (const p of q.problems) console.log(`  CHECK ${words[p.kind](p)}`);
const o = checkOpening(file, i);
if (o) {
  const at = (s, none) => (s === null ? none : `${s.toFixed(1)} s`);
  console.log(`  opening: moves at ${at(o.movesAt, "-")}, new picture at ${at(o.renewedAt, "-")}${i.audio ? `, sound at ${at(o.soundAt, "-")}, first 2 s ${o.headDb > 0 ? "+" : ""}${o.headDb} dB against the whole` : ""}`);
  const notes = {
    still: "nothing moves in the first 2 s",
    same: "the first picture stays over 5 s (small movements and new text are not counted)",
    silent: "no sound in the first second",
    quiet: "the first 2 s are 10 dB or more under the film",
  };
  for (const n of o.notes) console.log(`  LOOK ${notes[n]}`);
}
console.log(q.problems.length ? `${q.problems.length} problem(s).` : "  clean");
process.exit(q.problems.length ? 1 : 0);
