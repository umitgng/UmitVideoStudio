import React, { useMemo } from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { usePixelFont } from "../../packages/dance";
import { fileExists } from "../../packages/core";
import { PostFx } from "../../packages/core/Fx";
import { Hud } from "./Hud";
import { CLIPS, CameraRig, Crew, modelOf, Fireflies, Hills, Sky, Stage } from "./Scene";
import type { StageDanceProps } from "./schema";
import { makeTimeline, win } from "./timeline";

// Stage dance: a crew of rigged characters dances in place on an evening stage, the letter sounds pop
// up as cards, and the music really stops on FREEZE. Moves come from packages/dance, a few of them,
// repeated (easy → harder → easy). Calm palette on purpose.

type Props = StageDanceProps & { songSeconds?: number; models?: boolean };
const FX = { bloom: true, sky: true, reflections: false, sparkles: false, vignette: true };

export const StageDance: React.FC<Props> = (p) => {
  usePixelFont();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const songSeconds = p.songSeconds ?? 60;
  const tl = useMemo(() => makeTimeline(p, songSeconds), [p, songSeconds]);
  const v = frame / fps;
  const c = tl.clock(v);
  const portrait = height > width;
  const sp = { c, v, tl, p, portrait };
  // the moon glows a little when its word is sung
  const moonWord = p.letters.find((l) => l.word.toLowerCase() === "moon");
  const moonPulse = moonWord ? win(c.s, moonWord.wordAt, moonWord.wordAt + 0.3) * (1 - win(c.s, moonWord.wordAt + 1.2, moonWord.wordAt + 2)) : 0;

  return (
    <AbsoluteFill style={{ background: "#1a1240" }}>
      {tl.audioPieces.map((a, i) => (
        <Sequence key={i} from={Math.round(a.videoFrom * fps)} durationInFrames={Math.max(1, Math.round((a.songTo - a.songFrom) * fps))}>
          <Audio src={staticFile(`${p.assetDir}/${p.audio}`)} trimBefore={Math.round(a.songFrom * fps)} />
        </Sequence>
      ))}
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 42, near: 0.1, far: 300 }}>
        <fog attach="fog" args={["#2a1a55", 30, 110]} />
        <ambientLight intensity={0.45} color="#b9a8ff" />
        <hemisphereLight args={["#8fa8ff", "#3a1f4a", 0.7]} />
        <directionalLight
          position={[-3, 8, 6]}
          intensity={2.0}
          color="#ffe2b8"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-3}
        />
        <pointLight position={[-4, 3, 3]} intensity={12} color="#ff5fc8" />
        <pointLight position={[4, 3, 3]} intensity={12} color="#3fd8ff" />
        <CameraRig {...sp} />
        <Sky {...sp} moonPulse={moonPulse} />
        <Hills />
        <Stage {...sp} />
        <Fireflies v={v} />
        <Crew {...sp} models={p.models ?? false} />
        <PostFx fx={FX} />
      </ThreeCanvas>
      <Hud c={c} fps={fps} width={width} height={height} tl={tl} p={p} />
    </AbsoluteFill>
  );
};

export const calculateStageDanceMetadata: CalculateMetadataFunction<Props> = async ({ props }) => {
  const fps = 30;
  const songSeconds = await getAudioDurationInSeconds(staticFile(`${props.assetDir}/${props.audio}`));
  // without the KayKit files the pixel crew of packages/dance takes the stage
  let models = props.crew.length > 0;
  for (const file of [...CLIPS, ...props.crew.map(modelOf)]) models = models && (await fileExists(file)); // stops asking at the first gap
  const holds = props.freezes.reduce((s, f) => s + (f.hold ?? 3), 0);
  const landscape = props.orientation === "landscape";
  return {
    fps,
    durationInFrames: Math.ceil((songSeconds + holds) * fps),
    width: landscape ? 1920 : 1080,
    height: landscape ? 1080 : 1920,
    props: { ...props, songSeconds, models },
  };
};
