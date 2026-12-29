// The lips of whoever speaks: one letter for every frame of the film.
//   X at rest, M pressed lips, F lip under the teeth, A wide open, E half open, I narrow with teeth, O round, U small and round
import { lettersOf } from "./align.mjs";

const VOWEL = { a: "A", â: "A", à: "A", e: "E", ê: "E", é: "E", æ: "E", ı: "I", i: "I", î: "I", o: "O", ö: "O", u: "U", û: "U", ü: "U" };
const LIPS = { m: "M", b: "M", p: "M", f: "F", v: "F", w: "U" };
// every other consonant opens the mouth a little less than the vowel next to it
const BESIDE = { A: "E", E: "I", O: "U", U: "U", I: "I" };

/** words of readScript, times of align -> a string with one letter per frame at 30 fps; start: second the recording begins */
export const mouthsOf = (words, times, { frames, start = 0, lang = "en" }) => {
  const s = new Array(frames).fill("X");
  const at = (t) => (t + start) * 30;
  const closing = [];
  words.forEach((word, w) => {
    const letters = lettersOf(word.text, lang);
    times[w].sounds.forEach(({ from, to }, i) => {
      const beside = [1, -1, 2].map((d) => VOWEL[letters[i + d]]).find(Boolean);
      const shape = VOWEL[letters[i]] ?? LIPS[letters[i]] ?? BESIDE[beside] ?? "I";
      for (let k = Math.round(at(from)); k < Math.round(at(to)) && k < frames; k++) s[k] = shape;
      if (shape === "M" || shape === "F") closing.push([Math.min(frames - 1, Math.floor(at((from + to) / 2))), shape]);
    });
  });
  // lips must be seen closing, however short the sound is
  for (const [k, shape] of closing) {
    s[k] = shape;
    if (k && s[k - 1] !== "X") s[k - 1] = shape;
  }
  // nothing flickers for a single frame
  for (let k = 1; k < frames - 1; k++) if (s[k] !== s[k - 1] && s[k] !== s[k + 1] && !"MF".includes(s[k])) s[k] = s[k - 1];
  // and the mouth does not shut for a gap of three frames
  for (let k = 1; k < frames; k++) {
    if (s[k] !== "X" || s[k - 1] === "X") continue;
    let e = k;
    while (e < frames && s[e] === "X") e++;
    if (e - k < 4 && e < frames) s.fill("I", k, e);
  }
  return s.join("");
};
