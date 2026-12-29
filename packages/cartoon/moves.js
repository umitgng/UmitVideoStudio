// Ready-made movements: move(name, t, options) -> options for person(). t = seconds since it began. Some repeat (walk, talk,
// dance ...), the others end in a pose that is held (sit, point, shrug ...). options: { dir, side, speed, angle, seed, fromFront }
import { hash } from "./figure.js";

const ease = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  },
  overshoot = (t) => {
    t = Math.max(0, Math.min(1, t)) - 1;
    return t * t * (2.7 * t + 1.7) + 1;
  },
  lerp = (a, b, t) => a + (b - a) * t,
  round = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n,
  tidy = (o) => {
    for (const k of ["L", "R"])
      if (o[k] && o[k].shoulder !== undefined) {
        o[k].shoulder = Math.round(o[k].shoulder);
        o[k].elbow = Math.round(o[k].elbow || 0);
      }
    if (o.legs) for (const b of o.legs) for (const k of ["hip", "knee"]) if (b[k]) b[k] = Math.round(b[k]);
    for (const k of ["jump", "bob"]) if (o[k]) o[k] = round(o[k], 3);
    for (const k of ["tilt", "headTilt"]) if (o[k]) o[k] = round(o[k], 1);
    return o;
  };

const TAU = 6.2832,
  STAND = { L: { shoulder: 8, elbow: 12 }, R: { shoulder: 8, elbow: 12 } };

