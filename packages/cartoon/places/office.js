// An office: a big desk at z -0.3, cabinets and a window behind.

export default {
  outdoors: false,
  build: ({ block, checker, cover, door, framed, noShadow, plant, room, tube, windowAt }, g) => {
    room(g, { wall: "#c8d8d4", floor: cover(checker("#6a7a90", "#62728a"), 5, 4.5) });
    windowAt(g, 0, 2.0, 2.4, 1.3);
    for (let i = 0; i < 7; i++) block(g, 2.4, 0.03, 0.05, "#f4f0e4", 0, 2.62 - i * 0.07, -2.46, noShadow);
    for (const x of [-3.1, -2.45]) {
      block(g, 0.6, 1.5, 0.5, "#8a98a8", x, 0.75, -2.3);
      for (let i = 0; i < 4; i++) {
        block(g, 0.52, 0.32, 0.03, "#a0aebc", x, 0.22 + i * 0.36, -2.04);
        block(g, 0.16, 0.03, 0.04, "#4a5462", x, 0.28 + i * 0.36, -2.01);
      }
    }
    for (const [x, c] of [
      [-3.2, "#d8584c"],
      [-3.0, "#4a90c8"],
      [-2.8, "#e8a83c"],
    ])
      block(g, 0.13, 0.34, 0.26, c, x, 1.67, -2.3);
    block(g, 2.1, 0.08, 0.95, "#8a5230", 0, 0.8, -0.3);
    for (const s of [-1, 1]) block(g, 0.5, 0.76, 0.85, "#75452a", s * 0.78, 0.38, -0.3);
    block(g, 1.1, 0.5, 0.05, "#75452a", 0, 0.5, 0.05);
    block(g, 0.7, 0.46, 0.05, "#2a2430", -0.45, 1.2, -0.45);
    block(g, 0.08, 0.2, 0.08, "#2a2430", -0.45, 0.92, -0.45);
    block(g, 0.34, 0.14, 0.24, "#f4f0e4", 0.62, 0.91, -0.25);
    block(g, 0.32, 0.02, 0.22, "#ffffff", 0.66, 0.99, -0.22).rotation.y = 0.2;
    tube(g, 0.05, 0.12, "#d8483c", 0.2, 0.9, -0.1);
    block(g, 0.62, 0.9, 0.14, "#3a3440", 0, 1.0, -1.15);
    block(g, 0.62, 0.14, 0.56, "#3a3440", 0, 0.5, -0.95);
    tube(g, 0.05, 0.45, "#8a98a8", 0, 0.24, -0.95);
    door(g, 3.3, 1, 2.1, "#a87a50");
    plant(g, 2.3, -2.0, 1.3, "#f4f0e4");
    framed(g, 2.25, 2.25, 0.7, 0.5, (c) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, 256, 190);
      c.strokeStyle = "#d8483c";
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(20, 40);
      c.lineTo(90, 80);
      c.lineTo(150, 70);
      c.lineTo(236, 160);
      c.stroke();
    });
  },
};
