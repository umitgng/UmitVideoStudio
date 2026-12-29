import React from "react";
import { AbsoluteFill, Img, spring, useVideoConfig } from "remotion";
import { SeamlessSequence } from "../../packages/core";
import type { Action, Move } from "./schema";

/** Upright window, so the coach fits head to toe. */
const BOX = { left: 36, top: 36, width: 250, height: 350 };
const BORDER = 7;
const LOOK: Record<Move, { color: string; label: string }> = {
  jump: { color: "#ffd60a", label: "JUMP!" },
  duck: { color: "#2ee6d6", label: "DUCK!" },
  left: { color: "#5fdc4f", label: "LEFT!" },
  right: { color: "#ff9a1f", label: "RIGHT!" },
};
const INK = "#1d1440";

export type Pose = { src: string; mirror: boolean };

const Arrow: React.FC<{ move: Move; size: number }> = ({ move, size }) => {
  const angle = { jump: 0, right: 90, duck: 180, left: 270 }[move];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: `rotate(${angle}deg)`, flexShrink: 0 }}>
      <path d="M50 6 L92 52 L66 52 L66 94 L34 94 L34 52 L8 52 Z" fill={INK} stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
};

/** The coach standing on the floor of the box: whole body in view, a soft shadow under the feet. */
const Stage: React.FC<{ transform: string; opacity: number; children: React.ReactNode }> = ({ transform, opacity, children }) => (
  <AbsoluteFill style={{ opacity }}>
    <div
      style={{
        position: "absolute", left: "50%", bottom: "5%", width: "62%", height: "6%", transform: "translateX(-50%)",
        borderRadius: "50%", background: "radial-gradient(ellipse at center, rgba(0,0,0,0.28) 0%, transparent 70%)",
      }}
    />
    <div style={{ position: "absolute", left: "4%", right: "4%", top: "7%", bottom: "6%", transform, transformOrigin: "50% 100%" }}>
      {children}
    </div>
  </AbsoluteFill>
);

const FIGURE_STYLE: React.CSSProperties = { objectPosition: "50% 100%", filter: "drop-shadow(0 4px 4px rgba(0,0,0,0.18))" };

const Figure: React.FC<{ pose: Pose; transform: string; opacity: number }> = ({ pose, transform, opacity }) => (
  <Stage transform={transform} opacity={opacity}>
    <Img
      src={pose.src}
      style={{ width: "100%", height: "100%", objectFit: "contain", ...FIGURE_STYLE, transform: pose.mirror ? "scaleX(-1)" : undefined }}
    />
  </Stage>
);

export type RunLoop = { frameSrc: (i: number) => string; count: number; fps: number; time: number };

type Props = {
  t: number;
  bpm: number;
  actions: Action[];
  /** Running clip as a keyed image sequence; when missing, the idle poses alternate on the beat. */
  run: RunLoop | null;
  idle: Pose[];
  poses: Record<Move, Pose | null>;
  background: string;
  /** 0..1: the box fades out for the finale. */
  visible: number;
};

/**
 * Top-left "coach": a character runs in place on a calm plain background; from the warning to the end of each call
 * the box turns into a bright card with her pose for the move and a badge below it, so the viewer knows what
 * to do and when.
 */
