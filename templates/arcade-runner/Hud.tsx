import React from "react";
import { Img, spring, useVideoConfig } from "remotion";
import { Kid } from "./Kid";
import { motionOf, type Motion } from "./motion";
import type { Action } from "./schema";
import { C, FONT, LOOK, SAFE, clamp01, comicText } from "./theme";

const TOP = 72;
const BOX = { width: 230, height: 262 };
const COUNTER_WIDTH = 440;
/** Where picked-up coins fly to (the coin icon of the counter), in frame pixels. */
export const COUNTER = { x: 1920 - SAFE - COUNTER_WIDTH + 48, y: TOP + 48 };
const REST: Motion = { up: 0, crouch: 0, duck: 0, side: 0, fist: 0 };
const POINT = { jump: [0, -1], hit: [0, -1], duck: [0, 1], left: [-1, 0], right: [1, 0] };

/** A fist seen from the front, for the punch. */
const Fist: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill={C.white} stroke={C.ink} strokeWidth="7" strokeLinejoin="round">
    <path d="M30 70 h42 v24 h-42 z" />
    <path d="M12 40 a12 12 0 0 1 12 -12 h54 a12 12 0 0 1 12 12 v18 a20 20 0 0 1 -20 20 h-38 a20 20 0 0 1 -20 -20 z" />
    {[14, 33, 52, 71].map((x) => <rect key={x} x={x} y="12" width="18" height="38" rx="9" />)}
    <rect x="10" y="50" width="50" height="17" rx="8.5" />
  </svg>
);

const hudText = (size: number): React.CSSProperties => ({
  fontFamily: FONT, fontWeight: 900, fontSize: size, color: C.white, WebkitTextStroke: `9px ${C.ink}`, paintOrder: "stroke fill", whiteSpace: "nowrap",
});

const Arrow: React.FC<{ angle: number; size: number }> = ({ angle, size }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${angle}deg)` }}>
    <path d="M50 6 L93 52 L67 52 L67 94 L33 94 L33 52 L7 52 Z" fill={C.white} stroke={C.ink} strokeWidth="9" strokeLinejoin="round" />
  </svg>
);

/** Top left: the running silhouette. On a call the frame takes the colour of the move and a comic badge bursts next to it. */
export const MoveGuide: React.FC<{ t: number; beat: number; actions: Action[]; visible: number }> = ({ t, beat, actions, visible }) => {
  const { fps } = useVideoConfig();
  if (visible <= 0) return null;
  const action = actions.findLast((a) => t >= a.warn && t < a.at + a.hold);
  const look = action ? LOOK[action.move] : null;
  const color = look?.color ?? C.cyan;
  const u = action ? t - action.at : -1;
  const enter = action ? (action.soft ? 1 : spring({ frame: (t - action.warn) * fps, fps, config: { damping: 12, stiffness: 220 } })) : 0;
  const leave = action ? clamp01((action.at + action.hold - t) / 0.12) : 0;
  const pop = u >= 0 ? spring({ frame: u * fps, fps, config: { damping: 8, stiffness: 240 } }) * Math.exp(-u * 2.5) : 0;
  const nudge = Math.abs(Math.sin(Math.PI * beat)) * 8; // the arrow keeps pointing, on the beat
  const [dx, dy] = POINT[action?.move ?? "jump"];
  return (
    <div style={{ opacity: visible, transform: `translateX(${(visible - 1) * 400}px)` }}>
      <div
        style={{
          position: "absolute", left: SAFE, top: TOP, ...BOX, boxSizing: "border-box", borderRadius: 28, padding: 8, background: color, border: `7px solid ${C.ink}`,
          boxShadow: `8px 10px 0 ${C.ink}, 0 0 ${26 + 34 * pop}px ${color}`, transform: `scale(${1 + pop * 0.1})`, transformOrigin: "0 0",
        }}
      >
        <div
          style={{
            position: "relative", width: "100%", height: "100%", borderRadius: 14, overflow: "hidden",
            background: `radial-gradient(rgba(255,255,255,0.10) 22%, transparent 24%) 0 0 / 16px 16px, linear-gradient(180deg, #2b1260 0%, #4a1c8c 84%, ${C.ink} 85%, #2b1260 100%)`,
          }}
        >
          <div style={{ position: "absolute", inset: "6px 8px 2px" }}>
            <Kid beat={beat} motion={action ? motionOf(action, t) : REST} color={color} />
          </div>
        </div>
      </div>
      {action && look ? (
        <div
          style={{
            position: "absolute", left: SAFE + BOX.width + 26, top: TOP + 82, height: 108, display: "flex", alignItems: "center", gap: 14, padding: "0 28px 0 18px",
            background: `radial-gradient(rgba(0,0,0,0.13) 26%, transparent 28%) 0 0 / 14px 14px, ${look.color}`, border: `8px solid ${C.ink}`, borderRadius: 22,
            boxShadow: `8px 10px 0 ${C.ink}`, transformOrigin: "0 50%", transform: `scale(${enter * leave * (1 + 0.16 * pop)}) rotate(-3deg)`,
          }}
        >
          <div style={{ display: "flex", flexShrink: 0, transform: `translate(${dx * nudge}px, ${dy * nudge}px)` }}>
            {look.angle === null ? <Fist size={66} /> : <Arrow angle={look.angle} size={66} />}
          </div>
          <span style={hudText(54)}>{look.label}</span>
        </div>
      ) : null}
    </div>
  );
};

