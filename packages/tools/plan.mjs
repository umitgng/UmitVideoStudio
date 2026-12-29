// The plan of a video: which stage it is in, what was agreed and when. The guide (docs/guide) works along it, so a video can
// rest for a week and go on where it stopped.
//   npm run vs -- plan                                        every planned video and its next stage
//   npm run vs -- plan new songs/001-rainy-day "a song about splashing in puddles"
//   npm run vs -- plan songs-001-rainy-day                    the whole plan
//   npm run vs -- plan songs-001-rainy-day yes idea "30 s, for ages 3 to 6, song-words"    the person agreed; what exactly
//   npm run vs -- plan songs-001-rainy-day skip sound "the song is the sound"              the stage does not apply
//   npm run vs -- plan songs-001-rainy-day back words "second verse changes"               reopen it and all later stages
//   npm run vs -- plan songs-001-rainy-day note "loves the yellow raincoat"
// `yes` is for a yes the person really gave. Stages come in order: idea, words, look, sound, draft, film, published.
// While the draft has no yes, `render` writes to out/<channel>/_drafts/.
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib/local.mjs";
import { ABOUT, STAGES, agreed, listPlans, nextStage, planFile, readPlan, writePlan } from "./lib/plan.mjs";
import { listVideos } from "./lib/videos.mjs";

const [first, action, ...rest] = process.argv.slice(2);
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const show = (id, plan) => {
  console.log(`${id}: ${plan.idea}`);
  const next = nextStage(plan);
  for (const s of STAGES) {
    const e = plan.stages[s] ?? {};
    const mark = e.agreed ? `yes   ${e.agreed}` : e.skipped ? `skip  ${e.skipped}` : s === next ? "NEXT            " : "                ";
    console.log(`  ${s.padEnd(10)} ${mark}  ${e.what ?? ABOUT[s]}`);
  }
  for (const n of plan.notes ?? []) console.log(`  note ${n.at}: ${n.text}`);
};

if (!first) {
  const plans = listPlans();
  if (!plans.length) console.log('no planned videos yet: npm run vs -- plan new <channel>/<no-name> "the idea"');
  for (const { id, plan } of plans) console.log(`${id.padEnd(34)} ${(nextStage(plan) ? `next: ${nextStage(plan)}` : "done").padEnd(16)} ${plan.idea}`);
  const planned = new Set(plans.map((p) => p.id));
  const others = listVideos().filter((v) => !planned.has(v.id));
  if (others.length) console.log(`without a plan: ${others.map((v) => v.id).join(", ")}`);
} else if (first === "new") {
  const m = action?.match(/^([a-z][a-z0-9-]*)\/(\d{3}-[a-z0-9-]+)$/);
  const idea = rest.join(" ").trim();
  if (!m || !idea) stop('Usage: npm run vs -- plan new songs/001-short-name "the idea in one sentence"\n(lowercase letters, digits, hyphens; the video starts with a 3-digit number)');
  const id = `${m[1]}-${m[2]}`;
  if (readPlan(id)) stop(`${id} already has a plan: npm run vs -- plan ${id}`);
  fs.mkdirSync(path.join(root, "channels", m[1], m[2]), { recursive: true });
  const plan = { idea, started: today, stages: {}, notes: [] };
  writePlan(id, plan);
  show(id, plan);
} else {
  const id = first;
  const plan = readPlan(id);
  if (!plan) stop(`No plan for "${id}". Known: ${listPlans().map((p) => p.id).join(", ") || "none"}`);
  const text = (action === "note" ? rest : rest.slice(1)).join(" ").trim();
  const stage = rest[0];
  if (action && action !== "note" && !STAGES.includes(stage)) stop(`"${stage ?? ""}" is not a stage. Stages: ${STAGES.join(", ")}`);
  if (action === "yes" || action === "skip") {
    const open = STAGES.slice(0, STAGES.indexOf(stage)).filter((s) => !agreed(plan, s) && !plan.stages[s]?.skipped);
    if (open.length) stop(`Not yet: ${open.join(", ")} still ${open.length > 1 ? "need" : "needs"} a yes (or a skip) before ${stage}.`);
    if (!text) stop(`Say in a few words what was agreed: npm run vs -- plan ${id} ${action} ${stage} "..."`);
    plan.stages[stage] = { [action === "yes" ? "agreed" : "skipped"]: today, what: text };
  } else if (action === "back") {
    const reopened = STAGES.slice(STAGES.indexOf(stage)).filter((s) => plan.stages[s]);
    for (const s of reopened) delete plan.stages[s];
    (plan.notes ??= []).push({ at: today, text: `${stage} reopened${text ? `: ${text}` : ""}` });
  } else if (action === "note") {
    if (!text) stop("What should the note say?");
    (plan.notes ??= []).push({ at: today, text });
  } else if (action) stop(`"${action}" is not known here: yes, skip, back, note`);
  if (action) writePlan(id, plan);
  show(id, plan);
  if (action) console.log(`\n${path.relative(root, planFile(id))}`);
}