const MOVES = {
  // ---- side view ----
  walk: (t, o) => {
    const f = t * (o.speed || 1) * TAU * 0.95,
      b = (x) => ({ hip: 25 * Math.sin(x), knee: 4 + 42 * Math.max(0, Math.cos(x)) ** 1.5 }),
      k = (x) => ({ shoulder: 4 + 24 * Math.sin(x), elbow: 16 + 8 * Math.sin(x) });
    return { view: "side", dir: o.dir || 1, tilt: 2, legs: [b(f + Math.PI), b(f)], L: k(f), R: k(f + Math.PI), headTilt: 1.5 * Math.sin(2 * f) };
  },
  run: (t, o) => {
    const f = t * (o.speed || 1) * TAU * 1.6,
      b = (x) => ({ hip: 14 + 46 * Math.sin(x), knee: 22 + 78 * Math.max(0, Math.cos(x)) }),
      k = (x) => ({ shoulder: 4 + 52 * Math.sin(x), elbow: 92, hand: "fist" });
    return { view: "side", dir: o.dir || 1, tilt: 13, legs: [b(f + Math.PI), b(f)], L: k(f), R: k(f + Math.PI), jump: 0.13 * Math.abs(Math.sin(f)), headTilt: -4 };
  },
  sneak: (t, o) => {
    const f = t * (o.speed || 1) * TAU * 0.55,
      b = (x) => ({ hip: 22 + 34 * Math.sin(x), knee: 38 + 40 * Math.max(0, Math.cos(x)) });
    return {
      view: "side",
      dir: o.dir || 1,
      tilt: 16,
      legs: [b(f + Math.PI), b(f)],
      L: { shoulder: 58, elbow: 62, hand: "flat" },
      R: { shoulder: 46 + 8 * Math.sin(f), elbow: 78, hand: "flat" },
      headTilt: -8,
    };
  },
  sit: (t, o) => {
    const g = ease(t / 0.5);
    return o.fromFront
      ? {
          legs: [
            { hip: 10 * g, shorten: 0.82 * g, knee: 12 * g },
            { hip: 10 * g, shorten: 0.82 * g, knee: 12 * g },
          ],
          L: { shoulder: lerp(8, 24, g), elbow: lerp(12, -46, g), front: true, hand: "flat" },
          R: { shoulder: lerp(8, 24, g), elbow: lerp(12, -46, g), front: true, hand: "flat" },
        }
      : {
          view: "side",
          dir: o.dir || 1,
          tilt: 10 * Math.sin(Math.PI * g),
          legs: [
            { hip: 86 * g, knee: 84 * g },
            { hip: 90 * g, knee: 90 * g },
          ],
          L: { shoulder: 8 + 26 * g, elbow: 12 + 28 * g },
          R: { shoulder: 8 + 30 * g, elbow: 12 + 24 * g, hand: "flat" },
        };
  },
  fall: (t, o) => {
    const a = ease(t / 0.18),
      b = ease((t - 0.18) / 0.22),
      s = t > 0.4 ? Math.exp(-(t - 0.4) * 7) * Math.sin((t - 0.4) * 26) : 0;
    return {
      view: "side",
      dir: o.dir || 1,
      tilt: -14 * a - 14 * b + 5 * s,
      jump: 0.16 * a * (1 - b),
      legs: [
        { hip: 46 * a + 94 * b, knee: 18 * a + 82 * b },
        { hip: 64 * a + 68 * b + 5 * s, knee: 8 * a + 88 * b },
      ],
      L: { shoulder: 8 + 120 * a - 170 * b, elbow: 12 + 20 * a, hand: "open" },
      R: { shoulder: 8 + 140 * a - 186 * b, elbow: 12 + 16 * a, hand: "open" },
      headTilt: 10 * a - 14 * b,
    };
  },
  hug: (t, o) => {
    const g = overshoot(t / 0.45),
      n = Math.sin(t * 4);
    return {
      view: "side",
      dir: o.dir || 1,
      tilt: 7 * g,
      L: { shoulder: 8 + 78 * g, elbow: 12 + 16 * g, hand: "flat" },
      R: { shoulder: 8 + 64 * g, elbow: 12 + 34 * g, hand: "flat" },
      headTilt: 9 * g + n,
    };
  },
  push: (t, o) => {
    const f = t * TAU * 0.7,
      b = (x) => ({ hip: -22 + 24 * Math.sin(x), knee: 20 + 26 * Math.max(0, Math.cos(x)) });
    return { view: "side", dir: o.dir || 1, tilt: 22, legs: [b(f + Math.PI), b(f)], L: { shoulder: 70, elbow: 18, hand: "open" }, R: { shoulder: 64, elbow: 24, hand: "open" } };
  },
  // ---- front or three-quarter view ----
  point: (t, o) => {
    const a = ease(t / 0.12) * (1 - ease((t - 0.12) / 0.1)),
      g = overshoot((t - 0.12) / 0.25),
      y = o.side || 1,
      k = { shoulder: 8 - 14 * a + (o.angle ?? 84) * g, elbow: 12 + 60 * a - 8 * g, hand: g > 0.3 ? "point" : "fist" };
    return { [y > 0 ? "R" : "L"]: k, [y > 0 ? "L" : "R"]: { shoulder: 8, elbow: 12 }, tilt: 4 * y * g, look: 0.7 * y };
  },
  startle: (t) => {
    const a = ease(t / 0.1) * (1 - ease((t - 0.1) / 0.1)),
      g = overshoot((t - 0.1) / 0.28),
      h = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.1) / 0.32))));
    return {
      legs: [
        { hip: 12 * a + 5 * g, knee: 24 * a },
        { hip: 12 * a + 5 * g, knee: 24 * a },
      ],
      jump: 0.3 * h,
      L: { shoulder: 8 + 92 * g, elbow: 12 + 56 * g, hand: "open" },
      R: { shoulder: 8 + 92 * g, elbow: 12 + 56 * g, hand: "open" },
      expr: t > 0.1 ? "shock" : undefined,
      headTilt: -3 * g,
    };
  },
  shrug: (t) => {
    const g = overshoot(t / 0.22) * (1 - ease((t - 0.9) / 0.25));
    return {
      L: { shoulder: 8 + 26 * g, elbow: 12 + 84 * g, hand: g > 0.3 ? "open" : "fist" },
      R: { shoulder: 8 + 26 * g, elbow: 12 + 84 * g, hand: g > 0.3 ? "open" : "fist" },
      headTilt: 9 * g,
      bob: 0.035 * g,
    };
  },
  wave: (t, o) => {
    const g = overshoot(t / 0.25),
      s = Math.sin(t * 13);
    return {
      [o.side === -1 ? "L" : "R"]: { shoulder: 8 + 92 * g, elbow: 12 + (62 + 22 * s) * g, hand: "open" },
      [o.side === -1 ? "R" : "L"]: { shoulder: 8, elbow: 12 },
      headTilt: 4 * g,
    };
  },
  cheer: (t) => {
    const f = t * 2.4,
      h = Math.abs(Math.sin(f * Math.PI)),
      s = Math.sin(f * TAU);
    return {
      legs: [
        { hip: 8 + 16 * h, knee: 30 * h + 14 * (1 - h) },
        { hip: 8 + 16 * h, knee: 30 * h + 14 * (1 - h) },
      ],
      jump: 0.34 * h,
      L: { shoulder: 142 + 12 * s, elbow: 22, hand: "open" },
      R: { shoulder: 142 - 12 * s, elbow: 22, hand: "open" },
      tilt: 3 * s,
    };
  },
  clap: (t) => {
    const k = 0.5 + 0.5 * Math.sin(t * 22);
    return { L: { shoulder: 34, elbow: -lerp(150, 112, k), front: true, hand: "flat" }, R: { shoulder: 34, elbow: -lerp(150, 112, k), front: true, hand: "flat" }, bob: 0.012 * k };
  },
  laugh: (t) => {
    const s = Math.sin(t * 24);
    return {
      L: { shoulder: 30, elbow: -118, front: true, hand: "flat" },
      R: { shoulder: 30, elbow: -104, front: true, hand: "flat" },
      tilt: 3 * Math.sin(t * 5),
      bob: 0.022 * s,
      headTilt: -5 + 2 * s,
    };
  },
  cry: (t) => {
    const s = Math.sin(t * 15);
    return { L: "cheek", R: "cheek", hand: { L: "fist", R: "fist" }, bob: -0.03 + 0.014 * s, headTilt: 7, tilt: 1.5 * s };
  },
  think: (t, o) => {
    const g = ease(t / 0.35),
      s = Math.sin(t * 1.6);
    return {
      [o.side === -1 ? "R" : "L"]: { shoulder: 8 + 24 * g, elbow: 12 - 122 * g, front: true },
      [o.side === -1 ? "L" : "R"]: { shoulder: 8 + 22 * g, elbow: 12 + lerp(0, -192, g), front: true, hand: "point" },
      headTilt: 7 * g + 2 * s,
      look: 0.7 * s,
    };
  },
  angry: (t) => {
    const s = Math.sin(t * 40) * Math.exp(-(t % 1) * 3);
    return { L: { shoulder: 46, elbow: -82, hand: "fist" }, R: { shoulder: 46, elbow: -82, hand: "fist" }, tilt: 1.2 * s, headTilt: 5, bob: -0.015 };
  },
  talk: (t, o) => {
    const i = Math.floor(t / 0.9),
      g = ease((t % 0.9) / 0.25),
      P = [
        [30, 70, "open"],
        [18, 92, "flat"],
        [52, 48, "open"],
        [24, 100, "point"],
        [12, 20, "fist"],
      ],
      h = (n) => P[Math.floor(hash(n + (o.seed || 1) * 7, 3) * P.length)],
      a = h(i - 1),
      b = h(i),
      c = h(i + 40),
      d = h(i + 41),
      y = (p, q) => ({ shoulder: lerp(p[0], q[0], g), elbow: lerp(p[1], q[1], g), hand: (g > 0.5 ? q : p)[2] });
    return { R: y(a, b), L: i % 3 ? { shoulder: 10, elbow: 14 } : y(c, d), headTilt: 3 * Math.sin(t * 2.3 + (o.seed || 1)), bob: 0.008 * Math.sin(t * 7) };
  },
  dance: (t) => {
    const f = t * TAU * 1.1,
      s = Math.sin(f),
      c = Math.sin(f * 2);
    return {
      legs: [
        { hip: 10 + 12 * Math.max(0, s), knee: 8 + 48 * Math.max(0, s) },
        { hip: 10 + 12 * Math.max(0, -s), knee: 8 + 48 * Math.max(0, -s) },
      ],
      L: { shoulder: 92 + 34 * s, elbow: 52 - 18 * c, hand: "open" },
      R: { shoulder: 92 - 34 * s, elbow: 52 + 18 * c, hand: "open" },
      tilt: 6 * s,
      headTilt: -7 * s,
    };
  },
  carry: (t) => ({ L: { shoulder: 26, elbow: -112, front: true, hand: "hold" }, R: { shoulder: 26, elbow: -112, front: true, hand: "hold" }, tilt: 1.5 * Math.sin(t * 3) }),
};

export const MOVE_NAMES = Object.keys(MOVES);

export const move = (name, t, o = {}) => {
  if (!MOVES[name]) throw new Error("no move called " + name + "; there are: " + MOVE_NAMES.join(", "));
  const r = tidy(MOVES[name](t, o));
  for (const k in r) if (r[k] === undefined) delete r[k];
  return r;
};
