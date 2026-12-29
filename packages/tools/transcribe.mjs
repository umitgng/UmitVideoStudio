// Automatic cue timing: transcribe a song with Whisper, line the heard words up with the cue texts in video.json,
// and show (or write) the start time of every cue.
//   npm run vs -- transcribe example-001-hello-sun                 dry run: prints a table, changes nothing
//   npm run vs -- transcribe example-001-hello-sun --apply         writes the new "at" values into video.json
//   npm run vs -- transcribe channels/example/001-hello-sun/song.wav --lang tr
// Options: --lang <en|tr|...>  (default en)   --model <name>  (default small.en, or small for other languages)
//          --apply  write times       --final  with --apply: also set "timingIsDraft": false
//          --reuse  skip Whisper and use the whisper.json from the last run
// Whisper output is saved next to the video as whisper.json (git-ignored). The model must already be installed:
//   npm install --no-save @remotion/whisper-webgpu@4.0.551 @huggingface/transformers@4.2.0     (the Whisper packages, large)
//   npx remotion whisper install small.en                                                      (the model, 586 MB)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { videoDir } from "./lib/public.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHANNELS = path.join(ROOT, "channels");
const AUDIO = /\.(mp3|wav|m4a|ogg|flac)$/i;

const die = (msg) => {
  console.error(msg);
  process.exit(1);
};

// ---------- arguments ----------
if (!existsSync(path.join(ROOT, "node_modules", "@remotion", "whisper-webgpu")))
  die("Whisper is optional and not installed yet. Ask before this large download:\n  npm install --no-save @remotion/whisper-webgpu@4.0.551 @huggingface/transformers@4.2.0\n  npx remotion whisper install small.en");
const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const valueIdx = new Set(["--lang", "--model"].flatMap((n) => (args.includes(n) ? [args.indexOf(n) + 1] : [])));
const target = args.find((a, i) => !a.startsWith("--") && !valueIdx.has(i));
if (!target) die("Usage: npm run vs -- transcribe <video-id | audio file> [--lang en|tr] [--model name] [--apply] [--final]");

const lang = option("lang") ?? "en";
const model = option("model") ?? (lang === "en" ? "small.en" : "small");

let dir, audioFile;
if (AUDIO.test(target)) {
  audioFile = path.resolve(target);
  dir = path.dirname(audioFile);
} else {
  dir = path.join(CHANNELS, target.includes("/") ? target : videoDir(target));
}
const configFile = path.join(dir, "video.json");
if (!dir.startsWith(CHANNELS + path.sep) || !existsSync(configFile)) die(`No video.json under ${path.relative(ROOT, dir)}`);
const config = readConfig(configFile);
const linesKey = config.cues ? "cues" : "lyrics"; // runner templates call their lines "lyrics"
audioFile ??= path.join(dir, config.audio);
if (!existsSync(audioFile)) die(`Audio file missing: ${audioFile}`);

// ---------- Whisper ----------
const run = (command, capture = false) =>
  spawnSync(command, { cwd: ROOT, shell: true, encoding: "utf8", stdio: capture ? ["ignore", "pipe", "pipe"] : "inherit" });

