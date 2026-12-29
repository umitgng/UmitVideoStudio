// People from parameters: body, head, hair, face and clothes are settings, so every character has a silhouette of its own.
//   person(pen, who, options)     draws one; `who` is a name in CAST or a spec
//   defineCast({ name: spec })    adds characters
//   makePerson(seed, brief)       a new one from a number, brief: { sex, age, vibe, build, hair, ... }
//   makeCrowd(n, seed, brief)     n people whose silhouettes all differ
// options: expr (faceNames()), look -1..1, blink 0..1, tilt, headTilt, bob, view "side" | "back" | "threequarter" with dir 1 | -1,
//   L / R      an arm: a named pose ("hang", "hip", "wave", "point", "up", "chin", "cheek", "cross", "belly", "pocket" ...) or
//              { shoulder, elbow, hand, front } in degrees: shoulder 0 hangs, 90 straight out, 180 up; the elbow bends on the same
//              way, negative folds the arm across the body; front: in front of the body
//   hand       { L: "open", R: "point" } for any pose (HANDS)
//   legs       [{ hip, knee, shorten }, { ... }]; the lowest foot always stands on the ground
//   jump       height above the ground in head heights
//   mouthShape X M F A E I O U: the sound that is being said, in the mood of expr
import {
  FACE,
  INK,
  MOUTH,
  SH_CLOTH,
  SH_SKIN,
  TONGUE,
  WHITE,
  blobPts,
  curve,
  ellPts,
  eye,
  eyeKind,
  lidOf,
  mouth,
  mul,
  rad,
  rnd,
  rotAbout,
  rrect,
  taper,
  thickAngle,
} from "./pen.js";

const hsl = (h, s, l) => {
  h = ((h % 360) + 360) % 360;
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l),
    f = (n) => {
      const k = (n + h / 30) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    };
  const x = (v) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  return "#" + x(f(0)) + x(f(8)) + x(f(4));
};

export const SKIN_TONES = ["#ffe2c2", "#f8d2ac", "#f0bd92", "#e0a878", "#c99067", "#a8714c", "#80513a", "#5e3b2a"];

export const HAIR_NATURAL = ["#1e1714", "#2b211c", "#3b2a20", "#5a3b2a", "#7a4a2a", "#8a3b22", "#c4571f", "#d9a441", "#e9d28a", "#b8b6b2", "#f1eee8"];

export const HAIR_WILD = ["#3a6fd0", "#d04a9a", "#38a86a", "#7a4ad0", "#e2453c"];

export const PANTS_COLORS = ["#2d3350", "#4b3a30", "#3b3f52", "#5a5f6a", "#23283f", "#7a6a4a", "#1c1c24", "#4f5f7a", "#3f6fb0", "#6b4f3a"];

export const SHOE_COLORS = ["#f4efe4", "#2a2630", "#8a4b22", "#c8313a", "#3f7fd0", "#5a3b2a", "#e2a83a"];

/** h total height (design units, soles at 975), hf head height / total, lf leg share of the rest, tw torso half width in head heights,
 *  belly egg of the torso (+ wider at the bottom), nTop shoulder squareness, limb limb thickness factor */
export const BODIES = {
  normal: { h: 780, hf: 0.29, lf: 0.55, tw: 0.4, belly: 0.12, nTop: 2.2, limb: 1.0 },
  tall: { h: 890, hf: 0.235, lf: 0.58, tw: 0.34, belly: 0.06, nTop: 2.2, limb: 0.92 },
  short: { h: 640, hf: 0.34, lf: 0.46, tw: 0.44, belly: 0.14, nTop: 2.2, limb: 1.08 },
  round: { h: 720, hf: 0.31, lf: 0.48, tw: 0.62, belly: 0.3, nTop: 2.0, limb: 1.18 },
  skinny: { h: 850, hf: 0.255, lf: 0.59, tw: 0.27, belly: 0.0, nTop: 2.4, limb: 0.78 },
  kid: { h: 560, hf: 0.4, lf: 0.46, tw: 0.38, belly: 0.1, nTop: 2.0, limb: 0.95 },
  pear: { h: 760, hf: 0.285, lf: 0.54, tw: 0.42, belly: 0.34, nTop: 1.9, limb: 1.05 },
  bulky: { h: 840, hf: 0.265, lf: 0.54, tw: 0.58, belly: -0.04, nTop: 3.0, limb: 1.32 },
  elder: { h: 700, hf: 0.3, lf: 0.5, tw: 0.4, belly: 0.2, nTop: 2.0, limb: 0.95, lean: 4 },
};

/** r = head height / width, nTop/nBot superellipse exponents, egg + wider chin / - narrower chin */
export const HEAD_SHAPES = {
  bean: { r: 0.94, nTop: 1.75, nBot: 2.3, egg: -0.12 },
  round: { r: 1.0, nTop: 2.0, nBot: 2.0, egg: -0.02 },
  long: { r: 1.2, nTop: 1.9, nBot: 2.4, egg: -0.14 },
  square: { r: 0.9, nTop: 3.0, nBot: 3.2, egg: 0.0 },
  pear: { r: 1.0, nTop: 1.8, nBot: 2.1, egg: 0.18 },
  egg: { r: 1.1, nTop: 1.7, nBot: 2.0, egg: -0.22 },
  wide: { r: 0.8, nTop: 2.1, nBot: 2.4, egg: -0.05 },
};

export const HAIR_STYLES = [
  "bald",
  "buzz",
  "short",
  "side",
  "curly",
  "afro",
  "spiky",
  "tuft",
  "baldsides",
  "bun",
  "pony",
  "bob",
  "long",
  "scarf",
  "slick",
  "quiff",
  "receding",
  "middle",
  "curtains",
  "fringe",
  "wavy",
  "wild",
  "crown",
  "swept",
];

export const HAT_STYLES = ["none", "cap", "beanie", "flat", "tophat", "chef", "bowler"];

export const TOP_KINDS = ["tee", "shirt", "hoodie", "jacket", "vest", "sweater", "dress", "tunic", "suit"];

export const BOTTOM_KINDS = ["pants", "shorts", "skirt", "leggings", "none"];

export const SHOE_KINDS = ["sneaker", "boot", "sandal", "slipper", "heel", "bare", "loafer"];

export const NOSES = ["none", "dot", "round", "point", "big", "button", "straight", "hook", "wide", "bulb"];

export const GLASSES = ["none", "round", "square"];

export const MOUSTACHES = ["none", "classic", "walrus", "handlebar", "pencil", "brush"];

export const BEARDS = ["none", "full", "goatee", "chinstrap", "stubble", "boxed", "curtain", "shadow"];

export const CAST = {};

export const defineCast = (o) => Object.assign(CAST, o);

const merge = (a, b) => {
  const o = { ...a };
  for (const k of Object.keys(b || {})) o[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && typeof a?.[k] === "object" ? merge(a[k], b[k]) : b[k];
  return o;
};

const DEFAULTS = {
  seed: 3,
  skin: SKIN_TONES[0],
  body: "normal",
  head: "bean",
  face: {
    eyes: "bean",
    eyeSize: 1,
    eyeGap: 13,
    eyeY: 0,
    mouthY: 20,
    mouthSize: 1,
    nose: "none",
    noseSize: 1,
    ears: 0,
    brows: "thick",
    browColor: null,
    lashes: false,
    glasses: "none",
    glassesColor: "#2b2430",
    blush: false,
    freckles: false,
    wrinkles: false,
    cheeks: 0,
  },
  hair: { style: "short", color: "#3b2a20" },
  hat: { kind: "none", color: "#c8313a" },
  top: { kind: "tee", color: "#4f7fb8", color2: "#f4efe4", sleeves: "long", stripe: null, collar: true, belt: null },
  bottom: { kind: "pants", color: "#2d3350", belt: null },
  shoes: { kind: "sneaker", color: "#f4efe4" },
  moustache: "none",
  beard: "none",
  facial: "#3b2a20",
  extras: [],
  hands: "mitt",
};

const normalise = (spec) => {
  const s = merge(DEFAULTS, spec || {});
  if (typeof s.body === "string") s.bodyP = BODIES[s.body] || BODIES.normal;
  else s.bodyP = { ...BODIES.normal, ...s.body };
  if (typeof s.head === "string") s.headP = HEAD_SHAPES[s.head] || HEAD_SHAPES.bean;
  else s.headP = { ...HEAD_SHAPES.bean, ...s.head };
  return s;
};

/** head outline with optional width controls in spec.head: forehead, cheek, jaw, chin (1 = unchanged), chinDrop (longer chin, in head heights) */
const headPoints = (cx, hc, H, HP) => {
  const pts = blobPts(cx, hc, H),
    keys = [
      [-0.75, HP.forehead],
      [0.05, HP.cheek],
      [0.55, HP.jaw],
      [0.92, HP.chin],
    ];
  if (!keys.some(([, v]) => v !== undefined && v !== 1) && !HP.chinDrop) return pts;
  const w = (Y) => {
    if (Y <= keys[0][0]) return keys[0][1] ?? 1;
    for (let i = 1; i < 4; i++)
      if (Y <= keys[i][0]) {
        const t = (Y - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]),
          s = t * t * (3 - 2 * t);
        return (keys[i - 1][1] ?? 1) * (1 - s) + (keys[i][1] ?? 1) * s;
      }
    return keys[3][1] ?? 1;
  };
  return pts.map(([x, y]) => {
    const Y = (y - hc) / H.b;
    return [cx + (x - cx) * w(Y), y + (Y > 0.4 ? ((Y - 0.4) / 0.6) ** 2 * (HP.chinDrop || 0) * H.b * 2 : 0)];
  });
};

/** beard that follows the jaw. style boxed = joined to the moustache area, curtain = jaw and chin only */
const beardShadow = (p, hp, bd, cx, mx, my, chin, a, u, k, col, col2) =>
  p.clip(hp, () => {
    const hex = (v) =>
        Math.round(255 * v)
          .toString(16)
          .padStart(2, "0"),
      by = Math.min(...bd.map((q) => q[1])),
      soft = (t) => bd.map(([x, y]) => [x, y + t * u * (y < my + 4 * u ? 1 : 0)]);
    for (const t of [0, 4, 8]) p.poly(soft(t), col + hex(k / 3), 0);
    if (col2) for (const t of [1, 0.75, 0.5]) p.ell(mx, chin - 8 * u, 17 * u * t, 9 * u * t, col2 + "2c", 0);
    for (let i = 1; i < 150; i++) {
      const x = cx + (((i * 0.61803) % 1) - 0.5) * 1.8 * a,
        y = my - 16 * u + ((i * 0.75488) % 1) * (chin - my + 14 * u),
        d = Math.abs(x - mx);
      if (d < 17 * u && Math.abs(y - my) < 9 * u) continue;
      if (y < my - 2 * u && d > 14 * u && d < 0.62 * a) continue;
      if (y < by) continue;
      p.dot(x, y, 0.75 * u, (col2 && d < 18 * u && y > my && i % 2 ? col2 : col) + "99");
    }
  });

const jawBeard = (hp, cx, hc, a, b, u, my, style, len, kx = 1) => {
  const y0 = hc + 0.1 * b,
    low = hp.filter(([, y]) => y > y0).sort((p, q) => Math.atan2(p[1] - hc, p[0] - cx) - Math.atan2(q[1] - hc, q[0] - cx));
  const out = low.map(([x, y]) => [cx + (x - cx) * 1.035, y0 + (y - y0) * (1.05 + 0.55 * len)]);
  const inn =
    style === "boxed"
      ? [
          [-0.84, y0],
          [-0.66, my - 5 * u],
          [-0.4, my - 10 * u],
          [0, my - 11 * u],
          [0.4, my - 10 * u],
          [0.66, my - 5 * u],
          [0.84, y0],
        ]
      : [
          [-0.86, y0],
          [-0.72, my + 1 * u],
          [-0.42, my + 11 * u],
          [0, my + 13 * u],
          [0.42, my + 11 * u],
          [0.72, my + 1 * u],
          [0.86, y0],
        ];
  return [...out, ...inn.map(([x, y]) => [cx + x * a * kx, y])];
};

/** lips behind the mouth line, only for closed mouths */
const drawLips = (p, kind, x, y, u, F, skin, k = 1) => {
  if (!F.lips || !["dash", "smile", "smirk", "frown", "smileWide", "wave"].includes(kind)) return;
  const c = F.lipColor || mul(skin, [0.86, 0.6, 0.6]),
    w = (kind === "smileWide" ? 14 : 11) * u * F.mouthSize * k,
    h = 5 * u * F.lips,
    c2 = [x, y + (kind.startsWith("smi") ? 0.6 * u : 0)];
  p.poly(
    [
      [c2[0] - w, c2[1]],
      [c2[0] - 0.35 * w, c2[1] - h * 0.8],
      [c2[0], c2[1] - h * 0.5],
      [c2[0] + 0.35 * w, c2[1] - h * 0.8],
      [c2[0] + w, c2[1]],
      [c2[0] + 0.45 * w, c2[1] + h],
      [c2[0] - 0.45 * w, c2[1] + h],
    ],
    c,
    1.2 * u,
  );
};

/** points of the head outline above a cut line (hair cap), grown slightly so the hair sits outside the skin */
const hairCap = (hp, cx, hc, cutY, grow = 1.04) => {
  const keep = (y) => y < cutY,
    n = hp.length;
  let s = hp.findIndex(([, y], i) => keep(y) && !keep(hp[(i + n - 1) % n][1]));
  if (s < 0) s = 0;
  return [...hp.slice(s), ...hp.slice(0, s)].filter(([, y]) => keep(y)).map(([x, y]) => [cx + (x - cx) * grow, hc + (y - hc) * grow]);
};

const scallop = (arc, u, n = 6, depth = 4) => {
  if (arc.length < 2) return arc;
  const [x0, y0] = arc[arc.length - 1],
    [x1, y1] = arc[0],
    out = arc.slice();
  for (let i = 1; i < n; i++) out.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + (i % 2 ? depth * u : 0)]);
  return out;
};

/** several shapes drawn as ONE outlined silhouette: all outlines first, then all fills */
const union = (p, shapes, col, ow) => {
  for (const s of shapes) p.poly(s, INK, ow * 2);
  for (const s of shapes) p.poly(s, col, 0);
};

const drawShoe = (p, kind, fx, fy, side, u, col, skin) => {
  const x = fx + side * 8 * u,
    y = fy;
  switch (kind) {
    case "boot": {
      p.poly(rrect(fx - 7 * u, y - 24 * u, fx + 7 * u, y - 2 * u, 3 * u), col, 2 * u);
      p.ell(x, y, 14 * u, 7 * u, col, 2 * u);
      p.stroke(
        [
          [x - 13 * u, y + 5 * u],
          [x + 13 * u, y + 5 * u],
        ],
        3 * u,
        mul(col, [0.5, 0.5, 0.5]),
      );
      break;
    }
    case "sandal":
      p.stroke(
        [
          [fx - side * 3 * u, y + 2 * u],
          [fx + side * 14 * u, y + 2.5 * u],
        ],
        8 * u + 3,
        INK,
      );
      p.stroke(
        [
          [fx - side * 3 * u, y + 2 * u],
          [fx + side * 14 * u, y + 2.5 * u],
        ],
        8 * u,
        col,
      );
      break;
    case "slipper":
      p.ell(x, y + u, 13 * u, 6.5 * u, skin, 2 * u);
      p.ell(x + side * 3 * u, y - u, 10 * u, 5.5 * u, col, 2 * u, 180, 360);
      break;
    case "heel":
      p.ell(x - side * 1 * u, y, 11 * u, 5.5 * u, col, 2 * u);
      p.stroke(
        [
          [fx - side * 4 * u, y + 3 * u],
          [fx - side * 4 * u, y + 8 * u],
        ],
        3.6 * u,
        INK,
      );
      break;
    case "bare":
      p.ell(x, y + u, 12 * u, 6 * u, skin, 2 * u);
      break;
    case "loafer":
      p.ell(x, y, 13 * u, 6 * u, col, 2 * u);
      p.stroke(
        [
          [x - 5 * u, y - 1 * u],
          [x + 5 * u, y - 1 * u],
        ],
        2 * u,
        mul(col, [1.5, 1.5, 1.5]),
      );
      break;
    default: {
      // sneaker
      p.ell(x, y, 14 * u, 7 * u, col, 2.2 * u);
      p.arc(x, y + u, 13 * u, 6 * u, 15, 165, 3.4 * u, "#ffffff");
      p.stroke(
        [
          [x - 3 * u, y - 5 * u],
          [x + 4 * u, y - 2 * u],
        ],
        1.6 * u,
        mul(col, [0.45, 0.45, 0.5]),
      );
    }
  }
};

const drawEye = (p, kind, x, ey, u, side, look, skin, style, sizeK, F = {}) => {
  const U = u * sizeK;
  if (F.eyeBags) {
    p.arc(x, ey + 8 * U, 8 * U, 4.5 * U * F.eyeBags, 20, 160, 1.5 * u, mul(skin, [0.66, 0.52, 0.52]));
  }
  if (style === "almond" && ["dot", "small", "lid", "slit"].includes(kind)) {
    const open = { dot: 1, small: 0.95, lid: 0.72, slit: 0.28 }[kind] * (F.eyeOpen || 1),
      w = 10 * U,
      t = (F.eyeTilt || 0) * U,
      hu = 6.8 * U * open,
      hl = 3.6 * U * Math.sqrt(open);
    const up = curve([x - side * w, ey + t], [x, ey - 2 * hu], [x + side * w, ey - t], 12),
      lo = curve([x + side * w, ey - t], [x, ey + 2 * hl], [x - side * w, ey + t], 12);
    p.poly([...up, ...lo], WHITE, 1.4 * u);
    p.clip([...up, ...lo], () => {
      const ix = x + look * 4 * U,
        iy = ey - 1.2 * U,
        r = (kind === "small" ? 4 : 4.9) * U;
      p.dot(ix, iy, r, F.eyeColor || "#5a3b2a");
      p.dot(ix, iy, r * 0.55);
      p.dot(ix - 1.8 * U, iy - 1.8 * U, 1.3 * U, "#ffffff");
    });
    p.stroke(up, 3 * u);
    if (F.hooded)
      p.stroke(
        up.map(([X, Y]) => [X, Y - 3.6 * U]),
        1.5 * u,
        mul(skin, [0.6, 0.46, 0.44]),
      );
    return;
  }
  if (style === "big" && (kind === "dot" || kind === "small" || kind === "lid" || kind === "slit")) {
    p.ell(x, ey, 8.5 * U, 10.5 * U, WHITE, 2.2 * U);
    p.dot(x + look * 3 * U, ey + 1.2 * U, (kind === "small" ? 3.2 : 4.2) * U);
    p.dot(x + look * 3 * U - 1.4 * U, ey - 0.8 * U, 1.3 * U, "#ffffff");
    if (kind === "lid" || kind === "slit") {
      const c = kind === "slit" ? 0.2 : 0.55; // portion of the eye still open from below
      p.poly(
        [
          [x - 9 * U, ey - 11 * U],
          [x + 9 * U, ey - 11 * U],
          [x + 9 * U, ey + (c * 21 - 10.5) * U],
          [x - 9 * U, ey + (c * 21 - 10.5) * U],
        ],
        skin,
        0,
      );
      p.stroke(
        [
          [x - 9 * U, ey + (c * 21 - 10.5) * U],
          [x + 9 * U, ey + (c * 21 - 10.5) * U],
        ],
        3.4 * U,
      );
    }
    return;
  }
  if (style === "beady" && (kind === "dot" || kind === "small")) {
    p.ell(x + look * 2 * U, ey, 2.4 * U, 3.2 * U, INK, 0);
    return;
  }
  eye(p, kind, x, ey, U, side, look, skin);
};

