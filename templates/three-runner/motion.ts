import type { Action, ThreeRunnerProps } from "./schema";

// Everything that moves is a pure function of time (seconds), built once from the props:
// the camera, the obstacles and the gems all read the same body path, so the jump always clears the hurdle.

export const EYE = 1.6;
export const LANE = 2.2;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (t: number, a: number, b: number) => (b <= a ? (t >= a ? 1 : 0) : clamp01((t - a) / (b - a)));
export const smooth = (v: number) => v * v * (3 - 2 * v);

export type Body = { x: number; y: number; roll: number; shake: number };
export type Obstacle =
  | { kind: "hurdle"; z: number }
  | { kind: "bar"; z: number }
  | { kind: "wall"; z: number; x: number }
  | { kind: "ring"; z: number; x: number; y: number };
export type Gem = { t: number; z: number; x: number; y: number };

const isLateral = (a: Action) => a.move === "left" || a.move === "right";

export const makeMotion = (p: ThreeRunnerProps, fps: number, durationInFrames: number) => {
  const period = 60 / p.bpm;

  // ---------- speed and distance ----------
  const boostEnv = (t: number) =>
    p.boosts.reduce((m, b) => Math.max(m, smooth(win(t, b.from - 0.4, b.from + 0.4)) * (1 - smooth(win(t, b.to - 0.4, b.to + 0.4)))), 0);
  const boostRate = (t: number) =>
    1 + p.boosts.reduce((s, b) => s + (b.rate - 1) * smooth(win(t, b.from - 0.4, b.from + 0.4)) * (1 - smooth(win(t, b.to - 0.4, b.to + 0.4))), 0);
  // a slow drift during the intro, full speed once the camera lands
  // and an easy jog through the finale
  const speedAt = (t: number) =>
    p.speed * (0.15 + 0.85 * smooth(win(t, p.goAt - 1.4, p.goAt + 0.2))) * boostRate(t) * (1 - 0.5 * smooth(win(t, p.finaleAt, p.finaleAt + 1.5)));
  const table = new Float64Array(durationInFrames + 2);
  for (let f = 0; f <= durationInFrames; f++) table[f + 1] = table[f] + speedAt(f / fps) / fps;
  const distance = (t: number) => {
    const x = t * fps;
    const i = Math.floor(x);
    if (i < 0) return 0;
    if (i + 1 >= table.length) return table[table.length - 1] + (x - (table.length - 1)) * (p.speed / fps);
    return table[i] + (table[i + 1] - table[i]) * (x - i);
  };
  /** z of the camera (the world runs toward -z). */
  const camZ = (t: number) => -distance(t);

  // ---------- body path ----------
  const lateral = p.actions.filter(isLateral).sort((a, b) => a.at - b.at);
  type Key = { t: number; x: number };
  const keys: Key[] = [{ t: 0, x: 0 }];
  lateral.forEach((a, i) => {
    const target = (a.move === "left" ? -1 : 1) * (a.soft ? 1.2 : LANE);
    const start = a.at - 0.15;
    const reach = a.at + (a.soft ? 0.12 : 0.25);
    const next = lateral[i + 1];
    const nextStart = next ? next.at - 0.15 : Infinity;
    const release = Math.min(a.at + (a.soft ? 0.45 : a.hold), nextStart);
    keys.push({ t: start, x: keys[keys.length - 1].x });
    keys.push({ t: reach, x: target });
    keys.push({ t: release, x: target });
    if (nextStart > release + 0.35) keys.push({ t: release + 0.35, x: 0 });
  });
  const laneX = (t: number) => {
    for (let i = keys.length - 1; i > 0; i--) {
      if (t >= keys[i - 1].t) {
        const a = keys[i - 1];
        const b = keys[i];
        if (t >= b.t) return b.x;
        return a.x + (b.x - a.x) * smooth(win(t, a.t, b.t));
      }
    }
    return 0;
  };
  // gentle slalom during boosts (gems follow it)
  const slalom = (t: number) =>
    p.boosts.reduce((s, b) => {
      const env = smooth(win(t, b.from + 0.3, b.from + 1)) * (1 - smooth(win(t, b.to - 1, b.to - 0.2)));
      return s + env * Math.sin(((t - b.from) / (period * 4)) * Math.PI * 2) * 1.5;
    }, 0);
  const xAt = (t: number) => laneX(t) + slalom(t);

  const body = (t: number): Body => {
    let y = 0;
    let roll = 0;
    let shake = 0;
    for (const a of p.actions) {
      if (t < a.at - 1 || t > a.at + 1.5) continue;
      if (a.move === "jump") {
        const u = win(t, a.at - (a.soft ? 0.2 : 0.3), a.at + (a.soft ? 0.25 : 0.55));
        y += (a.soft ? 0.8 : 1.7) * 4 * u * (1 - u);
      } else if (a.move === "duck") {
        const hold = a.soft ? 0.12 : 0.45;
        y -= (a.soft ? 0.45 : 0.95) * smooth(win(t, a.at - 0.25, a.at - 0.02)) * (1 - smooth(win(t, a.at + hold, a.at + hold + 0.3)));
      } else if (a.move === "spin") {
        roll += Math.PI * 2 * smooth(win(t, a.at - 0.1, a.at + (a.soft ? 0.5 : 0.8)));
      } else if (a.move === "stomp") {
        y -= 0.25 * Math.sin(Math.PI * win(t, a.at - 0.05, a.at + 0.3));
        if (t >= a.at) shake = Math.max(shake, 1 - win(t, a.at, a.at + 0.45));
      } else if (a.move === "clap") {
        if (t >= a.at) shake = Math.max(shake, 0.3 * (1 - win(t, a.at, a.at + 0.2)));
      }
    }
    const x = xAt(t);
    const lean = -(xAt(t + 0.05) - xAt(t - 0.05)) * 0.35;
    return { x, y, roll: (roll % (Math.PI * 2)) + lean, shake };
  };

  // ---------- obstacles: placed where the camera is when the move clears them ----------
  const obstacles: Obstacle[] = [];
  for (const a of p.actions) {
    if (a.soft) continue;
    if (a.move === "jump") obstacles.push({ kind: "hurdle", z: camZ(a.at + 0.125) });
    if (a.move === "duck") obstacles.push({ kind: "bar", z: camZ(a.at + 0.2) });
    if (a.move === "left") obstacles.push({ kind: "wall", z: camZ(a.at + 0.55), x: 1.2 });
    if (a.move === "right") obstacles.push({ kind: "wall", z: camZ(a.at + 0.55), x: -1.2 });
    if (a.move === "spin") {
      const t = a.at + 0.35;
      obstacles.push({ kind: "ring", z: camZ(t), x: xAt(t), y: EYE });
    }
  }
  const passTimes = p.actions
    .filter((a) => !a.soft && ["jump", "duck", "left", "right", "spin"].includes(a.move))
    .map((a) => a.at + (a.move === "left" || a.move === "right" ? 0.55 : 0.2));

  // ---------- gems on the beat ----------
  const gems: Gem[] = [];
  const step = period * p.gemsEvery;
  for (let k = Math.ceil((p.goAt + 0.6 - p.beatOffset) / step); ; k++) {
    const t = p.beatOffset + k * step;
    if (t > p.finaleAt - 0.3) break;
    if (passTimes.some((pt) => t > pt - 0.55 && t < pt + 0.4)) continue;
    const b = body(t);
    gems.push({ t, z: camZ(t) - 0.01, x: b.x, y: EYE + b.y - 0.85 });
  }

  /** 0..1 pulse that peaks on every beat. */
  const beatPulse = (t: number) => {
    const ph = (((t - p.beatOffset) / period) % 1 + 1) % 1;
    return Math.pow(1 - ph, 3);
  };
  const beatIndex = (t: number) => Math.floor((t - p.beatOffset) / period);

  return { period, distance, camZ, body, boostEnv, obstacles, gems, beatPulse, beatIndex };
};

export type Motion = ReturnType<typeof makeMotion>;
