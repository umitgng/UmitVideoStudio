import React from "react";
import { BIG_FONT } from "./fonts";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

type Props = {
  text: string;
  /** Frame (relative to the parent Sequence) the word appears on. */
  from?: number;
  size?: number;
  color?: string;
  /** Solid dark outline, for words on top of busy pictures or bright clips. */
  outline?: boolean;
  /** Longest line in px; longer text wraps. Keep it inside the safe area. */
  maxWidth?: number;
};

/** Big word that pops in with an overshooting spring. */
export const PopWord: React.FC<Props> = ({ text, from = 0, size = 130, color = "#ffffff", outline = false, maxWidth }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const scale = spring({ frame: frame - from, fps, config: { damping: 9, stiffness: 180 } });
  const tilt = Math.sin((frame - from) / 6) * 3;
  return (
    <div
      style={{
        transform: `scale(${scale}) rotate(${tilt}deg)`,
        color,
        fontSize: size,
        fontWeight: 900,
        fontFamily: BIG_FONT,
        textAlign: "center",
        lineHeight: 1.05,
        padding: "0 60px",
        maxWidth,
        textShadow: outline
          ? "0 8px 0 rgba(0,0,0,0.55), 0 0 24px rgba(0,0,0,0.6)"
          : "0 8px 0 rgba(0,0,0,0.25), 0 0 30px rgba(0,0,0,0.25)",
        WebkitTextStroke: outline ? `${Math.round(size / 9)}px #1d1440` : "6px rgba(0,0,0,0.35)",
        paintOrder: "stroke fill",
      }}
    >
      {text}
    </div>
  );
};