/** returns {back: [pts...], front: [pts...], extra(p)} for a hair style */
const hairParts = (style, c) => {
  const { hp, cx, hc, a, b, HH, u, facing } = c,
    top = hc - b,
    side = Math.abs(facing) > 1 ? Math.sign(facing) : facing || 1;
  const vol = c.hair?.volume ?? 1,
    lineY = (y) => top + (c.hair?.line ?? y) * HH,
    lift = (pts, cutY) => pts.map(([x, y]) => [x, y < cutY ? cutY - (cutY - y) * vol : y]);
  const dark = mul(c.col, [0.62, 0.62, 0.68]);
  const outer = (cutY, grow) => lift(hairCap(hp, cx, hc, cutY, grow), cutY);
  const part = (s, endY, px = 0, w = 1) => [
    ...(() => {
      const h = outer(hc - (c.sideView && s > 0 ? 0.5 : 0.05) * b, 1.07).filter(([x]) => s * (x - cx - px) >= 0);
      return s > 0 ? h : h.reverse();
    })(),
    ...(c.sideView && s > 0
      ? []
      : [
          [cx + s * 1.08 * a * w, endY],
          [cx + s * 0.88 * a, endY - 0.04 * HH],
        ]),
    ...curve([cx + s * 0.84 * a, hc - (c.sideView && s > 0 ? 0.5 : 0.2) * b], [cx + s * 0.62 * a, hc - 0.62 * b], [cx + px, lineY(0.15)], 10),
  ];
  const cap = (cut, grow, scal) => {
    const arc = hairCap(hp, cx, hc, top + cut * HH, grow);
    return scal ? scallop(arc, u, 6, 4) : arc;
  };
  const o = { back: [], front: [], extra: null };
  switch (style) {
    case "bald":
      o.extra = (p) => p.stroke(ellPts(cx - 0.3 * a, hc - 0.66 * b, 0.25 * a, 0.14 * b, 190, 300, 0, 12), 4 * u, "#ffffff77");
      break;
    case "buzz":
      o.front = [cap(0.26, 1.015, false)];
      break;
    case "short":
      o.front = [cap(0.3, 1.045, true)];
      break;
    case "side": {
      o.front = [cap(0.33, 1.05, true), ellPts(cx - 0.18 * a * side, top + 0.22 * HH, 0.82 * a, 0.12 * HH, 0, 360, 9 * side, 24)];
      o.extra = (p) =>
        p.stroke(
          [
            [cx + 0.32 * a * side, top + 0.08 * HH],
            [cx + 0.1 * a * side, top + 0.3 * HH],
          ],
          1.6 * u,
          mul(c.col, [0.6, 0.6, 0.65]),
        );
      break;
    }
    case "curly": {
      const bumps = [];
      for (let i = 0; i < 11; i++) {
        const t = rad(188 + i * 16.4);
        bumps.push(ellPts(cx + Math.cos(t) * 1.02 * a, hc + Math.sin(t) * 1.0 * b, 0.23 * a, 0.2 * a, 0, 360, 0, 14));
      }
      o.front = [cap(0.27, 1.02, false), ...bumps];
      break;
    }
    case "afro":
      o.back = [ellPts(cx, hc - 0.2 * b, 1.38 * a, 1.3 * b, 0, 360, 0, 36)];
      o.front = [cap(0.3, 1.05, true)];
      break;
    case "spiky": {
      const arc = cap(0.29, 1.03, false),
        spikes = [];
      for (let i = 0; i < 6; i++) {
        const t = rad(205 + i * 26);
        spikes.push([
          [cx + Math.cos(t - 0.16) * 1.0 * a, hc + Math.sin(t - 0.16) * 1.0 * b],
          [cx + Math.cos(t) * 1.34 * a, hc + Math.sin(t) * 1.4 * b],
          [cx + Math.cos(t + 0.16) * 1.0 * a, hc + Math.sin(t + 0.16) * 1.0 * b],
        ]);
      }
      o.front = [arc, ...spikes];
      break;
    }
    case "tuft": {
      o.front = [cap(0.14, 1.03, false)];
      o.extra = (p) => {
        for (const k of [-1, 0, 1])
          p.stroke(curve([cx + k * 9 * u, top + 3 * u], [cx + k * 14 * u + 4 * u, top - 14 * u], [cx + k * 20 * u + 8 * u, top - 12 * u], 8), 2.8 * u, c.col);
      };
      break;
    }
    case "baldsides": {
      o.back = [-1, 1].flatMap((s) => [ellPts(cx + s * 0.98 * a, hc - 0.12 * b, 0.24 * a, 0.36 * b, 0, 360, 0, 16)]);
      o.extra = (p) => p.stroke(ellPts(cx - 0.3 * a, hc - 0.66 * b, 0.25 * a, 0.14 * b, 190, 300, 0, 12), 4 * u, "#ffffff77");
      break;
    }
    case "bun":
      o.back = [ellPts(cx, top - 0.14 * b, 0.34 * a, 0.3 * a, 0, 360, 0, 20)];
      o.front = [cap(0.31, 1.04, true)];
      break;
    case "pony": {
      o.back = [ellPts(cx - side * 1.22 * a, hc + 0.55 * b, 0.28 * a, 0.78 * b, 0, 360, side * 14, 22)];
      o.front = [cap(0.32, 1.05, true)];
      o.extra = (p) => p.dot(cx - side * 0.98 * a, hc - 0.1 * b, 4.2 * u, "#e2453c");
      break;
    }
    case "bob":
      o.back = [rrect(cx - 1.1 * a, hc - 0.9 * b, cx + 1.1 * a, hc + 0.95 * b, 0.5 * a)];
      o.front = [cap(0.34, 1.05, false)];
      break;
    case "long": {
      o.back = [rrect(cx - 1.12 * a, hc - 0.9 * b, cx + 1.12 * a, hc + 2.3 * b, 0.55 * a)];
      o.front = [cap(0.32, 1.05, false)];
      o.extra = (p) =>
        p.stroke(
          [
            [cx, top + 0.02 * HH],
            [cx - 3 * u * side, top + 0.18 * HH],
          ],
          1.5 * u,
          mul(c.col, [0.55, 0.55, 0.6]),
        );
      break;
    }
    case "scarf": {
      // headscarf ring open at the chin
      const out = ellPts(cx, hc, a * 1.1, b * 1.12, 130, 410, 0, 50),
        inn = ellPts(cx, hc + 0.1 * b, a * 0.84, b * 0.86, 50, -230, 0, 50);
      o.front = [[...out, ...inn]];
      o.noOutlineFix = true;
      break;
    }
    case "slick": {
      // combed straight back
      const y = lineY(0.22);
      o.front = [outer(y, 1.05)];
      o.extra = (p) => {
        for (const k of [-0.55, -0.2, 0.2, 0.55])
          p.stroke(curve([cx + k * 0.9 * a, y - 0.02 * HH], [cx + k * 1.05 * a, top + 0.06 * HH], [cx + k * 0.7 * a, top + 0.01 * HH - (vol - 1) * 0.15 * HH], 8), 1.5 * u, dark);
      };
      break;
    }
    case "quiff": {
      const y = lineY(0.24);
      o.front = [outer(y, 1.04), ellPts(cx + 0.14 * a * side, top + 0.03 * HH - (vol - 1) * 0.2 * HH, 0.78 * a, 0.17 * HH * vol, 0, 360, -9 * side, 28)];
      o.extra = (p) => {
        for (const k of [0, 1, 2])
          p.stroke(
            curve(
              [cx + (-0.4 + k * 0.28) * a * side, y - 0.04 * HH],
              [cx + (-0.3 + k * 0.3) * a * side, top - 0.05 * HH * vol],
              [cx + (0.1 + k * 0.28) * a * side, top - 0.07 * HH * vol],
              8,
            ),
            1.5 * u,
            dark,
          );
      };
      break;
    }
    case "receding": {
      // M-shaped hairline
      const y = lineY(0.2),
        arc = outer(top + 0.42 * HH, 1.045);
      o.front = [
        [
          ...arc,
          [cx + 0.86 * a, top + 0.36 * HH],
          [cx + 0.72 * a, y - 0.06 * HH],
          [cx + 0.46 * a, y - 0.1 * HH],
          [cx + 0.2 * a, y + 0.01 * HH],
          [cx, y + 0.03 * HH],
          [cx - 0.2 * a, y + 0.01 * HH],
          [cx - 0.46 * a, y - 0.1 * HH],
          [cx - 0.72 * a, y - 0.06 * HH],
          [cx - 0.86 * a, top + 0.36 * HH],
        ],
      ];
      break;
    }
    case "swept": {
      // receding temples, longer top brushed to one side
      const y = lineY(0.17),
        arc = outer(top + 0.4 * HH, 1.04),
        q = side;
      o.front = [
        [
          ...arc,
          [cx + 0.9 * a, top + 0.36 * HH],
          [cx + 0.76 * a, y + 0.02 * HH],
          [cx + 0.52 * a, y - 0.05 * HH],
          [cx + 0.1 * a, y],
          [cx - 0.3 * a, y + 0.01 * HH],
          [cx - 0.56 * a, y - 0.03 * HH],
          [cx - 0.78 * a, y + 0.04 * HH],
          [cx - 0.9 * a, top + 0.36 * HH],
        ],
        [
          ...curve([cx - q * 0.72 * a, y - 0.02 * HH], [cx - q * 0.5 * a, top - 0.1 * HH * vol], [cx + q * 0.15 * a, top - 0.09 * HH * vol], 10),
          ...curve([cx + q * 0.15 * a, top - 0.09 * HH * vol], [cx + q * 0.66 * a, top - 0.08 * HH * vol], [cx + q * 0.84 * a, top + 0.16 * HH], 8),
          [cx + q * 0.4 * a, y - 0.05 * HH],
        ],
      ];
      o.extra = (p) => {
        for (const k of [0, 1, 2, 3])
          p.stroke(
            curve(
              [cx + q * (-0.5 + k * 0.25) * a, y - 0.035 * HH],
              [cx + q * (-0.42 + k * 0.27) * a, top - 0.05 * HH * vol + k * 0.012 * HH],
              [cx + q * (0.0 + k * 0.2) * a, top - 0.03 * HH * vol + k * 0.03 * HH],
              8,
            ),
            1.8 * u,
            k % 2 ? dark : c.hair?.color2 || dark,
          );
      };
      break;
    }
    case "middle":
      o.front = [part(-1, hc + 0.1 * b), part(1, hc + 0.1 * b)];
      break;
    case "curtains":
      o.back = [rrect(cx - 1.1 * a, hc - 0.8 * b, cx + 1.1 * a, hc + (c.hair?.length ?? 1.1) * b, 0.4 * a)];
      o.front = [part(-1, hc + 0.75 * b), part(1, hc + 0.75 * b)];
      break;
    case "fringe": {
      const y = lineY(0.3),
        arc = outer(y, 1.06);
      o.back = [rrect(cx - 1.12 * a, hc - 0.9 * b, cx + 1.12 * a, hc + (c.hair?.length ?? 1.1) * b, 0.4 * a)];
      o.front = [scallop(arc, u, 8, 5)];
      o.extra = (p) => {
        for (const k of [-0.5, -0.17, 0.17, 0.5])
          p.stroke(
            [
              [cx + k * a, y - 0.01 * HH],
              [cx + k * 0.8 * a, y - 0.13 * HH],
            ],
            1.5 * u,
            dark,
          );
      };
      break;
    }
    case "wavy": {
      const L = c.hair?.length ?? 1.5,
        n = 5;
      o.back = [
        rrect(cx - a, hc - 0.8 * b, cx + a, hc + L * b, 0.4 * a),
        ...[-1, 1].flatMap((s) =>
          Array.from({ length: n }, (_, i) => ellPts(cx + s * (1.04 + 0.06 * (i % 2)) * a, hc - 0.5 * b + ((i * (L + 0.45)) / (n - 1)) * b, 0.32 * a, 0.3 * b, 0, 360, 0, 16)),
        ),
      ];
      o.front = [part(-1, hc + 0.2 * b, 0.25 * a * side), part(1, hc + 0.2 * b, 0.25 * a * side)];
      break;
    }
    case "wild": {
      // big uncombed hair standing off the sides
      o.back = [
        Array.from({ length: 27 }, (_, i) => {
          const t = rad(150 + i * (240 / 26)),
            z = i % 2 ? 1.24 : 1.52 + 0.14 * Math.sin(i * 2.3),
            r = 1 + (z - 1) * (0.55 + 0.45 * Math.abs(Math.cos(t))) * vol;
          return [cx + Math.cos(t) * r * a, hc - 0.1 * b + Math.sin(t) * r * b];
        }),
      ];
      const y = lineY(0.17),
        arc = outer(top + 0.34 * HH, 1.07);
      const inner = [
        ...curve([cx + 0.86 * a, top + 0.32 * HH], [cx + 0.7 * a, y - 0.02 * HH], [cx, y - 0.01 * HH], 8),
        ...curve([cx, y - 0.01 * HH], [cx - 0.7 * a, y - 0.02 * HH], [cx - 0.86 * a, top + 0.32 * HH], 8),
      ];
      o.extra = (p) => {
        p.poly([...arc, ...inner], c.col, 0);
        p.stroke(inner, 2 * u, dark);
        for (const k of [-0.5, 0, 0.5]) p.stroke(curve([cx + k * a, top + 0.06 * HH], [cx + k * 1.2 * a, top - 0.05 * HH], [cx + k * 1.5 * a, top - 0.12 * HH], 6), 1.6 * u, dark);
      };
      break;
    }
    case "crown": {
      // parted hair with a braid over the head
      o.front = [
        part(-1, hc - 0.05 * b),
        part(1, hc - 0.05 * b),
        ...Array.from({ length: 9 }, (_, i) => {
          const t = rad(204 + i * 16.5);
          return ellPts(cx + Math.cos(t) * 0.98 * a, hc + Math.sin(t) * 1.1 * b, 0.2 * a, 0.14 * a, 0, 360, 204 + i * 16.5 + 65, 14);
        }),
      ];
      o.extra = (p) => {
        for (let i = 0; i < 9; i++) {
          const t = rad(204 + i * 16.5);
          p.stroke(
            [
              [cx + Math.cos(t) * 0.9 * a, hc + Math.sin(t) * 1.02 * b],
              [cx + Math.cos(t + 0.14) * 1.08 * a, hc + Math.sin(t + 0.14) * 1.2 * b],
            ],
            1.8 * u,
            mul(c.col, [2.4, 2.1, 2.1]),
          );
        }
      };
      break;
    }
    default:
      break;
  }
  if (c.hair?.sideburns)
    for (const s of [-1, 1])
      o.front.push([
        [cx + s * 1.03 * a, hc - 0.5 * b],
        [cx + s * 1.02 * a, hc + (c.hair.sideburns - 0.1) * b],
        [cx + s * 0.84 * a, hc + (c.hair.sideburns - 0.18) * b],
        [cx + s * 0.86 * a, hc - 0.5 * b],
      ]);
  return o;
};

/** @param who spec object or CAST key. opts: expr, blink, look, facing, L, R, tilt, headTilt, bob, step/stepSide/stepUp/stepX/feet, light,
 *  wv (wave phase), lift, swirl, after(p, ctx) hook for story-specific props, spec (per-call overrides), noHat */
