// Keep content outside the repo folder: links channels/, out/ and inbox/ to the folders in videostudio.local.json.
//   npm run vs -- link
// Only needed when that file sets other places (see lib/local.mjs). Windows gets directory junctions (no admin rights
// needed), other systems symlinks. Never deletes a folder with files in it.
import fs from "node:fs";
import path from "node:path";
import { places, root } from "./lib/local.mjs";

const links = Object.entries(places()).filter(([name, target]) => path.join(root, name) !== target);
if (!links.length) console.log("nothing to link: channels/, out/ and inbox/ are in the repo folder (videostudio.local.json can move them)");

let failed = false;
for (const [name, target] of links) {
  const link = path.join(root, name);
  fs.mkdirSync(target, { recursive: true });

  const stat = fs.lstatSync(link, { throwIfNoEntry: false });
  if (stat?.isSymbolicLink()) {
    const current = path.resolve(root, fs.readlinkSync(link).replace(/^\\\\\?\\/, ""));
    if (current.toLowerCase() === target.toLowerCase()) {
      console.log(`ok      ${name} -> ${target}`);
      continue;
    }
    // remove the link itself, never recursively: the folder it points to stays untouched
    try {
      fs.unlinkSync(link);
    } catch {
      fs.rmdirSync(link);
    }
  } else if (stat?.isDirectory()) {
    if (fs.readdirSync(link).length > 0) {
      console.error(`skip    ${name}: a real folder with files is in the way. Move its contents to ${target}, then run again.`);
      failed = true;
      continue;
    }
    fs.rmdirSync(link);
  } else if (stat) {
    console.error(`skip    ${name}: a file is in the way.`);
    failed = true;
    continue;
  }
  fs.symlinkSync(target, link, process.platform === "win32" ? "junction" : "dir");
  console.log(`linked  ${name} -> ${target}`);
}
process.exit(failed ? 1 : 0);
