// Is this machine ready to make videos?   npm run vs -- doctor
// Checks Node, packages, the content folders, the render browser, ffmpeg, Whisper (optional), and that every video
// names a known template and files that exist. "warn" lines are optional things; only FAIL lines need fixing (exit code 1).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { places, readLocal, root } from "./lib/local.mjs";
import { hasFfmpeg } from "./lib/media.mjs";
import { listTemplates, listVideos } from "./lib/videos.mjs";

let failures = 0;
const ok = (text) => console.log(`ok    ${text}`);
const warn = (text) => console.log(`warn  ${text}`);
const fail = (text) => {
  failures++;
  console.log(`FAIL  ${text}`);
};
const run = (cmd, args, cwd = root) => spawnSync(cmd, args, { cwd, encoding: "utf8" });

// Node and packages
const major = Number(process.versions.node.split(".")[0]);
(major >= 22 ? ok : fail)(`Node ${process.versions.node}${major >= 22 ? "" : " (22 or newer needed)"}`);
const remotionPkg = path.join(root, "node_modules", "remotion", "package.json");
if (fs.existsSync(remotionPkg)) ok(`packages installed (remotion ${JSON.parse(fs.readFileSync(remotionPkg, "utf8")).version})`);
else fail("packages missing: npm install");

// where videos and films live
const local = readLocal();
const same = (a, b) => (process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b);
for (const [name, target] of Object.entries(places())) {
  const here = path.join(root, name);
  if (same(here, target)) {
    (fs.existsSync(here) ? ok : fail)(`${name}/`);
    continue;
  }
  const st = fs.lstatSync(here, { throwIfNoEntry: false });
  if (!st?.isSymbolicLink()) {
    fail(`${name}/ should be a link to ${target}: npm run vs -- link`);
    continue;
  }
  const real = path.resolve(root, fs.readlinkSync(here).replace(/^\\\\\?\\/, ""));
  if (!same(real, target)) fail(`${name}/ points to ${real}, settings say ${target}: npm run vs -- link`);
  else if (!fs.existsSync(target)) fail(`${name}/ -> ${target} is not reachable`);
  else ok(`${name}/ -> ${target}`);
}
try {
  const probe = path.join(local.out, `.doctor-${process.pid}`);
  fs.writeFileSync(probe, "");
  fs.rmSync(probe);
  ok("out/ is writable");
} catch (e) {
  fail(`out/ is not writable: ${e.message}`);
}

// render browser, ffmpeg, Whisper
const shell = path.join(root, "node_modules", ".remotion", "chrome-headless-shell");
if (fs.existsSync(shell)) ok("render browser (chrome-headless-shell) present");
else warn("render browser not downloaded yet: the first render downloads it (about 100 MB)");
if (hasFfmpeg()) {
  const v = run(local.ffmpeg, ["-hide_banner", "-version"]).stdout.split("\n")[0];
  const filters = run(local.ffmpeg, ["-hide_banner", "-filters"]).stdout;
  const missing = ["minterpolate", "loudnorm", "freezedetect"].filter((f) => !new RegExp(` ${f} `).test(filters));
  (missing.length ? warn : ok)(`full ffmpeg: ${v.replace(/ Copyright.*/, "")}${missing.length ? ` (missing ${missing.join(", ")})` : ""}`);
} else {
  warn("no full ffmpeg: films render without it, but levelling the sound, qa and sheet need one (docs/commands.md, \"ffmpeg\")");
}
const cache = path.join(root, "node_modules", "@huggingface", "transformers", ".cache");
const models = fs.existsSync(cache) ? fs.readdirSync(cache).filter((d) => d.startsWith("whisper")) : [];
if (models.length) ok(`Whisper models: ${models.join(", ")}`);
else warn("no Whisper: only `transcribe` needs it, a large download (npm run vs -- transcribe tells how)");

// videos
const templates = new Set(listTemplates());
const videos = listVideos();
const unknown = videos.filter((v) => !templates.has(v.template));
if (unknown.length) for (const v of unknown) fail(`${v.id}: template "${v.template}" unknown (known: ${[...templates].join(", ")})`);
else ok(`${videos.length} videos, ${templates.size} templates${videos.length ? "" : " (try: npm run vs -- example)"}`);

// songs, pictures and clips a video.json names but nobody has: the film would come out with holes
for (const v of videos) {
  const have = new Set(fs.readdirSync(v.dir, { recursive: true }).map((f) => path.basename(String(f))));
  const named = [...fs.readFileSync(path.join(v.dir, "video.json"), "utf8").matchAll(/"([^"\n]+\.(?:mp3|wav|m4a|mp4|webm|mov|png|jpe?g|webp|gif))"/gi)].map((m) => path.basename(m[1]));
  const lost = [...new Set(named)].filter((n) => !have.has(n));
  if (lost.length) warn(`${v.id}: named in video.json but not in its folder: ${lost.join(", ")}`);
}

console.log(failures ? `\n${failures} problem(s) to fix.` : "\nReady.");
process.exit(failures ? 1 : 0);