export const person = (p, who, opts = {}) => {
  if (opts.view === "side") return drawSide(p, who, opts);
  if (opts.view === "back") return drawBack(p, who, opts);
  let base = typeof who === "string" ? CAST[who] : who;
  if (!base) base = {};
  const S = normalise(opts.spec ? merge(base, opts.spec) : base);
  const { expr = "neutral", blink = 0, look = 0, L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0, step = 0, light = rad(-120) } = opts,
    tq = opts.view === "threequarter" ? (opts.dir === -1 ? -1 : 1) : 0,
    facing = tq ? tq * 1.9 : opts.facing || 0;
  const BP = S.bodyP,
    HP = S.headP,
    F = S.face,
    seed = S.seed,
    skin = S.skin;
  const lid = lidOf(blink),
    cx = 300,
    sole = 975;
  // ----- proportions -----
  const HHd = BP.h * BP.hf,
    b = HHd / 2,
    a = b / HP.r,
    HH = HHd,
    u = HH / 94,
    W = 2 * a;
  const rest = BP.h - HHd,
    legsL = rest * BP.lf,
    torsoL = rest - legsL;
  const torsoBot = sole - (opts.legs || opts.jump ? legLength(opts, legsL, HH, u) : legsL) - bob * HH,
    chin = torsoBot - torsoL,
    hc = chin - b,
    hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light),
    ow = 5 * u,
    limb = BP.limb,
    wk = Math.max(1, BP.tw / 0.4) ** 0.8;
  const H = {
    a,
    b,
    nTop: HP.nTop,
    nBot: HP.nBot,
    egg: HP.egg,
    asym: (0.05 + 0.03 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
    rot: rad(5 * (rnd(seed, 7) - 0.5)),
    noise: 0.008,
    seed,
  };
  const top = S.top,
    bot = S.bottom,
    dress = top.kind === "dress",
    skirt = bot.kind === "skirt";
  const topCol = top.color,
    sleeveCol = top.kind === "vest" || top.kind === "suit" ? top.color2 : topCol;
  const legBare = dress || skirt || bot.kind === "shorts" || bot.kind === "none";
  const legCol = legBare ? skin : bot.color;
  const ctx = { p, S, cx, hc, chin, torsoBot, hipY, HH, u, a, b, H, W, ow, thick, light, skin, facing, opts };
  p.rot = null;
  // ----- back layer: hood, back hair, tail -----
  const hairC = { hp: null, cx, hc, a, b, HH, u, facing, col: S.hair.color };
  const hp = headPoints(cx, hc, H, HP);
  hairC.hp = hp;
  hairC.hair = S.hair;
  const hairO = hairParts(S.hair.style, hairC);
  if (top.kind === "hoodie") p.poly(ellPts(cx, hc + 0.55 * b, 1.18 * a, 1.05 * b, 0, 360, 0, 36), top.color, ow * 0.9);
  // ----- legs + shoes -----
  for (const side of [-1, 1]) {
    if (opts.legs) {
      drawLeg(p, opts.legs[side < 0 ? 0 : 1], side, false, { u, limb, S, legsL, HH, hipY, legCol, skin, hx: cx + side * 16 * u * wk, side: tq });
      continue;
    }
    const upL = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 30 * (step ? 1 : 0),
      so = opts.stepSide === side;
    const hx = cx + side * 16 * u * wk,
      fx = opts.feet ? opts.feet[side < 0 ? 0 : 1][0] : cx + side * 22 * u * wk + (so ? opts.stepX || 0 : 0);
    const fy = opts.feet ? opts.feet[side < 0 ? 0 : 1][1] : sole - 6.5 * u - upL - (so ? opts.stepUp || 0 : 0);
    p.band(
      [
        [hx, hipY],
        [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2],
        [fx, fy - 4 * u],
      ],
      legCol,
      6.4 * u * limb,
      1.5 * u,
      "round",
    );
    if (bot.kind === "shorts")
      p.band(
        [
          [hx, hipY],
          [(hx + fx) / 2 + side * 2 * u, (hipY + fy) / 2 - 0.18 * (fy - hipY)],
        ],
        bot.color,
        8.6 * u * limb,
        1.5 * u,
        "round",
      );
    if (bot.kind === "pants" || bot.kind === "leggings")
      p.stroke(
        [
          [fx - 4 * u, fy - 7 * u],
          [fx + 4 * u, fy - 7 * u],
        ],
        1.4 * u,
        mul(legCol, [0.6, 0.6, 0.66]),
      ); // cuff line
    drawShoe(p, S.shoes.kind, fx, fy, tq || side, u, S.shoes.color, skin);
  }
  // ----- upper body -----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  for (const s of hairO.back) {
    /* drawn later with the front, but behind the torso: draw now */
  }
  if (hairO.back.length) union(p, hairO.back, S.hair.color, ow * 0.85);
  const T = {
    a: BP.tw * HH * (tq ? 0.88 : 1),
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: BP.nTop,
    nBot: 2.6,
    egg: BP.belly,
    asym: 0.04 * facing,
    rot: 0,
    noise: 0.006,
    seed: seed + 7,
  };
  const tcx = cx + 3 * u * facing,
    tcy = torsoBot - T.b,
    tp = blobPts(tcx, tcy, T);
  const SH = (side) => [tcx + side * (tq ? (side === tq ? 0.78 : 0.5) : 0.85) * T.a, chin + 0.12 * HH];
  const reachK = BP.h / 780; // arm reach follows body size
  const arm = (side, pose) => {
    const s = SH(side),
      X = (k) => tcx + side * (T.a * 1.1 + k * u * reachK),
      Y = (k) => s[1] + k * HH * reachK;
    if (pose && pose.shoulder !== undefined) return jointedArm(pose, side, s, HH, reachK);
    if (pose && pose.to)
      return { pts: [s, pose.k || [(s[0] + pose.to[0]) / 2 + side * 14 * u, (s[1] + pose.to[1]) / 2 + 0.12 * HH], pose.to], front: !!pose.front, finger: !!pose.finger };
    switch (pose) {
      case "point":
        return { pts: [s, [X(28), Y(-0.02)], [X(62), Y(-0.1)]], front: false, finger: true };
      case "up":
        return { pts: [s, [X(14), Y(-0.3)], [X(22), Y(-0.75)]], front: false };
      case "wave":
        return { pts: [s, [X(16), Y(-0.2)], [X(30 + 10 * Math.sin(opts.wv || 0)), Y(-0.62)]], front: false };
      case "hip":
        return { pts: [s, [X(22), Y(0.3)], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]], front: false };
      case "belly":
        return { pts: [s, [X(8), Y(0.45)], [tcx + side * 0.25 * T.a, torsoBot - 0.35 * HH]], front: true };
      case "temple":
        return { pts: [s, [X(26), Y(0.05)], [cx + side * (a + 16 * u), hc - 0.1 * HH]], front: false, swirl: true };
      case "lift":
        return { pts: [s, [X(20), Y(-0.25)], [X(4), Y(-0.82)]], front: false };
      case "cross":
        return { pts: [s, [X(2), Y(0.38)], [tcx - side * 0.45 * T.a, Y(0.32)]], front: true };
      case "reach": {
        const lf = (opts.lift || 0) * 0.62 * HH;
        return { pts: [s, [X(42), Y(-0.12) - lf * 0.6], [X(82), Y(-0.5) - lf]], front: false };
      }
      case "cheek":
        return { pts: [s, [X(16), Y(0.05)], [cx + side * (a + 2 * u), hc + 0.25 * b]], front: false };
      case "thumb":
        return { pts: [s, [X(20), Y(0.12)], [X(44), Y(-0.12)]], front: false, thumb: true };
      case "chin":
        return { pts: [s, [X(10), Y(0.2)], [cx + side * 0.25 * a, chin - 0.05 * HH]], front: true };
      case "pocket":
        return { pts: [s, [X(17), Y(0.42)], [tcx + side * T.a * 0.66, torsoBot - 0.03 * HH]], front: true, pocket: true };
      default:
        return { pts: [s, [X(4), Y(0.48)], [X(3), chin + 1.04 * HH * reachK]], front: false };
    }
  };
  const arms = [arm(-1, L), arm(1, R)];
  const armW = 5.4 * u * limb,
    bareArm = top.sleeves !== "long";
  const drawArm = (A, side) => {
    if (A.jointed || (opts.hand && opts.hand[side < 0 ? "L" : "R"]))
      return drawJointedArm(p, A, side, { u, limb, sleeve: sleeveCol, skin, sleeves: top.sleeves }, opts.hand?.[side < 0 ? "L" : "R"]);
    const cv = curve(A.pts[0], A.pts[1], A.pts[2]);
    p.band(cv, bareArm ? skin : sleeveCol, armW, 1.4 * u, "round");
    if (bareArm && top.sleeves === "short") p.band(cv.slice(0, 5), sleeveCol, armW * 1.12, 1.4 * u, "round");
    const [hx, hy] = A.pts[2];
    if (A.pocket) {
      p.ell(hx - side * 1 * u, hy + 1 * u, 5.4 * u, 4 * u, skin, 1.6 * u);
      p.stroke(
        [
          [hx - side * 5 * u, hy + 4.5 * u],
          [hx + side * 4 * u, hy + 3.5 * u],
        ],
        4 * u,
        S.bottom.color,
      );
      p.stroke(
        [
          [hx - side * 6 * u, hy + 3 * u],
          [hx + side * 5 * u, hy + 1.6 * u],
        ],
        1.6 * u,
      );
    } else if (S.hands === "dot") p.dot(hx, hy, 5.5 * u);
    else {
      p.ell(hx, hy, 5.8 * u * limb ** 0.5, 5.4 * u * limb ** 0.5, skin, 1.8 * u);
      const dx = hx - A.pts[1][0],
        dy = hy - A.pts[1][1],
        l = Math.hypot(dx, dy) || 1;
      if (!A.finger && !A.thumb) p.ell(hx + (dy / l) * side * 4.4 * u, hy - (dx / l) * side * 4.4 * u, 2.4 * u, 3.4 * u, skin, 1.4 * u, 0, 360, side * 30);
    }
    if (A.finger) {
      const dx = A.pts[2][0] - A.pts[1][0],
        dy = A.pts[2][1] - A.pts[1][1],
        l = Math.hypot(dx, dy);
      p.band(
        [
          [hx, hy],
          [hx + (dx / l) * 15 * u, hy + (dy / l) * 15 * u],
        ],
        skin,
        3.2 * u,
        1.2 * u,
        "round",
      );
    }
    if (A.thumb)
      p.band(
        [
          [hx, hy],
          [hx + Math.sign(hx - cx) * 5 * u, hy - 12 * u],
        ],
        skin,
        3.4 * u,
        1.2 * u,
        "round",
      );
  };
  if (tq) arms[tq > 0 ? 0 : 1].front = true; // the near arm hangs in front of the body
  arms.forEach((A, i) => {
    if (!A.front) drawArm(A, i ? 1 : -1);
  });
  // hips / skirt / dress
  const pc = bot.color;
  if (dress) {
    const hem = top.hem ?? 0.55,
      D = { a: T.a * (top.flare ?? 1.3), b: 0.5 * (sole - hem * HH - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - hem * HH - D.b, D);
    p.gradFill(dp, topCol, mul(topCol, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    if (top.stripe)
      p.clip(dp, () => {
        for (let i = 0; i < 9; i++)
          p.band(
            [
              [cx - 1.5 * D.a, chin + i * 0.2 * HH],
              [cx + 1.5 * D.a, chin + i * 0.2 * HH],
            ],
            top.stripe,
            0.07 * HH,
            0,
          );
      });
  } else if (skirt) {
    const y0 = torsoBot - 0.22 * HH,
      y1 = torsoBot + (bot.len ?? 0.55) * HH,
      w0 = T.a * 0.95,
      w1 = T.a * (bot.flare ?? 1.35);
    const sk = [
      [tcx - w0, y0],
      [tcx + w0, y0],
      [tcx + w1, y1],
      [tcx + w1 * 0.5, y1 + 0.03 * HH],
      [tcx, y1],
      [tcx - w1 * 0.5, y1 + 0.03 * HH],
      [tcx - w1, y1],
    ];
    p.gradFill(sk, pc, mul(pc, SH_CLOTH), light);
    p.poly(sk, null, ow * 0.8);
  } else {
    p.ell(tcx, torsoBot - 0.1 * HH, 0.8 * T.a, 0.24 * HH, bot.kind === "none" ? skin : pc, ow * 0.8); // hips so pants meet the torso
  }
  // torso
  p.gradFill(tp, topCol, mul(topCol, SH_CLOTH), light);
  p.clip(tp, () => {
    if (top.stripe && !dress)
      for (let i = 0; i < 8; i++)
        p.band(
          [
            [tcx - 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
            [tcx + 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
          ],
          top.stripe,
          0.075 * HH,
          0,
        );
    if (top.kind === "jacket" || top.kind === "suit") {
      p.poly(
        [
          [tcx - 0.3 * T.a, chin - 0.1 * HH],
          [tcx + 0.3 * T.a, chin - 0.1 * HH],
          [tcx + 0.2 * T.a, torsoBot],
          [tcx - 0.2 * T.a, torsoBot],
        ],
        top.color2,
        1.8 * u,
      );
      if (top.inner !== "tee")
        p.stroke(
          [
            [tcx, chin],
            [tcx, torsoBot],
          ],
          1.6 * u,
        );
      else
        p.poly(
          [
            [tcx - 0.36 * T.a, chin - 0.1 * HH],
            [tcx + 0.36 * T.a, chin - 0.1 * HH],
            [tcx + 0.46 * T.a, torsoBot],
            [tcx - 0.46 * T.a, torsoBot],
          ],
          top.color2,
          1.8 * u,
        );
    }
    if (top.kind === "vest")
      p.poly(
        [
          [tcx - 0.34 * T.a, chin - 0.1 * HH],
          [tcx + 0.34 * T.a, chin - 0.1 * HH],
          [tcx + 0.28 * T.a, torsoBot],
          [tcx - 0.28 * T.a, torsoBot],
        ],
        top.color2,
        1.8 * u,
      );
    if (top.kind === "sweater")
      p.band(
        [
          [tcx - 1.5 * T.a, torsoBot - 0.1 * HH],
          [tcx + 1.5 * T.a, torsoBot - 0.1 * HH],
        ],
        mul(topCol, [0.82, 0.82, 0.86]),
        0.14 * HH,
        1.4 * u,
      );
    if (top.kind === "hoodie") {
      p.poly(rrect(tcx - 0.55 * T.a, torsoBot - 0.5 * HH, tcx + 0.55 * T.a, torsoBot - 0.14 * HH, 7 * u), mul(topCol, [0.9, 0.9, 0.94]), 1.8 * u);
      for (const s of [-1, 1])
        p.stroke(
          [
            [tcx + s * 7 * u, chin + 0.02 * HH],
            [tcx + s * 8 * u, chin + 0.3 * HH],
          ],
          1.8 * u,
          "#f4efe4",
        );
    }
    if (top.kind === "tunic")
      p.band(
        [
          [tcx - 1.4 * T.a, torsoBot - 0.24 * HH],
          [tcx + 1.4 * T.a, torsoBot - 0.24 * HH],
        ],
        top.belt || "#e2c27a",
        0.05 * HH,
        1.2 * u,
      );
    if (top.kind === "shirt" || top.kind === "suit" || top.kind === "vest") {
      p.stroke(
        [
          [tcx, chin + 0.1 * HH],
          [tcx, torsoBot - 0.2 * HH],
        ],
        1.4 * u,
        mul(top.kind === "shirt" ? topCol : top.color2, [0.6, 0.6, 0.66]),
      );
      if (top.kind === "shirt") for (let i = 0; i < 3; i++) p.dot(tcx + 4 * u, chin + (0.28 + i * 0.22) * HH, 2.2 * u, "#f4efe4");
    }
    if (bot.belt && !dress && !skirt)
      p.band(
        [
          [tcx - 1.4 * T.a, torsoBot - 0.2 * HH],
          [tcx + 1.4 * T.a, torsoBot - 0.2 * HH],
        ],
        bot.belt,
        0.05 * HH,
        1.2 * u,
      );
  });
  p.inkRing(tp, ow, thick);
  // neckline / collar (over the torso edge)
  const nk = chin + 0.02 * HH;
  if (top.inner === "tee") {
    const ed = mul(topCol, [1.3, 1.3, 1.3]);
    for (const s of [-1, 1])
      p.poly(
        [
          [tcx + s * 0.3 * T.a, nk - 0.06 * HH],
          [tcx + s * 0.6 * T.a, nk + 0.02 * HH],
          [tcx + s * 0.74 * T.a, nk + 0.22 * HH],
          [tcx + s * 0.6 * T.a, nk + 0.25 * HH],
          [tcx + s * 0.64 * T.a, nk + 0.32 * HH],
          [tcx + s * 0.42 * T.a, nk + 0.72 * HH],
        ],
        ed,
        1.8 * u,
      );
    p.ell(tcx, nk - 0.02 * HH, 0.3 * T.a, 0.09 * HH, skin, 1.8 * u, 0, 180);
  } else if (top.kind === "shirt" || top.kind === "jacket" || top.kind === "suit")
    for (const s of [-1, 1])
      p.poly(
        [
          [tcx, nk + 0.05 * HH],
          [tcx + s * 0.34 * T.a, nk - 0.02 * HH],
          [tcx + s * 0.22 * T.a, nk + 0.22 * HH],
        ],
        top.kind === "shirt" ? mul(topCol, [1.12, 1.12, 1.12]) : top.color2,
        1.8 * u,
      );
  else if (top.kind === "sweater") p.ell(tcx, nk + 0.02 * HH, 0.34 * T.a, 0.07 * HH, mul(topCol, [0.88, 0.88, 0.9]), 2 * u);
  else if (top.collar) p.stroke(curve([tcx - 0.2 * T.a, nk], [tcx, nk + 0.15 * HH], [tcx + 0.2 * T.a, nk]), 2 * u);
  arms.forEach((A, i) => {
    if (A.front) drawArm(A, i ? 1 : -1);
  });
  // body accessories
  for (const e of S.extras) {
    const name = typeof e === "string" ? e : e.kind,
      col = (typeof e === "object" && e.color) || "#c8313a";
    if (name === "tie") {
      p.poly(
        [
          [tcx - 4 * u, nk + 0.1 * HH],
          [tcx + 4 * u, nk + 0.1 * HH],
          [tcx + 6 * u, nk + 0.62 * HH],
          [tcx, nk + 0.7 * HH],
          [tcx - 6 * u, nk + 0.62 * HH],
        ],
        col,
        1.8 * u,
      );
    }
    if (name === "bowtie") {
      for (const s of [-1, 1])
        p.poly(
          [
            [tcx, nk + 0.1 * HH],
            [tcx + s * 15 * u, nk + 0.02 * HH],
            [tcx + s * 15 * u, nk + 0.18 * HH],
          ],
          col,
          1.8 * u,
        );
      p.dot(tcx, nk + 0.1 * HH, 3 * u, mul(col, [0.7, 0.7, 0.7]));
    }
    if (name === "scarf") {
      p.stroke(curve([tcx - 0.8 * T.a, nk - 0.02 * HH], [tcx, nk + 0.2 * HH], [tcx + 0.8 * T.a, nk - 0.02 * HH], 16), 13 * u + 4, INK);
      p.stroke(curve([tcx - 0.8 * T.a, nk - 0.02 * HH], [tcx, nk + 0.2 * HH], [tcx + 0.8 * T.a, nk - 0.02 * HH], 16), 13 * u, col);
      p.band(
        [
          [tcx + 0.4 * T.a, nk + 0.1 * HH],
          [tcx + 0.46 * T.a, nk + 0.75 * HH],
        ],
        col,
        12 * u,
        1.6 * u,
        "butt",
      );
    }
    if (name === "apron") {
      p.poly(
        [
          [tcx - 0.6 * T.a, chin + 0.3 * HH],
          [tcx + 0.6 * T.a, chin + 0.3 * HH],
          [tcx + 0.7 * T.a, torsoBot + 0.5 * HH],
          [tcx - 0.7 * T.a, torsoBot + 0.5 * HH],
        ],
        col,
        2 * u,
      );
      p.stroke(
        [
          [tcx - 0.55 * T.a, chin + 0.3 * HH],
          [tcx - 0.2 * T.a, nk],
        ],
        2 * u,
      );
      p.stroke(
        [
          [tcx + 0.55 * T.a, chin + 0.3 * HH],
          [tcx + 0.2 * T.a, nk],
        ],
        2 * u,
      );
    }
    if (name === "necklace") {
      p.stroke(curve([tcx - 0.28 * T.a, nk], [tcx, nk + 0.2 * HH], [tcx + 0.28 * T.a, nk], 14), 1.8 * u, "#d9a845");
      p.dot(tcx, nk + 0.19 * HH, 3.4 * u, col);
    }
    if (name === "badge") p.ell(tcx + 0.4 * T.a, chin + 0.38 * HH, 6 * u, 6 * u, col, 1.6 * u);
  }
  // ----- head -----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]),
    Ah = tilt + headTilt + (BP.lean || 0) * 0;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  if (F.ears > 0 && !tq)
    for (const s of [-1, 1]) {
      const ex = cx + s * a * 0.97,
        ey = hc + 0.06 * b;
      p.ell(ex, ey, 7 * u * F.ears, 11 * u * F.ears, skin, 2 * u);
      p.arc(ex + s * u, ey, 3 * u * F.ears, 6 * u * F.ears, s < 0 ? 100 : -80, s < 0 ? 260 : 80, 1.4 * u, mul(skin, [0.8, 0.62, 0.58]));
    }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, a);
  p.inkRing(hp, ow, thick);
  // hair (front shapes) -- face is drawn on top
  const hairCol = S.hair.color;
  if (hairO.front.length) {
    if (hairO.noOutlineFix) {
      p.poly(hairO.front[0], hairCol, 0);
      const out = hairO.front[0];
      p.stroke(out.slice(0, 51), 4 * u);
      p.stroke(out.slice(51), 3 * u);
      for (let i = 0; i < 13; i++) {
        const t = rad(140 + i * 21.6);
        p.dot(cx + Math.cos(t) * a * 0.97, hc + 0.05 * b + Math.sin(t) * b * 0.99, 3 * u, ["#e2543c", "#3f8fc4", "#e3a03a"][i % 3]);
      }
    } else union(p, hairO.front, hairCol, ow * 0.85);
    if (!hairO.noOutlineFix && S.hair.style !== "buzz") p.stroke(ellPts(cx - 0.35 * a, hc - 0.76 * b, 0.28 * a, 0.1 * b, 200, 300, 0, 14), 3 * u, "#ffffff55");
  }
  if (hairO.extra) hairO.extra(p);
  if (tq && F.ears > 0) {
    const k = F.ears,
      ex = cx - tq * 0.74 * a,
      ey = hc + 0.12 * b;
    p.ell(ex, ey, 6 * u * k, 10.5 * u * k, mul(skin, [0.95, 0.88, 0.86]), 2 * u);
    p.arc(ex - tq * u, ey, 2.6 * u * k, 5.5 * u * k, tq > 0 ? 100 : -80, tq > 0 ? 260 : 80, 1.4 * u, mul(skin, [0.8, 0.62, 0.58]));
  }
  // facial hair
  const fcol = S.facial || hairCol,
    fxx = cx + 7 * u * facing,
    es = F.eyeSize,
    ey = hc + F.eyeY * u,
    my = ey + F.mouthY * u,
    mx = cx + 8 * u * facing;
  if (S.beard !== "none") {
    if (S.beard === "boxed" || S.beard === "curtain") {
      const bd = jawBeard(hp, cx, hc, a, b, u, my, S.beard, S.beardLen || 0);
      p.shadedFill(bd, fcol, mul(fcol, [0.8, 0.8, 0.88]), light, a, 0.3);
      p.poly(bd, null, ow * 0.6);
      if (S.beard === "boxed" && !F.lips) p.ell(mx, my + u, 11 * u * F.mouthSize, 4.5 * u, mul(skin, [0.88, 0.64, 0.62]), 0);
    } else if (S.beard === "shadow") {
      const bd = jawBeard(hp, cx, hc, a, b, u, my, "boxed", 0),
        k = S.beardLen || 0.4;
      beardShadow(p, hp, bd, cx, mx, my, chin, a, u, k, fcol, S.facial2);
    } else if (S.beard === "stubble") {
      for (let i = 0; i < 26; i++) p.dot(mx + (rnd(seed, 40 + i) - 0.5) * 70 * u, my + (rnd(seed, 80 + i) - 0.2) * 24 * u, 1 * u, mul(fcol, [1, 1, 1]) + "99");
    } else {
      const k = S.beard === "full" ? 1 : S.beard === "goatee" ? 0.55 : 0.45,
        bb = (0.3 + 0.9 * k) * b;
      const wW = S.beard === "full" ? 0.62 : S.beard === "goatee" ? 0.22 : 0.5;
      const bd = blobPts(mx, hc + 0.3 * b + bb, { a: wW * a * 1.3, b: bb, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0, rot: 0, noise: 0.02, seed: seed + 4 });
      if (S.beard === "chinstrap") {
        p.stroke(ellPts(cx, hc + 0.05 * b, a * 0.98, b * 0.98, 20, 160, 0, 20), 6 * u, fcol);
      } else {
        p.shadedFill(bd, fcol, mul(fcol, [0.8, 0.8, 0.88]), light, 0.6 * a, 0.3);
        p.inkRing(bd, ow * 0.8, thick);
      }
    }
  }
  // face
  const FX = faceFor(expr, opts),
    gap = F.eyeGap * u;
  for (const side of [-1, 1]) {
    const x = fxx + side * gap * (side === tq ? 0.8 : 1),
      kind = eyeKind(FX.eye[(facing ? side === (tq || facing) : side > 0) ? 1 : 0], lid);
    drawEye(p, kind, x, ey, u, side, look, skin, F.eyes, side === tq ? es * 0.86 : es, F);
    const [dI, dO] = [FX.brow[0] + (F.browTilt || 0), FX.brow[1] - (F.browTilt || 0)],
      by = ey - (15 + 5 * es + (F.browY || 0)) * u,
      bc = F.browColor || (S.hair.style === "bald" ? mul(skin, [0.5, 0.4, 0.4]) : mul(hairCol, [0.8, 0.8, 0.8]));
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else if (F.brows === "thin") taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 2.8 * u, 1.6 * u, bc === hairCol ? INK : bc);
    else if (F.brows === "bushy") taper(p, [x - side * 10 * u, by + dI * u], [x + side * 10 * u, by + dO * u], 8.5 * u, 4 * u, bc);
    else if (F.brows === "arched")
      p.stroke(curve([x - side * 8.5 * u, by + dI * u + 2 * u], [x, by - 3.5 * u + (dI + dO) * 0.5 * u], [x + side * 8.5 * u, by + dO * u + 2 * u], 8), 3.4 * u, bc);
    else if (F.brows !== "none") taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u, bc);
    if (F.lashes && kind !== "shock")
      for (let k = 0; k < 3; k++)
        p.stroke(
          [
            [x + side * 7.5 * u * es, ey - 3 * u * es],
            [x + side * (12 + k) * u * es, ey - (6 + k * 3.4) * u * es],
          ],
          1.9 * u,
          INK,
        );
    if (F.blush) p.ell(x + side * 3 * u, ey + 9 * u, 7 * u, 4 * u, "#ff7a7a66", 0);
  }
  if (F.unibrow)
    p.stroke(
      [
        [fxx - 6 * u, ey - (14 + 5 * es + (F.browY || 0)) * u],
        [fxx + 6 * u, ey - (14 + 5 * es + (F.browY || 0)) * u],
      ],
      2.6 * u,
      F.browColor || mul(hairCol, [0.8, 0.8, 0.8]),
    );
  if (F.freckles)
    for (const [dx, dy] of [
      [-22, 8],
      [-16, 12],
      [-26, 13],
      [22, 8],
      [16, 12],
      [26, 13],
    ])
      p.dot(fxx + dx * u, ey + dy * u, 1.2 * u, "#a8603a");
  // nose
  const ny = ey + 9 * u,
    nx = fxx + 2 * u * facing,
    nk2 = F.noseSize,
    nsh = mul(skin, [0.97, 0.88, 0.86]);
  if (F.nose === "dot") p.arc(nx, ny + 1 * u, 2.6 * u, 1.8 * u, 20, 160, 2 * u);
  else if (F.nose === "round") {
    p.ell(nx, ny, 5.2 * u * nk2, 4.6 * u * nk2, nsh, 0);
    p.arc(nx, ny, 5.2 * u * nk2, 4.6 * u * nk2, 15, 165, 2.2 * u);
  } else if (F.nose === "big") {
    p.ell(nx, ny + u, 8.4 * u * nk2, 7.4 * u * nk2, nsh, 0);
    p.arc(nx, ny + u, 8.4 * u * nk2, 7.4 * u * nk2, 10, 170, 2.4 * u);
    p.dot(nx - 3 * u, ny + 2.4 * u, 1.2 * u);
    p.dot(nx + 3 * u, ny + 2.4 * u, 1.2 * u);
  } else if (F.nose === "point")
    p.stroke(
      [
        [nx - 1 * u, ny - 7 * u * nk2],
        [nx + 5.5 * u * nk2, ny + 4 * u],
        [nx - 1.5 * u, ny + 4.6 * u],
      ],
      2.4 * u,
    );
  else if (F.nose === "straight" || F.nose === "hook" || F.nose === "wide" || F.nose === "bulb") {
    const len = 12 * u * (F.noseLen ?? 1),
      w = { straight: 5.5, hook: 5, wide: 9, bulb: 7 }[F.nose] * u * nk2,
      yb = ny + 3 * u + (len - 12 * u) * 0.5,
      yt = yb - len,
      hk = F.nose === "hook" ? 3 * u : 0,
      bl = F.nose === "bulb" ? 1.5 * u : 0;
    p.poly(
      [
        [nx - 0.4 * w, yt],
        [nx + 0.4 * w, yt],
        [nx + w, yb],
        [nx, yb + 3 * u + hk],
        [nx - w, yb],
      ],
      nsh,
      0,
    );
    p.stroke(curve([nx + 1.5 * u, yt], [nx + 0.5 * w + hk * 1.6, yt + 0.45 * len], [nx + w, yb - 1 * u], 8), 1.8 * u);
    p.stroke(curve([nx - w, yb - 2 * u], [nx, yb + 5.5 * u + hk + bl], [nx + w, yb - 2 * u], 12), 2.3 * u);
    if (F.nose === "wide") for (const q of [-1, 1]) p.dot(nx + q * 0.45 * w, yb + 0.5 * u, 1.2 * u);
  } else if (F.nose === "button") p.ell(nx, ny + u, 3.6 * u * nk2, 3.3 * u * nk2, nsh, 1.6 * u);
  // mouth + moustache
  drawLips(p, FX.mouth, mx, my, u, F, skin);
  mouth(p, FX.mouth, mx, my, u * F.mouthSize, 1);
  const mark = mul(skin, [0.66, 0.5, 0.48]);
  if (F.folds) for (const s of [-1, 1]) p.stroke(curve([nx + s * 8 * u, ny + 4 * u], [mx + s * 17 * u, my - 6 * u], [mx + s * 17 * u, my + 3 * u], 8), 1.6 * u * F.folds, mark);
  if (F.cheekbones) for (const s of [-1, 1]) p.stroke(curve([fxx + s * 36 * u, ey + 14 * u], [fxx + s * 30 * u, ey + 20 * u], [fxx + s * 25 * u, ey + 31 * u], 8), 1.8 * u, mark);
  if (F.cleft)
    p.stroke(
      [
        [mx, my + 14 * u],
        [mx, my + 18 * u],
      ],
      1.8 * u,
      mark,
    );
  if (F.doubleChin) p.arc(cx, chin - 8 * u, 20 * u, 5 * u, 25, 155, 1.6 * u, mark);
  for (const [x, y, r = 1.6] of F.moles || []) p.dot(fxx + x * u, ey + y * u, r * u, "#4a2f28");
  if (S.moustache !== "none") {
    const y0 = my - 7.5 * u,
      m = S.moustache;
    for (const s of [-1, 1]) {
      if (m === "brush")
        p.poly(
          [
            [mx, y0 - 5 * u],
            [mx + s * 13 * u, y0 - 1 * u],
            [mx + s * 17 * u, y0 + 6 * u],
            [mx, y0 + 5 * u],
          ],
          fcol,
          0,
        );
      else if (m === "classic") taper(p, [mx + s * 1.5 * u, y0], [mx + s * 15 * u, y0 + 3 * u], 4.8 * u, 1.6 * u, fcol);
      else if (m === "walrus") taper(p, [mx + s * 1.5 * u, y0 - 1 * u], [mx + s * 20 * u, y0 + 9 * u], 8 * u, 2.4 * u, fcol);
      else if (m === "handlebar") {
        taper(p, [mx + s * 1.5 * u, y0], [mx + s * 17 * u, y0 + 3 * u], 4.4 * u, 2.2 * u, fcol);
        p.stroke(curve([mx + s * 17 * u, y0 + 3 * u], [mx + s * 24 * u, y0 + 2 * u], [mx + s * 24 * u, y0 - 6 * u], 8), 2.4 * u, fcol);
      } else taper(p, [mx + s * 1.5 * u, y0 + 1 * u], [mx + s * 11 * u, y0 + 1 * u], 2.6 * u, 1.4 * u, fcol);
    }
  }
  if (F.wrinkles) {
    for (const s of [-1, 1]) {
      p.stroke(
        [
          [fxx + s * 28 * u, ey + 2 * u],
          [fxx + s * 33 * u, ey + 4 * u],
        ],
        1.3 * u,
      );
      p.stroke(
        [
          [fxx + s * 28 * u, ey + 6 * u],
          [fxx + s * 32 * u, ey + 10 * u],
        ],
        1.3 * u,
      );
    }
    p.arc(fxx, ey - 33 * u, 14 * u, 3 * u, 200, 340, 1.3 * u);
    p.arc(fxx, ey - 28 * u, 11 * u, 2.4 * u, 200, 340, 1.3 * u);
  }
  if (F.cheeks) for (const s of [-1, 1]) p.arc(mx + s * 22 * u, my - 4 * u, 5 * u, 8 * u, s < 0 ? -60 : 120, s < 0 ? 60 : 240, 1.8 * u);
  // glasses
  if (F.glasses !== "none") {
    const gc = F.glassesColor;
    for (const s of [-1, 1]) {
      const x = fxx + s * gap * (s === tq ? 0.8 : 1),
        shape =
          F.glasses === "round"
            ? ellPts(x, ey, 12.5 * u * es ** 0.5, 12.5 * u * es ** 0.5, 0, 360, 0, 28)
            : rrect(x - 13 * u, ey - 10 * u * es ** 0.5, x + 13 * u, ey + 10 * u * es ** 0.5, 4 * u);
      p.poly(shape, "#ffffff30", 2.4 * u);
      p.stroke(
        [
          [x - 6 * u, ey - 8 * u],
          [x - 1 * u, ey - 11 * u],
        ],
        1.4 * u,
        "#ffffffaa",
      );
    }
    p.stroke(
      [
        [fxx - gap + 12.5 * u, ey - 1 * u],
        [fxx + gap - 12.5 * u, ey - 1 * u],
      ],
      2.2 * u,
      INK,
    );
    for (const s of [-1, 1])
      p.stroke(
        [
          [fxx + s * (gap + 12.5 * u), ey - 2 * u],
          [cx + s * a * 0.98, ey - 1 * u],
        ],
        2 * u,
        INK,
      );
  }
  // hat
  const hatK = opts.noHat ? "none" : S.hat.kind,
    hcol = S.hat.color,
    crown = hc - b;
  if (hatK !== "none") {
    const hh = (k) => crown + k * HH;
    if (hatK === "cap") {
      union(p, [hairCap(hp, cx, hc, hh(0.34), 1.07)], hcol, ow * 0.85);
      p.ell(cx + 6 * u * (facing || 1), hh(0.34), 34 * u, 0.06 * HH, mul(hcol, [0.8, 0.8, 0.8]), ow * 0.85, 0, 180);
      p.dot(cx, hh(0.14), 3 * u, mul(hcol, [1.2, 1.2, 1.2]));
    }
    if (hatK === "beanie") {
      union(p, [hairCap(hp, cx, hc, hh(0.42), 1.09), ellPts(cx, hh(-0.04), 7 * u, 7 * u, 0, 360, 0, 12)], hcol, ow * 0.85);
      p.band(
        [
          [cx - a * 1.0, hh(0.36)],
          [cx + a * 1.0, hh(0.36)],
        ],
        mul(hcol, [0.84, 0.84, 0.88]),
        0.1 * HH,
        1.6 * u,
      );
    }
    if (hatK === "flat") {
      union(p, [hairCap(hp, cx, hc, hh(0.3), 1.08), ellPts(cx + 4 * u, hh(0.3), 1.12 * a, 0.07 * HH, 0, 360, 0, 24)], hcol, ow * 0.85);
    }
    if (hatK === "tophat") {
      union(p, [rrect(cx - 0.78 * a, hh(-0.65), cx + 0.78 * a, hh(0.2), 4 * u), ellPts(cx, hh(0.22), 1.25 * a, 0.08 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
      p.band(
        [
          [cx - 0.78 * a, hh(0.1)],
          [cx + 0.78 * a, hh(0.1)],
        ],
        "#c8313a",
        0.08 * HH,
        1.4 * u,
      );
    }
    if (hatK === "bowler") {
      union(p, [ellPts(cx, hh(0.12), 0.92 * a, 0.34 * HH, 180, 360, 0, 24), ellPts(cx, hh(0.15), 1.28 * a, 0.065 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
      p.stroke(ellPts(cx, hh(0.08), 0.9 * a, 0.03 * HH, 10, 170, 0, 16), 3 * u, mul(hcol, [1.7, 1.7, 1.7]));
    }
    if (hatK === "chef") {
      union(
        p,
        [rrect(cx - 0.8 * a, hh(-0.1), cx + 0.8 * a, hh(0.28), 4 * u), ...[-1, 0, 1].map((k) => ellPts(cx + k * 0.5 * a, hh(-0.28), 0.5 * a, 0.3 * HH * 0.8, 0, 360, 0, 18))],
        hcol,
        ow * 0.85,
      );
    }
  }
  // face-level extras
  for (const e of S.extras) {
    const name = typeof e === "string" ? e : e.kind,
      col = (typeof e === "object" && e.color) || "#8fd4d0";
    if (name === "rollers")
      for (const [dx, dy] of [
        [-40, -46],
        [-16, -58],
        [14, -58],
        [39, -46],
        [-55, -22],
        [55, -22],
      ]) {
        p.poly(rrect(cx + dx * u - 13 * u, hc + dy * u - 8 * u, cx + dx * u + 13 * u, hc + dy * u + 8 * u, 7 * u), col, 2.6 * u);
        p.stroke(
          [
            [cx + dx * u - 4 * u, hc + dy * u - 7 * u],
            [cx + dx * u - 4 * u, hc + dy * u + 7 * u],
          ],
          1.6 * u,
        );
      }
    if (name === "earring") for (const s of [-1, 1]) p.dot(cx + s * a * 0.97, hc + 0.2 * b, 3.4 * u, "#e3a03a");
    if (name === "bow") {
      for (const s of [-1, 1])
        p.poly(
          [
            [cx + 0.55 * a * (facing || 1) + s * 0, hc - 0.98 * b],
            [cx + s * 22 * u, hc - 1.12 * b],
            [cx + s * 22 * u, hc - 0.86 * b],
          ],
          col,
          1.8 * u,
        );
    }
  }
  p.rot = null;
  if (arms.some((q) => q.swirl)) {
    const q = arms.find((x) => x.swirl),
      [hx, hy] = q.pts[2],
      ph = opts.swirl || 0,
      pts = [];
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 4 + ph,
        r = (4 + i * 0.7) * u;
      pts.push([hx + Math.cos(t) * r, hy - 40 * u + Math.sin(t) * r]);
    }
    p.stroke(pts, 3 * u, "#ffffff");
    p.stroke(pts, 1.4 * u, INK);
  }
  if (opts.after) opts.after(p, { ...ctx, tcx, T, hp });
};

/** y of the head centre for a spec (for detached cards such as a lifted hat) */
export const personHeadCenter = (who, bob = 0) => {
  const S = normalise(typeof who === "string" ? CAST[who] : who),
    BP = S.bodyP,
    HHd = BP.h * BP.hf,
    rest = BP.h - HHd,
    legs = rest * BP.lf;
  return 975 - legs - bob * HHd - (rest - legs) - HHd / 2;
};

const pick = (seed, k, arr) => arr[Math.floor(rnd(seed, 100 + k) * arr.length) % arr.length];

const chance = (seed, k, p) => rnd(seed, 100 + k) < p;

/** brief: { sex:'m'|'f', age:'kid'|'teen'|'adult'|'elder', vibe:'plain'|'wild'|'formal'|'sporty'|'cozy', build, head, hair, hat, skin, top, bottom, shoes, ... any spec key overrides } */
export const makePerson = (seed, brief = {}) => {
  const k = (n) => n;
  const sex = brief.sex || (chance(seed, 1, 0.5) ? "m" : "f");
  const age = brief.age || pick(seed, 2, ["adult", "adult", "adult", "teen", "elder", "kid"]);
  const vibe = brief.vibe || pick(seed, 3, ["plain", "plain", "cozy", "sporty", "formal", "wild"]);
  const body =
    brief.build ||
    (age === "kid"
      ? "kid"
      : age === "elder"
        ? pick(seed, 4, ["elder", "elder", "short", "round", "skinny"])
        : sex === "m"
          ? pick(seed, 4, ["normal", "tall", "round", "bulky", "skinny", "short", "pear", "normal"])
          : pick(seed, 4, ["normal", "tall", "pear", "skinny", "round", "short", "normal"]));
  const head = brief.head || pick(seed, 5, Object.keys(HEAD_SHAPES));
  const skin = brief.skin || pick(seed, 6, [...SKIN_TONES, SKIN_TONES[1], SKIN_TONES[2], SKIN_TONES[3], SKIN_TONES[4]]);
  const hairStyle =
    brief.hair ||
    (age === "elder"
      ? pick(seed, 7, ["baldsides", "bald", "tuft", "bun", "short", "side"])
      : age === "kid"
        ? pick(seed, 7, ["short", "pony", "tuft", "curly", "side", "buzz"])
        : sex === "m"
          ? pick(seed, 7, ["short", "side", "curly", "afro", "spiky", "buzz", "baldsides", "bald", "tuft"])
          : pick(seed, 7, ["long", "bob", "bun", "pony", "curly", "afro", "side", "short", "scarf"]));
  const hairCol =
    brief.hairColor ||
    (age === "elder" ? pick(seed, 8, ["#b8b6b2", "#f1eee8", "#d8d4cc"]) : vibe === "wild" && chance(seed, 9, 0.7) ? pick(seed, 10, HAIR_WILD) : pick(seed, 8, HAIR_NATURAL));
  const h0 = Math.floor(rnd(seed, 120) * 360),
    sat = vibe === "wild" ? 78 : vibe === "formal" ? 28 : vibe === "cozy" ? 42 : 58,
    lig = vibe === "formal" ? 34 : 50 + 8 * (rnd(seed, 121) - 0.5);
  const topKind =
    brief.top ||
    (vibe === "formal"
      ? pick(seed, 11, sex === "f" ? ["shirt", "jacket", "dress"] : ["shirt", "suit", "vest"])
      : vibe === "cozy"
        ? pick(seed, 11, ["sweater", "hoodie", "sweater", "tunic"])
        : vibe === "sporty"
          ? pick(seed, 11, ["tee", "hoodie", "jacket"])
          : sex === "f" && chance(seed, 12, 0.35)
            ? "dress"
            : pick(seed, 11, ["tee", "shirt", "jacket", "tee", "vest", "sweater"]));
  const topCol = hsl(h0, sat, lig),
    col2 = pick(seed, 13, ["#f4efe4", hsl(h0 + 180, 40, 82), hsl(h0 + 30, 50, 75), "#2f2f3a"]);
  const botKind =
    topKind === "dress" ? "none" : brief.bottom || (sex === "f" ? pick(seed, 14, ["pants", "skirt", "skirt", "leggings"]) : pick(seed, 14, ["pants", "pants", "pants", "shorts"]));
  const eyes = pick(seed, 15, ["bean", "bean", "big", "big", "beady"]);
  const spec = {
    seed: Math.round(seed) + 1,
    skin,
    body,
    head,
    face: {
      eyes,
      eyeSize: 0.82 + 0.5 * rnd(seed, 16),
      eyeGap: 10.5 + 5.5 * rnd(seed, 17),
      eyeY: -3 + 8 * rnd(seed, 18),
      mouthY: 17.5 + 5.5 * rnd(seed, 19),
      mouthSize: 0.85 + 0.35 * rnd(seed, 20),
      nose: brief.nose || pick(seed, 21, ["round", "point", "big", "button", "dot", "round", "none"]),
      noseSize: 0.85 + 0.3 * rnd(seed, 22),
      ears: chance(seed, 23, 0.7) ? 0.75 + 0.5 * rnd(seed, 24) : 0,
      brows: pick(seed, 25, ["thick", "thin", "bushy", "arched", "thick"]),
      lashes: sex === "f" && chance(seed, 26, 0.65),
      glasses: chance(seed, 27, age === "elder" ? 0.4 : 0.1) ? pick(seed, 28, ["round", "square"]) : "none",
      blush: chance(seed, 29, 0.18),
      freckles: chance(seed, 30, 0.14),
      wrinkles: age === "elder",
      cheeks: chance(seed, 31, 0.15) ? 1 : 0,
    },
    hair: { style: hairStyle, color: hairCol },
    hat:
      chance(seed, 32, vibe === "sporty" ? 0.4 : 0.1) && !["afro", "bun", "long", "scarf"].includes(hairStyle)
        ? { kind: pick(seed, 33, ["cap", "beanie", "flat"]), color: hsl(h0 + 90, 55, 48) }
        : { kind: "none", color: "#c8313a" },
    top: {
      kind: topKind,
      color: topCol,
      color2: col2,
      sleeves: topKind === "tee" && chance(seed, 34, 0.7) ? "short" : "long",
      stripe: chance(seed, 35, 0.16) && !["suit", "jacket"].includes(topKind) ? col2 : null,
      collar: true,
      hem: 0.45 + 0.35 * rnd(seed, 36),
      flare: 1.15 + 0.35 * rnd(seed, 37),
    },
    bottom: {
      kind: botKind,
      color: pick(seed, 38, PANTS_COLORS),
      len: 0.35 + 0.4 * rnd(seed, 39),
      flare: 1.15 + 0.4 * rnd(seed, 40),
      belt: chance(seed, 41, 0.2) ? "#5a3b2a" : null,
    },
    shoes: {
      kind:
        vibe === "formal"
          ? pick(seed, 42, sex === "f" ? ["heel", "loafer"] : ["loafer", "boot"])
          : vibe === "cozy"
            ? pick(seed, 42, ["slipper", "boot", "sneaker"])
            : pick(seed, 42, ["sneaker", "sneaker", "boot", "sandal", "loafer"]),
      color: pick(seed, 43, SHOE_COLORS),
    },
    moustache: sex === "m" && age !== "kid" && chance(seed, 44, 0.3) ? pick(seed, 45, ["classic", "walrus", "handlebar", "pencil"]) : "none",
    beard: sex === "m" && age !== "kid" && chance(seed, 46, 0.22) ? pick(seed, 47, ["full", "goatee", "chinstrap", "stubble"]) : "none",
    facial: hairCol,
    extras: [],
    hands: "mitt",
  };
  if (vibe === "formal" && sex === "m" && chance(seed, 48, 0.6)) spec.extras.push({ kind: pick(seed, 49, ["tie", "bowtie"]), color: hsl(h0 + 160, 60, 42) });
  if (vibe === "cozy" && chance(seed, 50, 0.35)) spec.extras.push({ kind: "scarf", color: hsl(h0 + 40, 60, 52) });
  if (sex === "f" && chance(seed, 51, 0.25)) spec.extras.push("earring");
  return merge(
    spec,
    merge(
      {},
      Object.fromEntries(Object.entries(brief).filter(([key]) => ["face", "hair", "hat", "top", "bottom", "shoes", "moustache", "beard", "extras", "hands", "seed"].includes(key))),
    ),
  );
};

const signature = (s) => [typeof s.body === "string" ? s.body : "x", typeof s.head === "string" ? s.head : "x", s.hair.style, s.hat.kind, s.top.kind, s.bottom.kind].join("|");

/** n specs with pairwise different silhouettes (body | head | hair | hat | top | bottom) */
export const makeCrowd = (n, seed = 1, brief = {}) => {
  const out = [],
    seen = new Set();
  for (let i = 0; i < n; i++)
    for (let t = 0; t < 60; t++) {
      const s = makePerson(seed * 131 + i * 17 + t * 1009, brief),
        g = signature(s);
      if (!seen.has(g) || t === 59) {
        seen.add(g);
        out.push(s);
        break;
      }
    }
  return out;
};

/** names of every expression in FACE (for tests / tools) */
export const faceNames = () => Object.keys(FACE);

const drawSide = (p, who, opts = {}) => {
  const base = (typeof who === "string" ? CAST[who] : who) || {};
  const S = normalise(opts.spec ? merge(base, opts.spec) : base),
    g = p.g,
    dir = opts.dir === -1 ? -1 : 1;
  const { expr = "neutral", blink = 0, look = 0, L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0, step = 0 } = opts;
  const light = dir < 0 ? Math.PI - (opts.light ?? rad(-120)) : (opts.light ?? rad(-120));
  if (dir < 0) {
    g.save();
    g.translate(600, 0);
    g.scale(-1, 1);
  }
  const BP = S.bodyP,
    HP = S.headP,
    F = S.face,
    seed = S.seed,
    skin = S.skin,
    lid = lidOf(blink),
    cx = 300,
    sole = 975;
  const HH = BP.h * BP.hf,
    b = HH / 2,
    a = b / HP.r,
    u = HH / 94,
    rest = BP.h - HH,
    legsL = rest * BP.lf,
    torsoL = rest - legsL;
  const torsoBot = sole - (opts.legs || opts.jump ? legLength(opts, legsL, HH, u) : legsL) - bob * HH,
    chin = torsoBot - torsoL,
    hc = chin - b,
    hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light),
    ow = 5 * u,
    limb = BP.limb,
    top = S.top,
    bot = S.bottom,
    dress = top.kind === "dress",
    skirt = bot.kind === "skirt";
  const legBare = dress || skirt || bot.kind === "shorts" || bot.kind === "none",
    legCol = legBare ? skin : bot.color,
    hairCol = S.hair.color;
  const H = { a, b, nTop: HP.nTop, nBot: HP.nBot, egg: HP.egg, asym: 0.05, rot: rad(2 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed };
  const hp = headPoints(cx, hc, H, HP),
    ctx = { p, S, cx, hc, chin, torsoBot, hipY, HH, u, a, b, H, ow, thick, light, skin, opts };
  p.rot = null;
  // ----- hair behind -----
  const hairO = hairParts(S.hair.style, { hp, cx, hc, a, b, HH, u, facing: 1, col: hairCol, hair: S.hair, sideView: true });
  const shiftBack = { long: 0.5, bob: 0.4, afro: 0.1, curtains: 0.45, fringe: 0.4, wavy: 0.5, wild: 0.35 }[S.hair.style] || 0,
    sh = (pts) => pts.map(([x, y]) => [x - shiftBack * a, y]);
  if (opts.legs || opts.jump) {
    const [qx, qy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]),
      q = tilt + headTilt;
    p.rot = q ? [rad(q), cx, chin, qx - cx, qy - chin] : null;
  }
  if (top.kind === "hoodie") p.poly(ellPts(cx - 0.3 * a, hc + 0.6 * b, 1.0 * a, 1.0 * b, 0, 360, 0, 32), top.color, ow * 0.9);
  if (hairO.back.length) union(p, hairO.back.map(sh), hairCol, ow * 0.85);
  p.rot = null;
  // ----- legs (far first) -----
  const stride = step ? 26 * u : 11 * u;
  const leg = (far) => {
    if (opts.legs) return drawLeg(p, opts.legs[far ? 0 : 1], 1, true, { u, limb, S, legsL, HH, hipY, legCol, skin, hx: cx - 1 * u, far: far });
    const ph = 2 * Math.PI * step + (far ? Math.PI : 0),
      sw = step ? Math.sin(ph) : (far ? -1 : 1) * 0.5,
      lift = step ? Math.max(0, Math.cos(ph)) * 16 * u : 0;
    const hx = cx - 1 * u,
      fx = cx + sw * stride - 4 * u,
      fy = sole - 6.5 * u - lift,
      col = far ? mul(legCol, [0.8, 0.8, 0.84]) : legCol;
    p.band(
      [
        [hx, hipY],
        [(hx + fx) / 2 + 2 * u * sw, (hipY + fy) / 2 - lift * 0.3],
        [fx, fy - 4 * u],
      ],
      col,
      6.4 * u * limb,
      1.5 * u,
      "round",
    );
    if (bot.kind === "shorts")
      p.band(
        [
          [hx, hipY],
          [(hx + fx) / 2, (hipY + fy) / 2 - 0.18 * (fy - hipY)],
        ],
        bot.color,
        8.6 * u * limb,
        1.5 * u,
        "round",
      );
    drawShoe(p, S.shoes.kind, fx, fy, 1, u, far ? mul(S.shoes.color, [0.82, 0.82, 0.86]) : S.shoes.color, skin);
  };
  leg(true);
  // ----- torso geometry + arms -----
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = {
    a: BP.tw * HH * 0.68,
    b: 0.5 * (torsoBot - (chin - 0.25 * HH)),
    nTop: BP.nTop,
    nBot: 2.6,
    egg: BP.belly * 0.5,
    asym: 0.1 + Math.max(0, BP.belly) * 0.5,
    rot: 0,
    noise: 0.006,
    seed: seed + 7,
  };
  const tcx = cx + 1 * u,
    tcy = torsoBot - T.b,
    tp = blobPts(tcx, tcy, T),
    reachK = BP.h / 780,
    sy = chin + 0.14 * HH;
  const armPts = (pose, far) => {
    const sx = tcx - (far ? 3 : 0) * u,
      X = (k) => sx + k * u * reachK,
      Y = (k) => sy + k * HH * reachK,
      sw = opts.swingV ?? (step ? Math.sin(2 * Math.PI * step + (far ? 0 : Math.PI)) : 0);
    if (pose && pose.shoulder !== undefined) return jointedArm(pose, 1, [sx, sy], HH, reachK);
    if (pose && pose.to) return { pts: [[sx, sy], pose.k || [(sx + pose.to[0]) / 2, (sy + pose.to[1]) / 2 + 0.1 * HH], pose.to], front: !!pose.front };
    switch (pose) {
      case "swing":
        return {
          pts: [
            [sx, sy],
            [X(sw * 12), Y(0.4)],
            [X(sw * 28 + 2), Y(0.74)],
          ],
        };
      case "hold":
        return {
          pts: [
            [sx, sy],
            [X(6), Y(0.4)],
            [X(30), Y(0.36)],
          ],
        };
      case "hip":
        return {
          pts: [
            [sx, sy],
            [X(-14), Y(0.3)],
            [X(2), torsoBot - 0.28 * HH - sy + sy],
          ],
          hipFix: true,
        };
      case "point":
        return {
          pts: [
            [sx, sy],
            [X(26), Y(0.02)],
            [X(60), Y(-0.04)],
          ],
          finger: true,
        };
      case "up":
        return {
          pts: [
            [sx, sy],
            [X(12), Y(-0.3)],
            [X(18), Y(-0.75)],
          ],
        };
      case "wave":
        return { pts: [[sx, sy], [X(14), Y(-0.2)], [X(26 + 8 * Math.sin(opts.wv || 0), Y(-0.6))]] };
      case "cross":
        return {
          pts: [
            [sx, sy],
            [X(8), Y(0.42)],
            [X(14), Y(0.3)],
          ],
          front: true,
        };
      case "belly":
        return {
          pts: [
            [sx, sy],
            [X(10), Y(0.45)],
            [X(16), torsoBot - 0.34 * HH],
          ],
          front: true,
        };
      case "cheek":
        return {
          pts: [
            [sx, sy],
            [X(16), Y(0.05)],
            [cx + 0.62 * a, hc + 0.28 * b],
          ],
        };
      case "chin":
        return {
          pts: [
            [sx, sy],
            [X(12), Y(0.2)],
            [cx + 0.55 * a, chin - 0.04 * HH],
          ],
          front: true,
        };
      case "temple":
        return {
          pts: [
            [sx, sy],
            [X(22), Y(0.05)],
            [cx + 0.3 * a, hc - 0.1 * HH],
          ],
        };
      case "reach":
        return {
          pts: [
            [sx, sy],
            [X(34), Y(-0.1)],
            [X(70), Y(-0.3)],
          ],
        };
      default:
        return {
          pts: [
            [sx, sy],
            [X(3), Y(0.46)],
            [X(5), chin + 1.0 * HH * reachK - 0.14 * HH],
          ],
        };
    }
  };
  const bareArm = top.sleeves !== "long",
    sleeveCol = top.kind === "vest" || top.kind === "suit" ? top.color2 : top.color,
    armW = 5.4 * u * limb;
  const drawArm = (A, far) => {
    const cv = curve(A.pts[0], A.pts[1], A.pts[2]),
      dim = far ? [0.8, 0.8, 0.84] : [1, 1, 1];
    if (A.jointed || (opts.hand && opts.hand[far ? "L" : "R"]))
      return drawJointedArm(p, A, 1, { u, limb, sleeve: mul(sleeveCol, dim), skin: mul(skin, dim), sleeves: top.sleeves }, opts.hand?.[far ? "L" : "R"]);
    p.band(cv, mul(bareArm ? skin : sleeveCol, dim), armW, 1.4 * u, "round");
    if (bareArm && top.sleeves === "short") p.band(cv.slice(0, 5), mul(sleeveCol, dim), armW * 1.12, 1.4 * u, "round");
    const [hx, hy] = A.pts[2];
    if (S.hands === "dot") p.dot(hx, hy, 5.5 * u);
    else p.ell(hx, hy, 5.8 * u * limb ** 0.5, 5.4 * u * limb ** 0.5, mul(skin, dim), 1.8 * u);
    if (A.finger) {
      const dx = hx - A.pts[1][0],
        dy = hy - A.pts[1][1],
        l = Math.hypot(dx, dy) || 1;
      p.band(
        [
          [hx, hy],
          [hx + (dx / l) * 15 * u, hy + (dy / l) * 15 * u],
        ],
        skin,
        3.2 * u,
        1.2 * u,
        "round",
      );
    }
  };
  const farA = armPts(L === "hang" && step ? "swing" : L, true),
    nearA = armPts(R === "hang" && step ? "swing" : R, false);
  drawArm(farA, true);
  // ----- hips / skirt / dress, near leg, torso -----
  const pc = bot.color;
  if (dress) {
    const hem = top.hem ?? 0.55,
      D = { a: T.a * (top.flare ?? 1.3) * 0.95, b: 0.5 * (sole - hem * HH - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.3, asym: 0.05, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - hem * HH - D.b, D);
    p.gradFill(dp, top.color, mul(top.color, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
  } else if (skirt) {
    const y0 = torsoBot - 0.22 * HH,
      y1 = torsoBot + (bot.len ?? 0.55) * HH,
      w0 = T.a * 0.9,
      w1 = T.a * (bot.flare ?? 1.35) * 0.9;
    const sk = [
      [tcx - w0, y0],
      [tcx + w0, y0],
      [tcx + w1, y1],
      [tcx, y1 + 0.03 * HH],
      [tcx - w1, y1],
    ];
    p.gradFill(sk, pc, mul(pc, SH_CLOTH), light);
    p.poly(sk, null, ow * 0.8);
  } else p.ell(tcx, torsoBot - 0.1 * HH, 0.8 * T.a, 0.24 * HH, bot.kind === "none" ? skin : pc, ow * 0.8);
  leg(false);
  p.gradFill(tp, top.color, mul(top.color, SH_CLOTH), light);
  p.clip(tp, () => {
    if (top.stripe && !dress)
      for (let i = 0; i < 8; i++)
        p.band(
          [
            [tcx - 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
            [tcx + 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
          ],
          top.stripe,
          0.075 * HH,
          0,
        );
    if (top.kind === "sweater")
      p.band(
        [
          [tcx - 1.5 * T.a, torsoBot - 0.1 * HH],
          [tcx + 1.5 * T.a, torsoBot - 0.1 * HH],
        ],
        mul(top.color, [0.82, 0.82, 0.86]),
        0.14 * HH,
        1.4 * u,
      );
    if (top.kind === "hoodie") p.poly(rrect(tcx + 0.05 * T.a, torsoBot - 0.5 * HH, tcx + 0.95 * T.a, torsoBot - 0.14 * HH, 6 * u), mul(top.color, [0.9, 0.9, 0.94]), 1.8 * u);
    if (top.kind === "jacket" || top.kind === "suit" || top.kind === "vest")
      p.stroke(
        [
          [tcx + 0.55 * T.a, chin],
          [tcx + 0.5 * T.a, torsoBot],
        ],
        1.8 * u,
      );
    if (top.kind === "shirt") for (let i = 0; i < 3; i++) p.dot(tcx + 0.62 * T.a, chin + (0.3 + i * 0.22) * HH, 2 * u, "#f4efe4");
    if (bot.belt && !dress && !skirt)
      p.band(
        [
          [tcx - 1.4 * T.a, torsoBot - 0.2 * HH],
          [tcx + 1.4 * T.a, torsoBot - 0.2 * HH],
        ],
        bot.belt,
        0.05 * HH,
        1.2 * u,
      );
  });
  p.inkRing(tp, ow, thick);
  for (const e of S.extras) {
    const name = typeof e === "string" ? e : e.kind,
      col = (typeof e === "object" && e.color) || "#c8313a";
    if (name === "tie")
      p.poly(
        [
          [tcx + 0.55 * T.a - 3 * u, chin + 0.14 * HH],
          [tcx + 0.55 * T.a + 4 * u, chin + 0.14 * HH],
          [tcx + 0.55 * T.a + 5 * u, chin + 0.62 * HH],
          [tcx + 0.55 * T.a, chin + 0.68 * HH],
          [tcx + 0.55 * T.a - 5 * u, chin + 0.6 * HH],
        ],
        col,
        1.8 * u,
      );
    if (name === "scarf") {
      p.stroke(curve([tcx - 0.5 * T.a, chin + 0.02 * HH], [tcx + 0.1 * T.a, chin + 0.16 * HH], [tcx + 0.7 * T.a, chin + 0.02 * HH], 12), 13 * u + 4);
      p.stroke(curve([tcx - 0.5 * T.a, chin + 0.02 * HH], [tcx + 0.1 * T.a, chin + 0.16 * HH], [tcx + 0.7 * T.a, chin + 0.02 * HH], 12), 13 * u, col);
      p.band(
        [
          [tcx - 0.4 * T.a, chin + 0.1 * HH],
          [tcx - 0.55 * T.a, chin + 0.7 * HH],
        ],
        col,
        11 * u,
        1.6 * u,
        "butt",
      );
    }
    if (name === "apron")
      p.poly(
        [
          [tcx + 0.1 * T.a, chin + 0.3 * HH],
          [tcx + 0.95 * T.a, chin + 0.3 * HH],
          [tcx + 1.05 * T.a, torsoBot + 0.5 * HH],
          [tcx + 0.1 * T.a, torsoBot + 0.5 * HH],
        ],
        col,
        2 * u,
      );
  }
  drawArm(nearA, false);
  // ----- head -----
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]),
    Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  const ey = hc + F.eyeY * u,
    my = ey + F.mouthY * u,
    nsz = { none: 0, dot: 3.2, round: 6, point: 6.5, big: 9.5, button: 4.6, straight: 6.5, hook: 8.5, wide: 7.5, bulb: 8.5 }[F.nose] * F.noseSize,
    nsh = mul(skin, [0.97, 0.88, 0.86]);
  if (nsz > 0) {
    if (F.nose === "straight" || F.nose === "hook")
      p.poly(
        [
          [cx + 0.8 * a, ey - 8 * u],
          [cx + 0.95 * a + nsz * (F.nose === "hook" ? 1 : 0.5) * u, ey],
          [cx + 0.95 * a + nsz * 1.3 * u, ey + (F.nose === "hook" ? 13 : 9) * u],
          [cx + 0.84 * a, ey + 12 * u],
        ],
        skin,
        2.2 * u,
      );
    else if (F.nose === "point")
      p.poly(
        [
          [cx + 0.86 * a, ey - 2 * u],
          [cx + 0.86 * a + nsz * 1.6 * u, ey + 9 * u],
          [cx + 0.86 * a, ey + 9.5 * u],
        ],
        skin,
        2.2 * u,
      );
    else p.ell(cx + 0.95 * a, ey + 5 * u, nsz * u, nsz * 0.9 * u, skin, 2.2 * u);
  }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, a);
  p.inkRing(hp, ow, thick);
  if (nsz > 0 && !["point", "straight", "hook"].includes(F.nose)) p.ell(cx + 0.95 * a - 1 * u, ey + 5 * u, nsz * 0.7 * u, nsz * 0.62 * u, skin, 0); // soften seam
  // beard (front of chin) before the face
  const fcol = S.facial || hairCol;
  if (S.beard === "boxed" || S.beard === "curtain") {
    const bd = jawBeard(hp, cx, hc, a, b, u, my, S.beard, S.beardLen || 0).map(([x, y]) => [Math.max(x, cx - 0.34 * a), y]);
    p.clip(bd, () => p.shadedFill(bd, fcol, mul(fcol, [0.8, 0.8, 0.88]), light, a, 0.3));
    p.poly(bd, null, ow * 0.3);
    if (S.beard === "boxed") p.ell(cx + 0.66 * a, my + u, 7 * u, 4.2 * u, mul(skin, [0.88, 0.64, 0.62]), 0);
  } else if (S.beard === "shadow") {
    const bd = jawBeard(hp, cx, hc, a, b, u, my, "boxed", 0).map(([x, y]) => [Math.max(x, cx - 0.3 * a), y]);
    beardShadow(p, hp, bd, cx + 0.35 * a, cx + 0.66 * a, my, chin, 0.7 * a, u, S.beardLen || 0.4, fcol, S.facial2);
  } else if (S.beard !== "none" && S.beard !== "stubble") {
    const k = S.beard === "full" ? 1 : 0.55,
      bb = (0.3 + 0.9 * k) * b,
      bd = blobPts(cx + 0.38 * a, hc + 0.3 * b + bb, { a: 0.5 * a, b: bb, nTop: 2.4, nBot: 1.6, egg: -0.35, asym: 0.1, rot: 0, noise: 0.02, seed: seed + 4 });
    p.shadedFill(bd, fcol, mul(fcol, [0.8, 0.8, 0.88]), light, 0.6 * a, 0.3);
    p.inkRing(bd, ow * 0.8, thick);
  }
  // hair front
  if (hairO.front.length) {
    union(p, hairO.front, hairCol, ow * 0.85);
    if (S.hair.style !== "buzz") p.stroke(ellPts(cx - 0.2 * a, hc - 0.76 * b, 0.28 * a, 0.1 * b, 200, 300, 0, 14), 3 * u, "#ffffff55");
  }
  if (hairO.extra) hairO.extra(p);
  // ear
  if (F.ears > 0 || S.hair.style === "bald" || true) {
    const ex = cx - 0.34 * a,
      eyy = hc + 0.16 * b,
      k = Math.max(0.7, F.ears) * 0.9,
      ec = mul(skin, [0.93, 0.85, 0.83]);
    p.ell(ex, eyy, 6 * u * k, 10 * u * k, ec, 2 * u);
    p.arc(ex - 1.5 * u, eyy - 1 * u, 2.4 * u * k, 5 * u * k, 100, 260, 1.3 * u, mul(skin, [0.7, 0.5, 0.46]));
    if (S.extras.includes?.("earring")) p.dot(ex, eyy + 11 * u * k, 3.2 * u, "#e3a03a");
  }
  // face
  const FX = faceFor(expr, opts),
    ex0 = cx + 0.46 * a,
    kind = eyeKind(FX.eye[1], lid),
    es = F.eyeSize * 0.85;
  drawEye(p, kind, ex0, ey, u, 1, 0.6 + look, skin, F.eyes, es, F);
  const [dI, dO] = [FX.brow[0] + (F.browTilt || 0), FX.brow[1] - (F.browTilt || 0)],
    by = ey - (15 + 5 * es + (F.browY || 0)) * u,
    bc = F.browColor || (S.hair.style === "bald" ? mul(skin, [0.5, 0.4, 0.4]) : mul(hairCol, [0.8, 0.8, 0.8]));
  if (kind === "shock" || kind === "shockHalf") p.arc(ex0, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else if (F.brows !== "none")
    taper(
      p,
      [ex0 + 8 * u, by + dI * u],
      [ex0 - 7 * u, by - u + dO * u],
      F.brows === "thin" ? 2.8 * u : F.brows === "bushy" ? 8 * u : 5 * u,
      F.brows === "thin" ? 1.6 * u : F.brows === "bushy" ? 4 * u : 2.5 * u,
      bc,
    );
  if (F.lashes && kind !== "shock")
    for (let k = 0; k < 3; k++)
      p.stroke(
        [
          [ex0 + 7 * u, ey - 3 * u],
          [ex0 + (11 + k) * u, ey - (6 + k * 3.4) * u],
        ],
        1.9 * u,
      );
  if (F.blush) p.ell(ex0 - 4 * u, ey + 10 * u, 6 * u, 3.6 * u, "#ff7a7a66", 0);
  if (F.freckles)
    for (const [dx, dy] of [
      [-6, 8],
      [2, 11],
      [9, 8],
    ])
      p.dot(ex0 + dx * u, ey + dy * u, 1.2 * u, "#a8603a");
  if (F.nose === "dot") p.arc(cx + 0.9 * a, ey + 6 * u, 2.4 * u, 1.8 * u, 270, 450, 2 * u);
  drawLips(p, FX.mouth, cx + 0.66 * a, my, u, F, skin, 0.62);
  mouth(p, FX.mouth, cx + 0.66 * a, my, u * F.mouthSize, 0.62);
  if (S.moustache !== "none") {
    const y0 = my - 7.5 * u,
      m = S.moustache;
    if (m === "brush") {
      const w = 22;
      p.poly(
        [
          [cx + 0.94 * a, y0 - 4 * u],
          [cx + 0.94 * a - w * u, y0],
          [cx + 0.94 * a - (w + 2) * u, y0 + 6 * u],
          [cx + 0.92 * a, y0 + 5 * u],
        ],
        fcol,
        0,
      );
    } else
      taper(
        p,
        [cx + 0.86 * a, y0 + (m === "walrus" ? 1 : 0) * u],
        [cx + 0.86 * a - (m === "walrus" ? 24 : m === "pencil" ? 12 : 17) * u, y0 + (m === "walrus" ? 9 : 3) * u],
        m === "walrus" ? 8 * u : m === "pencil" ? 2.6 * u : 4.8 * u,
        1.8 * u,
        fcol,
      );
  }
  if (S.beard === "stubble") for (let i = 0; i < 16; i++) p.dot(cx + 0.5 * a + (rnd(seed, 40 + i) - 0.3) * 40 * u, my + (rnd(seed, 80 + i) - 0.1) * 22 * u, 1 * u, fcol + "99");
  if (F.wrinkles) {
    p.stroke(
      [
        [ex0 - 10 * u, ey + 3 * u],
        [ex0 - 15 * u, ey + 5 * u],
      ],
      1.3 * u,
    );
    p.arc(ex0, ey - 30 * u, 12 * u, 3 * u, 200, 340, 1.3 * u);
  }
  if (F.glasses !== "none") {
    const rr = 12.5 * u * es ** 0.5;
    p.poly(F.glasses === "round" ? ellPts(ex0, ey, rr, rr, 0, 360, 0, 28) : rrect(ex0 - 12 * u, ey - 10 * u, ex0 + 12 * u, ey + 10 * u, 4 * u), "#ffffff30", 2.4 * u);
    p.stroke(
      [
        [ex0 - rr, ey - 2 * u],
        [cx - 0.1 * a, ey - 2 * u],
      ],
      2 * u,
    );
  }
  // hat
  const hatK = opts.noHat ? "none" : S.hat.kind,
    hcol = S.hat.color,
    crown = hc - b,
    hh = (k) => crown + k * HH;
  if (hatK === "cap") {
    union(p, [hairCap(hp, cx, hc, hh(0.34), 1.07)], hcol, ow * 0.85);
    p.ell(cx + 0.7 * a, hh(0.34), 32 * u, 0.06 * HH, mul(hcol, [0.8, 0.8, 0.8]), ow * 0.85, 0, 180);
    p.dot(cx, hh(0.14), 3 * u, mul(hcol, [1.2, 1.2, 1.2]));
  }
  if (hatK === "beanie") {
    union(p, [hairCap(hp, cx, hc, hh(0.42), 1.09), ellPts(cx, hh(-0.04), 7 * u, 7 * u, 0, 360, 0, 12)], hcol, ow * 0.85);
    p.band(
      [
        [cx - a, hh(0.36)],
        [cx + a, hh(0.36)],
      ],
      mul(hcol, [0.84, 0.84, 0.88]),
      0.1 * HH,
      1.6 * u,
    );
  }
  if (hatK === "flat") union(p, [hairCap(hp, cx, hc, hh(0.3), 1.08), ellPts(cx + 0.35 * a, hh(0.3), 1.0 * a, 0.07 * HH, 0, 360, 0, 24)], hcol, ow * 0.85);
  if (hatK === "tophat") {
    union(p, [rrect(cx - 0.7 * a, hh(-0.65), cx + 0.7 * a, hh(0.2), 4 * u), ellPts(cx, hh(0.22), 1.2 * a, 0.08 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
    p.band(
      [
        [cx - 0.7 * a, hh(0.1)],
        [cx + 0.7 * a, hh(0.1)],
      ],
      "#c8313a",
      0.08 * HH,
      1.4 * u,
    );
  }
  if (hatK === "bowler") {
    union(p, [ellPts(cx, hh(0.12), 0.92 * a, 0.34 * HH, 180, 360, 0, 24), ellPts(cx, hh(0.15), 1.28 * a, 0.065 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
    p.stroke(ellPts(cx, hh(0.08), 0.9 * a, 0.03 * HH, 10, 170, 0, 16), 3 * u, mul(hcol, [1.7, 1.7, 1.7]));
  }
  if (hatK === "chef")
    union(
      p,
      [rrect(cx - 0.8 * a, hh(-0.1), cx + 0.8 * a, hh(0.28), 4 * u), ...[-1, 0, 1].map((k) => ellPts(cx + k * 0.5 * a, hh(-0.28), 0.5 * a, 0.24 * HH, 0, 360, 0, 18))],
      hcol,
      ow * 0.85,
    );
  for (const e of S.extras)
    if ((typeof e === "string" ? e : e.kind) === "rollers")
      for (const [dx, dy] of [
        [-30, -52],
        [-4, -60],
        [24, -52],
        [-44, -30],
      ]) {
        p.poly(rrect(cx + dx * u - 13 * u, hc + dy * u - 8 * u, cx + dx * u + 13 * u, hc + dy * u + 8 * u, 7 * u), (typeof e === "object" && e.color) || "#8fd4d0", 2.6 * u);
      }
  p.rot = null;
  if (opts.after) opts.after(p, { ...ctx, tcx, T, hp, dir });
  if (dir < 0) g.restore();
};

const drawBack = (p, who, opts = {}) => {
  const base = (typeof who === "string" ? CAST[who] : who) || {};
  const S = normalise(opts.spec ? merge(base, opts.spec) : base);
  const { L = "hang", R = "hang", tilt = 0, headTilt = 0, bob = 0, step = 0, light = rad(-120) } = opts;
  const BP = S.bodyP,
    HP = S.headP,
    F = S.face,
    seed = S.seed,
    skin = S.skin,
    cx = 300,
    sole = 975;
  const HH = BP.h * BP.hf,
    b = HH / 2,
    a = b / HP.r,
    u = HH / 94,
    rest = BP.h - HH,
    legsL = rest * BP.lf,
    torsoL = rest - legsL;
  const torsoBot = sole - (opts.legs || opts.jump ? legLength(opts, legsL, HH, u) : legsL) - bob * HH,
    chin = torsoBot - torsoL,
    hc = chin - b,
    hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light),
    ow = 5 * u,
    limb = BP.limb,
    wk = Math.max(1, BP.tw / 0.4) ** 0.8,
    top = S.top,
    bot = S.bottom;
  const dress = top.kind === "dress",
    skirt = bot.kind === "skirt",
    legBare = dress || skirt || bot.kind === "shorts" || bot.kind === "none",
    legCol = legBare ? skin : bot.color;
  const hairCol = S.hair.color,
    style = S.hair.style,
    H = { a, b, nTop: HP.nTop, nBot: HP.nBot, egg: HP.egg, asym: 0, rot: rad(3 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed };
  const hp = headPoints(cx, hc, H, HP),
    ctx = { p, S, cx, hc, chin, torsoBot, hipY, HH, u, a, b, H, ow, thick, light, skin, opts };
  p.rot = null;
  // legs + shoes (from behind: heel-first ovals)
  for (const side of [-1, 1]) {
    if (opts.legs) {
      drawLeg(p, opts.legs[side < 0 ? 0 : 1], side, false, { u, limb, S, legsL, HH, hipY, legCol, skin, hx: cx + side * 15 * u * wk });
      continue;
    }
    const upL = Math.max(0, Math.sin(Math.PI * 2 * (step + (side > 0 ? 0.5 : 0)))) * 26 * (step ? 1 : 0);
    const hx = cx + side * 15 * u * wk,
      fx = cx + side * 20 * u * wk,
      fy = sole - 6.5 * u - upL;
    p.band(
      [
        [hx, hipY],
        [(hx + fx) / 2, (hipY + fy) / 2],
        [fx, fy - 4 * u],
      ],
      legCol,
      6.4 * u * limb,
      1.5 * u,
      "round",
    );
    if (bot.kind === "shorts")
      p.band(
        [
          [hx, hipY],
          [(hx + fx) / 2, (hipY + fy) / 2 - 0.18 * (fy - hipY)],
        ],
        bot.color,
        8.6 * u * limb,
        1.5 * u,
        "round",
      );
    const sc = S.shoes.color,
      k = S.shoes.kind;
    if (k === "boot") p.poly(rrect(fx - 7 * u, fy - 24 * u, fx + 7 * u, fy - 2 * u, 3 * u), sc, 2 * u);
    if (k === "bare" || k === "slipper") p.ell(fx, fy + u, 8 * u, 6 * u, k === "bare" ? skin : sc, 2 * u);
    else {
      p.ell(fx, fy, 9 * u, 7 * u, sc, 2.2 * u);
      p.arc(fx, fy + 3 * u, 8 * u, 3 * u, 20, 160, 3 * u, k === "sneaker" ? "#ffffff" : mul(sc, [0.5, 0.5, 0.5]));
    }
  }
  // upper body
  p.rot = tilt ? [rad(tilt), cx, hipY] : null;
  const T = { a: BP.tw * HH, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: BP.nTop, nBot: 2.6, egg: BP.belly * 0.8, asym: 0, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = cx,
    tcy = torsoBot - T.b,
    tp = blobPts(tcx, tcy, T),
    reachK = BP.h / 780;
  const SHd = (side) => [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const arm = (side, pose) => {
    const s = SHd(side),
      X = (k) => tcx + side * (T.a * 1.1 + k * u * reachK),
      Y = (k) => s[1] + k * HH * reachK;
    if (pose && pose.shoulder !== undefined) return jointedArm(pose, side, s, HH, reachK);
    if (pose && pose.to) return { pts: [s, pose.k || [(s[0] + pose.to[0]) / 2 + side * 14 * u, (s[1] + pose.to[1]) / 2 + 0.12 * HH], pose.to], front: !!pose.front };
    switch (pose) {
      case "up":
        return { pts: [s, [X(14), Y(-0.3)], [X(22), Y(-0.75)]] };
      case "lift":
        return { pts: [s, [X(20), Y(-0.25)], [X(4), Y(-0.82)]] };
      case "wave":
        return { pts: [s, [X(16), Y(-0.2)], [X(30 + 10 * Math.sin(opts.wv || 0)), Y(-0.62)]] };
      case "point":
        return { pts: [s, [X(28), Y(-0.02)], [X(62), Y(-0.1)]], finger: true };
      case "reach":
        return { pts: [s, [X(42), Y(-0.12)], [X(82), Y(-0.5)]] };
      case "hip":
        return { pts: [s, [X(22), Y(0.3)], [tcx + side * T.a * 0.95, torsoBot - 0.3 * HH]] };
      case "cheek":
        return { pts: [s, [X(16), Y(0.05)], [cx + side * (a + 2 * u), hc + 0.25 * b]] };
      case "temple":
        return { pts: [s, [X(26), Y(0.05)], [cx + side * (a + 16 * u), hc - 0.1 * HH]] };
      case "clasp":
        return { pts: [s, [X(2), Y(0.4)], [tcx - side * 0.12 * T.a, torsoBot - 0.34 * HH]], front: true };
      default:
        return { pts: [s, [X(4), Y(0.48)], [X(3), chin + 1.04 * HH * reachK]] };
    }
  };
  const arms = [arm(-1, L), arm(1, R)],
    armW = 5.4 * u * limb,
    bareArm = top.sleeves !== "long",
    sleeveCol = top.kind === "vest" || top.kind === "suit" ? top.color2 : top.color;
  const drawArm = (A) => {
    const cv = curve(A.pts[0], A.pts[1], A.pts[2]);
    p.band(cv, bareArm ? skin : sleeveCol, armW, 1.4 * u, "round");
    if (bareArm && top.sleeves === "short") p.band(cv.slice(0, 5), sleeveCol, armW * 1.12, 1.4 * u, "round");
    const [hx, hy] = A.pts[2];
    if (S.hands === "dot") p.dot(hx, hy, 5.5 * u);
    else p.ell(hx, hy, 5.8 * u * limb ** 0.5, 5.4 * u * limb ** 0.5, skin, 1.8 * u);
    if (A.finger) {
      const dx = hx - A.pts[1][0],
        dy = hy - A.pts[1][1],
        l = Math.hypot(dx, dy) || 1;
      p.band(
        [
          [hx, hy],
          [hx + (dx / l) * 15 * u, hy + (dy / l) * 15 * u],
        ],
        skin,
        3.2 * u,
        1.2 * u,
        "round",
      );
    }
  };
  // hair behind the body / hood
  if (top.kind === "hoodie") p.poly(ellPts(cx, chin + 0.05 * HH, 0.8 * T.a, 0.32 * HH, 0, 360, 0, 28), mul(top.color, [0.88, 0.88, 0.92]), ow * 0.9);
  arms.forEach((A) => {
    if (!A.front) drawArm(A);
  });
  const pc = bot.color;
  if (dress) {
    const hem = top.hem ?? 0.55,
      D = { a: T.a * (top.flare ?? 1.3), b: 0.5 * (sole - hem * HH - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(cx, sole - hem * HH - D.b, D);
    p.gradFill(dp, top.color, mul(top.color, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    if (top.stripe)
      p.clip(dp, () => {
        for (let i = 0; i < 9; i++)
          p.band(
            [
              [cx - 1.5 * D.a, chin + i * 0.2 * HH],
              [cx + 1.5 * D.a, chin + i * 0.2 * HH],
            ],
            top.stripe,
            0.07 * HH,
            0,
          );
      });
  } else if (skirt) {
    const y0 = torsoBot - 0.22 * HH,
      y1 = torsoBot + (bot.len ?? 0.55) * HH,
      w0 = T.a * 0.95,
      w1 = T.a * (bot.flare ?? 1.35);
    const sk = [
      [tcx - w0, y0],
      [tcx + w0, y0],
      [tcx + w1, y1],
      [tcx, y1 + 0.03 * HH],
      [tcx - w1, y1],
    ];
    p.gradFill(sk, pc, mul(pc, SH_CLOTH), light);
    p.poly(sk, null, ow * 0.8);
  } else p.ell(tcx, torsoBot - 0.1 * HH, 0.8 * T.a, 0.24 * HH, bot.kind === "none" ? skin : pc, ow * 0.8);
  p.gradFill(tp, top.color, mul(top.color, SH_CLOTH), light);
  p.clip(tp, () => {
    if (top.stripe && !dress)
      for (let i = 0; i < 8; i++)
        p.band(
          [
            [tcx - 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
            [tcx + 1.5 * T.a, chin + (0.05 + i * 0.17) * HH],
          ],
          top.stripe,
          0.075 * HH,
          0,
        );
    if (top.kind === "sweater")
      p.band(
        [
          [tcx - 1.5 * T.a, torsoBot - 0.1 * HH],
          [tcx + 1.5 * T.a, torsoBot - 0.1 * HH],
        ],
        mul(top.color, [0.82, 0.82, 0.86]),
        0.14 * HH,
        1.4 * u,
      );
    if (["jacket", "suit", "vest", "shirt"].includes(top.kind))
      p.stroke(
        [
          [tcx, chin + 0.12 * HH],
          [tcx, torsoBot - 0.1 * HH],
        ],
        1.5 * u,
        mul(top.color, [0.6, 0.6, 0.66]),
      );
    if (top.kind === "hoodie") {
      p.stroke(curve([tcx - 0.7 * T.a, chin + 0.2 * HH], [tcx, chin + 0.42 * HH], [tcx + 0.7 * T.a, chin + 0.2 * HH]), 2 * u, mul(top.color, [0.6, 0.6, 0.66]));
    }
    if (top.kind === "tunic")
      p.band(
        [
          [tcx - 1.4 * T.a, torsoBot - 0.24 * HH],
          [tcx + 1.4 * T.a, torsoBot - 0.24 * HH],
        ],
        top.belt || "#e2c27a",
        0.05 * HH,
        1.2 * u,
      );
    if (bot.belt && !dress && !skirt)
      p.band(
        [
          [tcx - 1.4 * T.a, torsoBot - 0.2 * HH],
          [tcx + 1.4 * T.a, torsoBot - 0.2 * HH],
        ],
        bot.belt,
        0.05 * HH,
        1.2 * u,
      );
    if (!dress && !skirt)
      p.stroke(
        [
          [tcx, torsoBot - 0.1 * HH],
          [tcx, torsoBot + 0.1 * HH],
        ],
        1.4 * u,
        mul(bot.color, [0.6, 0.6, 0.66]),
      ); // seat seam
  });
  p.inkRing(tp, ow, thick);
  for (const e of S.extras) {
    const name = typeof e === "string" ? e : e.kind,
      col = (typeof e === "object" && e.color) || "#c8313a";
    if (name === "scarf") {
      p.stroke(curve([tcx - 0.8 * T.a, chin + 0.0 * HH], [tcx, chin - 0.1 * HH], [tcx + 0.8 * T.a, chin + 0.0 * HH], 16), 13 * u + 4);
      p.stroke(curve([tcx - 0.8 * T.a, chin], [tcx, chin - 0.1 * HH], [tcx + 0.8 * T.a, chin], 16), 13 * u, col);
      p.band(
        [
          [tcx + 0.3 * T.a, chin + 0.04 * HH],
          [tcx + 0.34 * T.a, chin + 0.62 * HH],
        ],
        col,
        12 * u,
        1.6 * u,
        "butt",
      );
    }
    if (name === "apron") {
      p.stroke(
        [
          [tcx - 0.8 * T.a, torsoBot - 0.3 * HH],
          [tcx + 0.8 * T.a, torsoBot - 0.3 * HH],
        ],
        3 * u,
        col,
      );
      for (const s of [-1, 1])
        p.poly(
          [
            [tcx, torsoBot - 0.3 * HH],
            [tcx + s * 18 * u, torsoBot - 0.2 * HH],
            [tcx + s * 8 * u, torsoBot - 0.05 * HH],
          ],
          col,
          1.6 * u,
        );
    }
    if (name === "cape")
      p.poly(
        [
          [tcx - 0.9 * T.a, chin + 0.05 * HH],
          [tcx + 0.9 * T.a, chin + 0.05 * HH],
          [tcx + 1.3 * T.a, torsoBot + 0.5 * HH],
          [tcx - 1.3 * T.a, torsoBot + 0.5 * HH],
        ],
        col,
        2.4 * u,
      );
  }
  arms.forEach((A) => {
    if (A.front) drawArm(A);
  });
  // head
  const [cpx, cpy] = rotAbout([cx, chin], rad(tilt), [cx, hipY]),
    Ah = tilt + headTilt;
  p.rot = Ah ? [rad(Ah), cx, chin, cpx - cx, cpy - chin] : null;
  for (const s of [-1, 1]) {
    const ex = cx + s * a * 0.97,
      ey = hc + 0.1 * b,
      k = Math.max(0.7, F.ears);
    p.ell(ex, ey, 7 * u * k, 11 * u * k, skin, 2 * u);
  }
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, a);
  p.inkRing(hp, ow, thick);
  const crown = hc - b,
    cut = (k) => hc + k * b;
  const hairShapes = [],
    late = [],
    back = [];
  const cap = (k, g = 1.045, scal = true) => {
    const arc = hairCap(hp, cx, hc, cut(k), g);
    return scal ? scallop(arc, u, 8, 4) : arc;
  };
  switch (style) {
    case "short":
    case "side":
    case "slick":
    case "swept":
    case "quiff":
    case "receding":
    case "middle":
      hairShapes.push(cap(0.82));
      break;
    case "crown":
      hairShapes.push(cap(0.82));
      for (let i = 0; i < 9; i++) {
        const t = rad(204 + i * 16.5);
        hairShapes.push(ellPts(cx + Math.cos(t) * 0.95 * a, hc + Math.sin(t) * 1.06 * b, 0.21 * a, 0.15 * a, 0, 360, 264 + i * 16.5, 14));
      }
      break;
    case "curtains":
    case "fringe":
      hairShapes.push(rrect(cx - 1.12 * a, hc - 1.04 * b, cx + 1.12 * a, hc + (S.hair.length ?? 1.1) * b, 0.5 * a));
      break;
    case "wavy": {
      const L = S.hair.length ?? 1.5;
      hairShapes.push(
        rrect(cx - a, hc - 1.04 * b, cx + a, hc + L * b, 0.5 * a),
        ...[-1, 1].flatMap((s) =>
          Array.from({ length: 5 }, (_, i) => ellPts(cx + s * (1.04 + 0.06 * (i % 2)) * a, hc - 0.5 * b + ((i * (L + 0.45)) / 4) * b, 0.32 * a, 0.3 * b, 0, 360, 0, 16)),
        ),
      );
      break;
    }
    case "wild":
      hairShapes.push(
        Array.from({ length: 64 }, (_, i) => {
          const t = (i / 64) * Math.PI * 2,
            r = i % 2 ? 1.12 : 1.4 + 0.12 * Math.sin(i * 2.3);
          return [cx + Math.cos(t) * r * a, hc - 0.1 * b + Math.sin(t) * r * 0.92 * b];
        }),
      );
      break;
    case "buzz":
      hairShapes.push(cap(0.7, 1.015, false));
      break;
    case "curly": {
      hairShapes.push(cap(0.7, 1.02, false));
      for (let i = 0; i < 15; i++) {
        const t = rad(165 + i * 15);
        hairShapes.push(ellPts(cx + Math.cos(t) * 1.03 * a, hc + Math.sin(t) * 1.0 * b, 0.23 * a, 0.2 * a, 0, 360, 0, 14));
      }
      break;
    }
    case "afro":
      hairShapes.push(ellPts(cx, hc - 0.15 * b, 1.4 * a, 1.32 * b, 0, 360, 0, 36));
      break;
    case "spiky": {
      hairShapes.push(cap(0.65, 1.03, false));
      for (let i = 0; i < 7; i++) {
        const t = rad(200 + i * 23);
        hairShapes.push([
          [cx + Math.cos(t - 0.15) * a, hc + Math.sin(t - 0.15) * b],
          [cx + Math.cos(t) * 1.34 * a, hc + Math.sin(t) * 1.4 * b],
          [cx + Math.cos(t + 0.15) * a, hc + Math.sin(t + 0.15) * b],
        ]);
      }
      break;
    }
    case "tuft":
      hairShapes.push(cap(-0.2, 1.03, false));
      break;
    case "baldsides":
      for (const s of [-1, 1]) back.push(ellPts(cx + s * 0.98 * a, hc - 0.12 * b, 0.24 * a, 0.36 * b, 0, 360, 0, 16));
      break;
    case "bun":
      hairShapes.push(cap(0.82));
      hairShapes.push(ellPts(cx, hc - 0.55 * b, 0.34 * a, 0.3 * a, 0, 360, 0, 20));
      break;
    case "pony":
      hairShapes.push(cap(0.82));
      hairShapes.push(ellPts(cx, hc + 0.75 * b, 0.2 * a, 0.95 * b, 0, 360, 0, 22));
      break;
    case "bob":
      hairShapes.push(rrect(cx - 1.08 * a, hc - 0.95 * b, cx + 1.08 * a, hc + 0.95 * b, 0.5 * a));
      break;
    case "long":
      late.push(rrect(cx - 1.1 * a, hc - 0.95 * b, cx + 1.1 * a, hc + 2.4 * b, 0.55 * a));
      break;
    case "scarf":
      hairShapes.push(ellPts(cx, hc, a * 1.1, b * 1.12, 0, 360, 0, 40));
      break;
    default:
      break; // bald
  }
  if (back.length) union(p, back, hairCol, ow * 0.85);
  if (hairShapes.length) union(p, hairShapes, hairCol, ow * 0.85);
  if (late.length) {
    union(p, late, hairCol, ow * 0.85);
    p.stroke(
      [
        [cx, hc - 0.3 * b],
        [cx, hc + 2 * b],
      ],
      1.5 * u,
      mul(hairCol, [0.7, 0.7, 0.75]),
    );
  }
  if (style === "bald" || style === "baldsides" || style === "tuft") p.stroke(ellPts(cx + 0.3 * a, hc - 0.66 * b, 0.25 * a, 0.14 * b, 190, 300, 0, 12), 4 * u, "#ffffff77");
  if (style === "tuft")
    for (const k of [-1, 0, 1])
      p.stroke(curve([cx + k * 9 * u, crown + 3 * u], [cx + k * 14 * u + 4 * u, crown - 14 * u], [cx + k * 20 * u + 8 * u, crown - 12 * u], 8), 2.8 * u, hairCol);
  if (hairShapes.length || late.length) {
    p.stroke(ellPts(cx, hc - 0.55 * b, 0.22 * a, 0.12 * b, 20, 340, 0, 18), 1.4 * u, mul(hairCol, [0.62, 0.62, 0.68]));
    p.stroke(ellPts(cx + 0.3 * a, hc - 0.8 * b, 0.28 * a, 0.1 * b, 200, 300, 0, 14), 3 * u, "#ffffff55");
  }
  if (style === "pony") p.dot(cx, hc + 0.2 * b, 4.2 * u, "#e2453c");
  // hats from behind
  const hatK = opts.noHat ? "none" : S.hat.kind,
    hcol = S.hat.color,
    hh = (k) => crown + k * HH;
  if (hatK === "cap") {
    union(p, [hairCap(hp, cx, hc, hh(0.38), 1.07)], hcol, ow * 0.85);
    p.band(
      [
        [cx - 0.35 * a, hh(0.34)],
        [cx + 0.35 * a, hh(0.34)],
      ],
      mul(hcol, [0.7, 0.7, 0.74]),
      0.05 * HH,
      1.2 * u,
    );
    p.dot(cx, hh(0.12), 3 * u, mul(hcol, [1.2, 1.2, 1.2]));
  }
  if (hatK === "beanie") {
    union(p, [hairCap(hp, cx, hc, hh(0.46), 1.09), ellPts(cx, hh(-0.04), 7 * u, 7 * u, 0, 360, 0, 12)], hcol, ow * 0.85);
    p.band(
      [
        [cx - a, hh(0.4)],
        [cx + a, hh(0.4)],
      ],
      mul(hcol, [0.84, 0.84, 0.88]),
      0.1 * HH,
      1.6 * u,
    );
  }
  if (hatK === "flat") union(p, [hairCap(hp, cx, hc, hh(0.3), 1.08), ellPts(cx, hh(0.3), 1.05 * a, 0.06 * HH, 0, 360, 0, 24)], hcol, ow * 0.85);
  if (hatK === "tophat") {
    union(p, [rrect(cx - 0.78 * a, hh(-0.65), cx + 0.78 * a, hh(0.2), 4 * u), ellPts(cx, hh(0.22), 1.25 * a, 0.08 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
    p.band(
      [
        [cx - 0.78 * a, hh(0.1)],
        [cx + 0.78 * a, hh(0.1)],
      ],
      "#c8313a",
      0.08 * HH,
      1.4 * u,
    );
  }
  if (hatK === "bowler") {
    union(p, [ellPts(cx, hh(0.12), 0.92 * a, 0.34 * HH, 180, 360, 0, 24), ellPts(cx, hh(0.15), 1.28 * a, 0.065 * HH, 0, 360, 0, 28)], hcol, ow * 0.85);
    p.stroke(ellPts(cx, hh(0.08), 0.9 * a, 0.03 * HH, 10, 170, 0, 16), 3 * u, mul(hcol, [1.7, 1.7, 1.7]));
  }
  if (hatK === "chef")
    union(
      p,
      [rrect(cx - 0.8 * a, hh(-0.1), cx + 0.8 * a, hh(0.28), 4 * u), ...[-1, 0, 1].map((k) => ellPts(cx + k * 0.5 * a, hh(-0.28), 0.5 * a, 0.24 * HH, 0, 360, 0, 18))],
      hcol,
      ow * 0.85,
    );
  for (const e of S.extras) {
    const name = typeof e === "string" ? e : e.kind;
    if (name === "rollers")
      for (const [dx, dy] of [
        [-40, -46],
        [-16, -58],
        [14, -58],
        [39, -46],
        [-55, -22],
        [55, -22],
        [-30, -6],
        [30, -6],
      ]) {
        p.poly(rrect(cx + dx * u - 13 * u, hc + dy * u - 8 * u, cx + dx * u + 13 * u, hc + dy * u + 8 * u, 7 * u), (typeof e === "object" && e.color) || "#8fd4d0", 2.6 * u);
      }
    if (name === "bow")
      for (const s of [-1, 1])
        p.poly(
          [
            [cx, hc - 0.9 * b],
            [cx + s * 22 * u, hc - 1.04 * b],
            [cx + s * 22 * u, hc - 0.78 * b],
          ],
          (typeof e === "object" && e.color) || "#c8313a",
          1.8 * u,
        );
  }
  p.rot = null;
  if (opts.after) opts.after(p, { ...ctx, tcx, T, hp });
};

export const hash = (i, k) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const HANDS = ["fist", "open", "point", "thumb", "victory", "flat", "hold"];

const SMILES = { smile: 1, smirk: 0.6, smileWide: 1, grin: 1, laugh: 1.2, lick: 0.7, frown: -0.8, wave: -0.7, teeth: -0.6 },
  CLOSED_MOUTHS = { grin: "smileWide", laugh: "smileWide", teeth: "wave" };

function faceFor(expr, opts) {
  const X = FACE[expr] || FACE.neutral;
  if (!opts.mouthShape) return X;
  const base = FACE[expr.replace(/^o_/, "")] || X;
  if (opts.mouthShape === "X") return { ...base, mouth: CLOSED_MOUTHS[base.mouth] || base.mouth };
  return { ...base, mouth: "v_" + opts.mouthShape + (SMILES[base.mouth] || 0) };
}

const MOUTHS = {
  // half width, rise of the top lip, drop of the bottom lip, teeth, tongue (all in u)
  A: [10, 2.5, 10.5, 3, 1],
  E: [11.5, 2, 6.2, 3, 0.6],
  I: [10.5, 1.8, 3, 9, 0],
  O: [6.4, 4.6, 7, 0, 0.5],
  U: [4.2, 3, 4.2, 0, 0],
  F: [8.5, 1.5, 2.2, 0, 0],
};

export function spokenMouth(p, kind, mx, my, u, k) {
  const s = kind[2],
    g = +kind.slice(3) || 0;
  if (s === "M") {
    p.stroke(curve([mx - 8 * u * k, my - g * 1.6 * u], [mx, my + g * 1.8 * u], [mx + 8 * u * k, my - g * 1.6 * u], 8), 4.4 * u);
    return;
  }
  const [w0, up, dn, teeth, tongue] = MOUTHS[s] || MOUTHS.E,
    rounded = s === "O" || s === "U",
    w = w0 * (rounded ? 1 : 1 + 0.12 * g) * u * k,
    c = rounded ? 0 : -g * 2.2 * u,
    n = 26,
    upper = [],
    lower = [];
  for (let i = 0; i <= n; i++) {
    const t = -1 + (2 * i) / n,
      e = Math.sqrt(Math.max(0, 1 - t * t)),
      b = Math.abs(t) ** 1.8 * c;
    upper.push([mx + t * w, my + b - up * u * e]);
    lower.push([mx + t * w, my + b + dn * u * (rounded ? e : e ** 0.8)]);
  }
  const sh = [...upper, ...[...lower].reverse()];
  p.poly(sh, MOUTH, 0);
  p.clip(sh, () => {
    if (tongue) p.ell(mx + u, my + dn * u * 0.95, w * 0.62, dn * u * 0.42, TONGUE, 0);
    if (teeth) p.poly([...upper, ...[...upper].reverse().map(([x, y]) => [x, y + teeth * u])], WHITE, 0);
  });
  p.poly(sh, null, 2.8 * u);
  if (s === "I")
    p.stroke(
      [
        [mx - w * 0.8, my + 0.7 * u],
        [mx + w * 0.8, my + 0.7 * u],
      ],
      1.3 * u,
    );
  if (s === "F")
    p.poly(
      [
        [mx - w * 0.62, my - 1.6 * u],
        [mx + w * 0.62, my - 1.6 * u],
        [mx + w * 0.55, my + 2.6 * u],
        [mx - w * 0.55, my + 2.6 * u],
      ],
      WHITE,
      1.6 * u,
    );
}

const along = (angle, s, l) => [s * Math.sin(rad(angle)) * l, Math.cos(rad(angle)) * l];

function jointedArm(pose, side, s, HH, reachK) {
  const sum = pose.shoulder + (pose.elbow || 0),
    spread = Math.sin(rad(pose.shoulder)) + Math.sin(rad(sum)),
    room = (side * spread > 0 ? 505 - s[0] : s[0] - 95) / Math.max(0.01, Math.abs(spread)),
    L = Math.min(0.47 * HH * reachK, room),
    /* never past the card edge */ [a, b] = along(pose.shoulder, side, L),
    [c, d] = along(pose.shoulder + (pose.elbow || 0), side, L),
    e = [s[0] + a, s[1] + b];
  return { pts: [s, e, [e[0] + c, e[1] + d]], jointed: true, hand: pose.hand, front: !!pose.front };
}

/** hand at (x, y) pointing along (dx, dy); s = which side the thumb is on */
function drawHand(p, name, x, y, dx, dy, s, u, skin, k = 1) {
  const l = Math.hypot(dx, dy) || 1,
    X = dx / l,
    Y = dy / l,
    r = 6.4 * u * k,
    N = (a, b) => [x + X * a * r - Y * s * b * r, y + Y * a * r + X * s * b * r],
    finger = (pts, w = 0.5) =>
      p.band(
        pts.map(([a, b]) => N(a, b)),
        skin,
        w * r,
        1.5 * u,
        "round",
      ),
    palm = (a = 1, b = 0.95) =>
      p.poly(
        Array.from({ length: 20 }, (_, i) => {
          const t = (i / 20) * 6.2832;
          return N(0.35 + Math.cos(t) * a, Math.sin(t) * b);
        }),
        skin,
        1.7 * u,
      ),
    line = (pts) =>
      p.stroke(
        pts.map(([a, b]) => N(a, b)),
        1.2 * u,
        mul(skin, [0.62, 0.46, 0.44]),
      );
  if (name === "open") {
    for (const [a, b, c, d] of [
      [0.9, -0.6, 2.2, -1.25],
      [1.2, -0.2, 2.65, -0.42],
      [1.2, 0.25, 2.6, 0.42],
    ])
      finger([
        [a, b],
        [c, d],
      ]);
    finger(
      [
        [0.2, 0.7],
        [1.0, 1.7],
      ],
      0.52,
    );
    palm();
  } else if (name === "flat") {
    finger(
      [
        [0.2, 0.6],
        [0.9, 1.3],
      ],
      0.5,
    );
    p.poly([N(-0.5, -0.8), N(1.2, -0.85), N(2.5, -0.5), N(2.65, 0), N(2.3, 0.55), N(0.6, 0.85), N(-0.5, 0.75)], skin, 1.7 * u);
    line([
      [1.1, 0.05],
      [2.2, 0.02],
    ]);
  } else if (name === "point") {
    finger(
      [
        [0.8, 0.35],
        [3.0, 0.4],
      ],
      0.5,
    );
    palm();
    line([
      [1.2, -0.55],
      [0.7, -0.5],
    ]);
    line([
      [1.3, -0.1],
      [0.8, -0.08],
    ]);
    finger(
      [
        [0.3, 0.5],
        [1.0, 0.75],
      ],
      0.42,
    );
  } else if (name === "victory") {
    finger(
      [
        [0.8, 0.3],
        [2.8, 0.85],
      ],
      0.48,
    );
    finger(
      [
        [0.9, -0.2],
        [2.9, -0.5],
      ],
      0.48,
    );
    palm();
    finger(
      [
        [0.2, 0.55],
        [0.9, 0.1],
      ],
      0.42,
    );
  } else if (name === "thumb") {
    p.band([N(0.3, 0.2), [N(0.3, 0)[0], N(0.3, 0)[1] - 2.1 * r]], skin, 0.56 * r, 1.5 * u, "round");
    palm(1.05, 0.95);
    for (const b of [-0.45, 0, 0.45])
      line([
        [0.75, b],
        [1.3, b],
      ]);
  } else if (name === "hold") {
    palm(0.95, 1.05);
    for (const b of [-0.55, -0.05, 0.45])
      finger(
        [
          [0.95, b],
          [0.3, b + 0.05],
        ],
        0.3,
      );
  } else {
    palm(1, 1);
    line([
      [1.2, -0.4],
      [0.7, -0.4],
    ]);
    line([
      [1.3, 0.05],
      [0.8, 0.05],
    ]);
    finger(
      [
        [0.1, 0.65],
        [0.9, 0.5],
      ],
      0.4,
    );
  }
}

/** jointed arm and / or a shaped hand. c: { u, limb, sleeve, skin, sleeves, S } */
function drawJointedArm(p, A, side, c, hand) {
  const { u, limb } = c,
    w = 5.4 * u * limb,
    [a, e, h] = A.pts,
    bare = c.sleeves !== "long",
    pts = A.jointed
      ? [
          a,
          [(a[0] + 3 * e[0]) / 4, (a[1] + 3 * e[1]) / 4],
          [e[0] * 0.94 + (a[0] + h[0]) * 0.03, e[1] * 0.94 + (a[1] + h[1]) * 0.03],
          [(h[0] + 3 * e[0]) / 4, (h[1] + 3 * e[1]) / 4],
          h,
        ]
      : curve(a, e, h);
  p.band(pts, bare ? c.skin : c.sleeve, w, 1.4 * u, "round");
  if (bare && c.sleeves === "short") p.band(A.jointed ? pts.slice(0, 2) : pts.slice(0, 5), c.sleeve, w * 1.12, 1.4 * u, "round");
  if (!bare) {
    const dx = h[0] - e[0],
      dy = h[1] - e[1],
      l = Math.hypot(dx, dy) || 1;
    p.stroke(
      [
        [h[0] - (dx / l) * 5 * u - (dy / l) * 4.6 * u * limb, h[1] - (dy / l) * 5 * u + (dx / l) * 4.6 * u * limb],
        [h[0] - (dx / l) * 5 * u + (dy / l) * 4.6 * u * limb, h[1] - (dy / l) * 5 * u - (dx / l) * 4.6 * u * limb],
      ],
      1.5 * u,
    );
  }
  drawHand(p, A.hand || hand || "fist", h[0], h[1], h[0] - e[0], h[1] - e[1], side, u, c.skin, limb ** 0.5);
}

const halfLeg = (legsL, HH, u) => (legsL + 0.12 * HH - 10.5 * u) / 2;

const legDrop = (q, L) => L * (1 - (q.shorten || 0)) * Math.cos(rad(q.hip || 0)) + L * Math.cos(rad((q.hip || 0) - (q.knee || 0)));

/** leg length the body should use so the lowest foot touches the ground */
function legLength(opts, legsL, HH, u) {
  if (!opts.legs) return legsL + (opts.jump || 0) * HH;
  const L = halfLeg(legsL, HH, u);
  return Math.max(0.02 * HH, ...opts.legs.map((q) => legDrop(q, L))) + 10.5 * u - 0.12 * HH + (opts.jump || 0) * HH;
}

/** one jointed leg; seen from the front s = -1 left, 1 right */
function drawLeg(p, q, s, fromSide, c) {
  const { u, limb, S } = c,
    L = halfLeg(c.legsL, c.HH, u),
    hx = c.hx,
    hy = c.hipY,
    f = fromSide ? 1 : s,
    [a, b] = along(q.hip || 0, f, L * (1 - (q.shorten || 0))),
    n = [hx + a, hy + b],
    [e, g] = along((q.hip || 0) - (q.knee || 0), f, L),
    ay = [n[0] + e, n[1] + g],
    W = 6.4 * u * limb,
    pts = [[hx, hy], [(hx + 3 * n[0]) / 4, (hy + 3 * n[1]) / 4], n, [(ay[0] + 3 * n[0]) / 4, (ay[1] + 3 * n[1]) / 4], ay];
  const dim = c.far ? [0.8, 0.8, 0.84] : [1, 1, 1];
  p.band(pts, mul(c.legCol, dim), W, 1.5 * u, "round");
  if (S.bottom.kind === "shorts") p.band(pts.slice(0, 3), mul(S.bottom.color, dim), W * 1.32, 1.5 * u, "round");
  const slope = fromSide ? (q.foot ?? ((q.hip || 0) - (q.knee || 0)) * -0.75) : 0,
    r0 = p.rot,
    fx = ay[0],
    fy = ay[1] + 4 * u;
  if (slope && !r0) p.rot = [rad(slope), fx, ay[1]];
  drawShoe(p, S.shoes.kind, fx, fy, fromSide ? 1 : c.side || s, u, mul(S.shoes.color, dim), c.skin);
  p.rot = r0;
}