export const CoachBox: React.FC<Props> = ({ t, bpm, actions, run, idle, poses, background, visible }) => {
  const { fps } = useVideoConfig();
  if (visible <= 0) return null;
  const beat = (t * bpm) / 60;
  const action = actions.find((a) => t >= a.warn && t < a.at + a.hold);
  const look = action ? LOOK[action.move] : null;
  const pose = action ? poses[action.move] : null;

  const sinceWarn = action ? t - action.warn : 0;
  const untilEnd = action ? action.at + action.hold - t : 0;
  const cardIn = action ? spring({ frame: sinceWarn * fps, fps, config: { damping: 14, stiffness: 200 } }) : 0;
  const card = action ? Math.min(cardIn, Math.min(1, untilEnd / 0.2)) : 0;
  const called = action ? t >= action.at : false;
  const u = action ? t - action.at : 0;
  const callPop = action && called ? spring({ frame: u * fps, fps, config: { damping: 7, stiffness: 220 } }) : 0;

  // running in place: one step per beat, a little hop on each
  const step = idle[Math.floor(beat) % idle.length];
  const hop = Math.abs(Math.sin(Math.PI * beat)) * 12;

  // the move itself: a ready-bob during the warning, then the action on the call
  let poseTransform = `scale(${0.6 + 0.4 * cardIn})`;
  if (action && !called) poseTransform += ` translateY(${Math.sin(sinceWarn * Math.PI * 4) * 5}px)`;
  else if (action?.move === "jump") poseTransform += ` translateY(${-Math.abs(Math.sin((u * Math.PI) / 0.45)) * 26 * Math.exp(-u * 1.5)}px)`;
  else if (action?.move === "duck") poseTransform += ` scale(${1 + 0.06 * callPop}, ${1 - 0.14 * callPop})`;
  // the dodge pose is wide: lean into the side instead of sliding, so the hands stay inside the box
  else if (action) poseTransform += ` translateX(${(action.move === "left" ? -1 : 1) * 5 * callPop}px) rotate(${(action.move === "left" ? -1 : 1) * 7 * callPop}deg)`;

  const ring = look ? look.color : "#ffffff";
  const glow = look ? `0 0 ${18 + 26 * callPop}px ${look.color}` : "0 10px 30px rgba(0,0,0,0.35)";
  const punch = action && called ? 0.05 * callPop * (1 - Math.min(1, u / 0.6)) : 0;

  return (
    <AbsoluteFill style={{ opacity: visible, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute", ...BOX, borderRadius: 30, border: `${BORDER}px solid ${ring}`, overflow: "hidden",
          boxShadow: `${glow}, inset 0 -40px 60px rgba(0,0,0,0.06)`, background, transform: `scale(${1 + punch})`, transformOrigin: "0% 0%",
        }}
      >
        {card < 1 && run ? (
          <Stage transform="none" opacity={1 - card}>
            {/* no dissolve: blending two poses of a moving figure ghosts; the loop range is chosen to match instead */}
            <SeamlessSequence frameSrc={run.frameSrc} count={run.count} fps={run.fps} time={run.time} crossfade={0} style={FIGURE_STYLE} />
          </Stage>
        ) : card < 1 && step ? (
          <Figure pose={step} transform={`translateY(${-hop}px)`} opacity={1 - card} />
        ) : null}
        {action && look ? (
          <AbsoluteFill style={{ opacity: card, background: `radial-gradient(circle at 50% 38%, rgba(255,255,255,0.45) 0%, ${look.color} 70%)` }}>
            {pose ? <Figure pose={pose} transform={poseTransform} opacity={1} /> : null}
          </AbsoluteFill>
        ) : null}
      </div>
      {action && look ? (
        <div
          style={{
            position: "absolute", left: BOX.left, top: BOX.top + BOX.height + 16, height: 86,
            display: "flex", alignItems: "center", gap: 12, padding: "0 26px 0 14px", borderRadius: 43,
            background: look.color, border: "6px solid #ffffff", boxShadow: `0 8px 20px rgba(0,0,0,0.3), 0 0 ${24 * callPop}px ${look.color}`,
            transform: `scale(${card * (1 + 0.14 * callPop * Math.exp(-Math.max(0, u) * 3))})`, transformOrigin: "0% 50%",
          }}
        >
          <Arrow move={action.move} size={56} />
          <span style={{ fontFamily: "'Arial Black', 'Segoe UI', sans-serif", fontWeight: 900, fontSize: 52, color: INK, letterSpacing: 1 }}>
            {look.label}
          </span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
