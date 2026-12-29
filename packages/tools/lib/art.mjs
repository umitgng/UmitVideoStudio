// Simple friendly drawings (SVG bodies) for the starters. Our own shapes; colours are flat, outlines thick.
const INK = "#3b2a4a";
const f = (n) => n.toFixed(1);

/** A smiling (or sleeping) face around (cx, cy). */
export const face = (cx, cy, s, sleepy = false) =>
  sleepy
    ? `<path d="M${cx - 60 * s} ${cy - 10 * s} q ${25 * s} ${18 * s} ${50 * s} 0 M${cx + 10 * s} ${cy - 10 * s} q ${25 * s} ${18 * s} ${50 * s} 0" stroke="${INK}" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>
       <path d="M${cx - 30 * s} ${cy + 45 * s} q ${30 * s} ${22 * s} ${60 * s} 0" stroke="${INK}" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${cx - 40 * s}" cy="${cy - 15 * s}" r="${16 * s}" fill="${INK}"/><circle cx="${cx + 40 * s}" cy="${cy - 15 * s}" r="${16 * s}" fill="${INK}"/>
       <path d="M${cx - 45 * s} ${cy + 35 * s} q ${45 * s} ${45 * s} ${90 * s} 0" stroke="${INK}" stroke-width="${12 * s}" fill="none" stroke-linecap="round"/>`;

const starPoints = (cx, cy, r1, r2) =>
  Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? r2 : r1;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  }).join(" ");
const rays = Array.from({ length: 12 }, (_, i) => `<rect x="388" y="40" width="24" height="110" rx="12" fill="#ffb020" transform="rotate(${i * 30} 400 400)"/>`).join("");

// 800 x 800
export const SUN = `${rays}<circle cx="400" cy="400" r="220" fill="#ffd23f" stroke="#f29e00" stroke-width="16"/>${face(400, 410, 1.3)}`;
export const STAR = `<polygon points="${starPoints(400, 420, 330, 150)}" fill="#ffe66d" stroke="#f0a500" stroke-width="18" stroke-linejoin="round"/>${face(400, 440, 1)}`;
export const MOON = `<path d="M470 110 A 300 300 0 1 0 470 690 A 380 380 0 0 1 470 110 Z" fill="#f6f0c4" stroke="#cbbf7a" stroke-width="16" stroke-linejoin="round"/>${face(215, 400, 0.8, true)}`;
export const COIN = `<circle cx="400" cy="400" r="330" fill="#ffc21a" stroke="#c47a00" stroke-width="34"/><circle cx="400" cy="400" r="250" fill="#ffdc5e"/><polygon points="${starPoints(400, 410, 170, 78)}" fill="#ffb000"/>`;
export const BLOCK = `<rect x="70" y="70" width="660" height="660" rx="90" fill="#ff8a3d" stroke="${INK}" stroke-width="34"/><rect x="130" y="130" width="540" height="540" rx="60" fill="#ffb03d"/><polygon points="${starPoints(400, 415, 210, 95)}" fill="#fff3c4" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/>`;
/** A log lying across the way, 800 x 360. */
export const LOG = `<rect x="60" y="70" width="680" height="230" rx="110" fill="#a9683a" stroke="#5c3417" stroke-width="18"/><path d="M190 120 h300 M260 180 h330 M200 245 h260" stroke="#7d4a25" stroke-width="16" stroke-linecap="round"/><ellipse cx="650" cy="185" rx="82" ry="112" fill="#e9bd85" stroke="#5c3417" stroke-width="18"/><ellipse cx="650" cy="185" rx="42" ry="60" fill="none" stroke="#a9683a" stroke-width="14"/>`;
/** A small cloud with a face, 800 x 480. */
export const CLOUD = `<path d="M190 400 a120 120 0 0 1 0 -240 a170 170 0 0 1 310 -50 a150 150 0 0 1 130 290 z" fill="#ffffff" stroke="#7fa8d8" stroke-width="18" stroke-linejoin="round"/>${face(400, 270, 1)}`;
/** A cone to run around, 600 x 700. */
export const CONE = `<path d="M250 60 q50 -40 100 0 l140 520 h-380 z" fill="#ff7a2f" stroke="#8f3510" stroke-width="18" stroke-linejoin="round"/><path d="M207 230 h186 l27 105 h-240 z" fill="#fff"/><rect x="50" y="570" width="500" height="80" rx="30" fill="#ff7a2f" stroke="#8f3510" stroke-width="18"/>`;

/**
 * A child in a yellow shirt, 500 x 700. Joints in picture units: [elbow, hand] of the left and right arm, [knee, foot] of the legs,
 * `drop` lowers the body (crouching), `lean` tilts it.
 */
