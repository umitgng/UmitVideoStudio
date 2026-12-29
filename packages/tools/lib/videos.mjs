// The videos the studio knows, found the same way studio/Root.tsx finds them:
// every channels/<channel>/<video>/video.json, "_" and "." folders skipped (channel or video), id "<channel>-<video>", template from video.json.
import fs from "node:fs";
import path from "node:path";
import { readConfig } from "./config.mjs";
import { root } from "./local.mjs";
import { outputFile } from "./plan.mjs";

const channels = path.join(root, "channels");

export const listVideos = () =>
  fs
    .readdirSync(channels, { withFileTypes: true })
    .filter((c) => c.isDirectory() && !/^[_.]/.test(c.name))
    .flatMap((c) =>
      fs
        .readdirSync(path.join(channels, c.name), { withFileTypes: true })
        .filter((v) => v.isDirectory() && !/^[_.]/.test(v.name) && fs.existsSync(path.join(channels, c.name, v.name, "video.json")))
        .map((v) => {
          const dir = path.join(channels, c.name, v.name);
          const cfg = readConfig(path.join(dir, "video.json"));
          return { id: `${c.name}-${v.name}`, channel: c.name, name: v.name, dir, template: cfg.template };
        }),
    )
    .sort((a, b) => a.id.localeCompare(b.id));

/** The finished film a command means by `arg`, a video id or a file: { file, video? }. It may not exist yet. */
export const finishedFilm = (arg) => {
  const video = listVideos().find((v) => v.id === arg);
  return video ? { file: path.join(root, outputFile(video.id)), video } : { file: arg };
};

// lab compositions: the ids listed in templates/*/index.ts `labs`
export const listLabs = () =>
  fs
    .readdirSync(path.join(root, "templates"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(root, "templates", d.name, "index.ts")))
    .flatMap((d) => [...fs.readFileSync(path.join(root, "templates", d.name, "index.ts"), "utf8").matchAll(/id:\s*"(lab-[a-z0-9-]+)"/g)].map((m) => m[1]));

// template ids: the `id` given to defineTemplate in templates/*/index.ts
export const listTemplates = () =>
  fs
    .readdirSync(path.join(root, "templates"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(root, "templates", d.name, "index.ts")))
    .flatMap((d) => {
      const src = fs.readFileSync(path.join(root, "templates", d.name, "index.ts"), "utf8");
      const m = src.match(/defineTemplate[^(]*\(\{\s*id:\s*"([a-z0-9-]+)"/);
      return m ? [m[1]] : [];
    })
    .sort();
