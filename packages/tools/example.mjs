// Example videos for a fresh install; their tunes, pictures and clips are made here by code (our own, no download).
//   npm run vs -- example          one small video: channels/example/001-hello-sun
//   npm run vs -- example --all    one video of every template
// Adds only: an existing folder is left as it is.
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib/local.mjs";
import { startFrom } from "./lib/starter.mjs";
import { listTemplates } from "./lib/videos.mjs";

const FIRST = "song-words";
const channel = path.join(root, "channels", "example");
const there = fs.existsSync(channel) ? fs.readdirSync(channel) : [];
const wanted = [["hello-sun", FIRST]];
if (process.argv.includes("--all")) for (const t of listTemplates()) if (t !== FIRST) wanted.push([t, t]);

for (const [name, template] of wanted) {
  const old = there.find((d) => d.replace(/^\d+-/, "") === name);
  // the next free number: a template that came later never takes the place of an earlier example
  const next = Math.max(0, ...there.map((d) => parseInt(d, 10) || 0)) + 1;
  const folder = old ?? `${String(next).padStart(3, "0")}-${name}`;
  if (!old) {
    await startFrom(template, path.join(channel, folder));
    there.push(folder);
  }
  console.log(`channels/example/${folder}  ${template}${old ? "  (already there, left as it is)" : ""}`);
}
console.log(`\nNext: npm run vs -- render example-${there.find((d) => d.endsWith(wanted[0][0]))}   or   npm run dev`);
