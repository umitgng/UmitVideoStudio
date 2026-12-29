// Effect cards: each draws with the pen on a card of its own. t = seconds or growth 0..1.
import { INK, WHITE, rad } from "./pen.js";

export const fxNote = (p, kind, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke(
    [
      [110, 190],
      [110, 40],
    ],
    14,
  );
  if (kind === 0)
    p.poly(
      [
        [110, 40],
        [170, 70],
        [170, 110],
        [110, 82],
      ],
      col,
      8,
    );
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke(
      [
        [186, 160],
        [186, 20],
      ],
      14,
    );
    p.poly(
      [
        [110, 40],
        [186, 20],
        [186, 50],
        [110, 70],
      ],
      col,
      8,
    );
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p, t, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250,
    e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)),
      ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly(
      [
        [c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)],
        [c + ra * Math.cos(a), c + ra * Math.sin(a)],
        [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)],
      ],
      col,
      Math.max(3, 8 * (1 - t)),
    );
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p, t) => {
  const c = 400,
    size = 800,
    rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff",
    deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18),
      d = 120 + 380 * t,
      y = size - 160 + d * Math.sin(a) + 520 * t * t,
      r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p, t) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55),
      d = 40 + 70 * t,
      r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p, t) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2,
      x = 210 + 150 * Math.cos(a),
      y = 110 + 40 * Math.sin(a),
      pts = [];
    for (let k = 0; k < 10; k++) {
      const r = k % 2 ? 14 : 34,
        b = rad(k * 36 - 90);
      pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]);
    }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p, seed) => {
  const blobs = [
    [150, 190, 80],
    [250, 150, 105],
    [360, 160, 95],
    [450, 195, 70],
    [300, 210, 90],
  ];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

// Shared effect cards (dust, leaves, drips, sleep Z, wood chips)
export const fxZ = (p, t) => {
  const g = p.g;
  g.save();
  g.font = "900 120px 'Archivo Black', sans-serif";
  g.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t + i / 3) % 1,
      x = 220 + i * 70 + Math.sin(k * 6) * 20,
      y = 700 - k * 500,
      s = 0.5 + k * 0.7;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.globalAlpha = Math.min(1, (1 - k) * 2.5);
    g.lineWidth = 16;
    g.strokeStyle = INK;
    g.strokeText("Z", 0, 0);
    g.fillStyle = "#ffffff";
    g.fillText("Z", 0, 0);
    g.restore();
  }
  g.restore();
};

/** falling leaf */
export const fxLeaf = (p, col) => {
  p.poly(
    [
      [300, 380],
      [420, 470],
      [300, 620],
      [180, 470],
    ],
    col,
    14,
  );
  p.stroke(
    [
      [300, 400],
      [300, 600],
    ],
    8,
  );
};

/** dust cloud puff (k 0..1 growth) */
export const fxDust = (p, k, col = "#e8dcc4") => {
  const g = p.g;
  g.save();
  g.globalAlpha = Math.max(0, 1 - k * k);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2,
      r = 90 + 150 * k;
    p.ell(300 + Math.cos(a) * r, 520 + Math.sin(a) * r * 0.6, 120 + 60 * k, 100 + 50 * k, col, 12);
  }
  p.ell(300, 520, 170 + 110 * k, 140 + 80 * k, col, 0);
  g.restore();
};

export const fxDrip = (p) => p.ell(300, 500, 40, 64, "#9fd4ff", 10);
