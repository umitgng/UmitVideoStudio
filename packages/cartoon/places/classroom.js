// A classroom: blackboard behind, desks in front. The shot's "board" is what is written on it (\n for a new line).
import * as THREE from "three";
import { planks } from "../paint.js";

export default {
  outdoors: false,
  build: ({ add, ball, block, canvasTex, chair, door, flat, noShadow, room, table, texM, tube, windowAt }, g, animate) => {
    room(g, { wall: "#f4ebc8", panel: "#7fb0a0", floor: texM(planks(33), 5, 4.5) });
    const board = canvasTex(1024, 420, () => {});
    let shown = null;
    const write = (s) => {
      if (s === shown) return;
      shown = s;
      const c = board.userData.g;
      c.fillStyle = "#2c5a48";
      c.fillRect(0, 0, 1024, 420);
      c.strokeStyle = "rgba(255,255,255,.07)";
      c.lineWidth = 26;
      for (let i = 0; i < 7; i++) {
        c.beginPath();
        c.moveTo(40 + i * 130, 400);
        c.lineTo(160 + i * 130, 30);
        c.stroke();
      }
      c.fillStyle = "#f4f4e8";
      c.textAlign = "center";
      c.textBaseline = "middle";
      const l = s.split("\n");
      c.font = "700 " + Math.min(150, 260 / l.length) + 'px "Open Sans", sans-serif';
      l.forEach((q, i) => c.fillText(q, 512, 210 + (i - (l.length - 1) / 2) * 120, 960));
      board.needsUpdate = true;
    };
    animate((S) => {
      write(S.board ?? "2 + 2 = 4");
    });
    block(g, 3.5, 1.5, 0.06, "#8a5a30", 0, 1.95, -2.55);
    add(new THREE.PlaneGeometry(3.34, 1.36), flat(board), 0, 1.95, -2.51, g, noShadow);
    block(g, 3.4, 0.05, 0.14, "#a8703c", 0, 1.17, -2.46);
    block(g, 0.16, 0.06, 0.07, "#d8584c", 0.9, 1.22, -2.44);
    block(g, 0.09, 0.03, 0.03, "#ffffff", 0.4, 1.21, -2.44);
    windowAt(g, -3.4, 1.95, 1.3, 1.4);
    door(g, 3.2, 0.95, 2.1, "#5a8a9a");
    tube(g, 0.26, 0.05, "#3a3038", 2.2, 2.75, -2.56).rotation.x = Math.PI / 2;
    tube(g, 0.22, 0.05, "#f4ecd8", 2.2, 2.75, -2.55).rotation.x = Math.PI / 2;
    for (const a of [0.6, 2.4]) block(g, 0.02, 0.15, 0.02, "#2a2430", 2.2 + Math.sin(a) * 0.06, 2.75 + Math.cos(a) * 0.06, -2.51).rotation.z = -a;
    table(g, -2.0, -1.55, 1.3, 0.6, 0.78, "#b87a44");
    ball(g, 0.16, "#4a90c8", -2.35, 1.02, -1.55);
    ball(g, 0.07, "#d8483c", -1.65, 0.88, -1.5);
    for (const [x, z] of [
      [-1.7, 0.2],
      [0, 0.2],
      [1.7, 0.2],
      [-1.7, 1.5],
      [1.7, 1.5],
    ]) {
      table(g, x, z, 1.1, 0.5, 0.64, "#d8a05c", "#6a7a8a");
      chair(g, x, z + 0.55, Math.PI, "#4a8ab0", 0.4);
      block(g, 0.26, 0.03, 0.2, x < 0 ? "#d8584c" : "#4a9a6a", x - 0.2, 0.69, z);
    }
  },
};
