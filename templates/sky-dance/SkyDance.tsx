import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { usePixelFont } from "../../packages/dance";
import { PostFx, Reflections } from "../../packages/core/Fx";
import { Clouds, SkyDome } from "../../packages/core/Sky";
import { Hud } from "./Hud";
import type { SkyDanceProps } from "./schema";
import { makeTimeline } from "./timeline";
import { CameraRig, Confetti, Crew, LetterBlocks, Obstacles, Road, RoadClouds, SunLight } from "./World";

// Sky dance: fly along a rainbow road above the clouds (jump, duck, collect letters),
// land on cloud stages where the pixel crew dances the letter sounds, and freeze when the music stops.

type Props = SkyDanceProps & { songSeconds?: number };
const FX = { bloom: true, sky: true, reflections: true, sparkles: true, vignette: true };

export const SkyDance: React.FC<Props> = (p) => {
  usePixelFont();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const songSeconds = p.songSeconds ?? 60;
  const tl = useMemo(() => makeTimeline(p, songSeconds, fps), [p, songSeconds, fps]);
  const v = frame / fps;
  const c = tl.clock(v);
  const w = { c, v, tl, p };
  const lastStage = tl.stageZ[tl.stageZ.length - 1] ?? 0;
  const spellFrom = Math.min(...p.letters.map((l) => l.spellAt ?? Infinity));

  return (
    <AbsoluteFill style={{ background: "#ffd9a0" }}>
      {tl.audioPieces.map((a, i) => (
        <Sequence key={i} from={Math.round(a.videoFrom * fps)} durationInFrames={Math.max(1, Math.round((a.songTo - a.songFrom) * fps))}>
          <Audio src={staticFile(`${p.assetDir}/${p.audio}`)} trimBefore={Math.round(a.songFrom * fps)} />
        </Sequence>
      ))}
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 72, near: 0.1, far: 300 }}>
        <fog attach="fog" args={["#ffd6ea", 40, 150]} />
        <hemisphereLight args={["#cfe0ff", "#ffe0f0", 1.0]} />
        <SunLight {...w} />
        <CameraRig {...w} portrait={height > width} />
        <SkyDome z={tl.camZ(c.s)} />
        <Clouds z={tl.camZ(c.s)} />
        <Reflections />
        <Road {...w} />
        <RoadClouds {...w} />
        <Obstacles {...w} />
        <LetterBlocks {...w} />
        <Crew {...w} />
        {Number.isFinite(spellFrom) ? <Confetti {...w} from={spellFrom} zc={lastStage} /> : null}
        <PostFx fx={FX} />
      </ThreeCanvas>
      <Hud c={c} v={v} fps={fps} width={width} height={height} tl={tl} p={p} />
    </AbsoluteFill>
  );
};

export const calculateSkyDanceMetadata: CalculateMetadataFunction<Props> = async ({ props }) => {
  const fps = 30;
  const songSeconds = await getAudioDurationInSeconds(staticFile(`${props.assetDir}/${props.audio}`));
  const holds = props.freezes.reduce((s, f) => s + (f.hold ?? 3), 0);
  const landscape = props.orientation === "landscape";
  return {
    fps,
    durationInFrames: Math.ceil((songSeconds + holds) * fps),
    width: landscape ? 1920 : 1080,
    height: landscape ? 1080 : 1920,
    props: { ...props, songSeconds },
  };
};
