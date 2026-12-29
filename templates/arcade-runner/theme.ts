import { BIG_FONT } from "../../packages/core";
import type { Move } from "./schema";

/** 2D pop-punk arcade palette. */
export const C = {
  cyan: "#00F5D4", yellow: "#FFE600", pink: "#FF2A85", acid: "#A8FF00", purple: "#7B2CBF", ink: "#120824", white: "#FFFFFF",
};
/** Letter colours of the titles. */
export const RAINBOW = [C.pink, "#FF9F1C", C.yellow, C.acid, C.cyan, "#B86BFF"];
export const FONT = BIG_FONT;
/** Text and HUD stay this far from the left and right frame edges. */
export const SAFE = 96;

/** Badge of each move; `angle` turns the arrow, null shows a fist. */
export const LOOK: Record<Move, { color: string; label: string; angle: number | null }> = {
  jump: { color: C.yellow, label: "JUMP!", angle: 0 },
  hit: { color: C.pink, label: "JUMP & HIT!", angle: null },
  duck: { color: C.cyan, label: "DUCK!", angle: 180 },
  left: { color: C.acid, label: "LEFT!", angle: 270 },
  right: { color: "#FF9F1C", label: "RIGHT!", angle: 90 },
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };
export const mix = (a: number, b: number, w: number) => a + (b - a) * w;

/** Thick comic lettering: ink outline plus a hard offset shadow. */
export const comicText = (size: number, color: string): React.CSSProperties => ({
  fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.05, color, whiteSpace: "nowrap",
  WebkitTextStroke: `${Math.round(size * 0.13)}px ${C.ink}`, paintOrder: "stroke fill",
  filter: `drop-shadow(${size * 0.045}px ${size * 0.06}px 0 ${C.ink})`,
});
