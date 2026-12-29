// The plan of a video: channels/<channel>/<no-name>/plan.json. What was agreed, stage by stage, and when.
import fs from "node:fs";
import path from "node:path";
import { root } from "./local.mjs";
import { splitId, videoDir } from "./public.mjs";

export const STAGES = ["idea", "words", "look", "sound", "draft", "film", "published"];
export const ABOUT = {
  idea: "what it is about, for whom, how long, which kind of video",
  words: "the lyrics or the script (script.md)",
  look: "still pictures of the real scenes",
  sound: "voice, song, music and effects",
  draft: "the whole film as a draft",
  film: "the finished film, checked",
  published: "title, description, cover, upload",
};

export const planFile = (id) => path.join(root, "channels", videoDir(id), "plan.json");
export const readPlan = (id) => {
  const f = planFile(id);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")) : null;
};
export const writePlan = (id, plan) => fs.writeFileSync(planFile(id), JSON.stringify(plan, null, 2) + "\n");
export const agreed = (plan, stage) => Boolean(plan?.stages?.[stage]?.agreed);
export const nextStage = (plan) => STAGES.find((s) => !agreed(plan, s) && !plan.stages?.[s]?.skipped);

/** where `render` puts a video, from the repo root: a planned video stays a draft until its draft has a yes */
export const outputFile = (id) => {
  const [channel, name] = splitId(id);
  const plan = readPlan(id);
  return `out/${channel}/${plan && !agreed(plan, "draft") ? "_drafts/" : ""}${name}.mp4`;
};

/** every planned video, also those without a video.json yet */
export const listPlans = () => {
  const channels = path.join(root, "channels");
  const dirs = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() && !/^[_.]/.test(e.name)).map((e) => e.name);
  return dirs(channels).flatMap((c) => dirs(path.join(channels, c)).map((v) => `${c}-${v}`)).map((id) => ({ id, plan: readPlan(id) })).filter((x) => x.plan);
};
