// Music made by code: our own, free to use anywhere. compose(seconds, { mood, phrases }) -> samples (mono, 44.1 kHz)
//   happy  120 BPM, plucked notes over a walking bass, first beat at 0; the last 3 seconds hold a chord
//   calm   slow warm chords, to lie under a voice
//   night  the same in a minor key, darker and sparser
export const TUNE_RATE = 44100;
export const MOODS = ["happy", "calm", "night"];
const SR = TUNE_RATE;
const PEAK = 0.89; // -1 dBFS
const DRIVE = 1.6; // soft saturation: the happy tune comes out close to -14 LUFS under that peak
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

const finish = (pcm, drive, top) => {
  const peak = pcm.reduce((p, x) => Math.max(p, Math.abs(x)), 1e-9);
  return pcm.map((x) => (Math.tanh((drive * x) / peak) / Math.tanh(drive)) * top);
};

// C, A minor, F, G: a phrase of four notes per bar over them, never the same twice in a row
const CHORDS = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
const FIGURES = [[0, 1, 2, 1], [2, 1, 0, 1], [0, 2, 1, 2], [1, 2, 2, 0]];

const happy = (seconds, phrases) => {
  const pcm = new Float32Array(Math.round(SR * seconds));
  const tone = (start, length, midi, level, bright = 1) => {
    const f = hz(midi);
    const n = Math.floor(length * SR);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.min(1, t / 0.01) * Math.exp((-3 * t) / length) * Math.min(1, (length - t) / 0.05);
      const w = Math.sin(2 * Math.PI * f * t) + bright * (0.45 * Math.sin(4 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t));
      const k = Math.floor(start * SR) + i;
      if (k < pcm.length) pcm[k] += level * env * w;
    }
  };
  let seed = 7;
  const noise = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 1073741824 - 1;
  const tick = (start) => {
    for (let i = 0; i < SR * 0.03; i++) pcm[Math.floor(start * SR) + i] += 0.12 * noise() * Math.exp(-i / (SR * 0.006));
  };
  const end = seconds - 3;
  const own = Array.from({ length: Math.floor(end / 2) }, (_, bar) => [bar * 2, FIGURES[(bar + Math.floor(bar / 4)) % 4].map((n) => CHORDS[bar % 4][n] + 12)]);
  for (const [at, notes] of phrases ?? own) notes.forEach((m, i) => tone(at + i * 0.5, 0.48, m, 0.5));
  for (let b = 0; b < Math.floor(end * 2); b++) {
    const bass = phrases ? [48, 50, 52, 55][Math.floor(b / 4) % 4] : CHORDS[Math.floor(b / 4) % 4][0] - 12;
    tone(b * 0.5, 0.45, bass, 0.35, 0.3);
    tick(b * 0.5);
  }
  for (const m of [60, 64, 67, 72]) tone(end, 3, m, 0.28, 0.6);
  return finish(pcm, DRIVE, PEAK);
};

const PADS = {
  // [seconds per chord, chords, how often a single high note falls]
  calm: [5, [[48, 55, 60, 64], [45, 52, 60, 64], [41, 53, 57, 60], [43, 50, 59, 62]], 2.5],
  night: [6, [[45, 52, 57, 60], [41, 48, 57, 60], [38, 50, 57, 65], [40, 52, 56, 59]], 4],
};
const pads = (seconds, mood) => {
  const [length, chords, every] = PADS[mood];
  const pcm = new Float32Array(Math.round(SR * seconds));
  const voice = (start, dur, midi, level, rise) => {
    const from = Math.floor(start * SR);
    const n = Math.floor(dur * SR);
    // two voices a hair apart move against each other, which sounds warm instead of electronic
    const [a, b] = [2 * Math.PI * hz(midi) * 0.9985, 2 * Math.PI * hz(midi) * 1.0015];
    for (let i = 0; i < n && from + i < pcm.length; i++) {
      const t = i / SR;
      const env = Math.sin((Math.PI / 2) * Math.min(1, t / rise)) ** 2 * Math.sin((Math.PI / 2) * Math.min(1, (dur - t) / (dur - rise))) ** 2;
      pcm[from + i] += level * env * (Math.sin(a * t) + Math.sin(b * t) + 0.3 * Math.sin(2 * a * t) + 0.08 * Math.sin(3 * b * t));
    }
  };
  for (let i = 0; i * length < seconds; i++) for (const [k, m] of chords[i % chords.length].entries()) voice(i * length - (i ? 1 : 0), length + 2.5, m, k ? 0.2 : 0.3, 1.8);
  for (let i = 1; i * every < seconds - 3; i++) {
    const chord = chords[Math.floor((i * every) / length) % chords.length];
    voice(i * every, 3, chord[1 + ((i * 2) % 3)] + 12, 0.12, 0.05);
  }
  return finish(pcm, 1, 0.6);
};

export const compose = (seconds, { mood = "happy", phrases } = {}) => (mood === "happy" ? happy(seconds, phrases) : pads(seconds, mood));
