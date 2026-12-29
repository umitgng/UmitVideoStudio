import React from "react";
import { AbsoluteFill, Img, random, spring, useVideoConfig } from "remotion";
import type { Action, ArcadeRunnerProps, Level } from "./schema";
import { C, FONT, RAINBOW, SAFE, clamp01, comicText, smooth } from "./theme";

export const BANNER = 1.5; // seconds
const WIPE = 0.28; // seconds on each side of a cut

/** Neon bands that sweep diagonally over the frame and hide the cut under them. `u`: seconds from the cut. */
export const Wipe: React.FC<{ u: number }> = ({ u }) => {
  if (Math.abs(u) >= WIPE) return null;
  const bands = [C.cyan, C.yellow, C.pink, C.pink, C.acid, C.purple];
  const stops = bands.map((c, i) => `${c} ${(i * 100) / 6 + 1.2}% ${((i + 1) * 100) / 6 - 1.2}%, ${C.ink} ${((i + 1) * 100) / 6 - 1.2}% ${((i + 1) * 100) / 6 + 1.2}%`);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute", left: "-35%", top: "-5%", width: "170%", height: "110%",
          transform: `translateX(${(u / WIPE) * 100}%) skewX(-18deg)`, background: `linear-gradient(90deg, ${stops.join(", ")})`,
        }}
      />
    </AbsoluteFill>
  );
};

const BURST = Array.from({ length: 44 }, (_, i) => {
  const a = (i / 44) * Math.PI * 2, r = i % 2 ? 330 : i % 4 ? 387 : 440;
  return `${(Math.cos(a) * r * 1.65).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
}).join(" ");

/** Comic banner that slams in at the start of a level. `u`: seconds since it started. */
export const LevelBanner: React.FC<{ level: Level; u: number }> = ({ level, u }) => {
  const { fps } = useVideoConfig();
  const pop = spring({ frame: u * fps, fps, config: { damping: 11, stiffness: 190 } }), out = smooth((u - BANNER + 0.22) / 0.22);
  const size = Math.min(150, 1150 / (level.name.length * 0.8));
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `translateY(50px) scale(${pop * (1 + out * 0.5)})`, opacity: 1 - out }}>
      <svg viewBox="-780 -480 1560 960" style={{ position: "absolute", width: 1560, height: 960, transform: `rotate(${-4 + u * 3}deg)` }}>
        <defs>
          <pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="6" fill="rgba(0,0,0,0.14)" /></pattern>
        </defs>
        <polygon points={BURST} transform="translate(14 18)" fill={C.ink} />
        <polygon points={BURST} fill={C.white} stroke={C.ink} strokeWidth="14" strokeLinejoin="round" />
        <polygon points={BURST} transform="scale(0.9)" fill={level.color} />
        <polygon points={BURST} transform="scale(0.9)" fill="url(#dots)" />
      </svg>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, transform: `rotate(${-4 + Math.sin(u * 22) * Math.exp(-u * 4) * 4}deg)` }}>
        <div style={comicText(112, C.white)}>{level.label}</div>
        <div style={comicText(size, C.yellow)}>{level.name}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Radial speed lines and a neon rim while running at turbo speed. */
export const SpeedLines: React.FC<{ t: number; beat: number; amount: number }> = ({ t, beat, amount }) => {
  if (amount <= 0) return null;
  const pulse = 0.55 + 0.45 * Math.abs(Math.cos(Math.PI * beat));
  return (
    <AbsoluteFill style={{ opacity: amount }}>
      <svg viewBox="-960 -540 1920 1080" style={{ width: "100%", height: "100%" }}>
        {Array.from({ length: 46 }, (_, i) => {
          const phase = t * (1.6 + random(`v${i}`)) + random(`p${i}`), life = phase % 1, a = random(`a${i}-${Math.floor(phase)}`) * Math.PI * 2;
          const r1 = 430 + life * 700, r2 = r1 + 120 + life * 300, w = 3 + life * 9;
          const pt = (r: number, o: number) => `${Math.cos(a) * r * 1.25 - Math.sin(a) * o} ${Math.sin(a) * r * 0.8 + Math.cos(a) * o}`;
          return <path key={i} d={`M${pt(r1, 0)} L${pt(r2, w)} L${pt(r2, -w)} Z`} fill={[C.white, C.cyan, C.yellow, C.white][i % 4]} opacity={0.85 * Math.min(1, life * 4)} />;
        })}
      </svg>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 0 ${6 + 8 * pulse}px ${C.pink}, inset 0 0 0 ${12 + 14 * pulse}px ${C.yellow}, inset 0 0 0 ${17 + 14 * pulse}px ${C.ink}` }} />
    </AbsoluteFill>
  );
};

/** Letters in rainbow colours, each with its own lift and scale. */
const RainbowText: React.FC<{ text: string; size: number; shift?: number; letter: (i: number) => string }> = ({ text, size, shift = 0, letter }) => (
  <div style={{ display: "flex" }}>
    {[...text].map((ch, i) => (
      <div key={i} style={{ ...comicText(size, RAINBOW[(i + shift) % RAINBOW.length]), whiteSpace: "pre", transform: letter(i) }}>{ch}</div>
    ))}
  </div>
);

export const TitleCard: React.FC<{ t: number; beat: number; lines: string[]; until: number }> = ({ t, beat, lines, until }) => {
  const { fps } = useVideoConfig();
  if (!lines.length || t >= until) return null;
  const out = smooth((t - until + 0.3) / 0.3);
  const pop = (n: number) => 0.75 + 0.25 * spring({ frame: t * fps - n * 0.8, fps, config: { damping: 8, stiffness: 180 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 20, opacity: 1 - out, transform: `scale(${1 + out * 0.6}) rotate(-4deg)` }}>
      {lines.map((text, l) => (
        <RainbowText key={l} text={text} size={200} shift={l * 2} letter={(i) => `scale(${pop(l * 5 + i)}) translateY(${-Math.abs(Math.sin(Math.PI * (beat + i * 0.12))) * 16}px)`} />
      ))}
    </AbsoluteFill>
  );
};

