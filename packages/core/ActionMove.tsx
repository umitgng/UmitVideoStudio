import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type Move = "jump" | "duck" | "left" | "right";

/**
 * Acts out a movement call ("JUMP!", "DUCK!", "LEFT!", "RIGHT!") with whatever is inside it,
 * so kids watching can copy the move. Without a move it renders its children unchanged.
 */
export const ActionMove: React.FC<{ move?: Move; children: React.ReactNode }> = ({ move, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!move) return <>{children}</>;

  let transform = "";
  if (move === "jump") {
    // bouncing hops that get lower each time, with a squash on every landing
    const hop = 0.5 * fps, k = Math.floor(frame / hop), p = (frame % hop) / hop;
    const y = -Math.sin(Math.PI * p) * 120 * Math.pow(0.6, k);
    const squash = Math.pow(0.6, k) * (p < 0.15 ? 1 - p / 0.15 : p > 0.85 ? (p - 0.85) / 0.15 : 0);
    transform = `translateY(${y}px) scale(${1 + 0.12 * squash}, ${1 - 0.14 * squash})`;
  } else if (move === "duck") {
    // drop down low and squish, like ducking under something
    const s = spring({ frame, fps, config: { damping: 10, stiffness: 160 } });
    transform = `translateY(${s * 70}px) scale(${1 + 0.15 * s}, ${1 - 0.3 * s})`;
  } else {
    // swerve to the side with a lean
    const dir = move === "left" ? -1 : 1;
    const s = spring({ frame, fps, config: { damping: 12, stiffness: 120 } });
    transform = `translateX(${dir * s * 340}px) rotate(${dir * s * 7}deg)`;
  }
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform }}>
      {children}
    </AbsoluteFill>
  );
};
