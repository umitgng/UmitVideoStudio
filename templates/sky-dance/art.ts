// Pixel art for the phonics letters (8x8 lowercase) and their pictures (12x12). "." is transparent.

export const LETTERS: Record<string, string[]> = {
  s: ["..xxxxx.", ".xx.....", ".xx.....", "..xxxx..", ".....xx.", ".....xx.", ".xxxxx..", "........"],
  a: ["........", "..xxxx..", ".....xx.", "..xxxxx.", ".xx..xx.", ".xx..xx.", "..xxxxx.", "........"],
  t: ["..xx....", "..xx....", "xxxxxx..", "..xx....", "..xx....", "..xx..x.", "...xxx..", "........"],
  i: ["...xx...", "........", "..xxx...", "...xx...", "...xx...", "...xx...", "..xxxx..", "........"],
  p: ["........", ".xxxxx..", ".xx..xx.", ".xx..xx.", ".xxxxx..", ".xx.....", ".xx.....", ".xx....."],
  n: ["........", ".xxxxx..", ".xx..xx.", ".xx..xx.", ".xx..xx.", ".xx..xx.", ".xx..xx.", "........"],
};

/** Each letter has its own colour, used for the block, the HUD slot and the big letter. */
export const LETTER_COLOR: Record<string, string> = { s: "#ff4fa3", a: "#ff8a1f", t: "#ffd400", i: "#3ddc6a", p: "#2bb8ff", n: "#9b6bff" };

export const ICONS: Record<string, { rows: string[]; palette: Record<string, string> }> = {
  sun: {
    palette: { y: "#ffd84a", o: "#ff9a1f", k: "#5a3200", r: "#ff6a6a" },
    rows: [
      "....o..o....",
      ".o...yy...o.",
      "....yyyy....",
      "..yyyyyyyy..",
      "..ykyyyyky..",
      "oyyyyyyyyyyo",
      "oyryyyyyyryo",
      "..yykyykyy..",
      "..yyykkyyy..",
      "....yyyy....",
      ".o...yy...o.",
      "....o..o....",
    ],
  },
  apple: {
    palette: { r: "#e8323c", w: "#ffb3b3", g: "#3ddc6a", n: "#7a4a1a" },
    rows: [
      "......n.....",
      ".....ngg....",
      "....n.gg....",
      "..rrr.rrr...",
      ".rrrrrrrrr..",
      ".rwrrrrrrr..",
      ".rwrrrrrrr..",
      ".rrrrrrrrr..",
      ".rrrrrrrrr..",
      "..rrrrrrr...",
      "...rr.rr....",
      "............",
    ],
  },
  tiger: {
    palette: { o: "#ff9a1f", k: "#2a1a10", w: "#ffffff", p: "#ff7aa0" },
    rows: [
      "..o......o..",
      ".ooo....ooo.",
      "ooooookooooo",
      "okooooooooko",
      "oowkooookwoo",
      "oooooooooooo",
      "kooowppwoook",
      "oooowwwwoooo",
      ".ooowkkwooo.",
      "..oowwwwoo..",
      "...oooooo...",
      "............",
    ],
  },
  insect: {
    palette: { r: "#e8323c", k: "#1a1a22", w: "#ffffff" },
    rows: [
      "...k....k...",
      "....k..k....",
      "....kkkk....",
      "...kwkkwk...",
      "..rrrkkrrr..",
      ".rkkrkkrkkr.",
      ".rkkrkkrkkr.",
      ".rrrrkkrrrr.",
      ".rkkrkkrkkr.",
      "..rrrkkrrr..",
      "...rrkkrr...",
      "............",
    ],
  },
  panda: {
    palette: { w: "#ffffff", k: "#1a1a22", p: "#ff9ec4" },
    rows: [
      ".kk......kk.",
      "kkkwwwwwwkkk",
      "kkwwwwwwwwkk",
      ".wwwwwwwwww.",
      "wkkkwwwwkkkw",
      "wkwkwwwwkwkw",
      "wkkkwwwwkkkw",
      "wwwwwkkwwwww",
      "wpwwwwwwwwpw",
      ".wwwkwwkwww.",
      "..wwwkkwww..",
      "...wwwwww...",
    ],
  },
  nose: {
    palette: { s: "#ffc9a3", d: "#f0a37a", k: "#8a4a2a" },
    rows: [
      "....ssss....",
      "....sdds....",
      "....sdds....",
      "...ssddss...",
      "...sdddds...",
      "..ssddddss..",
      "..sdddddds..",
      ".ssddddddss.",
      ".sdkkddkkds.",
      ".ssddddddss.",
      "..ssssssss..",
      "............",
    ],
  },
};

/** Pixel helmet and seatbelt buckle for the "ready" checklist. */
export const HELMET = {
  palette: { r: "#ff3355", w: "#ffffff", b: "#7fd3ff", k: "#1a1a22" },
  rows: ["...rrrrrr...", "..rrrrrrrr..", ".rrwwrrrrrr.", ".rrwrrrrrrr.", "rrrrrrrrrrrr", "rrbbbbbbbbrr", "rbbbbbbbbbbr", "rbbwbbbbbbbr", "rrbbbbbbbbrr", "rr........rr", "kk........kk", "............"],
};
