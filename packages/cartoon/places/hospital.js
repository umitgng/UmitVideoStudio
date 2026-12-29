// A hospital room: bed on the left (x -1.2), the doctor's desk on the right. "flatline": true stops the pulse on the screen.
import * as THREE from "three";

export default {
  outdoors: false,
  build: ({ block, canvasTex, chair, checker, cover, door, noShadow, room, table, tube, windowAt }, g, animate) => {
    room(g, { wall: "#e4f2ee", panel: "#8cc4b8", floor: cover(checker("#f0f4f0", "#c4dcd8"), 5, 4.5) });
    windowAt(g, -3.2, 2.0, 1.3, 1.2, "#b8dcd8");
    block(g, 1.05, 0.12, 2.1, "#a8b4bc", -1.2, 0.46, -1.2);
    block(g, 1.0, 0.2, 2.05, "#ffffff", -1.2, 0.6, -1.2);
    block(g, 1.04, 0.1, 1.2, "#6ab0c8", -1.2, 0.7, -0.75);
    block(g, 0.75, 0.16, 0.4, "#f4f8fa", -1.2, 0.76, -1.95);
    block(g, 1.1, 0.75, 0.06, "#a8b4bc", -1.2, 0.72, -2.28);
    for (const s of [-1, 1]) for (const z of [-2.15, -0.25]) tube(g, 0.04, 0.42, "#6a7680", -1.2 + s * 0.46, 0.2, z);
    tube(g, 0.02, 1.9, "#8a98a0", -2.1, 0.95, -1.8);
    block(g, 0.22, 0.34, 0.06, "#b8e4f0", -2.1, 1.75, -1.8);
    block(g, 0.56, 0.44, 0.3, "#f4f8fa", 0.05, 1.22, -2.2);
    block(g, 0.5, 0.95, 0.4, "#c0ccd2", 0.05, 0.48, -2.2);
    const pulse = canvasTex(256, 180, () => {});
    block(g, 0.46, 0.32, 0.02, new THREE.MeshBasicMaterial({ map: pulse }), 0.05, 1.23, -2.04, noShadow);
    animate((S, f) => {
      const c = pulse.userData.g;
      c.fillStyle = "#10302a";
      c.fillRect(0, 0, 256, 180);
      c.strokeStyle = "#6aff9a";
      c.lineWidth = 7;
      c.beginPath();
      for (let x = 0; x <= 256; x += 4) {
        const q = ((x + f * 5) % 130) / 130,
          v = S.flatline ? 0 : q > 0.4 && q < 0.46 ? -60 : q >= 0.46 && q < 0.53 ? 40 : 0;
        c.lineTo(x, 90 + v);
      }
      c.stroke();
      pulse.needsUpdate = true;
    });
    table(g, 2.6, -1.1, 1.5, 0.7, 0.78, "#f4f8fa", "#8a98a0");
    chair(g, 2.6, -1.8, 0, "#4a90a8");
    block(g, 0.3, 0.03, 0.4, "#e8a83c", 2.3, 0.83, -1.1);
    tube(g, 0.05, 0.14, "#4a90a8", 3.0, 0.88, -1.2);
    door(g, 1.6, 0.95, 2.1, "#8cc4b8");
    block(g, 0.5, 0.5, 0.04, "#ffffff", 3.0, 2.2, -2.5);
    for (const [w, h] of [
      [0.34, 0.11],
      [0.11, 0.34],
    ])
      block(g, w, h, 0.03, "#2f9a6a", 3.0, 2.2, -2.47);
  },
};
