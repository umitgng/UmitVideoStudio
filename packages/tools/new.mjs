// A new video folder, ready to render.
//   npm run vs -- new songs/001-sunny-letters --template=song-words         a stand-in tune and pictures made by code
//   npm run vs -- new songs/002-rainy-day --from=songs-001-sunny-letters    the settings of a similar video, without its media
// Creates channels/<channel>/<no-name>/ with video.json and images/. The video shows up in Studio by itself.
import fs from "node:fs";
import path from "node:path";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { startFrom } from "./lib/starter.mjs";
import { listTemplates, listVideos } from "./lib/videos.mjs";

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith("--"));
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const from = option("from");
const template = option("template");
const videos = listVideos();
const templates = listTemplates();

const usage = (problem) => {
  if (problem) console.error(`${problem}\n`);
  console.error(`Usage: npm run vs -- new <channel>/<no-name> --template=<template>\n       npm run vs -- new <channel>/<no-name> --from=<video-id>\n\ntemplates: ${templates.join(", ")}`);
  if (videos.length) console.error(`videos:    ${videos.map((v) => `${v.id} (${v.template})`).join(", ")}`);
  process.exit(1);
};
if (!target || !from === !template) usage(from && template ? "Give --template or --from, not both." : "");

const m = target.match(/^([a-z][a-z0-9-]*)\/(\d{3}-[a-z0-9-]+)$/);
if (!m) usage(`"${target}" should look like songs/001-short-name (lowercase letters, digits, hyphens; the video starts with a 3-digit number).`);
const [, channel, name] = m;
const id = `${channel}-${name}`;
const source = videos.find((v) => v.id === from);
if (from && !source) usage(`No video "${from}".`);
if (template && !templates.includes(template)) usage(`No template "${template}".`);

const dir = path.join(root, "channels", channel, name);
if (fs.existsSync(path.join(dir, "video.json"))) {
  console.error(`${path.relative(root, dir)} already has a video.json.`);
  process.exit(1);
}
const clash = videos.find((v) => v.id.startsWith(`${channel}-${name.slice(0, 3)}-`));
if (clash) console.warn(`note: ${clash.id} already uses number ${name.slice(0, 3)} in ${channel}.`);

if (template) {
  await startFrom(template, dir);
  console.log(`created channels/${channel}/${name}/ from the template ${template}
It renders as it is; its song and pictures are stand-ins made by code.
next:
  1. look at it: npm run vs -- frames ${id} "0-300:60", or npm run dev
  2. put your song and pictures in the folder and name them in video.json ("audio", images)
  3. write your words and times in video.json; npm run vs -- bpm ${id} measures the tempo`);
} else {
  const cfg = readConfig(path.join(source.dir, "video.json"));
  if ("timingIsDraft" in cfg) cfg.timingIsDraft = true;
  fs.mkdirSync(path.join(dir, "images"), { recursive: true });
  writeConfig(path.join(dir, "video.json"), cfg);
  console.log(`created channels/${channel}/${name}/ (video.json from ${from}, template ${cfg.template})
next:
  1. put the song (and images, clips) in the folder
  2. rewrite title, lyrics and times in video.json: npm run vs -- bpm ${id}, npm run vs -- transcribe ${id}
  3. check: npm run vs -- frames ${id} "0-300:60"`);
}
