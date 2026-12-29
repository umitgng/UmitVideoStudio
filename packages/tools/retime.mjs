// Prepare story clips: cut, slow down with motion interpolation, upscale to the video size at 30 fps.
// Reads every shot that has "raw" from video.json and writes media/<src>.   node packages/tools/retime.mjs stories/001-lighthouse [--force]
// Needs a full ffmpeg with minterpolate (see lib/local.mjs). The clips take the video's size: 1080x1920, or 1920x1080 for "orientation": "landscape".
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { root } from "./lib/local.mjs";
import { FFMPEG } from "./lib/media.mjs";

const dir = path.join(root, "channels", process.argv[2] ?? "");
const video = JSON.parse(readFileSync(path.join(dir, "video.json"), "utf8"));
const size = video.orientation === "landscape" ? "1920:1080" : "1080:1920";
const force = process.argv.includes("--force");
for (const s of video.shots.filter((x) => x.raw)) {
  const out = path.join(dir, s.src);
  if (existsSync(out) && !force) continue;
  const input = path.join(path.resolve(dir, video.rawDir), s.raw.file);
  const speed = (s.raw.to - s.raw.from) / s.raw.seconds;
  const filter = `trim=${s.raw.from}:${s.raw.to},${s.raw.reverse ? "reverse," : ""}setpts=(PTS-STARTPTS)/${speed},minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,tpad=stop_mode=clone:stop_duration=1,scale=${size}:force_original_aspect_ratio=increase:flags=lanczos,crop=${size},unsharp=5:5:0.55:3:3:0`;
  console.log(`${s.src}  x${speed.toFixed(2)}`);
  execFileSync(FFMPEG, ["-v", "error", "-y", "-i", input, "-an", "-vf", filter, "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p", "-g", "15", out], { stdio: "inherit" });
}
