// Puts a known text on its recording: when is each word said? No download, no service.
// Every letter stands for a kind of sound. A hidden Markov model walks through "[pause] word [pause] word ..." along the
// recording; it starts from rough rules (vowels are loud, s and sh hiss, p t k are quiet) and then learns this speaker's own
// sounds from this very recording in a few rounds. Best for languages written as they are spoken (Turkish, Spanish, Italian...);
// English gets a small set of spelling rules. Latin, Cyrillic and Greek letters.
const SR = 16000;
const HOP = 160; // 10 ms
const N = 512;

const CLASS = Object.fromEntries(
  Object.entries({ a: "aâà", e: "eêéæ", y: "ı", i: "iî", o: "o", q: "ö", u: "u", w: "ü", s: "szxθ", S: "şçcjš", f: "fhv", V: "w", j: "ğy", l: "lr", m: "mnñ", b: "bdg", p: "ptkq" }).flatMap(([c, letters]) => [...letters].map((l) => [l, c])),
);
CLASS.v = "V";
CLASS.c = "S"; // Turkish c, ç; other languages come through soundsOf with k or s
export const VOWELS = new Set("aeyioquw");
// a rough start: [loudness 0..1, hiss, brightness]
const ROUGH = {
  sil: [0.03, 0, 0], a: [0.93, -0.8, -0.1], e: [0.9, -0.5, 0.4], y: [0.78, -0.6, 0], i: [0.78, -0.2, 0.7], o: [0.88, -0.9, -0.7], q: [0.83, -0.6, -0.1],
  u: [0.78, -0.9, -0.8], w: [0.76, -0.5, 0.1], s: [0.55, 2, 2], S: [0.6, 1.6, 1.7], f: [0.42, 0.8, 0.8], V: [0.65, -0.5, -0.4], j: [0.75, -0.4, 0.3],
  l: [0.72, -0.5, 0], m: [0.66, -0.8, -0.6], b: [0.5, -0.2, -0.2], p: [0.36, 0.4, 0.4],
};
const KINDS = Object.keys(ROUGH);

