// What can go: regenerable build output, and media that no video.json mentions.
//   npm run vs -- clean            list only
//   npm run vs -- clean --apply delete the "regenerable" group (never media); what was used in the last hour stays,
//                            because another session may be working with it
// Regenerable: .remotion/bundle, .remotion/public, .remotion/check, .remotion/frames (check frames and contact sheets), and what lib/leftovers.mjs
// finds: Remotion's bundling cache in node_modules/.cache and the folders its renders left in the system temp folder.
// Review (listed, never deleted here): per video, files under images/ or media/ whose name and folder appear nowhere in its
// video.json (orig/ and src/ are kept on purpose: clear-bg and re-cuts start from them). A template can still use a
// file by a fixed name, so look before deleting.
import fs from "node:fs";
import path from "node:path";
import { leftovers, measure } from "./lib/leftovers.mjs";
import { root } from "./lib/local.mjs";

const apply = process.argv.includes("--apply");
const channels = path.join(root, "channels");
const KEEP_DIRS = new Set(["orig", "src"]);

const size = (p) => {
  const s = fs.lstatSync(p, { throwIfNoEntry: false });
  if (!s || s.isSymbolicLink()) return 0; // a link costs nothing and is never followed
  if (!s.isDirectory()) return s.size;
  return fs.readdirSync(p).reduce((t, e) => t + size(path.join(p, e)), 0);
};
const mb = (n) => `${(n / 1024 / 1024).toFixed(1).padStart(8)} MB`;

console.log("== regenerable" + (apply ? " (deleting)" : ""));
let freed = 0;
for (const rel of [".remotion/bundle", ".remotion/public", ".remotion/check", ".remotion/frames"]) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) continue;
  const { bytes: n, at } = measure(p);
  const busy = Date.now() - at < 3600e3;
  if (!(apply && busy)) freed += n;
  console.log(`${mb(n)}  ${rel}${busy ? "  (used in the last hour: --apply keeps it)" : ""}`);
  if (apply && !busy) fs.rmSync(p, { recursive: true, force: true }); // removes junctions, does not descend into them
}
for (const l of leftovers()) {
  const drop = apply && l.idle; // a render of another session may still use the others
  if (drop && !l.remove()) continue;
  if (drop || !apply) freed += l.bytes;
  console.log(`${mb(l.bytes)}  ${l.name}${l.idle ? "" : "  (used in the last hour: --apply keeps it)"}`);
}

console.log("\n== review: not mentioned in video.json");
let review = 0;
const walk = (dir, text, out) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (KEEP_DIRS.has(e.name)) continue;
      // a folder named in video.json (frame sequences such as "coach-run") is used as a whole
      if (text.includes(e.name)) continue;
      walk(p, text, out);
    } else if (!e.name.startsWith(".") && !text.includes(e.name) && !text.includes(path.parse(e.name).name)) {
      out.push(p);
    }
  }
};
for (const channel of fs.readdirSync(channels, { withFileTypes: true })) {
  if (!channel.isDirectory() || channel.name.startsWith("_")) continue;
  for (const video of fs.readdirSync(path.join(channels, channel.name), { withFileTypes: true })) {
    const dir = path.join(channels, channel.name, video.name);
    const cfg = path.join(dir, "video.json");
    if (!video.isDirectory() || !fs.existsSync(cfg)) continue;
    const text = fs.readFileSync(cfg, "utf8");
    const found = [];
    for (const media of ["images", "media"]) {
      const d = path.join(dir, media);
      if (fs.existsSync(d)) walk(d, text, found);
    }
    for (const f of found) {
      review += size(f);
      console.log(`${mb(size(f))}  ${path.relative(root, f)}`);
    }
  }
}
console.log(`\n${apply ? "freed" : "regenerable"} ${mb(freed).trim()}, to review ${mb(review).trim()}`);
if (!apply && freed > 0) console.log("Run with --apply to delete the regenerable group.");