/** Top right: coins picked up so far; every coin makes it jump and glow. */
export const CoinCounter: React.FC<{ t: number; counted: number[]; src: string | null }> = ({ t, counted, src }) => {
  const done = counted.filter((c) => c <= t);
  const pop = done.length ? Math.exp(-(t - done[done.length - 1]) * 7) : 0;
  return (
    <div
      style={{
        position: "absolute", right: SAFE, top: TOP, width: COUNTER_WIDTH, height: 96, boxSizing: "border-box", display: "flex", alignItems: "center", paddingLeft: 92,
        background: C.purple, border: `7px solid ${C.ink}`, borderRadius: 48, transform: `scale(${1 + 0.13 * pop})`, transformOrigin: "60% 50%",
        boxShadow: `inset 0 0 0 5px ${pop > 0.3 ? C.yellow : C.pink}, 8px 10px 0 ${C.ink}, 0 0 ${60 * pop}px ${C.yellow}`,
      }}
    >
      {src ? <Img src={src} style={{ position: "absolute", left: -6, top: -6, width: 92, transform: `rotate(${-14 * pop}deg) scale(${1 + 0.2 * pop})` }} /> : null}
      <span style={hudText(48)}>COINS: <span style={{ color: C.yellow }}>{done.length}</span></span>
    </div>
  );
};

/** Top middle: the way to the finish line, with level marks, a star runner and a chequered flag. */
export const ProgressBar: React.FC<{ value: number; marks: number[]; beat: number; star: string | null; visible: number }> = ({ value, marks, beat, star, visible }) => {
  if (visible <= 0) return null;
  const W = 560, v = clamp01(value), swing = Math.sin(Math.PI * beat);
  return (
    <div style={{ position: "absolute", left: 960 - W / 2 - 30, top: TOP + 24, width: W, height: 42, opacity: visible }}>
      <div style={{ position: "absolute", inset: 0, background: "#2b1260", border: `7px solid ${C.ink}`, borderRadius: 26, overflow: "hidden", boxShadow: `6px 8px 0 ${C.ink}` }}>
        <div
          style={{
            position: "absolute", left: 0, top: 0, bottom: 0, width: `${v * 100}%`, boxShadow: `0 0 18px ${C.yellow}`,
            background: `linear-gradient(180deg, rgba(255,255,255,0.65) 0 22%, transparent 40%) 0 0 / 100% 100%, linear-gradient(90deg, ${C.cyan}, ${C.acid}, ${C.yellow}, ${C.pink}) 0 0 / ${W}px 100%`,
          }}
        />
        {marks.map((m) => <div key={m} style={{ position: "absolute", left: `${m * 100}%`, top: 0, bottom: 0, width: 6, marginLeft: -3, background: C.ink }} />)}
      </div>
      <svg width={78} height={92} viewBox="0 0 78 92" style={{ position: "absolute", left: W + 2, top: -38, transformOrigin: "10% 100%", transform: `rotate(${4 + swing * 4}deg)` }}>
        <rect x={5} y={4} width={8} height={84} rx={4} fill={C.white} stroke={C.ink} strokeWidth={4} />
        <g transform="translate(14 8)">
          <rect width={54} height={40} fill={C.white} />
          {[0, 1, 2, 3].flatMap((x) =>
            [0, 1, 2].filter((y) => (x + y) % 2 === 0).map((y) => <rect key={`${x}${y}`} x={x * 13.5} y={y * 13.33} width={13.5} height={13.33} fill={C.ink} />),
          )}
          <rect width={54} height={40} fill="none" stroke={C.ink} strokeWidth={5} />
        </g>
      </svg>
      {star ? <Img src={star} style={{ position: "absolute", width: 78, left: v * W - 39, top: -18 - Math.abs(swing) * 7, transform: `rotate(${swing * 10}deg)` }} /> : null}
    </div>
  );
};

export const Plus: React.FC<{ n: number; u: number; x: number; y: number }> = ({ n, u, x, y }) =>
  u < 0 || u > 0.7 ? null : (
    <div
      style={{
        position: "absolute", left: x, top: y - 150 * (1 - Math.exp(-u * 5)), opacity: clamp01((0.7 - u) / 0.25),
        transform: `translate(-50%, -50%) scale(${0.6 + Math.min(1, u / 0.12) * 0.4})`,
      }}
    >
      <div style={comicText(84, C.acid)}>+{n}</div>
    </div>
  );
