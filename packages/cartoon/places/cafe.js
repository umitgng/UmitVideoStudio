// A cafe: two small tables, the counter on the right.
import { planks } from "../paint.js";

export default {
  outdoors: false,
  build: ({ ball, block, chair, framed, pendant, room, sign, texM, tube, windowAt }, g) => {
    room(g, { wall: "#d8b47c", panel: "#5a7a5c", floor: texM(planks(35), 5, 4.5, "#c8a070") });
    block(g, 2.5, 1.05, 0.6, "#7a4a2c", 2.6, 0.52, -2.0);
    block(g, 2.6, 0.07, 0.7, "#b87a44", 2.6, 1.08, -2.0);
    for (const x of [2.0, 2.5]) {
      tube(g, 0.17, 0.42, "#d8a03c", x, 1.32, -2.0);
      ball(g, 0.17, "#d8a03c", x, 1.53, -2.0, [1, 0.5, 1]);
      tube(g, 0.11, 0.18, "#f4ecd8", x, 1.68, -2.0);
      block(g, 0.04, 0.04, 0.16, "#a87828", x, 1.2, -1.78);
    }
    for (let i = 0; i < 5; i++) tube(g, 0.045, 0.1, i % 2 ? "#c8502c" : "#d8683c", 3.0 + i * 0.15, 1.17, -1.85, 0.035);
    for (const y of [1.95, 2.4]) {
      block(g, 2.4, 0.05, 0.26, "#8a5230", 2.6, y, -2.45);
      for (let i = 0; i < 9; i++) tube(g, 0.07, 0.2, ["#d8483c", "#e8c04c", "#4a90a8", "#f4ecd8"][(i + (y > 2 ? 1 : 0)) % 4], 1.6 + i * 0.25, y + 0.12, -2.42);
    }
    for (const [x, z] of [
      [-1.5, -0.6],
      [1.15, 0.1],
    ]) {
      tube(g, 0.5, 0.06, "#b0623a", x, 0.74, z);
      tube(g, 0.05, 0.72, "#4a3a34", x, 0.36, z);
      tube(g, 0.28, 0.05, "#4a3a34", x, 0.03, z);
      chair(g, x - 0.8, z, Math.PI / 2, "#8a5230");
      chair(g, x + 0.8, z, -Math.PI / 2, "#8a5230");
      for (const s of [-1, 1]) {
        tube(g, 0.09, 0.015, "#f4ecd8", x + s * 0.28, 0.78, z + 0.1);
        tube(g, 0.04, 0.11, "#c8502c", x + s * 0.28, 0.84, z + 0.1, 0.032);
      }
      block(g, 0.4, 0.04, 0.28, "#5a3420", x, 0.79, z - 0.14);
    }
    windowAt(g, -2.7, 1.95, 1.7, 1.2);
    sign(g, 1.5, 0.42, "CAFE", -0.2, 2.65, -2.52, { board: "#2f6a5a" });
    framed(g, -0.2, 1.75, 0.8, 0.62, (c) => {
      c.fillStyle = "#e8d4a0";
      c.fillRect(0, 0, 256, 200);
      c.fillStyle = "#4a80a0";
      c.fillRect(0, 120, 256, 80);
      c.fillStyle = "#8a4030";
      c.beginPath();
      c.moveTo(70, 130);
      c.lineTo(190, 130);
      c.lineTo(165, 160);
      c.lineTo(95, 160);
      c.fill();
      c.fillStyle = "#fff";
      c.beginPath();
      c.moveTo(128, 30);
      c.lineTo(128, 122);
      c.lineTo(185, 122);
      c.fill();
    });
    pendant(g, -1.5, 2.45, -0.6, "#2f6a5a");
    pendant(g, 1.15, 2.45, 0.1, "#2f6a5a");
  },
};
