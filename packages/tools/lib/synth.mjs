// Sound effects made by code: our own, free to use anywhere. In video.json: { "file": "synth:boing", "at": 4.2 }
const TAU = Math.PI * 2;

const makers = (SR) => {
  let seed = 7;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const samples = (d) => Math.floor(d * SR);
  const noise = (d) => Float32Array.from({ length: samples(d) }, () => random() * 2 - 1);
  const wave = (d, fn) => Float32Array.from({ length: samples(d) }, (_, i) => fn(i / SR, i));
  const shaped = (x, fn) => x.map((v, i) => v * fn(i / SR));
  const together = (...all) => Float32Array.from({ length: Math.max(...all.map((x) => x.length)) }, (_, i) => all.reduce((s, x) => s + (x[i] ?? 0), 0));
  const low = (x, cut, times = 2) => {
    const k = 1 - Math.exp((-TAU * cut) / SR);
    let y = x;
    for (let q = 0; q < times; q++) {
      let a = 0;
      y = y.map((v) => (a += k * (v - a)));
    }
    return y;
  };
  const high = (x, cut) => {
    const l = low(x, cut, 1);
    return x.map((v, i) => v - l[i]);
  };
  /** a tone whose pitch moves: hz(t), level(t) */
  const glide = (d, hz, level, voice = (p) => Math.sin(TAU * p)) => {
    let p = 0;
    return wave(d, (t) => {
      p += hz(t) / SR;
      return voice(p) * level(t);
    });
  };
  const thunk = (f = 90, d = 0.3) => together(wave(d, (t) => Math.sin(TAU * f * t * (1 + 0.6 * Math.exp(-t * 40))) * Math.exp(-t * 14)), shaped(low(noise(d), 1200), (t) => Math.exp(-t * 30)));
  const bell = (f, d) => wave(d, (t) => (Math.sin(TAU * f * t) * Math.exp(-t * 4) + 0.5 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 7) + 0.25 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 11)) * Math.min(1, t / 0.002));
  const step = () => shaped(low(noise(0.09), 700), (t) => Math.exp(-t * 45) * 2);
  return {
    whoosh: () => shaped(low(noise(0.5), 1500), (t) => Math.sin(Math.PI * Math.min(1, t / 0.5)) ** 2 * 2.2),
    thunk,
    slap: () => together(shaped(high(noise(0.22), 900), (t) => Math.exp(-t * 42) * 1.3), thunk(130, 0.25)),
    splat: () => together(shaped(low(noise(0.35), 900), (t) => Math.exp(-t * 16) * 2.2), thunk(70, 0.35)),
    rumble: () => shaped(low(noise(1.6), 160), (t) => 7 * Math.min(1, t / 0.15) * Math.min(1, (1.6 - t) / 0.3)),
    steps: () => {
      const x = new Float32Array(samples(1.8));
      for (let i = 0; i < 4; i++) x.set(step(), samples(i * 0.45));
      return x;
    },
    creak: () => high(low(glide(0.6, (t) => 130 * (1 + 0.35 * Math.sin((TAU * 1.3 * t) / 0.6)), (t) => Math.sin((Math.PI * t) / 0.6), (p) => (p % 1 < 0.08 ? 1 : 0)), 2400, 1), 200),
    boing: () => glide(0.4, (t) => 260 * (1 + 1.25 * t + 0.12 * Math.sin(TAU * 14 * t)), (t) => Math.exp(-t * 7)),
    squeak: () => glide(0.13, (t) => 1500 * (1 + 0.4 * Math.sin((Math.PI * t) / 0.13)), (t) => Math.sin((Math.PI * t) / 0.13)),
    pop: () => glide(0.12, (t) => 300 + 7500 * t, (t) => Math.exp(-t * 26)),
    horn: () =>
      low(
        glide(
          0.85,
          (t) => 330 + 330 * Math.min(1, t / 0.18) - 120 * Math.max(0, t - 0.5) + 18 * Math.sin(TAU * 26 * t),
          (t) => Math.min(1, t / 0.03) * Math.min(1, (0.85 - t) / 0.2) * 0.6,
          (p) => [1, 2, 3, 4, 5, 6, 7, 8].reduce((s, k) => s + Math.sin(TAU * p * k) / k, 0),
        ),
        3200,
        1,
      ),
    bell: () => bell(1318.5, 1.2),
    tada: () => together(...[523.25, 659.25, 783.99, 1046.5].map((f, i) => { const b = bell(f, 1.4); const x = new Float32Array(b.length + samples(0.3)); x.set(b, samples(i * 0.09)); return x; })),
    cheer: () => shaped(low(high(noise(1.8), 500), 1600), (t) => 1.6 * Math.min(1, t / 0.15) * Math.min(1, (1.8 - t) / 0.7) * (0.75 + 0.25 * Math.sin(TAU * 5.3 * t) * Math.sin(TAU * 1.7 * t))),
    wind: () => shaped(low(high(noise(3), 300), 900), (t) => Math.min(1, t / 0.5) * Math.min(1, (3 - t) / 0.5) * (0.6 + 0.4 * Math.sin(TAU * 0.5 * t))),
    tick: () => wave(0.05, (t) => Math.sin(TAU * 1900 * t) * Math.exp(-t * 110)),
  };
};

export const SYNTH_NAMES = Object.keys(makers(48000));
/** synth("boing", 48000) -> the sound, left and right after each other */
export const synth = (name, rate) => {
  const x = makers(rate)[name]();
  return Float32Array.from({ length: x.length * 2 }, (_, i) => x[i >> 1]);
};
