// A kitchen: worktop behind, table in front at z 0.35.
import * as THREE from "three";

export default {
  outdoors: false,
  build: ({ add, ball, block, chair, checker, cover, dayNight, paint, pendant, room, table, tube, wallpaper, windowAt }, g) => {
    room(g, { wall: "#f6e3b4", paper: wallpaper("#f6e8c4", "#e0c898", "tiles"), floor: cover(checker("#f0e4cc", "#8fb8ac"), 5, 4.5) });
    block(g, 7.4, 0.86, 0.62, "#d8684c", -0.2, 0.43, -2.25);
    block(g, 7.5, 0.07, 0.68, "#f4ecd8", -0.2, 0.89, -2.24);
    for (let i = 0; i < 9; i++) {
      if (i === 5) continue;
      const x = -3.5 + i * 0.82;
      block(g, 0.7, 0.66, 0.03, "#e88060", x, 0.45, -1.93);
      ball(g, 0.03, "#f4ecd8", x + 0.24, 0.62, -1.9);
    }
    block(g, 0.82, 0.88, 0.66, "#e8e4dc", 0.6, 0.45, -2.2);
    block(g, 0.6, 0.4, 0.03, dayNight("#3a3440", "#ff9a4a"), 0.6, 0.42, -1.86);
    for (let i = 0; i < 4; i++) ball(g, 0.035, "#3a3440", 0.36 + i * 0.16, 0.78, -1.86);
    for (const x of [0.42, 0.8]) tube(g, 0.14, 0.03, "#3a3440", x, 0.95, -2.2);
    tube(g, 0.16, 0.2, "#c83a34", 0.42, 1.06, -2.2);
    tube(g, 0.17, 0.03, "#a82c2c", 0.42, 1.17, -2.2);
    ball(g, 0.035, "#3a3440", 0.42, 1.2, -2.2);
    for (const x of [-1.5, -0.75, 1.75, 2.5]) {
      block(g, 0.7, 0.78, 0.36, "#e88060", x, 2.35, -2.4);
      block(g, 0.56, 0.62, 0.03, "#f09878", x, 2.35, -2.21);
      ball(g, 0.03, "#f4ecd8", x + 0.2, 2.12, -2.18);
    }
    block(g, 0.9, 0.5, 0.45, "#b8c0c8", 0.6, 2.5, -2.36);
    add(new THREE.CylinderGeometry(0.22, 0.46, 0.3, 4), paint("#a8b0b8"), 0.6, 2.12, -2.3, g).rotation.y = Math.PI / 4;
    windowAt(g, -2.85, 1.95, 1.1, 1.0, "#f4c04c");
    block(g, 0.95, 1.95, 0.8, "#9fd0cc", 4.0, 0.98, -2.15);
    block(g, 0.9, 0.03, 0.03, "#5a8a88", 4.0, 1.32, -1.74);
    for (const y of [1.05, 1.6]) block(g, 0.04, 0.34, 0.05, "#f4ecd8", 3.66, y, -1.72);
    table(g, 0, 0.35, 1.8, 0.9, 0.76, "#c88a50");
    chair(g, -1.3, 0.35, Math.PI / 2, "#3f8a84");
    chair(g, 1.3, 0.35, -Math.PI / 2, "#3f8a84");
    tube(g, 0.2, 0.1, "#f4ecd8", 0, 0.84, 0.3, 0.12);
    for (const [x, c] of [
      [-0.07, "#d8483c"],
      [0.08, "#e8a83c"],
      [0, "#7ab04a"],
    ])
      ball(g, 0.075, c, x, 0.93, 0.3);
    pendant(g, 0, 2.5, 0.35, "#e8a83c");
  },
};
