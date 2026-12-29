// Facts and checks of a finished video, with the full ffmpeg (see lib/local.mjs for where it is looked for).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readLocal } from "./local.mjs";

const { ffmpeg } = readLocal();
const exe = (name) => {
  const p = path.join(path.dirname(ffmpeg), process.platform === "win32" ? `${name}.exe` : name);
  return path.isAbsolute(ffmpeg) && fs.existsSync(p) ? p : name;
};
export const FFMPEG = exe("ffmpeg");
export const FFPROBE = exe("ffprobe");

/** Is a full ffmpeg there? Measuring and levelling sound needs one. */
export const hasFfmpeg = () => /\bebur128\b/.test(spawnSync(FFMPEG, ["-hide_banner", "-filters"], { encoding: "utf8" }).stdout ?? "");

/** { seconds, bytes, width, height, frames, fps, audio } of a media file */
export const probe = (file) => {
  const j = JSON.parse(execFileSync(FFPROBE, ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8" }));
  const v = j.streams.find((s) => s.codec_type === "video");
  const [n, d] = String(v?.r_frame_rate ?? "0/1").split("/").map(Number);
  return {
    seconds: +j.format.duration,
    bytes: +j.format.size,
    width: v?.width,
    height: v?.height,
    frames: v ? +v.nb_frames : 0,
    fps: d ? n / d : 0,
    audio: j.streams.some((s) => s.codec_type === "audio"),
  };
};

/** ffmpeg's report (stderr) of a filter run over the file */
const report = (args) => {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status) throw new Error(r.stderr.slice(-600));
  return r.stderr;
};
const summary = (text, key) => {
  const m = [...text.matchAll(new RegExp(`^\\s+${key}:\\s+(-?[\\d.]+|-inf)`, "gm"))].pop();
  return m ? Number(m[1]) : NaN;
};

/** integrated loudness (LUFS) and true peak (dBFS) of a file's sound */
export const loudness = (file) => {
  const r = report(["-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]);
  return { lufs: summary(r, "I"), peak: summary(r, "Peak") };
};

/**
 * Sets a finished film's sound to `target` LUFS with peaks under -1 dBFS; the picture is copied untouched. Sound already
 * within 0.7 LU with a peak under -0.5 dBFS stays as it is, and so does a silent film.
 * Returns { before, after? } ({ lufs, peak } each; after only when it changed).
 */
export const levelFilm = (file, target = -14) => {
  if (!probe(file).audio) return { before: null };
  const before = loudness(file);
  if (!(before.lufs > -50) || (Math.abs(before.lufs - target) <= 0.7 && before.peak <= -0.5)) return { before };
  const tmp = file.replace(/\.mp4$/i, "") + ".level.mp4";
  try {
    let gain = target - before.lufs;
    let after;
    // the limiter takes a little loudness away: measure the result and correct the gain
    for (let pass = 0; pass < 3; pass++) {
      const filter = `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.82:attack=3:release=60:level=disabled,aresample=48000`;
      execFileSync(FFMPEG, ["-v", "error", "-y", "-i", file, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af", filter, "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", tmp]);
      after = loudness(tmp);
      if (Math.abs(after.lufs - target) <= 0.3) break;
      gain += target - after.lufs;
    }
    fs.copyFileSync(tmp, file);
    return { before, after };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
};

/**
 * Checks a finished film in one pass. Problems are data ({ kind, ... }); each caller words them.
 *   freeze  seconds of an unchanged picture that count as frozen (a film's still ending may take up to 4)
 *   black   seconds of black picture that count (a dip to black at a cut is shorter than 0.5)
 *   frames, width, height   expected values, checked when given
 *   lufs    target loudness, ±1 allowed; peak above -0.5 dBFS is a problem
 */
export const checkFilm = (file, { freeze = 4, black = 0.5, frames, width, height, lufs = -14 } = {}) => {
  const info = probe(file);
  const r = report([
    "-i", file,
    "-vf", `freezedetect=n=0.0005:d=${freeze},blackdetect=d=${black}`,
    ...(info.audio ? ["-af", "ebur128=peak=true"] : []),
    "-f", "null", "-",
  ]);
  const problems = [];
  for (const m of r.matchAll(/(freeze_start|black_start):\s*([\d.]+)(?:\s+black_end:\s*[\d.]+\s+black_duration:\s*([\d.]+))?/g))
    problems.push(m[1] === "black_start" ? { kind: "black", at: +m[2], seconds: +m[3] } : { kind: "frozen", at: +m[2] });
  if (frames !== undefined && info.frames !== frames) problems.push({ kind: "frames", found: info.frames, expected: frames });
  if ((width !== undefined && info.width !== width) || (height !== undefined && info.height !== height))
    problems.push({ kind: "size", found: `${info.width}x${info.height}`, expected: `${width}x${height}` });
  const sound = info.audio ? { lufs: summary(r, "I"), peak: summary(r, "Peak") } : { lufs: NaN, peak: NaN };
  if (!info.audio) problems.push({ kind: "silent" });
  else {
    if (Math.abs(sound.lufs - lufs) > 1) problems.push({ kind: "loudness", found: sound.lufs, expected: lufs });
    if (sound.peak > -0.5) problems.push({ kind: "peak", found: sound.peak });
  }
  return { info, ...sound, problems };
};

/** Raw decoded frames of a film (one Buffer per frame), small, `fps` a second; `seconds` limits how far in. */
const smallFrames = (file, { fps, width, height, pixel, seconds }) => {
  const r = spawnSync(
    FFMPEG,
    ["-v", "error", ...(seconds ? ["-t", String(seconds)] : []), "-i", file, "-an", "-vf", `fps=${fps},scale=${width}:${height}:flags=area`, "-f", "rawvideo", "-pix_fmt", pixel, "-"],
    { maxBuffer: 1 << 30 },
  );
  if (r.status) throw new Error(String(r.stderr).slice(-600));
  const size = width * height * (pixel === "gray" ? 1 : 3);
  return Array.from({ length: Math.floor(r.stdout.length / size) }, (_, i) => r.stdout.subarray(i * size, (i + 1) * size));
};

/**
 * The first seconds of a Short (vertical or square, up to 3 minutes): a viewer in a feed stays or swipes on them.
 * Returns null for other films, else { movesAt, renewedAt, soundAt, headDb, notes }: seconds (null: not in
 * the first 12 s), renewedAt = half of the first picture has changed, headDb = level of the first 2 s against the whole film, notes = what to weigh ("still" | "same" |
 * "silent" | "quiet"). Notes are not problems: a slow, quiet opening can be the point.
 * The measures and limits follow check_opening in digitalsamba/agent-video-toolkit (MIT), rewritten for Node.
 */
export const checkOpening = (file, info = probe(file)) => {
  if (info.height < info.width || info.seconds > 180) return null;
  const fps = 10;
  const window = Math.min(12, info.seconds);
  const tile = 10;
  const width = 120;
  const height = Math.max(tile, Math.round((width * info.height) / info.width / tile) * tile);
  const frames = smallFrames(file, { fps, width, height, pixel: "gray", seconds: window });
  const cols = width / tile;
  const tiles = cols * (height / tile);
  // between two samples: the most any tile changed, and the share of tiles that changed a lot
  const compare = (a, b) => {
    const sums = new Float64Array(tiles);
    for (let y = 0, i = 0; y < height; y++)
      for (let x = 0; x < width; x++, i++) sums[Math.floor(y / tile) * cols + Math.floor(x / tile)] += Math.abs(a[i] - b[i]);
    const change = [...sums].map((v) => v / (tile * tile));
    return { most: Math.max(...change), share: change.filter((c) => c >= 8).length / tiles };
  };
  const at = (i) => (i < 0 ? null : (i + 1) / fps);
  const movesAt = at(frames.slice(1).findIndex((frame, k) => compare(frame, frames[k]).most >= 1));
  // cuts are not counted: a flying camera shows new pictures without one, a busy background hides one
  const renewedAt = at(frames.slice(1).findIndex((frame) => compare(frame, frames[0]).share >= 0.5));
  const notes = [];
  if (movesAt === null || movesAt > 2) notes.push("still");
  if ((renewedAt ?? window) > 5) notes.push("same");
  if (!info.audio) return { movesAt, renewedAt, soundAt: null, headDb: null, notes };
  const silence = report(["-t", String(window), "-i", file, "-vn", "-af", "silencedetect=noise=-45dB:d=0.2", "-f", "null", "-"]);
  const quietFrom = Number(silence.match(/silence_start: (-?[\d.]+)/)?.[1] ?? Infinity);
  const quietTo = silence.match(/silence_end: ([\d.]+)/)?.[1];
  const soundAt = quietFrom > 0.05 ? 0 : quietTo ? Number(quietTo) : null;
  const level = (args) => Number(report([...args, "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"]).match(/mean_volume: (-?[\d.]+) dB/)?.[1] ?? NaN);
  const headDb = +(level(["-t", "2"]) - level([])).toFixed(1);
  if (soundAt === null || soundAt > 1) notes.push("silent");
  else if (headDb <= -10) notes.push("quiet");
  return { movesAt, renewedAt, soundAt, headDb, notes };
};

/**
 * Seconds of the cuts of a finished film, found on tiny colour frames, so a cut between two fields of the same
 * lightness counts too. A slow cross-fade or a fast camera move can be missed or taken for a cut.
 */
export const findCuts = (file, { threshold = 0.12, fps = 8 } = {}) => {
  const frames = smallFrames(file, { fps, width: 32, height: 32, pixel: "rgb24" });
  const cuts = [];
  for (let i = 1; i < frames.length; i++) {
    let sum = 0;
    for (let k = 0; k < frames[i].length; k++) sum += Math.abs(frames[i][k] - frames[i - 1][k]);
    if (sum / frames[i].length / 255 >= threshold) cuts.push(i / fps);
  }
  return cuts;
};
