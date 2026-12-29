import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { makeMotion } from "./motion";
import type { ThreeRunnerProps } from "./schema";
import { Hud } from "./Hud";
import { CameraRig, Confetti, Gems, Obstacles, Scenery, Shockwaves, Streaks, Sun, SunLight, Track } from "./World";
import { Clouds, Mountains, SkyDome } from "../../packages/core/Sky";
import { PostFx, Reflections } from "../../packages/core/Fx";

// First-person 3D run locked to a song: moves (jump, duck, left, right, spin, clap, stomp) come from
// video.json, the beat from the measured bpm. Every motion is a pure function of the frame.

export const ThreeRunner: React.FC<ThreeRunnerProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const m = useMemo(() => makeMotion(p, fps, durationInFrames), [p, fps, durationInFrames]);
  const t = frame / fps;
  const portrait = height > width;
  const w = { t, m, p };
  const flash = p.actions.reduce((s, a) => (a.move === "clap" && t >= a.at ? Math.max(s, 1 - (t - a.at) / 0.25) : s), 0);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(#3a7bff 0%, #b06cff 40%, #ff9a6b 62%, #ffd27a 100%)" }}>
      <Audio src={staticFile(`${p.assetDir}/${p.audio}`)} />
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: portrait ? 80 : 62, near: 0.1, far: 260 }}>
        <fog attach="fog" args={p.fx.sky ? ["#ffc9a0", 50, 150] : ["#ffb88a", 45, 130]} />
        <hemisphereLight args={["#bcd4ff", "#5a8f3c", 0.9]} />
        <SunLight {...w} />
        <CameraRig {...w} portrait={portrait} />
        {p.fx.sky ? (
          <>
            <SkyDome z={m.camZ(t)} />
            <Clouds z={m.camZ(t)} />
            <Mountains z={m.camZ(t)} />
          </>
        ) : (
          <Sun {...w} />
        )}
        {p.fx.reflections ? <Reflections /> : null}
        <Track {...w} glossy={p.fx.reflections} detailed={p.fx.sky} />
        {p.fx.sparkles ? <Streaks {...w} /> : null}
        <Scenery {...w} flash={flash} />
        <Obstacles {...w} />
        <Gems {...w} sparkles={p.fx.sparkles} />
        <Shockwaves {...w} />
        <Confetti {...w} fps={fps} />
        <PostFx fx={p.fx} />
      </ThreeCanvas>
      <Hud t={t} total={durationInFrames / fps} fps={fps} width={width} height={height} m={m} p={p} />
    </AbsoluteFill>
  );
};

export const calculateThreeRunnerMetadata: CalculateMetadataFunction<ThreeRunnerProps> = async ({ props }) => {
  const fps = 30;
  const audio = await getAudioDurationInSeconds(staticFile(`${props.assetDir}/${props.audio}`));
  const landscape = props.orientation === "landscape";
  return {
    fps,
    durationInFrames: Math.ceil(Math.min(audio, props.endAt ?? audio) * fps),
    width: landscape ? 1920 : 1080,
    height: landscape ? 1080 : 1920,
  };
};
