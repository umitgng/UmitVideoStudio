// A street: houses and shops behind (z -4.4), pavement from -4.4 to -1.8, the road in front.
import * as THREE from "three";
import { rng } from "../paint.js";

export default {
  outdoors: true,
  build: ({ M, add, ball, block, checker, cover, dayNight, dim, noShadow, paint, plant, sign, tube }, g) => {
    const r = rng(83);
    const y0 = add(new THREE.PlaneGeometry(40, 9), paint("#6e6a78"), 0, 0.005, 2.6, g, noShadow);
    y0.rotation.x = -Math.PI / 2;
    block(g, 40, 0.14, 2.6, cover(checker("#cfc4b0", "#bfb4a0"), 30, 2), 0, 0.06, -3.1, noShadow);
    block(g, 40, 0.16, 0.16, "#e8dcc4", 0, 0.07, -1.82, noShadow);
    for (let i = -8; i < 9; i++) block(g, 1.2, 0.012, 0.14, "#f4ecd8", i * 2.4, 0.012, 2.4, noShadow);
    [
      ["#e8a05c", "BARBER"],
      ["#78b0b4", null],
      ["#e8cc74", "BAKERY"],
      ["#c8746c", null],
      ["#8fb07a", "TAILOR"],
      ["#d8a8b4", null],
    ].forEach(([c, name], i) => {
      const x = -8.2 + i * 3.3,
        h = 5.2 + ((i * 37) % 5) * 0.5;
      block(g, 3.2, h, 2.4, c, x, h / 2, -5.6);
      block(g, 3.4, 0.2, 2.6, dim(c, 0.7), x, h, -5.6);
      const d = add(new THREE.ConeGeometry(2.5, 1.2, 4), M.roof, x, h + 0.7, -5.6, g);
      d.rotation.y = Math.PI / 4;
      d.scale.z = 0.8;
      for (const y of [2.8, 4.2])
        for (const s of [-1, 1]) {
          if (y + 0.7 > h) continue;
          const X = x + s * 0.75;
          block(g, 0.72, 0.95, 0.05, dayNight("#5a7a94", r() < 0.6 ? "#ffd070" : "#2a2f58"), X, y, -4.39, noShadow);
          for (const q of [-1, 1]) {
            block(g, 0.07, 1.05, 0.1, "#f4ecd8", X + q * 0.38, y, -4.37);
            block(g, 0.2, 0.95, 0.05, dim(c, 0.6), X + q * 0.54, y, -4.37);
          }
          block(g, 0.9, 0.07, 0.2, "#f4ecd8", X, y - 0.52, -4.32);
          if (r() < 0.5) for (let k = 0; k < 4; k++) ball(g, 0.1, ["#d8483c", "#e8a8c0"][k % 2], X - 0.3 + k * 0.2, y - 0.42, -4.22);
        }
      if (!name) {
        block(g, 0.95, 2.0, 0.08, dim(c, 0.45), x, 1.1, -4.36);
        ball(g, 0.05, "#e3b042", x + 0.32, 1.1, -4.3);
        for (const s of [-1, 1]) plant(g, x + s * 0.85, -4.0, 0.8).position.y = 0.12;
        return;
      }
      block(g, 1.7, 1.35, 0.06, dayNight("#8ac0d0", "#ffe0a0"), x - 0.45, 0.95, -4.38, noShadow);
      block(g, 0.8, 1.85, 0.08, "#7a4a2c", x + 1.0, 1.0, -4.36);
      sign(g, 2.6, 0.42, name, x, 2.16, -3.5, { board: dim(c, 0.5) });
      for (let k = 0; k < 6; k++) block(g, 0.45, 0.05, 0.9, k % 2 ? "#f4ecd8" : "#d8483c", x - 1.12 + k * 0.45, 1.72, -3.95).rotation.x = 0.45;
    });
    for (const x of [-3.6, 3.0]) {
      tube(g, 0.06, 3.2, "#3a4a50", x, 1.7, -2.15);
      tube(g, 0.13, 0.3, "#3a4a50", x, 0.25, -2.15);
      block(g, 0.6, 0.07, 0.07, "#3a4a50", x + 0.26, 3.25, -2.15);
      ball(g, 0.17, dayNight("#f4f0d8", "#ffe28a", { fog: false }), x + 0.5, 3.08, -2.15).castShadow = false;
    }
    block(g, 1.4, 0.07, 0.4, "#b5652f", 0.2, 0.56, -2.5);
    block(g, 1.4, 0.3, 0.06, "#b5652f", 0.2, 0.86, -2.7);
    for (const s of [-1, 1]) block(g, 0.08, 0.46, 0.36, "#3a4a50", 0.2 + s * 0.55, 0.36, -2.5);
  },
};
