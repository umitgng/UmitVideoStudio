// Loudness as YouTube counts it (ITU-R BS.1770, LUFS), measured here without ffmpeg. For 48 kHz, two interleaved channels.
const SR = 48000;
const filter = (x, [b0, b1, b2, a1, a2]) => {
  const y = new Float64Array(x.length);
  for (let c = 0; c < 2; c++) {
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = c; i < x.length; i += 2) {
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      [x2, x1, y2, y1] = [x1, x[i], y1, v];
      y[i] = v;
    }
  }
  return y;
};

/** Integrated loudness in LUFS; pauses do not count. -Infinity for silence. */
export const lufs = (x) => {
  const k = filter(filter(x, [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]);
  const step = SR / 10; // blocks of 0.4 s, every 0.1 s
  const parts = [];
  for (let i = 0; (i + 1) * step * 2 <= k.length; i++) {
    let s = 0;
    for (let j = i * step * 2; j < (i + 1) * step * 2; j++) s += k[j] * k[j];
    parts.push(s / step);
  }
  const blocks = [];
  for (let i = 0; i + 4 <= parts.length; i++) blocks.push((parts[i] + parts[i + 1] + parts[i + 2] + parts[i + 3]) / 4);
  const level = (list) => (list.length ? -0.691 + 10 * Math.log10(list.reduce((s, v) => s + v, 0) / list.length) : -Infinity);
  const loud = blocks.filter((v) => level([v]) > -70);
  const gate = level(loud) - 10;
  return level(loud.filter((v) => level([v]) > gate));
};

/** Keeps every peak under `top` by turning down for a few milliseconds around it, which is not heard as distortion. */
export const limit = (x, top = 0.84) => {
  const size = 96 * 2; // 2 ms, both channels
  const gains = [];
  for (let i = 0; i < x.length; i += size) {
    let p = 0;
    for (let j = i; j < Math.min(x.length, i + size); j++) p = Math.max(p, Math.abs(x[j]));
    gains.push(p > top ? top / p : 1);
  }
  const low = gains.map((_, i) => Math.min(...gains.slice(Math.max(0, i - 3), i + 4)));
  const smooth = low.map((_, i) => {
    const near = low.slice(Math.max(0, i - 2), i + 3);
    return near.reduce((a, b) => a + b, 0) / near.length;
  });
  return x.map((v, j) => {
    const at = j / size - 0.5;
    const i = Math.max(0, Math.floor(at));
    const f = Math.min(1, Math.max(0, at - i));
    return Math.max(-top, Math.min(top, v * (smooth[i] * (1 - f) + (smooth[i + 1] ?? smooth[i]) * f)));
  });
};
