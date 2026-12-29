import React from "react";
import { AbsoluteFill, interpolateColors } from "remotion";

type Props = {
  /** Palette to step through; index picks the base colour. */
  colors: string[];
  index: number;
  /** 0..1 audio level; brightens the centre glow on the beat. */
  level: number;
};

export const BeatBackground: React.FC<Props> = ({ colors, index, level }) => {
  const base = colors[((index % colors.length) + colors.length) % colors.length];
  const glow = interpolateColors(level, [0, 1], [base, "#ffffff"]);
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 45%, ${glow} 0%, ${base} ${55 + level * 25}%)`,
      }}
    />
  );
};
