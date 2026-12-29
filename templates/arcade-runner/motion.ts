import type { Action, ArcadeRunnerProps } from "./schema";
import { smooth } from "./theme";

const FAR = 0.12; // scale at the horizon
export const NEAR = 1.5; // scale at the camera
/** Vanishing point of the road clips, as a share of the frame. */
const HORIZON = { x: 0.5, y: 0.5 };

/**
 * True perspective at progress p (0 horizon, 1 camera): distance shrinks at a steady speed, so things grow slowly far
 * away and rush in at the end. `endY`: share of the frame height it reaches at the camera.
 */
export const project = (p: number, lane: number, endY: number, width: number, height: number) => {
  const scale = FAR / (1 - Math.min(1, Math.max(0, p)) * (1 - FAR / NEAR));
  const hx = HORIZON.x * width, hy = HORIZON.y * height;
  return { scale, x: hx + lane * 0.2 * width * scale, y: hy + (endY * height - hy) * (scale / NEAR) };
};

/** 0 -> 1 -> 0: rise in `attack`, stay for `hold`, settle in `release`. */
const envelope = (u: number, attack: number, hold: number, release: number) =>
  u < 0 ? 0 : u < attack ? smooth(u / attack) : u < attack + hold ? 1 : 1 - smooth((u - attack - hold) / release);

/** Height 0..1 and crouch 0..1 of one jump that takes off at u = 0 and stays `air` seconds up. */
const leap = (u: number, air: number) => ({
  up: u > 0 && u < air ? Math.sin((Math.PI * u) / air) : 0,
  crouch: u > -0.2 && u <= 0 ? Math.sin((Math.PI * (u + 0.2)) / 0.2) : u >= air && u < air + 0.25 ? Math.sin((Math.PI * (u - air)) / 0.25) : 0,
});

export type Motion = { up: number; crouch: number; duck: number; side: number; fist: number };

/** What the body does at second t; the camera and the silhouette both follow it, so they always agree. */
export const motionOf = (a: Action, t: number): Motion => {
  const m: Motion = { up: 0, crouch: 0, duck: 0, side: 0, fist: 0 }, u = t - a.at;
  if (a.move === "jump") Object.assign(m, leap(u, a.soft ? 0.4 : 0.85));
  else if (a.move === "hit") {
    // a hop on "jump!", then the big leap that tops out exactly on "hit!"
    const strike = a.strike ?? a.at + 0.3, air = 0.8;
    const hop = leap(u, Math.min(0.35, (strike - a.at) / 2)), big = leap(t - (strike - air / 2), air);
    m.up = Math.max(hop.up * 0.4, big.up);
    m.crouch = Math.max(big.crouch, hop.up > 0 ? 0 : hop.crouch * 0.5);
    m.fist = envelope(t - (strike - 0.25), 0.2, 0.45, 0.25);
  } else if (a.move === "duck") m.duck = envelope(u, 0.15, a.soft ? 0.35 : 0.65, 0.35);
  else m.side = (a.move === "left" ? -1 : 1) * envelope(u, 0.2, a.soft ? 0.3 : 0.6, 0.4);
  return m;
};

/** Offset of the world (road + obstacles): the camera going up moves the world down. The zoom hides the frame edges. */
export const cameraAt = (t: number, beat: number, actions: Action[], width: number, height: number) => {
  let x = Math.sin(Math.PI * beat) * 7, y = (Math.abs(Math.sin(Math.PI * beat)) - 0.5) * 14, rot = Math.sin(Math.PI * beat) * 0.35;
  for (const a of actions) {
    if (t < a.at - 0.3 || t > a.at + 2.5) continue;
    const m = motionOf(a, t), k = a.soft ? 0.45 : 1;
    const lift = a.move === "hit" ? 210 : 320; // a block hangs overhead: a bigger lift would push it over the words
    y += k * (lift * m.up - 75 * m.crouch - 170 * m.duck);
    x -= k * 350 * m.side;
    rot += k * (m.duck - 4.5 * m.side);
  }
  const zoom = Math.max(1.1, 1.03 + (2 * Math.abs(x)) / width + (2 * Math.abs(y)) / height + Math.abs((rot * Math.PI) / 180) * 1.9);
  return { x, y, rot, zoom };
};

/** Clip seconds run by song second t: faster inside speed-ups. */
export const runTime = (t: number, speedups: { from: number; to: number; rate: number }[]) =>
  t + speedups.reduce((extra, s) => extra + (s.rate - 1) * Math.min(Math.max(t - s.from, 0), s.to - s.from), 0);

export const FLY = 0.4; // seconds from the pick-up to the counter
export const SPOUT = 0.55; // seconds a block coin hops before it flies to the counter

export type Coin = { kind: "road" | "block"; at: number; lane: number; travel: number; counted: number; index: number };

/** Every coin of the video with the second it is picked up. The counter counts exactly these. */
export const coinPlan = (p: ArcadeRunnerProps): Coin[] => {
  const coins: Coin[] = [];
  for (const s of p.coins.streams)
    for (let i = 0; i < s.count; i++) {
      const at = s.count === 1 ? s.from : s.from + ((s.to - s.from) * i) / (s.count - 1);
      const rate = p.speedups.find((x) => at >= x.from && at <= x.to)?.rate ?? 1;
      const index = coins.length;
      coins.push({ kind: "road", at, lane: 0.42 * Math.sin(index * 1.05), travel: p.coins.travel / rate, counted: at + FLY, index });
    }
  for (const o of p.obstacles)
    if (o.kind === "block" && o.strike !== undefined)
      for (let i = 0; i < p.coins.perBlock; i++) {
        const at = o.strike + i * 0.07;
        coins.push({ kind: "block", at, lane: i - (p.coins.perBlock - 1) / 2, travel: 0, counted: at + SPOUT + FLY, index: i });
      }
  return coins.sort((a, b) => a.counted - b.counted);
};
