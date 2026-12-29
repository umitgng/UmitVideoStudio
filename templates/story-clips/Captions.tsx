import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { STORY_FONT, TEXT_FONT } from "../../packages/core";
import type { StoryClipsProps } from "./schema";

type Word = StoryClipsProps["words"][number];

const size = (g: Word[]) => g.map((w) => w.text).join(" ").length;

/** Halves a long phrase where both sides stay balanced, preferably after a comma, so no word is left alone. */
const split = (g: Word[]): Word[][] => {
  if (size(g) <= 36 || g.length < 4) return [g];
  let best = 2, cost = Infinity;
  for (let i = 2; i <= g.length - 2; i++) {
    const c = Math.abs(size(g.slice(0, i)) - size(g.slice(i))) - (/[,;:…]$/.test(g[i - 1].text) ? 14 : 0);
    if (c < cost) { cost = c; best = i; }
  }
  return [...split(g.slice(0, best)), ...split(g.slice(best))];
};

/** One phrase per sentence or per stretch between pauses; long ones are halved. */
export const phrases = (words: Word[]): Word[][] => {
  const out: Word[][] = [];
  for (const w of words) {
    const g = out[out.length - 1], last = g?.[g.length - 1];
    if (!g || last.line !== w.line || w.from - last.to > 14) out.push([w]);
    else g.push(w);
  }
  return out.flatMap(split);
};

const look: React.CSSProperties = { fontFamily: TEXT_FONT, fontWeight: 600, fontSize: 54, lineHeight: 1.25, color: "#fff", textAlign: "center", textShadow: "0 2px 6px rgba(0,0,0,.85), 0 0 22px rgba(0,0,0,.6)" };
// Shorts safe area: above the title row, left of the buttons
const portrait: React.CSSProperties = { position: "absolute", left: 130, right: 170, top: "70.5%", textWrap: "balance" };
const landscape: React.CSSProperties = { position: "absolute", left: 260, right: 260, bottom: 84, textWrap: "balance" };
const usePlace = () => {
  const { width, height } = useVideoConfig();
  return width > height ? landscape : portrait;
};

export const Captions: React.FC<{ words: Word[] }> = ({ words }) => {
  const f = useCurrentFrame();
  const place = usePlace();
  const all = React.useMemo(() => phrases(words), [words]);
  const i = all.findIndex((g, j) => f >= g[0].from - 3 && f < Math.min(g[g.length - 1].to + 14, all[j + 1] ? all[j + 1][0].from - 3 : Infinity));
  if (i < 0) return null;
  const g = all[i], end = Math.min(g[g.length - 1].to + 14, all[i + 1] ? all[i + 1][0].from - 3 : Infinity);
  const o = Math.min(interpolate(f, [g[0].from - 3, g[0].from + 1], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [end - 4, end], [1, 0], { extrapolateLeft: "clamp" }));
  return (
    <div style={{ ...place, ...look, opacity: o }}>
      {g.map((w, j) => <span key={j} style={{ opacity: interpolate(f, [w.from - 2, w.from + 2], [0.42, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>{w.text}{j < g.length - 1 ? " " : ""}</span>)}
    </div>
  );
};

export const ScreenText: React.FC<StoryClipsProps["texts"][number]> = ({ from, to, text, kind, at }) => {
  const { fps, width, height } = useVideoConfig();
  const place = usePlace();
  const t = useCurrentFrame() / fps;
  if (t < from || t > to) return null;
  const o = interpolate(t, [from, from + 0.5, to - 0.3, to], [0, 1, 1, 0]);
  if (kind === "caption") return <div style={{ ...place, ...look, opacity: o }}>{text}</div>;
  const grow = interpolate(t, [from, to], [0, 1]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: o, background: "radial-gradient(ellipse 90% 34% at 50% 40%, rgba(0,0,0,.62), transparent)" }}>
      <div style={{ fontFamily: STORY_FONT, fontWeight: 700, color: "#ffe9c4", fontSize: 104, lineHeight: 1.12, textAlign: "center", letterSpacing: 4 + grow * 5, transform: `translateY(${width > height ? -60 : -190}px) scale(${1 + grow * 0.04})`, textShadow: "0 4px 14px rgba(0,0,0,.9), 0 0 60px rgba(255,160,60,.45)" }}>
        {text.split("\n").map((l, i) => <div key={l} style={{ opacity: at ? interpolate(t, [at[i], at[i] + 0.45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1 }}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};
