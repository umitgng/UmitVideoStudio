import React from "react";
import { AbsoluteFill, Img } from "remotion";

type Props = {
  src: string;
  /** 0..1 audio level; the picture breathes and brightens a little on the beat. */
  level: number;
  /** Colour wash over the picture, e.g. the palette colour of the current scene. */
  tint: string;
};

/** A picture as a soft, blurred scene backdrop, so objects and words in front of it stay the focus. */
export const PhotoBackdrop: React.FC<Props> = ({ src, level, tint }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img
      src={src}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        transform: `scale(${1.12 + level * 0.03})`,
        filter: `blur(16px) brightness(${0.7 + level * 0.15}) saturate(1.3)`,
      }}
    />
    <AbsoluteFill style={{ background: tint, opacity: 0.22, mixBlendMode: "overlay" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 40%, rgba(8,24,12,0.6) 100%)" }} />
  </AbsoluteFill>
);
