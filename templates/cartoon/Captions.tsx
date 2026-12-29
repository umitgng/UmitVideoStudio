import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { BIG_FONT, TEXT_FONT } from "../../packages/core";
import type { CartoonProps } from "./schema";

type Word = CartoonProps["words"][number];
const letters = (g: Word[]) => g.map((w) => w.text).join(" ").length;

/** A few words at a time, never across the end of a sentence, a change of speaker or a pause. */
const groups = (words: Word[], most: number, long: number): Word[][] => {
  const parts: Word[][] = [];
  for (const w of words) {
    const g = parts[parts.length - 1];
    const last = g?.[g.length - 1];
    if (last && last.line === w.line && last.who === w.who && w.from - last.to <= 12) g.push(w);
    else parts.push([w]);
  }
  // a part that is too long is cut into even pieces, so no word is left alone
  return parts.flatMap((part) => {
    const n = Math.max(Math.ceil(part.length / most), Math.ceil(letters(part) / long));
    const out: Word[][] = [[]];
    let said = 0;
    for (const w of part) {
      const own = w.text.length + 1;
      if (out.length < n && out[out.length - 1].length && said + own / 2 > (out.length * letters(part)) / n) out.push([]);
      out[out.length - 1].push(w);
      said += own;
    }
    return out;
  });
};

export const Captions: React.FC<{ words: Word[]; look: "big" | "plain"; language: string }> = ({ words, look, language }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const wide = width > height;
  const big = look === "big";
  const all = React.useMemo(() => (big ? groups(words, wide ? 7 : 4, wide ? 34 : 20) : groups(words, 99, wide ? 52 : 31)), [words, big, wide]);
  const endOf = (i: number) => Math.min(all[i][all[i].length - 1].to + 9, all[i + 1] ? all[i + 1][0].from - 1 : Infinity);
  const i = all.findIndex((g, j) => f >= g[0].from - 1 && f < endOf(j));
  if (i < 0) return null;
  const g = all[i];
  // Shorts: above the title row and left of the buttons
  const place: React.CSSProperties = wide ? { left: 120, right: 120, bottom: 84 } : { left: 54, right: 172, top: "69%" };
  const style: React.CSSProperties = big
    ? { fontFamily: BIG_FONT, fontSize: wide ? 70 : 74, lineHeight: 1.18, color: "#fff", WebkitTextStroke: "17px #1a1020" }
    : { fontFamily: TEXT_FONT, fontWeight: 600, fontSize: wide ? 52 : 54, lineHeight: 1.25, color: "#fffaf0", WebkitTextStroke: "8px rgba(26,16,32,.85)", opacity: interpolate(f, [g[0].from - 1, g[0].from + 2], [0.3, 1], { extrapolateRight: "clamp" }) };
  return (
    <div style={{ position: "absolute", textAlign: "center", textWrap: "balance", paintOrder: "stroke fill", ...place, ...style }}>
      {g.map((w, j) => (
        <span key={j} style={big && f >= w.from - 1 && (j === g.length - 1 || f < g[j + 1].from - 1) ? { color: "#ffd23f" } : undefined}>
          {big ? w.text.toLocaleUpperCase(language) : w.text}
          {j < g.length - 1 ? " " : ""}
        </span>
      ))}
    </div>
  );
};