// ---------- text -> sounds ----------
const ONES = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const turkishNumber = (n) => {
  if (n < 10) return ONES[n];
  const out = [];
  for (const [size, name] of [[1e6, "milyon"], [1e3, "bin"], [100, "yüz"]]) {
    const k = Math.floor(n / size);
    if (!k) continue;
    if (k > 1 || size === 1e6) out.push(turkishNumber(k));
    out.push(name);
    n %= size;
  }
  if (n >= 10) out.push(TENS[Math.floor(n / 10)]);
  if (n % 10) out.push(ONES[n % 10]);
  return out.join("");
};
const EN_ONES = ["zirow", "wan", "tu", "tri", "for", "fayv", "siks", "sevin", "eyt", "nayn", "ten", "ilevin", "twelv", "tortin", "fortin", "fiftin", "sikstin", "sevintin", "eytin", "nayntin"];
const EN_TENS = ["", "", "twenti", "torti", "forti", "fifti", "siksti", "seventi", "eyti", "naynti"];
const englishNumber = (n) => {
  if (n < 20) return EN_ONES[n];
  if (n < 100) return EN_TENS[Math.floor(n / 10)] + (n % 10 ? EN_ONES[n % 10] : "");
  if (n >= 1100 && n < 2100 && n % 1000 >= 100) return englishNumber(Math.floor(n / 100)) + (n % 100 ? englishNumber(n % 100) : "handrid"); // years
  for (const [size, name] of [[1e6, "milyin"], [1e3, "tauzind"], [100, "handrid"]]) if (n >= size) return englishNumber(Math.floor(n / size)) + name + (n % size ? englishNumber(n % size) : "");
  return "";
};
const CYRILLIC = { а: "a", б: "b", в: "v", г: "g", ґ: "g", д: "d", е: "ye", ё: "yo", є: "ye", ж: "ş", з: "z", и: "i", і: "i", ї: "yi", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ş", ш: "ş", щ: "ş", ъ: "", ы: "ı", ь: "", э: "e", ю: "yu", я: "ya" };
const GREEK = { α: "a", β: "v", γ: "y", δ: "d", ε: "e", ζ: "z", η: "i", θ: "f", ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "ks", ο: "o", π: "p", ρ: "r", σ: "s", ς: "s", τ: "t", υ: "i", φ: "f", χ: "h", ψ: "ps", ω: "o" };
const ENGLISH = [
  [/^(\w+)'s$/, "$1s"], [/'/g, ""], [/^the$/, "fı"], [/^of$/, "ov"], [/^one$/, "wan"], [/^once$/, "wans"], [/^two$/, "tu"], [/^eye(s?)$/, "ay$1"], [/^are$/, "ar"], [/^(wh|h)o(se|m)?$/, "hu$2"],
  [/^kn/, "n"], [/^wr/, "r"], [/mb$/, "m"], [/tch/g, "ş"], [/[cst]h/g, (m) => (m === "th" ? "f" : "ş")], [/ph/g, "f"], [/[ts]ion/g, "şin"], [/igh/g, "ay"], [/ough/g, "o"], [/augh/g, "o"], [/wh/g, "w"], [/qu/g, "kw"], [/ck/g, "k"], [/dge?$/, "dj"],
  [/([^aeiou])le$/, "$1ıl"], [/([^aeiou])les$/, "$1ılz"], [/([dt])ed$/, "$1id"], [/([^aeiou])ed$/, "$1d"], [/([aeiou])([bcdfgklmnprstvz])e(s?)$/, (_, v, c, s) => ({ a: "ey", e: "i", i: "ay", o: "o", u: "yu" })[v] + c + s],
  [/e$/, (m, i) => (i > 2 ? "" : "i")], [/ee|ea/g, "i"], [/oo/g, "u"], [/ou|ow/g, "au"], [/oa/g, "o"], [/ai|ay|ei|ey/g, "ey"], [/au|aw/g, "o"], [/c(?=[eiy])/g, "s"], [/c/g, "k"], [/([bdfgklmnprstz])\1/g, "$1"], [/y$/, "i"],
];
const OTHER = [[/sch/g, "ş"], [/ch|sh|cz|sz/g, "ş"], [/ph/g, "f"], [/qu/g, "k"], [/c(?=[eiyéè])/g, "s"], [/c/g, "k"], [/ou/g, "u"], [/ie/g, "i"], [/([bcdfgklmnprst])\1/g, "$1"]];

/** The sounds of a written word as letters, spelled the way they are said: "phone" -> f o n */
export const lettersOf = (word, lang = "en") => {
  let w = word.toLocaleLowerCase(lang).replace(/’/g, "'");
  w = w.replace(/\d+/g, (d) => (lang === "tr" ? turkishNumber(+d) : lang === "en" ? englishNumber(+d) : "an".repeat(d.length)));
  w = w.replace(/[а-яёєіїґ]/g, (c) => CYRILLIC[c] ?? "").replace(/[α-ως]/g, (c) => GREEK[c] ?? "");
  if (lang !== "tr") {
    for (const [re, to] of lang === "en" ? ENGLISH : OTHER) w = w.replace(re, to);
  }
  return [...w].map((c) => (CLASS[c] ? c : c.normalize("NFD")[0])).filter((c) => CLASS[c]);
};
/** The same as class letters; empty for a word without letters or digits. */
export const soundsOf = (word, lang = "en") => lettersOf(word, lang).map((c) => CLASS[c]);

/**
 * The spoken words of a script: { text, line, who? }. A line is a sentence. Left out: # headings, > notes, [stage directions],
 * (remarks), --- rules. "MIRA: Hello" gives the words of that line to Mira.
 */
export const readScript = (source, lang = "en") => {
  const words = [];
  let line = 0;
  let who = null;
  for (const raw of source.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/)) {
    if (/^\s*(#|>|-{3,}|$)/.test(raw)) continue;
    const m = raw.match(/^\s*([\p{Lu}][\p{Lu}\d _-]{1,20}):\s*(.*)$/u);
    if (m) who = m[1].trim();
    const spoken = (m ? m[2] : raw).replace(/\[[^\]]*\]|\([^)]*\)/g, " ").replace(/[*_`]/g, "");
    for (const token of spoken.split(/\s+/).filter(Boolean)) {
      if (!soundsOf(token, lang).length) {
        if (words.length && /^[.,;:!?…–—-]+$/.test(token)) words[words.length - 1].text += token;
        continue;
      }
      words.push({ text: token, line, ...(who ? { who } : {}) });
      if (/[.!?…]["”’')»]*$/.test(token)) line++;
    }
    if (words.length && words[words.length - 1].line === line) line++;
  }
  return words;
};

// ---------- recording -> measures, one row every 10 ms ----------
const fft = (re, im) => {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let l = 2; l <= n; l <<= 1) {
    const a = (-2 * Math.PI) / l;
    const h = l >> 1;
    for (let k = 0; k < h; k++) {
      const c = Math.cos(a * k);
      const s = Math.sin(a * k);
      for (let i = k; i < n; i += l) {
        const j = i + h;
        const x = re[j] * c - im[j] * s;
        const y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
};
const percentile = (a, p) => Float64Array.from(a).sort()[Math.floor(p * (a.length - 1))];

const measure = (x) => {
  const T = Math.floor(x.length / HOP);
  const BANDS = 22;
  const mel = (f) => 2595 * Math.log10(1 + f / 700);
  const edge = Array.from({ length: BANDS + 2 }, (_, i) => 700 * (10 ** ((mel(80) + ((mel(7600) - mel(80)) * i) / (BANDS + 1)) / 2595) - 1));
  const loud = new Float64Array(T);
  const hiss = new Float64Array(T);
  const bright = new Float64Array(T);
  const cepstra = [];
  for (let t = 0; t < T; t++) {
    const re = new Float64Array(N);
    const im = new Float64Array(N);
    const mid = t * HOP + HOP / 2;
    for (let i = 0; i < 400; i++) {
      const j = mid - 200 + i;
      re[i] = ((x[j] || 0) - 0.95 * (x[j - 1] || 0)) * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / 399));
    }
    fft(re, im);
    const band = new Float64Array(BANDS);
    let sum = 1e-10;
    let high = 1e-10;
    let centre = 0;
    for (let k = 2; k < N / 2; k++) {
      const p = re[k] ** 2 + im[k] ** 2;
      const f = (k * SR) / N;
      sum += p;
      if (f > 3500) high += p;
      centre += p * f;
      for (let b = 0; b < BANDS; b++)
        if (f > edge[b] && f < edge[b + 2]) band[b] += p * (f < edge[b + 1] ? (f - edge[b]) / (edge[b + 1] - edge[b]) : (edge[b + 2] - f) / (edge[b + 2] - edge[b + 1]));
    }
    loud[t] = 10 * Math.log10(sum);
    hiss[t] = 10 * Math.log10(high / sum);
    bright[t] = centre / sum;
    const logs = band.map((v) => Math.log(v + 1e-8));
    cepstra.push(Array.from({ length: 12 }, (_, q) => logs.reduce((s, v, b) => s + v * Math.cos((Math.PI * (q + 1) * (b + 0.5)) / BANDS), 0)));
  }
  const lo = percentile(loud, 0.04);
  const up = percentile(loud, 0.95);
  const level = Array.from(loud, (v) => Math.max(-0.1, Math.min(1.15, (v - lo) / (up - lo || 1))));
  const scored = (a) => {
    const s = Array.from(a).filter((_, i) => level[i] > 0.45);
    const m = s.reduce((p, q) => p + q, 0) / s.length;
    const d = Math.sqrt(s.reduce((p, q) => p + (q - m) ** 2, 0) / s.length) || 1;
    return Array.from(a, (v) => (v - m) / d);
  };
  const h = scored(hiss);
  const b = scored(bright);
  const base = cepstra.map((m, t) => [level[t] * 8, ...m]);
  return {
    T,
    level,
    rough: level.map((e, t) => [e, h[t], b[t]]),
    // for the learned rounds: the cepstra and how they change
    features: base.map((m, t) => {
      const before = base[Math.max(0, t - 2)];
      const after = base[Math.min(T - 1, t + 2)];
      return [...m, ...m.map((_, i) => (after[i] - before[i]) / 2)];
    }),
  };
};

/** 1 for every 10 ms inside a real pause (quiet for 0.1 s or more), breaths next to a pause included */
export const pausesOf = (x, T = Math.floor(x.length / HOP)) => {
  const e = [];
  for (let t = 0; t < T; t++) {
    let s = 0;
    for (let i = -80; i < 240; i++) s += (x[t * HOP + i] || 0) ** 2;
    e.push(10 * Math.log10(s / 320 + 1e-10));
  }
  const limit = Math.max(percentile(e, 0.95) - 32, percentile(e, 0.03) + 4);
  const out = new Uint8Array(T);
  for (let t = 0; t < T; t++)
    if (e[t] < limit) {
      let j = t;
      while (j < T && e[j] < limit) j++;
      if (j - t >= 10) out.fill(1, t, j);
      t = j;
    }
  // a breath: faint noise without any vibration of the voice
  const ceiling = percentile(e, 0.95) - 17;
  const breath = (t) => {
    if (e[t] > ceiling) return false;
    const c = t * HOP + 80;
    let top = 0;
    for (let lag = 40; lag <= 230; lag++) {
      let s = 0;
      let p = 1e-12;
      let r = 1e-12;
      for (let i = -240; i < 240; i += 2) {
        const u = x[c + i] || 0;
        const w = x[c + i + lag] || 0;
        s += u * w;
        p += u * u;
        r += w * w;
      }
      top = Math.max(top, s / Math.sqrt(p * r));
    }
    return top < 0.62;
  };
  for (let round = 0; round < 2; round++)
    for (let t = 1; t < T; t++)
      if (out[t - 1] && !out[t]) {
        let j = t;
        let miss = 0;
        while (j < T && !out[j] && miss < 3) {
          miss = breath(j) ? 0 : miss + 1;
          j++;
        }
        j -= miss;
        if (j - t >= 7) out.fill(1, t, j);
        t = Math.max(t, j);
      }
  return out;
};

// ---------- the walk (Viterbi) ----------
const COST = { sentence: -45, comma: -12, pauseInside: -5, soundInPause: -7 };
const walk = (sounds, words, score, T, level) => {
  const states = [];
  const add = (c, i, w, n, stay) => {
    for (let k = 0; k < n; k++) states.push({ c, i, w, stay: k === n - 1 ? stay : -1e9, go: k === n - 1 ? Math.log(1 - Math.exp(stay)) : 0, first: k === 0, enter: 0, skip: 0 });
  };
  words.forEach((_, w) => {
    const before = words[w - 1]?.text;
    const long = !before || /[.!?…]["”’')»]*$/.test(before);
    const short = !long && /[,;:–—-]$/.test(before);
    const s = states.length;
    add("sil", -1, w, 4, Math.log(long ? 0.97 : 0.93));
    if (w) states[s].enter = long || short ? 0 : COST.pauseInside;
    for (let i = s; i < states.length; i++) states[i].skip = long ? COST.sentence : short ? COST.comma : 0;
    sounds[w].forEach((c, i) => add(c, i, w, VOWELS.has(c) ? 3 : 2, Math.log(VOWELS.has(c) ? 0.86 : 0.78)));
  });
  add("sil", -1, words.length, 1, Math.log(0.97));
  const S = states.length;
  if (S > T * 1.5) throw new Error("the text is far too long for this recording: is it the same text?");
  const jump = new Int32Array(S).fill(-1); // from the last sound of a word straight to the next word
  for (let j = 1; j < S; j++)
    if (states[j].i === 0 && states[j].first && states[j].w > 0) {
      let i = j - 1;
      while (states[i].c === "sil" && states[i].i < 0) i--;
      jump[j] = i;
    }
  // only states near the place the speech has reached are followed; a long recording stays quick
  const spoken = new Float64Array(T + 1);
  for (let t = 0; t < T; t++) spoken[t + 1] = spoken[t] + (level[t] > 0.3 ? 1 : 0);
  const half = S < 5000 ? S : Math.max(2500, Math.ceil(S * 0.08));
  const G = Math.min(S, 2 * half);
  const back = new Uint8Array(T * G);
  const from = new Int32Array(T);
  let P = new Float64Array(S).fill(-Infinity);
  let Q = new Float64Array(S);
  P[0] = 0;
  for (let t = 0; t < T; t++) {
    const o = Math.max(0, Math.min(S - G, Math.floor((spoken[t] / spoken[T]) * S) - half));
    from[t] = o;
    Q.fill(-Infinity);
    for (let j = o; j < o + G; j++) {
      if (t === 0 && j > 0) break;
      let b = t === 0 ? 0 : P[j] + states[j].stay;
      let k = 0;
      if (j > 0) {
        const v = P[j - 1] + states[j - 1].go + states[j].enter;
        if (v > b) [b, k] = [v, 1];
      }
      const a = jump[j];
      if (a >= 0) {
        const v = P[a] + states[a].go + states[j - 1].skip;
        if (v > b) [b, k] = [v, 2];
      }
      if (b > -1e8) {
        Q[j] = b + score[t][states[j].c];
        back[t * G + j - o] = k;
      }
    }
    [P, Q] = [Q, P];
  }
  let j = P[S - 1] > P[S - 2] ? S - 1 : S - 2;
  if (!Number.isFinite(P[j])) throw new Error("the text does not fit this recording: is it the same text?");
  const path = new Int32Array(T);
  for (let t = T - 1; t >= 0; t--) {
    path[t] = j;
    const k = back[t * G + j - from[t]];
    j = k === 0 ? j : k === 1 ? j - 1 : jump[j];
  }
  return { path, states };
};

const learn = (features, kinds) => {
  const d = features[0].length;
  const stats = (rows) => {
    const m = new Float64Array(d);
    const s = new Float64Array(d);
    for (const t of rows) for (let i = 0; i < d; i++) m[i] += features[t][i] / rows.length;
    for (const t of rows) for (let i = 0; i < d; i++) s[i] += (features[t][i] - m[i]) ** 2 / rows.length;
    return { m, s, n: rows.length };
  };
  const all = stats(features.map((_, t) => t));
  return Object.fromEntries(
    KINDS.map((c) => {
      const rows = [];
      kinds.forEach((k, t) => k === c && rows.push(t));
      const own = rows.length ? stats(rows) : all;
      const k = own.n / (own.n + 25); // few examples: lean on the average
      return [c, { m: own.m, s: own.s.map((v, i) => Math.max(0.06 * all.s[i], k * v + (1 - k) * all.s[i])) }];
    }),
  );
};

/**
 * align(samples at 16 kHz, words of readScript) -> per word { from, to } in seconds, `doubt` (it runs over a pause, or lasts too long) and
 * `sounds`, the { from, to } of each of its lettersOf.
 */
export const align = (x, words, lang = "en", rounds = 9) => {
  const { T, level, rough, features } = measure(x);
  const pauses = pausesOf(x, T);
  const sounds = words.map((w) => soundsOf(w.text, lang));
  const rules = (p, t) => {
    if (pauses[t]) {
      for (const c of KINDS) if (c !== "sil") p[c] += COST.soundInPause;
    } else if (level[t] > 0.4) p.sil -= 12;
    return p;
  };
  const first = rough.map((f) =>
    Object.fromEntries(
      KINDS.map((c) => {
        const k = ROUGH[c];
        const quiet = c === "sil";
        const wide = quiet ? 0.1 : 0.2;
        const d = quiet ? 1 : ((Math.max(-2, Math.min(2.5, f[1])) - k[1]) / 0.9) ** 2 + ((Math.max(-2, Math.min(2.5, f[2])) - k[2]) / 0.9) ** 2;
        return [c, -0.5 * (((f[0] - k[0]) / wide) ** 2 + d) - Math.log(wide)];
      }),
    ),
  );
  let score = first.map((p, t) => rules({ ...p }, t));
  let r;
  for (let i = 0; i <= rounds; i++) {
    r = walk(sounds, words, score, T, level);
    if (i === rounds) break;
    const g = learn(features, Array.from(r.path, (j) => r.states[j].c));
    const trust = Math.max(0.15, 0.6 - 0.1 * i); // the rough rules count less every round
    score = features.map((f, t) =>
      rules(
        Object.fromEntries(
          KINDS.map((c) => {
            const { m, s: v } = g[c];
            let s = 0;
            for (let k = 0; k < f.length; k++) s -= 0.5 * ((f[k] - m[k]) ** 2 / v[k] + Math.log(v[k]));
            return [c, s * 0.1 + trust * first[t][c]];
          }),
        ),
        t,
      ),
    );
  }
  const out = words.map((_, w) => ({ from: -1, to: -1, own: sounds[w].map(() => ({ from: -1, to: -1 })) }));
  r.path.forEach((j, t) => {
    const s = r.states[j];
    if (s.i < 0) return;
    if (out[s.w].from < 0) out[s.w].from = t;
    out[s.w].to = t + 1;
    const one = out[s.w].own[s.i];
    if (one.from < 0) one.from = t;
    one.to = t + 1;
  });
  const seconds = ({ from, to }) => ({ from: (from * HOP) / SR, to: (to * HOP) / SR });
  return out.map(({ from, to, own }, w) => {
    const syllables = Math.max(1, sounds[w].filter((c) => VOWELS.has(c)).length);
    let run = 0;
    let longest = 0;
    for (let t = from; t < to; t++) {
      run = level[t] < 0.12 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    return { ...seconds({ from, to }), sounds: own.map(seconds), doubt: longest >= 18 || (to - from) / syllables > 60 };
  });
};
