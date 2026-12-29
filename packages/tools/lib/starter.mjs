// What a template's starter.mjs works with: a tune, pictures and clips, all made here by code (our own, no download).
//   export default async ({ tune, picture, clip }) => ({ ...video.json without "template" })
// The files land in the new video's folder, so it renders at once; the user swaps them for a song and pictures of their own.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { writeConfig } from "./config.mjs";
import { root } from "./local.mjs";
import { remotion } from "./remotion.mjs";
import { writeWav } from "./audio.mjs";
import { TUNE_RATE, compose } from "./tune.mjs";

const svg = (body, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);

export const kit = (dir) => {
  const at = (file) => {
    const p = path.join(dir, file);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    return p;
  };
  return {
    /** tune("song.wav", 16): that many seconds of music; a third argument sets the mood or the notes (lib/tune.mjs) */
    tune: (file, seconds, options) => writeWav(at(file), compose(seconds, options), TUNE_RATE),
    /** picture("images/sun.png", <svg body>, 800, 800): transparent where nothing is drawn */
    picture: (file, body, w = 800, h = 800) => sharp(svg(body, w, h)).png().toFile(at(file)),
    /** clip("images/road.mp4", 3, (second) => <svg body>): a silent 1280x720 clip at 30 fps */
    clip: async (file, seconds, draw) => {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vs-clip-"));
      try {
        const frames = Array.from({ length: Math.round(seconds * 30) }, (_, i) => i);
        await Promise.all(
          Array.from({ length: 4 }, async () => {
            for (let i = frames.shift(); i !== undefined; i = frames.shift())
              await sharp(svg(draw(i / 30), 1280, 720)).jpeg({ quality: 92 }).toFile(path.join(tmp, `f${String(i).padStart(4, "0")}.jpg`));
          }),
        );
        const r = remotion(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(tmp, "f%04d.jpg"), "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", at(file)]);
        if (r.status !== 0) throw new Error(`could not make ${file}`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
  };
};

/** Fills a video folder from a template's starter.mjs. A folder with a plan may exist already; one with a video.json may not. */
export const startFrom = async (template, dir) => {
  const mine = !fs.existsSync(dir);
  const { default: starter } = await import(pathToFileURL(path.join(root, "templates", template, "starter.mjs")).href);
  fs.mkdirSync(path.join(dir, "images"), { recursive: true });
  try {
    writeConfig(path.join(dir, "video.json"), { template, ...(await starter(kit(dir))) });
  } catch (e) {
    if (mine) fs.rmSync(dir, { recursive: true, force: true }); // made just above: a half-filled video must not stay behind
    throw e;
  }
};
