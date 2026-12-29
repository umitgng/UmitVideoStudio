import React from "react";
import { AbsoluteFill, Freeze, OffthreadVideo, useVideoConfig } from "remotion";

type Props = {
  src: string;
  /** Position on the endless clip timeline, in clip seconds. The caller decides how fast it runs (speed-ups, slow-mo). */
  time: number;
  /** Clip length in seconds. */
  clipSeconds: number;
  /** Part of the clip to use: skip a slow start or a bad ending. */
  start?: number;
  end?: number;
  /** Seconds of dissolve where the clip wraps around, so the loop point is not a hard cut. */
  crossfade?: number;
  style?: React.CSSProperties;
};

/**
 * Loops a clip without a visible seam and at any speed: each copy is frozen on the exact clip frame for
 * `time`, and at the wrap point the next copy dissolves in over the tail of the previous one.
 */
export const SeamlessClip: React.FC<Props> = ({ src, time, clipSeconds, start = 0, end, crossfade = 0.75, style }) => {
  const { fps } = useVideoConfig();
  const stop = Math.min(end ?? clipSeconds, clipSeconds - 1 / fps);
  const fade = Math.min(crossfade, (stop - start) / 3);
  const span = stop - start - fade; // distance between two copies
  const k = Math.floor(Math.max(0, time) / span);
  const u = Math.max(0, time) - k * span;
  const layer = (clipTime: number, opacity: number, key: string) => (
    <AbsoluteFill key={key} style={{ opacity }}>
      <Freeze frame={Math.round(clipTime * fps)}>
        <OffthreadVideo src={src} muted style={{ width: "100%", height: "100%", objectFit: "cover", ...style }} />
      </Freeze>
    </AbsoluteFill>
  );
  const blending = k > 0 && u < fade;
  return (
    <AbsoluteFill>
      {blending ? layer(start + u + span, 1, "tail") : null}
      {layer(start + u, blending ? u / fade : 1, "main")}
    </AbsoluteFill>
  );
};
