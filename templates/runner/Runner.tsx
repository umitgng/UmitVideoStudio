import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioDurationInSeconds, getVideoMetadata } from "@remotion/media-utils";
import { SeamlessClip, fileExists, isVideoFile } from "../../packages/core";
import { cameraAt, pathTime } from "./camera";
import { CoachBox, type Pose, type RunLoop } from "./CoachBox";
import { Lyrics } from "./Lyrics";
import { ObstacleSprite, progressOf } from "./ObstacleSprite";
import type { Move, RunnerProps } from "./schema";

const url = (p: RunnerProps, file: string) => staticFile(`${p.assetDir}/images/${file}`);
/** File of frame i (0-based) in a keyed image sequence: folder/f001.png, f002.png, ... */
const runFrame = (folder: string, i: number) => `${folder}/f${String(i + 1).padStart(3, "0")}.png`;
const FADE = 0.45; // seconds of dissolve into each full-screen scene

/** First-person obstacle run: the viewer runs down a path, obstacles come at them, a coach shows each move. */
export const Runner: React.FC<RunnerProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const has = (f?: string) => !!f && props.availableFiles.includes(f);
  const secs = (f: string) => props.clipSeconds[f] ?? 4;

  const runTime = pathTime(t, props.speedups);
  const cam = cameraAt(t, props.bpm, props.actions, width, height);

  // full-screen scenes (finale): the current one and the one it dissolves from
  const scenes = [...props.scenes].sort((a, b) => a.at - b.at);
  const sceneIdx = scenes.findLastIndex((s) => s.at <= t);
  const firstScene = scenes[0]?.at ?? Infinity;
  const coachVisible = 1 - Math.min(1, Math.max(0, (t - firstScene + 0.5) / 0.5));
  const sceneLayer = (i: number) => {
    const s = scenes[i];
    if (!has(s.media)) return null;
    const u = t - s.at;
    const media = isVideoFile(s.media) ? (
      <SeamlessClip src={url(props, s.media)} time={u} clipSeconds={secs(s.media)} crossfade={0.4} />
    ) : (
      <Img src={url(props, s.media)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.03 + u * 0.012})` }} />
    );
    return (
      <AbsoluteFill key={i} style={{ opacity: Math.min(1, u / FADE) }}>
        {media}
        {s.title ? (
          // lower third, so the title never covers a face in the middle of the picture
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 120 }}>
            <div
              style={{
                fontFamily: "'Arial Black', 'Segoe UI', sans-serif", fontWeight: 900, fontSize: 170, color: "#ffd60a",
                WebkitTextStroke: "18px #1d1440", paintOrder: "stroke fill", textShadow: "0 12px 0 rgba(0,0,0,0.35)",
                opacity: Math.min(1, u / 0.6), transform: `scale(${0.85 + 0.15 * Math.min(1, u / 0.6)}) rotate(-3deg)`,
              }}
            >
              {s.title}
            </div>
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>
    );
  };

  const poses = Object.fromEntries(
    (["jump", "duck", "left", "right"] as Move[]).map((m) => {
      const own = props.coach.poses[m];
      const file = own ?? (m === "right" ? props.coach.poses.left : undefined);
      return [m, file && has(file) ? { src: url(props, file), mirror: m === "right" && !own } : null];
    }),
  ) as Record<Move, Pose | null>;
  const idle: Pose[] = props.coach.idle.filter((s) => has(s.image)).map((s) => ({ src: url(props, s.image), mirror: s.mirror }));
  const r = props.coach.run;
  const run: RunLoop | null =
    r && has(runFrame(r.folder, r.first - 1))
      ? { frameSrc: (i) => url(props, runFrame(r.folder, r.first - 1 + i)), count: r.last - r.first + 1, fps: r.fps, time: runTime }
      : null;

  // obstacles far to near, so nearer ones are drawn on top
  const visible = props.obstacles
    .filter((o) => has(o.image) && progressOf(o, t) !== null)
    .sort((a, b) => (progressOf(a, t) ?? 0) - (progressOf(b, t) ?? 0));

  const endFade = Math.min(1, Math.max(0, (frame - (durationInFrames - 2 * fps)) / (2 * fps)));
  const inScene = sceneIdx >= 0 && t - scenes[sceneIdx].at >= FADE;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile(`${props.assetDir}/${props.audio}`)} />
      {!inScene ? (
        <AbsoluteFill
          style={{ transform: `translate(${cam.x}px, ${cam.y}px) rotate(${cam.rot}deg) scale(${cam.zoom})`, overflow: "hidden" }}
        >
          {has(props.path.clip) ? (
            <SeamlessClip
              src={url(props, props.path.clip)}
              time={runTime}
              clipSeconds={secs(props.path.clip)}
              start={props.path.start}
              end={props.path.end}
              crossfade={props.path.crossfade}
            />
          ) : null}
          {visible.map((o, i) => (
            <ObstacleSprite key={`${o.image}-${o.appear}-${i}`} obstacle={o} src={url(props, o.image)} t={t} width={width} height={height} />
          ))}
        </AbsoluteFill>
      ) : null}
      {sceneIdx > 0 && t - scenes[sceneIdx].at < FADE ? sceneLayer(sceneIdx - 1) : null}
      {sceneIdx >= 0 ? sceneLayer(sceneIdx) : null}
      <Lyrics t={t} lyrics={props.lyrics} actions={props.actions} title={props.title} />
      <CoachBox
        t={t}
        bpm={props.bpm}
        actions={props.actions}
        run={run}
        idle={idle}
        poses={poses}
        background={props.coach.background}
        visible={run || idle.length ? coachVisible : 0}
      />
      {endFade > 0 ? <AbsoluteFill style={{ background: "#000", opacity: endFade }} /> : null}
    </AbsoluteFill>
  );
};

export const calculateRunnerMetadata: CalculateMetadataFunction<RunnerProps> = async ({ props }) => {
  const fps = 30;
  const seconds = await getAudioDurationInSeconds(staticFile(`${props.assetDir}/${props.audio}`));
  const p = props.coach.poses;
  const wanted = [
    ...new Set([
      props.path.clip, ...props.coach.idle.map((s) => s.image), ...(props.coach.run ? [runFrame(props.coach.run.folder, props.coach.run.first - 1)] : []), p.jump, p.duck, p.left, ...(p.right ? [p.right] : []),
      ...props.obstacles.map((o) => o.image), ...props.scenes.map((s) => s.media),
    ]),
  ];
  const found = await Promise.all(wanted.map((f) => fileExists(url(props, f))));
  const availableFiles = wanted.filter((_, i) => found[i]);
  const clipSeconds: Record<string, number> = {};
  await Promise.all(
    availableFiles.filter(isVideoFile).map(async (f) => {
      try {
        clipSeconds[f] = (await getVideoMetadata(url(props, f))).durationInSeconds;
      } catch {
        /* falls back to 4 s */
      }
    }),
  );
  return { fps, durationInFrames: Math.ceil(seconds * fps), props: { ...props, availableFiles, clipSeconds } };
};