const rawFile = path.join(dir, "whisper.json");
const reuse = flag("reuse");
if (reuse && !existsSync(rawFile)) die(`--reuse needs a previous run: ${path.relative(ROOT, rawFile)} not found`);
const listing = reuse ? { status: 0, stdout: "" } : run("npx remotion whisper ls", true);
if (listing.status !== 0) die(`Whisper is not usable: ${(listing.stderr || listing.stdout).trim().split("\n")[0]}`);
// eslint-disable-next-line no-control-regex
const row = listing.stdout.replace(/\u001b\[[0-9;]*m/g, "").split("\n").find((l) => l.trim().split(/\s+/)[0] === model);
if (!reuse && !row) die(`Unknown model "${model}". See: npx remotion whisper ls`);
if (!reuse && /not installed/i.test(row)) die(`Model "${model}" is not installed (${row.trim().split(/\s{2,}/)[1] ?? "large"} download).\nInstall it first: npx remotion whisper install ${model}`);

const langArg = lang === "en" && model.endsWith(".en") ? "" : ` --language ${lang}`;
const result = reuse ? { status: 0 } : run(`npx remotion whisper transcribe "${audioFile}" --raw --model ${model}${langArg} --output "${rawFile}" --quiet`);
if (result.status !== 0) die("Whisper failed (see output above).");
const heard = JSON.parse(readFileSync(rawFile, "utf8")).words.map((w) => ({ text: w.text.trim(), start: w.startInSeconds, end: w.endInSeconds }));

// ---------- align heard words to the cue words ----------
const norm = (s) => s.toLocaleLowerCase(lang).replace(/[^\p{L}\p{N}]/gu, "");
const lyrics = config[linesKey].flatMap((cue, c) => cue.text.split(/\s+/).map(norm).filter(Boolean).map((w) => ({ w, cue: c })));

/** Needleman-Wunsch over words: equal words score best, a different word may still take the slot (misheard), gaps cost. */
function align(a, b) {
  const MATCH = 2, SUB = -1, GAP = -1;
  const n = a.length, m = b.length, s = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) s[i][0] = i * GAP;
  for (let j = 1; j <= m; j++) s[0][j] = j * GAP;
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      s[i][j] = Math.max(s[i - 1][j - 1] + (a[i - 1].w === b[j - 1].w ? MATCH : SUB), s[i - 1][j] + GAP, s[i][j - 1] + GAP);
  const pairs = new Array(n).fill(-1);
  for (let i = n, j = m; i > 0 && j > 0; ) {
    if (s[i][j] === s[i - 1][j - 1] + (a[i - 1].w === b[j - 1].w ? MATCH : SUB)) pairs[--i] = --j;
    else if (s[i][j] === s[i - 1][j] + GAP) i--;
    else j--;
  }
  return pairs;
}
const pairs = align(lyrics, heard.map((h) => ({ w: norm(h.text) })));

// ---------- per-cue start time ----------
const rows = config[linesKey].map((cue, c) => {
  const first = lyrics.findIndex((l) => l.cue === c);
  const j = pairs[first];
  const exact = j >= 0 && lyrics[first].w === norm(heard[j].text);
  return { cue, c, at: j >= 0 ? Math.round(heard[j].start * 100) / 100 : null, exact, heardAs: j >= 0 ? heard[j].text : null };
});

console.log(`\n${heard.length} words heard, ${lyrics.length} in the cue texts (${path.relative(ROOT, audioFile)}, model ${model})\n`);
console.log(" #   current    heard   diff  first word");
let problems = 0;
for (const r of rows) {
  const now = r.cue.at, diff = r.at == null ? null : r.at - now;
  const note = r.at == null ? "NOT FOUND, keeps current" : !r.exact ? `heard as "${r.heardAs}"` : Math.abs(diff) > 0.5 ? "CHECK: large difference" : "";
  if (note) problems++;
  console.log(
    `${String(r.c + 1).padStart(2)}  ${now.toFixed(2).padStart(8)}  ${r.at == null ? "      -" : r.at.toFixed(2).padStart(7)}  ${diff == null ? "     -" : ((diff >= 0 ? "+" : "") + diff.toFixed(2)).padStart(6)}  ${r.cue.text.split(/\s+/)[0].padEnd(10)} ${note}`,
  );
}
console.log(problems ? `\n${problems} cue(s) need a look.` : "\nAll cues matched.");

if (!flag("apply")) {
  console.log("Dry run: video.json unchanged. Add --apply to write these times.");
} else {
  config[linesKey] = config[linesKey].map((cue, c) => ({ ...cue, at: rows[c].at ?? cue.at }));
  if (flag("final")) config.timingIsDraft = false;
  writeConfig(configFile, config);
  console.log(`Wrote ${rows.filter((r) => r.at != null).length} times to ${path.relative(ROOT, configFile)}${flag("final") ? " (final)" : ""}.`);
}
