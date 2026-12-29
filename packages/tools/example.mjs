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
const wanted = [["001-hello-sun", FIRST]];
if (process.argv.includes("--all")) listTemplates().filter((t) => t !== FIRST).forEach((t, i) => wanted.push([`${String(i + 2).padStart(3, "0")}-${t}`, t]));

for (const [name, template] of wanted) {
  const dir = path.join(root, "channels", "example", name);
  const there = fs.existsSync(dir);
  if (!there) await startFrom(template, dir);
  console.log(`channels/example/${name}  ${template}${there ? "  (already there, left as it is)" : ""}`);
}
console.log(`\nNext: npm run vs -- render example-${wanted[0][0]}   or   npm run dev`);
