// Painted textures, drawn on a canvas; the same seed gives the same picture.
import * as THREE from "three";

export const rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
};

const cv = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};

export const tex = (c, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

export function planks(seed = 1, rot = 0) {
  const [c, g] = cv(512, 512),
    r = rng(seed),
    n = 8,
    w = 512 / n;
  for (let i = 0; i < n; i++) {
    const L = 52 + r() * 10,
      H = 30 + r() * 6;
    g.fillStyle = hsl(H, 42, L);
    g.fillRect(i * w, 0, w, 512);
    for (let k = 0; k < 14; k++) {
      g.strokeStyle = hsl(H - 4, 40, L - 10 - r() * 8, 0.5);
      g.lineWidth = 1 + r() * 2;
      g.beginPath();
      const x = i * w + 4 + r() * (w - 8);
      g.moveTo(x, 0);
      g.bezierCurveTo(x + r() * 6 - 3, 170, x + r() * 6 - 3, 340, x + r() * 4 - 2, 512);
      g.stroke();
    }
    const cut = r() * 512;
    g.fillStyle = "rgba(40,24,14,.9)";
    g.fillRect(i * w, cut, w, 4);
    for (const y of [cut - 18, cut + 18]) {
      g.fillStyle = "#2b2620";
      g.beginPath();
      g.arc(i * w + w * 0.3, y, 2.6, 0, 7);
      g.arc(i * w + w * 0.7, y, 2.6, 0, 7);
      g.fill();
    }
    g.fillStyle = "rgba(30,18,10,.95)";
    g.fillRect(i * w, 0, 3, 512);
    if (r() < 0.5) {
      g.fillStyle = hsl(H, 40, L - 16, 0.8);
      g.beginPath();
      g.ellipse(i * w + w / 2, r() * 512, 5, 9, 0, 0, 7);
      g.fill();
    }
  }
  return c;
}

export function grass(seed = 6) {
  const [c, g] = cv(512, 512),
    r = rng(seed);
  g.fillStyle = "#6fa04a";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = hsl(85 + r() * 20, 42, 38 + r() * 14, 0.5);
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 20 + r() * 50, 12 + r() * 30, r() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 1400; i++) {
    const x = r() * 512,
      y = r() * 512;
    g.strokeStyle = hsl(80 + r() * 30, 45, 30 + r() * 25, 0.9);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + r() * 4 - 2, y - 5 - r() * 7);
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = ["#f3e27a", "#ffffff", "#e8a0c0"][i % 3];
    g.beginPath();
    g.arc(r() * 512, r() * 512, 2.5, 0, 7);
    g.fill();
  }
  return c;
}

export function roof(seed = 9) {
  const [c, g] = cv(256, 256),
    r = rng(seed);
  g.fillStyle = "#7b2e1c";
  g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const x = col * 32 + (row % 2) * 16,
        y = row * 32;
      g.fillStyle = hsl(12 + r() * 8, 58, 42 + r() * 10);
      g.beginPath();
      g.ellipse(x + 16, y + 16, 14, 17, 0, 0, Math.PI);
      g.lineTo(x + 2, y);
      g.fill();
      g.fillStyle = "rgba(255,220,180,.25)";
      g.fillRect(x + 6, y + 2, 5, 22);
    }
  return c;
}

export function radial(col = "0,0,0", a = 0.55) {
  const [c, g] = cv(128, 128),
    gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, `rgba(${col},${a})`);
  gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`);
  gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}
