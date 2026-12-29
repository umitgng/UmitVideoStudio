import type { Action } from "./schema";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const x = clamp01(v); return x * x * (3 - 2 * x); };

/** 0 -> 1 -> 0 over time u (seconds since the call): rise in `attack`, stay for `hold`, settle back in `release`. */
const envelope = (u: number, attack: number, hold: number, release: number) =>
  u < 0 ? 0 : u < attack ? smooth(u / attack) : u < attack + hold ? 1 : 1 - smooth((u - attack - hold) / release);

/** Clip time of the path at song second t: runs faster inside speed-ups. */
export const pathTime = (t: number, speedups: { from: number; to: number; rate: number }[]) =>
  t + speedups.reduce((extra, s) => extra + (s.rate - 1) * Math.min(Math.max(t - s.from, 0), s.to - s.from), 0);

export type Camera = { x: number; y: number; rot: number; zoom: number };

/**
 * Where the first-person camera is at song second t, as an offset for the world (path + obstacles):
 * moving the camera up moves the world down, and so on. Zoom grows just enough that the frame edge never shows.
 */
export const cameraAt = (t: number, bpm: number, actions: Action[], width: number, height: number): Camera => {
  // running head-bob: one step per beat, a dip on every footfall and a small sway between feet
  const beat = (t * bpm) / 60;
  let x = Math.sin(Math.PI * beat) * 7;
  let y = (Math.abs(Math.sin(Math.PI * beat)) - 0.5) * 14;
  let rot = Math.sin(Math.PI * beat) * 0.4;

  for (const a of actions) {
    const u = t - a.at;
    if (u < -0.3 || u > 2.5) continue;
    if (a.move === "jump") {
      // crouch a little before take-off, fly up, land with a small dip
      if (u < 0) y -= 32 * Math.sin((Math.PI * (u + 0.3)) / 0.3);
      else if (u < 0.9) y += 220 * Math.sin((Math.PI * u) / 0.9);
      else if (u < 1.25) y -= 45 * Math.sin((Math.PI * (u - 0.9)) / 0.35);
    } else if (a.move === "duck") {
      const e = envelope(u, 0.18, 0.6, 0.45);
      y -= 190 * e;
      rot += 1.2 * e;
    } else {
      // dodging left slides the path to the right, with a bank into the turn
      const dir = a.move === "left" ? 1 : -1, e = envelope(u, 0.28, 0.6, 0.55);
      x += dir * 230 * e;
      rot += dir * 2.4 * e;
    }
  }
  const zoom = Math.max(1.12, 1.04 + (2 * Math.abs(x)) / width + (2 * Math.abs(y)) / height + Math.abs((rot * Math.PI) / 180) * 1.9);
  return { x, y, rot, zoom };
};
