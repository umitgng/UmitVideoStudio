// A public dir that holds only what the given compositions need, so bundling copies one video's media instead of all of it.
//   const dir = scopedPublicDir(["example-001-hello-sun"])  -> .remotion/public with links:
//     example/001-hello-sun -> channels/example/001-hello-sun
//     _models                           -> channels/_models   (shared 3D models, always)
// "lab-..." ids get the shared folders only. Links are junctions on Windows (no admin rights needed).
import fs from "node:fs";
import path from "node:path";
import { root } from "./local.mjs";

export { root };
const channels = path.join(root, "channels");
const SHARED = ["_models"];

// "example-001-hello-sun" -> "example/001-hello-sun"
// A channel name may hold dashes itself: the video part starts at the first number.
export const splitId = (id) => {
  const m = id.match(/^(.+?)-(\d.*)$/);
  if (m) return [m[1], m[2]];
  const [channel, ...rest] = id.split("-");
  return [channel, rest.join("-")];
};
export const videoDir = (id) => path.join(...splitId(id));

const link = (target, at) => {
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.symlinkSync(target, at, process.platform === "win32" ? "junction" : "dir");
};

// remove only links and the empty folders that held them; never follows a link into the content
const clear = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isSymbolicLink()) {
      try {
        fs.unlinkSync(p);
      } catch {
        fs.rmdirSync(p);
      }
    } else if (e.isDirectory()) {
      clear(p);
      fs.rmdirSync(p);
    } else {
      throw new Error(`Unexpected file in the scoped public dir: ${p}`);
    }
  }
};

export const bundleDir = path.join(root, ".remotion", "bundle"); // renders
// Check frames have a place of their own: they may be drawn while a render runs, and neither pulls the media links from under the other.
export const checkBundle = path.join(root, ".remotion", "check", "bundle");
export const checkPublic = path.join(root, ".remotion", "check", "public");

// Remotion forwards links in the public dir into the bundle but never empties an old bundle, so start clean.
// fs.rmSync removes a junction itself and does not descend into it (checked on Windows).
export const clearBundle = (dir = bundleDir) => fs.rmSync(dir, { recursive: true, force: true });

// dir defaults to .remotion/public (given to the bundler); pass <bundle>/public to re-point a reused bundle
export const scopedPublicDir = (ids, dir = path.join(root, ".remotion", "public")) => {
  clear(dir);
  fs.mkdirSync(dir, { recursive: true });
  for (const name of SHARED) {
    if (fs.existsSync(path.join(channels, name))) link(path.join(channels, name), path.join(dir, name));
  }
  for (const id of ids) {
    if (id.startsWith("lab-")) continue;
    const rel = videoDir(id);
    const src = path.join(channels, rel);
    if (!fs.existsSync(src)) throw new Error(`No content folder for ${id}: ${src}`);
    if (!fs.existsSync(path.join(dir, rel))) link(src, path.join(dir, rel));
  }
  return dir;
};
