// A living room: sofa at z -1.6, coffee table at 0.05, television on the right.
import * as THREE from "three";

export default {
  outdoors: false,
  build: ({ add, ball, block, checker, cover, dayNight, framed, noShadow, plant, room, table, tube, wallpaper, windowAt }, g) => {
    room(g, { wall: "#f0cf94", paper: wallpaper("#f0cf94", "#e8bf7c", "stripes"), panel: "#b87a4a" });
    const h = add(new THREE.CylinderGeometry(1.9, 1.9, 0.02, 40), cover(checker("#b8444a", "#d87858"), 3, 3), 0, 0.012, 0.4, g, noShadow);
    h.scale.z = 0.7;
    block(g, 2.3, 0.42, 0.9, "#3f7f86", 0, 0.3, -1.6);
    block(g, 2.3, 0.7, 0.28, "#3f7f86", 0, 0.72, -2.0);
    for (const s of [-1, 1]) {
      block(g, 0.26, 0.68, 0.95, "#356c74", s * 1.17, 0.36, -1.6);
      block(g, 1.02, 0.16, 0.78, "#58a0a4", s * 0.53, 0.56, -1.54);
    }
    ball(g, 0.2, "#e8a83c", -0.8, 0.78, -1.75, [1.1, 1, 0.5]);
    ball(g, 0.2, "#d8584c", 0.82, 0.78, -1.75, [1.1, 1, 0.5]);
    windowAt(g, -2.9, 1.95, 1.3, 1.3, "#c8584c");
    framed(g, 0, 2.35, 1.1, 0.72, (c) => {
      c.fillStyle = "#8fd0e8";
      c.fillRect(0, 0, 256, 170);
      c.fillStyle = "#5a9a5c";
      c.beginPath();
      c.moveTo(0, 130);
      c.lineTo(80, 50);
      c.lineTo(150, 125);
      c.lineTo(200, 80);
      c.lineTo(256, 130);
      c.lineTo(256, 170);
      c.lineTo(0, 170);
      c.fill();
      c.fillStyle = "#ffd86a";
      c.beginPath();
      c.arc(200, 40, 18, 0, 7);
      c.fill();
    });
    for (const x of [-1.0, 1.0])
      framed(g, x, 2.5, 0.36, 0.46, (c) => {
        c.fillStyle = "#f4e4c0";
        c.fillRect(0, 0, 256, 400);
        c.fillStyle = "#8a5a6a";
        c.beginPath();
        c.arc(128, 130, 56, 0, 7);
        c.fill();
        c.beginPath();
        c.ellipse(128, 300, 90, 100, 0, 0, 7);
        c.fill();
      });
    block(g, 1.7, 0.5, 0.5, "#8a5230", 3.0, 0.25, -2.2);
    block(g, 1.35, 0.82, 0.08, "#2a2430", 3.0, 1.0, -2.25);
    block(g, 1.24, 0.71, 0.03, dayNight("#4a6a8a", "#8ad0ff"), 3.0, 1.0, -2.2, noShadow);
    table(g, 0, 0.05, 1.2, 0.6, 0.42, "#9a5a30");
    tube(g, 0.05, 0.1, "#fff6e2", -0.25, 0.51, 0.05);
    tube(g, 0.05, 0.1, "#d8483c", 0.22, 0.51, 0.12);
    tube(g, 0.03, 1.6, "#4a3a34", 1.85, 0.8, -1.95);
    add(new THREE.CylinderGeometry(0.16, 0.3, 0.36, 20), dayNight("#ffe8b4", "#ffd070"), 1.85, 1.68, -1.95, g, noShadow);
    plant(g, -1.75, -2.0, 1.15);
    plant(g, 4.35, -2.0, 1.3, "#3f7f86");
  },
};
