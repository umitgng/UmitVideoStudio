// Where things are. Out of the box everything lives in the repo folder, ignored by git: channels/ (videos), out/ (films),
// inbox/ (files you drop in). To keep them elsewhere, copy videostudio.local.example.json to videostudio.local.json,
// set what you need and run `npm run vs -- link`:
//   content  folder that holds channels/ and inbox/. Keep it on a local disk: a render reads it for every frame.
//   out      finished films; may be a cloud-synced folder (default <content>/out)
//   ffmpeg   a full ffmpeg (Remotion's own lacks loudnorm, ebur128, minterpolate...); default .tools/ffmpeg/, then the one on PATH
// VIDEOSTUDIO_CONTENT overrides "content", FFMPEG overrides "ffmpeg".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const localFile = path.join(root, "videostudio.local.json");
const exe = (name) => (process.platform === "win32" ? `${name}.exe` : name);

export const readLocal = () => {
  const cfg = fs.existsSync(localFile) ? JSON.parse(fs.readFileSync(localFile, "utf8").replace(/^\uFEFF/, "")) : {};
  const content = path.resolve(root, process.env.VIDEOSTUDIO_CONTENT ?? cfg.content ?? ".");
  const named = process.env.FFMPEG ?? cfg.ffmpeg;
  const own = path.join(root, ".tools", "ffmpeg", exe("ffmpeg"));
  return {
    content,
    out: path.resolve(root, cfg.out ?? path.join(content, "out")),
    ffmpeg: named ? path.resolve(root, named) : fs.existsSync(own) ? own : "ffmpeg", // a bare name is looked up on PATH
  };
};

/** What belongs where: folder in the repo -> the real folder (the same one when nothing is set). */
export const places = () => {
  const { content, out } = readLocal();
  return { channels: path.join(content, "channels"), out, inbox: path.join(content, "inbox") };
};

// A fresh clone has no content folders; the studio cannot start without channels/.
for (const [name, target] of Object.entries(places())) if (path.join(root, name) === target) fs.mkdirSync(target, { recursive: true });
