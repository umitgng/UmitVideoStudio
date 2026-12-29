import React from "react";
import { AbsoluteFill, Img } from "remotion";

type Props = {
  /** URL of frame i (0-based). */
  frameSrc: (i: number) => string;
  count: number;
  /** Frames per second of the sequence. */
  fps: number;
  /** Position on the endless timeline, in sequence seconds. */
  time: number;
  /** Seconds of dissolve where the sequence wraps around. */
  crossfade?: number;
  style?: React.CSSProperties;
};

/**
 * Loops a numbered image sequence (e.g. a keyed, transparent clip) without a visible jump at the wrap point:
 * near the end the first frames dissolve in over the last ones. Pure images, so transparency always works.
 */
export const SeamlessSequence: React.FC<Props> = ({ frameSrc, count, fps, time, crossfade = 0.25, style }) => {
  const fade = Math.min(Math.round(crossfade * fps), Math.floor(count / 3));
  const span = count - fade; // frames between two copies
  const f = Math.max(0, Math.floor(time * fps));
  const k = Math.floor(f / span), u = f - k * span;
  const blending = k > 0 && u < fade;
  const img = (i: number, opacity: number, key: string) => (
    <AbsoluteFill key={key} style={{ opacity }}>
      <Img src={frameSrc(i)} style={{ width: "100%", height: "100%", objectFit: "contain", ...style }} />
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill>
      {blending ? img(u + span, 1, "tail") : null}
      {img(u, blending ? (u + 1) / (fade + 1) : 1, "main")}
    </AbsoluteFill>
  );
};
