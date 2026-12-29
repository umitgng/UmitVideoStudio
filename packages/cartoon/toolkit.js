// What the places are built from: blocks, tubes, balls, rooms, windows, tables, signs, trees. Everything is code, nothing is loaded.
import * as THREE from "three";
import { planks } from "./paint.js";

/** The toolkit for one stage. signs: { "BAKERY": "FIRIN" } puts other words on the signs. */
export const createToolkit = ({ add, toon, flat, canvasTex, texM, materials: M, signs = {} }) => {
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const paints = {},
    dayNights = [],
    noShadow = { cast: false };
  const paint = (c) => paints[c] || (paints[c] = toon({ color: c }));
  /** self-lit colour that changes between day and night */
  const dayNight = (day, night, o = {}) => {
    const m = new THREE.MeshBasicMaterial({ color: day, ...o });
    dayNights.push([m, new THREE.Color(day), new THREE.Color(night)]);
    return m;
  };
  const block = (g, w, h, d, m, x, y, z, o) => add(box(w, h, d), typeof m === "string" ? paint(m) : m, x, y, z, g, o);
  const tube = (g, r, h, m, x, y, z, r2 = r) => add(new THREE.CylinderGeometry(r, r2, h, 14), typeof m === "string" ? paint(m) : m, x, y, z, g);
  const ball = (g, r, m, x, y, z, s) => {
    const q = add(new THREE.SphereGeometry(r, 16, 12), typeof m === "string" ? paint(m) : m, x, y, z, g);
    if (s) q.scale.set(...s);
    return q;
  };
  const pattern = (w, h, fn) => {
    const t = canvasTex(w, h, fn);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const cover = (t, u, v, o = {}) => {
    const q = t.clone();
    q.wrapS = q.wrapT = THREE.RepeatWrapping;
    q.repeat.set(u, v);
    q.needsUpdate = true;
    return flat(q, o);
  };
  const dim = (c, k) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();
  const wallpaper = (a, b, kind) =>
    pattern(256, 256, (g) => {
      g.fillStyle = a;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = b;
      if (kind === "stripes") for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 26, 256);
      else if (kind === "dots")
        for (let y = 0; y < 4; y++)
          for (let x = 0; x < 4; x++) {
            g.beginPath();
            g.arc(x * 64 + (y % 2) * 32 + 16, y * 64 + 32, 8, 0, 7);
            g.fill();
          }
      else if (kind === "tiles")
        for (let i = 0; i <= 4; i++) {
          g.fillRect(i * 64 - 2, 0, 4, 256);
          g.fillRect(0, i * 64 - 2, 256, 4);
        }
    });
  const checker = (a, b) =>
    pattern(256, 256, (g) => {
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = (x + y) % 2 ? a : b;
          g.fillRect(x * 128, y * 128, 128, 128);
        }
      g.strokeStyle = "rgba(40,20,40,.45)";
      g.lineWidth = 3;
      g.strokeRect(0, 0, 256, 256);
      g.strokeRect(128, -9, 999, 999);
      g.strokeRect(-9, 128, 999, 999);
    });
  /** room shell: back wall, two side walls, floor, skirting */
  const room = (g, { width = 10, height = 3.4, wall = "#e8d4a8", paper, panel, floor, depth = 9 } = {}) => {
    const dm = (w) => (paper ? cover(paper, w / 1.6, height / 1.6) : paint(wall)),
      z0 = -2.6;
    block(g, width, height, 0.16, dm(width), 0, height / 2, z0 - 0.08, noShadow);
    for (const s of [-1, 1]) {
      const m = add(new THREE.PlaneGeometry(depth, height), dm(depth), (s * width) / 2, height / 2, z0 + depth / 2, g, noShadow);
      m.rotation.y = (-s * Math.PI) / 2;
    }
    const f = add(new THREE.PlaneGeometry(width, depth), floor || texM(planks(31), width / 2, depth / 2), 0, 0, z0 + depth / 2, g, noShadow);
    f.rotation.x = -Math.PI / 2;
    const tv = add(new THREE.PlaneGeometry(width, depth), paint(dim(wall, 0.92)), 0, height, z0 + depth / 2, g, noShadow);
    tv.rotation.x = Math.PI / 2;
    if (panel) {
      block(g, width, 1.05, 0.05, panel, 0, 0.525, z0 + 0.03, noShadow);
      block(g, width, 0.06, 0.09, dim(panel, 0.75), 0, 1.07, z0 + 0.05, noShadow);
    }
    block(g, width, 0.13, 0.07, dim(panel || wall, 0.62), 0, 0.065, z0 + 0.05, noShadow);
    block(g, width, 0.1, 0.1, dim(wall, 0.8), 0, height - 0.05, z0 + 0.05, noShadow);
  };
  /** window with a little view; the glass turns dark at night */
  const windowAt = (g, x, y, w = 1.3, h = 1.2, curtain = null, z = -2.6) => {
    block(g, w, h, 0.04, dayNight("#a8dcf4", "#1c2452"), x, y, z + 0.02, noShadow);
    ball(g, 0.13, dayNight("#fff2a0", "#f4f0d8"), x + w * 0.25, y + h * 0.25, z + 0.04, [1, 1, 0.1]).castShadow = false;
    for (const s of [-1, 1]) {
      block(g, 0.09, h + 0.14, 0.12, "#f4ecd8", x + (s * w) / 2, y, z + 0.05);
      block(g, w + 0.14, 0.09, 0.12, "#f4ecd8", x, y + (s * h) / 2, z + 0.05);
    }
    block(g, 0.05, h, 0.08, "#f4ecd8", x, y, z + 0.05);
    block(g, w + 0.3, 0.07, 0.26, "#e4d8bc", x, y - h / 2 - 0.06, z + 0.12);
    if (!curtain) return;
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) tube(g, 0.085, h + 0.5, i % 2 ? curtain : dim(curtain, 0.88), x + s * (w / 2 + 0.02 + i * 0.13), y - 0.1, z + 0.16);
    tube(g, 0.03, w + 1.1, "#8a5a30", x, y + h / 2 + 0.2, z + 0.16).rotation.z = Math.PI / 2;
  };
  const table = (g, x, z, w = 1.5, d = 0.8, h = 0.75, top = "#a86a3c", leg = dim(top, 0.75)) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    g.add(m);
    block(m, w, 0.07, d, top, 0, h, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) block(m, 0.08, h, 0.08, leg, a * (w / 2 - 0.08), h / 2, b * (d / 2 - 0.08));
    return m;
  };
  const chair = (g, x, z, ry = 0, c = "#b5652f", h = 0.46) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = ry;
    g.add(m);
    block(m, 0.44, 0.06, 0.42, c, 0, h, 0);
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) block(m, 0.05, h, 0.05, dim(c, 0.75), a * 0.18, h / 2, b * 0.17);
      block(m, 0.05, 0.55, 0.05, dim(c, 0.75), a * 0.18, h + 0.28, -0.18);
    }
    block(m, 0.42, 0.2, 0.04, c, 0, h + 0.46, -0.18);
    return m;
  };
  /** painted sign texture; \n for two lines */
  const signTexture = (w, h, text, { board = "#c8372f", ink = "#fff6e2", frame = "#fff6e2", font = "'Archivo Black', 'Open Sans', sans-serif" } = {}) =>
    canvasTex(w, h, (g) => {
      g.fillStyle = board;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = frame;
      g.lineWidth = h * 0.05;
      g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
      const l = text.split("\n");
      g.fillStyle = ink;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `900 ${(h * 0.62) / l.length}px ${font}`;
      l.forEach((s, i) => g.fillText(s, w / 2, h * (0.53 + (i - (l.length - 1) / 2) * 0.36), w - h * 0.4));
    });
  const sign = (g, w, h, text, x, y, z, o = {}) => {
    const m = flat(signTexture(Math.round((256 * w) / h), 256, signs[text] ?? text, o)),
      c = paint(dim(o.board || "#c8372f", 0.6));
    return add(box(w, h, 0.07), [c, c, c, c, m, c], x, y, z, g);
  };
  const framed = (g, x, y, w, h, fn, z = -2.55) => {
    block(g, w + 0.12, h + 0.12, 0.05, "#8a5a30", x, y, z);
    add(new THREE.PlaneGeometry(w, h), flat(canvasTex(256, Math.round((256 * h) / w), fn)), x, y, z + 0.035, g, noShadow);
  };
  const plant = (g, x, z, k = 1, c = "#c8643c") => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.scale.setScalar(k);
    g.add(m);
    tube(m, 0.2, 0.36, c, 0, 0.18, 0, 0.14);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        l = ball(m, 0.18, i % 2 ? M.bush : M.pine, Math.cos(a) * 0.16, 0.56 + i * 0.07, Math.sin(a) * 0.14, [0.55, 1.35, 0.32]);
      l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.6);
    }
    return m;
  };
  const pendant = (g, x, y, z, c = "#d8483c", height = 3.4) => {
    tube(g, 0.012, height - y, "#3a3038", x, (height + y) / 2, z);
    add(new THREE.ConeGeometry(0.3, 0.26, 20, 1, true), toon({ color: c, side: THREE.DoubleSide }), x, y, z, g);
    ball(g, 0.1, dayNight("#fff6dc", "#ffe08a"), x, y - 0.1, z).castShadow = false;
  };
  const door = (g, x, w = 0.95, h = 2.1, c = "#8a5230", z = -2.6) => {
    block(g, w + 0.2, h + 0.1, 0.08, dim(c, 0.7), x, h / 2 + 0.05, z + 0.03);
    block(g, w, h, 0.08, c, x, h / 2, z + 0.06);
    for (const y of [0.56, 1.5]) block(g, w * 0.7, 0.72, 0.03, dim(c, 1.12), x, y, z + 0.11);
    ball(g, 0.05, "#e3b042", x + w * 0.38, 1.02, z + 0.15);
  };
  const treeAt = (g, x, z, h, kind) => {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    g.add(m);
    tube(m, 0.035 * h, h * 0.5, M.trunk, 0, h * 0.25, 0, 0.05 * h);
    if (kind === "pine")
      for (let k = 0; k < 3; k++) add(new THREE.ConeGeometry(h * (0.27 - k * 0.06), h * 0.42, 10), M.cypress, 0, h * (0.36 + k * 0.22), 0, m);
    else
      for (const [dx, dy, r] of [
        [0, 0.75, 0.28],
        [-0.2, 0.6, 0.21],
        [0.2, 0.62, 0.22],
        [0.04, 0.6, 0.24],
      ])
        ball(m, h * r, kind === "light" ? M.bush : M.pine, dx * h, h * dy, dx * 0.3);
    return m;
  };

  return {
    dayNights,
    noShadow,
    paint,
    dayNight,
    block,
    tube,
    ball,
    pattern,
    cover,
    dim,
    wallpaper,
    checker,
    room,
    windowAt,
    table,
    chair,
    signTexture,
    sign,
    framed,
    plant,
    pendant,
    door,
    treeAt,
    box,
    M,
    add,
    toon,
    flat,
    canvasTex,
    texM,
  };
};
