import React from "react";
import { AbsoluteFill, spring, useVideoConfig } from "remotion";
import { BIG_FONT as FONT } from "../../packages/core";
import type { Action } from "./schema";

const INK = "#1d1440";

type Line = { at: number; text: string; call: boolean };
type Props = { t: number; lyrics: Line[]; actions: Action[]; title?: string };

/**
 * Song words: normal lines as a light subtitle at the bottom, so the path and the obstacles stay in view;
 * call lines ("JUMP!") pop big in the free half of the frame (top for ground moves, bottom for ducking).
 */
export const Lyrics: React.FC<Props> = ({ t, lyrics, actions, title }) => {
  const { fps, width } = useVideoConfig();
  const first = lyrics[0]?.at ?? 0;

  // title before the first line
  if (title && t < first) {
    const pop = spring({ frame: t * fps - 6, fps, config: { damping: 10, stiffness: 140 } });
    const out = Math.min(1, (first - t) / 0.35);
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: out }}>
        <div
          style={{
            fontFamily: FONT, fontWeight: 900, fontSize: 210, color: "#ffd60a", WebkitTextStroke: `22px ${INK}`, paintOrder: "stroke fill",
            textShadow: "0 14px 0 rgba(0,0,0,0.35), 0 0 40px rgba(0,0,0,0.4)",
            transform: `scale(${pop}) rotate(${-4 + Math.sin(t * 2.5) * 1.5}deg)`, letterSpacing: 4,
          }}
        >
          {title}
        </div>
      </AbsoluteFill>
    );
  }
  const i = lyrics.findLastIndex((l) => l.at <= t);
  if (i < 0) return null;
  const line = lyrics[i];
  if (!line.text) return null; // an empty line ends the previous one
  const next = lyrics[i + 1]?.at ?? Infinity;
  const since = t - line.at;

  if (line.call) {
    const end = Math.min(next, line.at + 1.3);
    if (t >= end) return null;
    const near = actions.find((a) => Math.abs(a.at - line.at) < 0.4);
    const low = near?.move === "duck";
    const pop = spring({ frame: since * fps, fps, config: { damping: 8, stiffness: 200 } });
    const fade = Math.min(1, (end - t) / 0.25);
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: low ? "flex-end" : "flex-start", padding: low ? "0 0 150px" : "150px 0 0" }}>
        <div
          style={{
            fontFamily: FONT, fontWeight: 900, fontSize: 180, color: "#ffd60a", WebkitTextStroke: `18px ${INK}`, paintOrder: "stroke fill",
            textShadow: "0 10px 0 rgba(0,0,0,0.3)", opacity: fade, transform: `scale(${pop})`,
          }}
        >
          {line.text}
        </div>
      </AbsoluteFill>
    );
  }

  const enter = Math.min(1, since / 0.18);
  const leave = Math.min(1, (next - t) / 0.12);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 56 }}>
      <div
        style={{
          maxWidth: width - 2 * 160, padding: "10px 36px 14px", borderRadius: 40, background: "rgba(10, 25, 15, 0.32)",
          opacity: Math.min(enter, leave), transform: `translateY(${(1 - enter) * 16}px)`,
          fontFamily: FONT, fontWeight: 900, fontSize: 56, lineHeight: 1.12, textAlign: "center",
          color: "rgba(255,255,255,0.93)", WebkitTextStroke: "6px rgba(20,12,50,0.55)", paintOrder: "stroke fill",
          textShadow: "0 3px 10px rgba(0,0,0,0.35)",
        }}
      >
        {line.text}
      </div>
    </AbsoluteFill>
  );
};
