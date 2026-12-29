// New video folder, started from a similar video (same template): its video.json is copied, its media is not.
//   npm run vs -- new songs/001-sunny-letters --from=example-001-hello-sun
// Creates channels/<channel>/<no-name>/ with video.json and images/. The video shows up in Studio by itself.
// Then: put the song in the folder, rewrite lyrics and times in video.json (npm run vs -- bpm / transcribe).
import fs from "node:fs";
import path from "node:path";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { listVideos } from "./lib/videos.mjs";

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
const from = args.find((a) => a.startsWith("--from="))?.slice("--from=".length);
const videos = listVideos();

const usage = () => {
  console.error("Usage: npm run vs -- new <channel>/<no-name> --from=<video-id>\n\nStart from one of:");
  if (!videos.length) console.error("  nothing yet: npm run vs -- example");
  for (const v of videos) console.error(`  ${v.id.padEnd(36)} ${v.template}`);
  process.exit(1);
};
if (!target || !from) usage();

const m = target.match(/^([a-z][a-z0-9-]*)\/(\d{3}-[a-z0-9-]+)$/);
if (!m) {
  console.error(`"${target}" should look like songs/001-short-name (lowercase letters, digits, hyphens; the video starts with a 3-digit number).`);
  process.exit(1);
}
const [, channel, name] = m;
const source = videos.find((v) => v.id === from);
if (!source) {
  console.error(`No video "${from}".`);
  usage();
}

const dir = path.join(root, "channels", channel, name);
if (fs.existsSync(dir)) {
  console.error(`${path.relative(root, dir)} already exists.`);
  process.exit(1);
}
const number = name.slice(0, 3);
const clash = videos.find((v) => v.channel === channel && v.id.startsWith(`${channel}-${number}-`));
if (clash) console.warn(`note: ${clash.id} already uses number ${number} in ${channel}.`);

const cfg = readConfig(path.join(source.dir, "video.json"));
if ("timingIsDraft" in cfg) cfg.timingIsDraft = true;
fs.mkdirSync(path.join(dir, "images"), { recursive: true });
writeConfig(path.join(dir, "video.json"), cfg);

console.log(`created channels/${channel}/${name}/ (video.json from ${from}, template ${cfg.template})
next:
  1. put the song (and images, clips) in the folder
  2. rewrite title, lyrics and times in video.json: npm run vs -- bpm ${channel}-${name}, npm run vs -- transcribe ${channel}-${name}
  3. check: npm run vs -- frames ${channel}-${name} "0-300:60"`);
