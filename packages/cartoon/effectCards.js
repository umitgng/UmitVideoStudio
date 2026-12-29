// The effects a shot can ask for by name: { kind, x, y, z, at, for, size }: x, y, z in metres, size 0.5 = about 0.6 m wide,
// at and for in seconds from the start of the shot.
import * as fx from "./effects.js";

// draw(pen, t in seconds, share of its time 0..1); from: the point of the drawing that lands on x, y; scale: to fit the card
const KINDS = {
  dust: { from: [300, 520], scale: 0.8, draw: (p, t, k) => fx.fxDust(p, k) },
  puff: { from: [150, 180], scale: 1.6, draw: (p, t, k) => fx.fxPuff(p, k) },
  burst: { from: [250, 250], scale: 1.2, draw: (p, t, k) => fx.fxBurst(p, k) },
  /** y is the surface of the water */
  splash: { from: [400, 700], scale: 0.75, draw: (p, t, k) => fx.fxSplash(p, k) },
  /** turning above a head */
  stars: { from: [210, 110], scale: 1.3, draw: (p, t) => fx.fxStars(p, t) },
  /** rising from a sleeper */
  sleep: { from: [260, 640], scale: 1, draw: (p, t) => fx.fxZ(p, t / 2.4) },
  notes: { from: [130, 130], scale: 1.6, draw: (p, t) => fx.fxNote(p, Math.floor(t * 2) % 2) },
  leaf: { from: [300, 500], scale: 1, draw: (p) => fx.fxLeaf(p, "#c8782c") },
  drop: { from: [300, 500], scale: 1, draw: (p) => fx.fxDrip(p) },
};
const MIDDLE = (975 - 500) * 0.00225; // height of the card's middle above its foot, in metres
const SECONDS = { dust: 0.7, puff: 0.6, burst: 0.5, splash: 0.7 };
export const EFFECT_KINDS = Object.keys(KINDS);

export const effectCard = (e, shot, f) => {
  const t = (f - shot.from) / 30 - e.at;
  const long = e.for ?? SECONDS[e.kind] ?? Infinity;
  if (t < 0 || t >= long) return null;
  const k = Number.isFinite(long) ? t / long : 0;
  // notes, leaves and drops move; the others stay where they are
  const rise = e.kind === "notes" ? t * 0.35 : e.kind === "leaf" ? -t * 0.4 : e.kind === "drop" ? -t * 1.6 : 0;
  const sway = e.kind === "notes" || e.kind === "leaf" ? Math.sin(t * 3) * 0.12 : 0;
  const { from, scale, draw } = KINDS[e.kind];
  const onCard = (pen) => {
    pen.g.translate(300, 500);
    pen.g.scale(scale, scale);
    pen.g.translate(-from[0], -from[1]);
    draw(pen, t, k);
  };
  return { key: `${e.kind}${Math.round(t * 30)}`, draw: onCard, x: e.x + sway, y: e.y + rise - MIDDLE * e.size, z: e.z, scale: e.size, effect: true };
};
