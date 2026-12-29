// One entry for every tool:   npm run vs -- <command> [args]      npm run vs -- help
// Each command is a script in this folder.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const GROUPS = {
  setup: {
    doctor: ["doctor.mjs", "is this computer ready? checks Node, packages, browser, ffmpeg, videos"],
    example: ["example.mjs", "write a small example video, all made by code; --all: one of every template"],
    studio: ["studio.mjs", "open the live preview at http://localhost:3000 (also: npm run dev)"],
    link: ["link.mjs", "keep videos and films outside this folder (videostudio.local.json)"],
  },
  videos: {
    list: ["list.mjs", "videos with their templates, and lab experiments"],
    new: ["new.mjs", "a new video, ready to render: new <channel>/<no-name> --template=<name> (or --from=<video-id>)"],
    render: ["render.mjs", "make the film, sound set to -14 LUFS: render <id|channel> [--crf=21] [--out=file] [--keep-sound]"],
    frames: ["frames.mjs", 'look at frames before rendering: frames <id> "0-359:30" [--scale] [--reuse]'],
    qa: ["qa.mjs", "check a finished film: loudness, frozen or black picture, a Short's opening: qa <id|file.mp4>"],
    sheet: ["sheet.mjs", "a finished film at a glance, one frame per scene: sheet <id|file.mp4> [--count=12] [--at=4.2,9]"],
    smoke: ["smoke.mjs", "one frame of every video, compared with last time: smoke [channel|id] [--accept]"],
  },
  guide: {
    plan: ["plan.mjs", 'the stages of a video and what was agreed: plan | plan new <channel>/<no-name> "idea" | plan <id> yes <stage> "..."'],
  },
  sound: {
    voice: ["voice.mjs", "a free trial voice: the computer reads script.md: voice <id> [--lang=tr] | voice --list"],
    words: ["words.mjs", "when is each word said? puts script.md on the recording: words <id> [--lang=tr] [--apply]"],
    tune: ["tune.mjs", "music made by code: tune <id> [--mood=happy|calm|night] [--seconds=60]"],
    sfx: ["sfx.mjs", "sound library: sfx list [word] | sfx add <file> --name= --prompt= [--tags] [--kind=hit|bed]"],
    mix: ["mix.mjs", "voice, music and effects into one sound at -14 LUFS: mix <id>"],
    bpm: ["bpm.mjs", "tempo and first beat of a song: bpm <id> [--apply]"],
    transcribe: ["transcribe.mjs", "lyric times with Whisper (optional install): transcribe <id> [--apply] [--lang tr]"],
  },
  media: {
    draw: ["draw.mjs", "pictures and clips drawn by code: runs the draw.mjs in the video's folder: draw <id> [--again[=<file>]]"],
    "clear-bg": ["clear-bg.mjs", "remove a white, checkerboard or green background: clear-bg <image.png> [--key=green] [--trim]"],
    "to-png": ["to-png.mjs", "JPG to PNG (max 1400 px): to-png <in.jpg> <out.png> [--trim]"],
    retime: ["retime.mjs", "cut, slow down and fit story clips: retime <channel>/<video> [--force]"],
  },
  upkeep: {
    clean: ["clean.mjs", "list (and with --apply delete) what can be made again; list unused media"],
  },
};
const COMMANDS = Object.assign({}, ...Object.values(GROUPS));

const [cmd, ...args] = process.argv.slice(2);
if (!cmd || cmd === "help" || cmd === "--help" || !COMMANDS[cmd]) {
  if (cmd && !["help", "--help"].includes(cmd)) console.error(`Unknown command "${cmd}".\n`);
  console.log("npm run vs -- <command> [args]\n");
  for (const [group, cmds] of Object.entries(GROUPS)) {
    console.log(group);
    for (const [name, [, text]] of Object.entries(cmds)) console.log(`  ${name.padEnd(11)} ${text}`);
  }
  process.exit(cmd && !["help", "--help"].includes(cmd) ? 1 : 0);
}

const r = spawnSync(process.execPath, [path.join(here, COMMANDS[cmd][0]), ...args], { stdio: "inherit" });
process.exit(r.status ?? 1);
