// Pictures drawn by code: runs channels/<channel>/<no-name>/draw.mjs, which gets the same helpers as a template's starter.mjs.
//   npm run vs -- draw stories-001-lighthouse                         draws what is not there yet
//   npm run vs -- draw stories-001-lighthouse --again=images/boat.png  draws this one again (--again alone: all of them)
// draw.mjs exports a function; bodies are SVG, everything outside the shapes stays transparent:
//   export default async ({ picture, clip, tune, art }) => {
//     await picture("images/boat.png", `<rect width="1080" height="1920" fill="#14305c"/>...`, 1080, 1920);
//     await clip("images/sea.mp4", 4, (second) => `<svg body at that second, 1280x720>`);
//     await picture("images/sun.png", art.SUN);              // art: the ready drawings of lib/art.mjs
//   };
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as art from "./lib/art.mjs";
import { root } from "./lib/local.mjs";
import { videoDir } from "./lib/public.mjs";
import { kit } from "./lib/starter.mjs";

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const again = args.includes("--again") || args.find((a) => a.startsWith("--again="))?.slice(8);
const dir = id && path.join(root, "channels", videoDir(id));
const file = dir && path.join(dir, "draw.mjs");
if (!file || !fs.existsSync(file)) {
  console.error(file ? `${path.relative(root, file)} is missing; how it looks: packages/tools/draw.mjs` : "Usage: npm run vs -- draw <video-id> [--again[=<file>]]");
  process.exit(1);
}
let drawn = 0;
let kept = 0;
const helpers = Object.fromEntries(
  Object.entries(kit(dir)).map(([name, make]) => [
    name,
    async (out, ...rest) => {
      // a file that is there may be the user's own by now
      if (fs.existsSync(path.join(dir, out)) && again !== true && again !== out) return void kept++;
      await make(out, ...rest);
      drawn++;
      console.log(path.relative(root, path.join(dir, out)));
    },
  ]),
);
const { default: draw } = await import(pathToFileURL(file).href);
await draw({ ...helpers, art });
console.log(`${drawn} drawn${kept ? `, ${kept} already there and kept (--again draws them anew)` : ""}`);
