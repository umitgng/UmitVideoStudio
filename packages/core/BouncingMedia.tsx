import React from "react";
import { Img, Loop, OffthreadVideo, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { isVideoFile } from "./media";

type Props = {
  /** Image or short video clip (.mp4, .webm). */
  src: string;
  /** 0..1 audio level; lifts and squashes the media on the beat. */
  level: number;
  size?: number;
  /** Video only: silence the clip so it never fights the song. */
  muted?: boolean;
  /** Video only: repeat the clip when the scene is longer than it. Needs clipSeconds. */
  loop?: boolean;
  /** Video only: clip length in seconds, used to loop it. */
  clipSeconds?: number;
  /** Fill the whole frame (cover, no bounce). For full-scene clips in landscape videos. */
  fill?: boolean;
  /** Video only: playback speed. */
  speed?: number;
  /** Box width when it should differ from size (the height), so wide pictures are not shrunk into a square. */
  boxWidth?: number;
};

export const BouncingMedia: React.FC<Props> = ({ src, level, size = 720, muted = true, loop = true, clipSeconds, fill = false, speed = 1, boxWidth }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 12 } });
  const lift = level * 90;
  const squash = 1 + level * 0.12;
  const style: React.CSSProperties = {
    width: boxWidth ?? size,
    height: size,
    objectFit: "contain",
    transform: `translateY(${-lift}px) scale(${enter * squash}, ${enter / squash})`,
    filter: "drop-shadow(0 30px 30px rgba(0,0,0,0.35))",
  };

  const still = !isVideoFile(src);
  if (fill) {
    // a full-frame still image drifts in slowly (Ken Burns), so it never looks frozen
    const zoom = still ? 1.02 + frame * 0.0009 : 1;
    Object.assign(style, { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})`, filter: "none" });
  }

  if (still) return <Img src={src} style={style} />;

  const video = <OffthreadVideo src={src} muted={muted} playbackRate={speed} style={style} />;
  const clipFrames = clipSeconds ? Math.max(1, Math.round((clipSeconds * fps) / speed)) : 0;
  return loop && clipFrames ? <Loop durationInFrames={clipFrames}>{video}</Loop> : video;
};
