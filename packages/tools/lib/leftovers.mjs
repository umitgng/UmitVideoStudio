// What Remotion leaves behind outside .remotion, all of it regenerable:
//   node_modules/.cache/webpack/remotion-*     the bundling cache (saves about 10 s on a bundle, grows past 1 GB)
//   <system temp>/remotion-v*-assets*, remotion-webpack-bundle-*    working folders of finished or stopped renders
// Nothing else in the temp folder is touched: other programs keep their files there.
// `idle`: not used in the last hour, so `clean --apply` may take it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { root } from "./local.mjs";

const HOUR = 3600e3;
/** { bytes, at } of a file or folder: its size and when anything in it last changed; links are not followed */
export const measure = (p) => {
  const s = fs.lstatSync(p, { throwIfNoEntry: false });
  if (!s || s.isSymbolicLink()) return { bytes: 0, at: 0 };
  if (!s.isDirectory()) return { bytes: s.size, at: s.mtimeMs };
  let [bytes, at] = [0, s.mtimeMs];
  let names = [];
  try {
    names = fs.readdirSync(p);
  } catch {}
  for (const e of names) {
    const m = measure(path.join(p, e));
    bytes += m.bytes;
    at = Math.max(at, m.at);
  }
  return { bytes, at };
};
// rmSync removes a link itself and does not follow it
const remover = (paths) => () => {
  let all = true;
  for (const p of paths) {
    try {
      fs.rmSync(p, { recursive: true, force: true });
    } catch {
      all = false; // open in another program: next time
    }
  }
  return all;
};
const children = (dir, pattern) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => pattern.test(n)).map((n) => path.join(dir, n)) : []);

/** [{ name, bytes, idle, old, remove() }] */
export const leftovers = () => {
  const now = Date.now();
  const list = [];
  const pkg = path.join(root, "node_modules", "remotion", "package.json");
  const version = fs.existsSync(pkg) ? JSON.parse(fs.readFileSync(pkg, "utf8")).version : "";
  for (const p of children(path.join(root, "node_modules", ".cache", "webpack"), /^remotion-/)) {
    const { bytes, at } = measure(p);
    const current = p.endsWith(version);
    const idle = !current || now - at > HOUR; // nothing uses the cache of a version that is no longer installed
    list.push({ name: path.relative(root, p), bytes, idle, old: idle && (!current || bytes > 1024 ** 3), remove: remover([p]) });
  }
  const groups = { idle: [], busy: [], old: [] };
  const sums = { idle: 0, busy: 0, old: 0 };
  for (const p of children(os.tmpdir(), /^(remotion-v[\d.]+-assets|remotion-webpack-bundle-)/)) {
    const { bytes, at } = measure(p);
    const g = now - at > 24 * HOUR ? "old" : now - at > HOUR ? "idle" : "busy";
    groups[g].push(p);
    sums[g] += bytes;
  }
  const label = { old: "older than a day", idle: "from today", busy: "from the last hour" };
  for (const g of ["old", "idle", "busy"])
    if (groups[g].length)
      list.push({ name: `temp folder: ${groups[g].length} render folder(s) ${label[g]}`, bytes: sums[g], idle: g !== "busy", old: g === "old", remove: remover(groups[g]) });
  return list;
};