export const kid = ({ arms, legs, drop = 0, lean = 0 }) => {
  const limb = (from, [a, b], w, color) => `<path d="M${from[0]} ${from[1] + drop} L${a[0]} ${a[1]} L${b[0]} ${b[1]}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand = ([, b]) => `<circle cx="${b[0]}" cy="${b[1]}" r="25" fill="#f0b98d"/>`;
  const shoe = ([, b]) => `<ellipse cx="${b[0]}" cy="${b[1] + 14}" rx="46" ry="24" fill="#e8463c"/>`;
  return `<g transform="rotate(${lean} 250 650)">
    ${limb([215, 440], legs[0], 52, "#2f6fd0")}${limb([285, 440], legs[1], 52, "#2f6fd0")}${shoe(legs[0])}${shoe(legs[1])}
    <rect x="170" y="${270 + drop}" width="160" height="195" rx="62" fill="#ffc93c"/>
    ${limb([190, 310], arms[0], 42, "#ffc93c")}${limb([310, 310], arms[1], 42, "#ffc93c")}${hand(arms[0])}${hand(arms[1])}
    <circle cx="250" cy="${170 + drop}" r="104" fill="#f0b98d"/>
    <path d="M146 ${165 + drop} a104 104 0 0 1 208 0 q-60 -52 -120 -40 q-50 8 -88 40 z" fill="#5a3620"/>
    ${face(250, 192 + drop, 0.82)}</g>`;
};
export const KID = {
  runA: kid({ arms: [[[125, 380], [165, 300]], [[375, 380], [345, 450]]], legs: [[[200, 540], [200, 630]], [[330, 520], [345, 575]]] }),
  runB: kid({ arms: [[[125, 380], [155, 450]], [[375, 380], [335, 300]]], legs: [[[170, 520], [155, 575]], [[300, 540], [300, 630]]] }),
  jump: kid({ arms: [[[110, 250], [90, 150]], [[390, 250], [410, 150]]], legs: [[[140, 500], [180, 580]], [[360, 500], [320, 580]]] }),
  duck: kid({ arms: [[[120, 470], [170, 330]], [[380, 470], [330, 330]]], legs: [[[110, 560], [190, 640]], [[390, 560], [310, 640]]], drop: 130 }),
  left: kid({ arms: [[[95, 330], [30, 270]], [[365, 390], [330, 470]]], legs: [[[150, 540], [120, 630]], [[330, 540], [380, 620]]], lean: -9 }),
};

/** One moment of running down a road into the picture, 1280 x 720. `travel` is the way so far; a whole number looks like 0 again. */
export const road = ({ travel, horizon = [0.5, 0.5], sky, hills, grass, way, line, tree, arch }) => {
  const [hx, hy] = [horizon[0] * 1280, horizon[1] * 720];
  const NEAR = 0.55; // distance of the lower edge; things stand every 1 unit
  const at = (d) => ({ y: hy + ((720 - hy) * NEAR) / d, k: NEAR / d });
  const phase = travel - Math.floor(travel);
  const strips = [];
  const things = [];
  for (let i = 12; i >= 0; i--) {
    const d = i + 1 - phase;
    const far = at(Math.max(d, 0.3));
    const near = at(Math.max(d - 0.4, 0.3));
    strips.push(`<path d="M${f(hx - 13 * far.k)} ${f(far.y)} L${f(hx + 13 * far.k)} ${f(far.y)} L${f(hx + 13 * near.k)} ${f(near.y)} L${f(hx - 13 * near.k)} ${f(near.y)} Z" fill="${line}"/>`);
    if (d < 0.32) continue;
    const { y, k } = at(d);
    const s = 260 * k;
    for (const side of [-1, 1]) {
      const x = hx + side * 830 * k;
      things.push(`<g opacity="${f(Math.min(1, (13 - d) / 3))}"><rect x="${f(x - s * 0.08)}" y="${f(y - s * 0.75)}" width="${f(s * 0.16)}" height="${f(s * 0.78)}" fill="#7a4a2a"/><circle cx="${f(x)}" cy="${f(y - s * 1.15)}" r="${f(s * 0.55)}" fill="${tree[0]}"/><circle cx="${f(x - s * 0.16)}" cy="${f(y - s * 1.3)}" r="${f(s * 0.3)}" fill="${tree[1]}"/></g>`);
    }
  }
  let gate = "";
  if (arch !== undefined && arch > 0.25) {
    const { y, k } = at(arch);
    const [w, h, t] = [620 * k, 640 * k, 70 * k];
    const flags = Array.from({ length: 14 }, (_, i) => `<rect x="${f(hx - w + (i * 2 * w) / 14)}" y="${f(y - h + (i % 2) * t)}" width="${f(w / 7)}" height="${f(t)}" fill="${INK}"/>`).join("");
    gate = `<rect x="${f(hx - w - t)}" y="${f(y - h)}" width="${f(t)}" height="${f(h)}" fill="#ff5fa2"/><rect x="${f(hx + w)}" y="${f(y - h)}" width="${f(t)}" height="${f(h)}" fill="#ff5fa2"/><rect x="${f(hx - w)}" y="${f(y - h)}" width="${f(2 * w)}" height="${f(2 * t)}" fill="#fff"/>${flags}`;
  }
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
    <rect width="1280" height="${f(hy + 2)}" fill="url(#sky)"/>
    <path d="M0 ${f(hy)} q160 -110 330 -30 q150 -90 330 -10 q170 -100 340 -20 q150 -60 280 10 V${f(hy + 4)} H0 Z" fill="${hills}"/>
    <rect y="${f(hy)}" width="1280" height="${f(720 - hy)}" fill="${grass}"/>
    <path d="M${f(hx - 14)} ${f(hy)} L${f(hx + 14)} ${f(hy)} L${f(hx + 600)} 720 L${f(hx - 600)} 720 Z" fill="${way}"/>${strips.join("")}${things.join("")}${gate}`;
};
export const DAY = { sky: ["#58b9f5", "#d9f3ff"], hills: "#7cc27a", grass: "#8fd35f", way: "#e2c08d", line: "#f7e6c4", tree: ["#3f9e4d", "#63bd62"] };
export const SUNSET = { sky: ["#5b3fa0", "#ff9e6b"], hills: "#6a4a93", grass: "#7a5bb0", way: "#4a3a72", line: "#ffd166", tree: ["#2c8f8a", "#48b8a8"] };
