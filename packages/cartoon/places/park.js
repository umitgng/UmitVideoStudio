// A park: trees, a bench at z -1.75, two crossing paths.
import * as THREE from "three";
import { rng } from "../paint.js";

export default {
  outdoors: true,
  build: ({ M, add, ball, block, dayNight, noShadow, paint, treeAt, tube }, g) => {
    const r = rng(91);
    const y = add(new THREE.PlaneGeometry(2.6, 40), paint("#d8b480"), 0.2, 0.006, 18, g, noShadow);
    y.rotation.x = -Math.PI / 2;
    const y2 = add(new THREE.PlaneGeometry(30, 2.4), paint("#d8b480"), 0, 0.008, -0.2, g, noShadow);
    y2.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 34; i++) treeAt(g, (i % 2 ? 1 : -1) * (2.4 + r() * 13), -4 - r() * 16, 3 + r() * 2.4, ["pine", "light", "dark"][i % 3]);
    for (const [x, z] of [
      [-3.1, -2.4],
      [3.3, -2.7],
    ])
      treeAt(g, x, z, 3.6, "light");
    for (let i = 0; i < 16; i++) {
      const x = -7 + i * 0.95;
      ball(g, 0.36, M.bush, x, 0.24, -3.1 - r() * 0.4, [1.1, 0.9, 0.8]);
    }
    for (let i = 0; i < 60; i++) {
      const x = (r() - 0.5) * 13,
        z = -2.9 + r() * 7;
      if (Math.abs(z + 0.2) < 1.35 || (Math.abs(x - 0.2) < 1.5 && z > 0)) continue;
      tube(g, 0.012, 0.18, M.pine, x, 0.09, z);
      ball(g, 0.05, ["#f4ecd8", "#e8b03c", "#d8687c"][i % 3], x, 0.2, z);
    }
    block(g, 1.8, 0.07, 0.5, "#b5652f", 0, 0.5, -1.75);
    for (const q of [0.72, 0.9]) block(g, 1.8, 0.12, 0.05, "#b5652f", 0, q, -2.02);
    for (const s of [-1, 1]) {
      block(g, 0.08, 0.5, 0.5, "#3a4a50", s * 0.72, 0.25, -1.75);
      block(g, 0.07, 0.55, 0.06, "#3a4a50", s * 0.72, 0.74, -2.05);
    }
    tube(g, 0.05, 2.7, "#3a4a50", 1.6, 1.35, -2.0);
    ball(g, 0.2, dayNight("#f4f0d8", "#ffe28a", { fog: false }), 1.6, 2.8, -2.0).castShadow = false;
    tube(g, 0.2, 0.6, "#4a8a5c", -1.5, 0.3, -1.9, 0.16);
  },
};
