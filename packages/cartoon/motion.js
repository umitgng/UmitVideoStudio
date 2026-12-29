// Movement of cameras and people: soft starts and stops, breathing, blinking.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** 0 at 0, 1 at 1, standing still at both ends */
export const smooth = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/**
 * The camera at frame f, gliding through keys { f, pos, look, fov }. It creeps closer the whole time, so nothing ever freezes.
 * kicks: [{ f, a }] shakes it for a moment.
 */
export const cameraFromKeys = (keys, f, { creep = 0.0012, kicks = [] } = {}) => {
  const last = keys[keys.length - 1];
  let c;
  if (f <= keys[0].f) c = { ...keys[0] };
  else if (f >= last.f) c = { ...last };
  else {
    const i = keys.findIndex((k, j) => f >= k.f && f <= keys[j + 1].f);
    const [a, b] = [keys[i], keys[i + 1]];
    const t = smooth((f - a.f) / (b.f - a.f));
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t) };
  }
  c.roll = 0;
  c.fov *= 1 - creep * Math.max(0, f - keys[0].f) * 0.15;
  for (const k of kicks) {
    const d = f - k.f;
    if (d < 0 || d >= 7) continue;
    const s = (d % 2 ? -1 : 1) * k.a * (1 - d / 7);
    c.look = [c.look[0], c.look[1] + s * 3, c.look[2] + s * 2];
    c.roll += s * 20;
  }
  return c;
};

/** Breathing and a slight sway, different for every seed; everybody in the picture gets it. */
export const idle = (f, seed = 1) => ({
  bob: 0.006 * Math.sin((f + seed * 11) * 0.11),
  tilt: 1.2 * Math.sin((f + seed * 7) * 0.05),
  headTilt: 1.5 * Math.sin((f + seed * 5) * 0.037 + 1),
});
/** Eyelids: 0 open, 1 closed; a blink of 4 frames every 1.3 to 2.3 seconds. */
export const blinkAt = (f, seed) => {
  const ph = (f + seed * 13) % (38 + ((seed * 17) % 31));
  return ph < 2 ? 0.5 : ph < 4 ? 1 : 0;
};