type WordsProps = { t: number; lyrics: ArcadeRunnerProps["lyrics"]; actions: Action[] };
/** Song words: an outlined subtitle at the bottom, or one big comic word on calls. */
export const Words: React.FC<WordsProps> = ({ t, lyrics, actions }) => {
  const { fps, width } = useVideoConfig();
  const i = lyrics.findLastIndex((l) => l.at <= t), line = lyrics[i];
  if (!line?.text) return null;
  const since = t - line.at, end = Math.min(lyrics[i + 1]?.at ?? Infinity, line.at + (line.call ? 1.2 : 5));
  if (t >= end) return null;
  const leave = clamp01((end - t) / 0.1);
  if (line.call) {
    // clear of the obstacle: low under clouds and blocks, high over pipes and mushrooms
    const near = actions.find((a) => !a.soft && Math.min(Math.abs(a.at - line.at), Math.abs((a.strike ?? a.at) - line.at)) < 0.1);
    const low = near?.move === "duck" || near?.move === "hit";
    const pop = spring({ frame: since * fps + 2, fps, config: { damping: 13, stiffness: 260 } });
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: low ? "flex-end" : "flex-start", padding: low ? "0 0 110px" : "280px 0 0", opacity: leave }}>
        <div style={{ ...comicText(200, near?.move === "hit" ? C.pink : C.yellow), transform: `scale(${pop}) rotate(-4deg)` }}>{line.text}</div>
      </AbsoluteFill>
    );
  }
  const enter = clamp01(since / 0.12);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 84 }}>
      <div
        style={{
          maxWidth: width - 2 * SAFE, boxSizing: "border-box", padding: "10px 38px 14px", borderRadius: 24, background: "rgba(18, 8, 36, 0.62)",
          textAlign: "center", opacity: Math.min(enter, leave), transform: `translateY(${(1 - enter) * 18}px)`,
          fontFamily: FONT, fontWeight: 900, fontSize: 58, lineHeight: 1.12, color: C.white, WebkitTextStroke: `9px ${C.ink}`, paintOrder: "stroke fill",
        }}
      >
        {line.text}
      </div>
    </AbsoluteFill>
  );
};

type WinProps = { t: number; beat: number; finale: ArcadeRunnerProps["finale"]; coin: string | null; dancers: string[] };
/** After the finish line: win title, short lines, coin and confetti rain, characters dancing on the beat. */
export const WinShow: React.FC<WinProps> = ({ t, beat, finale, coin, dancers }) => {
  const { fps, width, height } = useVideoConfig();
  const u = t - finale.winAt;
  if (u < 0) return null;
  const pop = spring({ frame: u * fps, fps, config: { damping: 8, stiffness: 170 } });
  const hop = Math.abs(Math.sin(Math.PI * beat));
  const line = finale.lines.findLast((l) => l.at <= t);
  const linePop = line ? spring({ frame: (t - line.at) * fps, fps, config: { damping: 9, stiffness: 220 } }) : 0;
  // every piece enters from above at its own moment and then falls in an endless loop
  const fall = (key: string, seconds: number) => {
    const n = u / seconds - random(`d${key}`);
    return n < 0 ? null : ((n % 1) * 1.25 - 0.15) * height;
  };
  return (
    <AbsoluteFill>
      {Array.from({ length: 70 }, (_, i) => {
        const y = fall(`p${i}`, 3.5 + random(`s${i}`) * 2);
        return y === null ? null : (
          <div
            key={i}
            style={{
              position: "absolute", left: random(`x${i}`) * width + Math.sin(t * 2 + i) * 30, top: y, width: 18, height: 28, background: RAINBOW[i % RAINBOW.length],
              border: `3px solid ${C.ink}`, transform: `rotate(${t * 160 + i * 50}deg) scaleX(${Math.cos(t * 6 + i)})`,
            }}
          />
        );
      })}
      {coin
        ? Array.from({ length: 14 }, (_, i) => {
            const y = fall(`c${i}`, 3 + random(`t${i}`) * 1.6);
            return y === null ? null : (
              <Img key={i} src={coin} style={{ position: "absolute", left: ((i + 0.5) / 14) * width - 50, top: y, width: 78 + random(`w${i}`) * 44, transform: `scaleX(${Math.cos(t * 5 + i)})` }} />
            );
          })
        : null}
      {dancers.map((src, i) => {
        const enter = spring({ frame: (u - 1.2 - i * 0.48) * fps, fps, config: { damping: 11, stiffness: 120 } });
        return (
          <Img
            key={src} src={src}
            style={{
              position: "absolute", width: 360, bottom: 40 + hop * 46, [i % 2 ? "right" : "left"]: SAFE, transformOrigin: "50% 100%",
              transform: `translateY(${(1 - enter) * 700}px) rotate(${Math.sin(Math.PI * (beat + i)) * 9}deg) scale(${1 + 0.05 * hop}, ${1 - 0.07 * (1 - hop)})`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230 }}>
        <div style={{ transform: `scale(${pop}) rotate(-4deg)` }}>
          <RainbowText text={finale.title} size={240} shift={Math.floor(beat / 2)} letter={(i) => `translateY(${-Math.abs(Math.sin(Math.PI * (beat / 2 + i * 0.13))) * 34}px)`} />
        </div>
        {line ? <div style={{ ...comicText(116, C.white), marginTop: 46, transform: `scale(${linePop * (1 + 0.04 * hop)})` }}>{line.text}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
