// A grocery shop: shelves behind, the till on the right at z -0.5.
import { rng } from "../paint.js";

export default {
  outdoors: false,
  build: ({ ball, block, checker, cover, dayNight, noShadow, room, sign, tube }, g) => {
    const r = rng(71),
      R = ["#d8483c", "#e8b03c", "#4a90c8", "#5aa05a", "#c86a9a", "#f4ecd8", "#e8783c"];
    room(g, { wall: "#f4ecd8", floor: cover(checker("#f0ece0", "#d8dcd8"), 6, 5) });
    block(g, 10, 0.4, 0.05, "#d8483c", 0, 3.05, -2.5, noShadow);
    for (const X of [-3.3, -1.1, 1.1, 3.3]) {
      block(g, 2.1, 2.3, 0.08, "#8ab0b8", X, 1.15, -2.5);
      for (const s of [-1, 1]) block(g, 0.06, 2.3, 0.5, "#6a909a", X + s * 1.04, 1.15, -2.28);
      for (let y = 0; y < 5; y++) {
        block(g, 2.05, 0.05, 0.48, "#a8ccd0", X, 0.14 + y * 0.46, -2.28);
        let x = X - 0.92;
        while (x < X + 0.9) {
          const w = 0.11 + r() * 0.1,
            h = 0.18 + r() * 0.16,
            c = R[Math.floor(r() * 7)];
          if (r() < 0.45) tube(g, w / 2, h, c, x, 0.17 + y * 0.46 + h / 2, -2.18);
          else block(g, w, h, 0.2, c, x, 0.17 + y * 0.46 + h / 2, -2.18);
          x += w + 0.035;
        }
      }
    }
    block(g, 1.7, 0.95, 0.65, "#3f8a84", 2.5, 0.47, -0.5);
    block(g, 1.8, 0.06, 0.75, "#f4ecd8", 2.5, 0.97, -0.5);
    block(g, 0.42, 0.28, 0.32, "#4a5462", 2.9, 1.14, -0.5);
    block(g, 0.34, 0.2, 0.04, dayNight("#a8dcb0", "#b8ffc0"), 2.9, 1.36, -0.5).rotation.x = -0.3;
    sign(g, 0.8, 0.3, "CHECKOUT", 2.5, 2.25, -0.5, { board: "#3f8a84" });
    for (const s of [-1, 1]) tube(g, 0.01, 1.0, "#3a3038", 2.5 + s * 0.3, 2.9, -0.5);
    sign(g, 2.0, 0.42, "GROCERY", 0, 2.72, -2.4);
    for (const [x, c] of [
      [-2.9, "#e8783c"],
      [-2.2, "#d8483c"],
      [-1.5, "#7ab04a"],
    ]) {
      block(g, 0.62, 0.4, 0.5, "#b87a44", x, 0.2, -1.2);
      for (let i = 0; i < 9; i++) ball(g, 0.095, c, x - 0.19 + (i % 3) * 0.19, 0.44 + (i % 2) * 0.04, -1.36 + Math.floor(i / 3) * 0.16);
    }
  },
};
