// The dance crew: four original blocky characters. Faces and shirts are 8x8 pixel grids.

export type Extra = "cape" | "crown" | "stem" | "chick";
export type CharacterSpec = {
  name: string;
  palette: Record<string, string>;
  face: string[];
  shirt: string[];
  /** Back and top of the head. */
  hair: string;
  skin: string;
  sleeve: string;
  forearm: string;
  pants: string;
  shoes: string;
  extra: Extra;
};

export const CAPE_KID: CharacterSpec = {
  name: "Cape Kid",
  palette: { h: "#3a2416", s: "#f2c39b", m: "#2b59ff", w: "#ffffff", k: "#111122", r: "#c2304a", b: "#2b59ff", y: "#ffd400", t: "#d8262f" },
  face: ["hhhhhhhh", "hhhhhhhh", "hssssssh", "mmmmmmmm", "mwkmmkwm", "srssssrs", "ssrrrrss", "ssssssss"],
  shirt: ["bbbbbbbb", "bbbyybbb", "bbyyyybb", "byyyyyyb", "bbyyyybb", "bybbbbyb", "bbbbbbbb", "tttytttt"],
  hair: "#3a2416",
  skin: "#f2c39b",
  sleeve: "#2b59ff",
  forearm: "#2b59ff",
  pants: "#2b59ff",
  shoes: "#d8262f",
  extra: "cape",
};

export const SNOWY: CharacterSpec = {
  name: "Snowy",
  palette: { c: "#cfeeff", s: "#ffe0cc", k: "#1d2a55", p: "#ff9ec4", r: "#e0507a", l: "#7fd3ff", w: "#ffffff", d: "#4aa8e8" },
  face: ["cccccccc", "cccccccc", "cssssssc", "cssssssc", "cskssksc", "cpsssspc", "cssrrssc", "cssssssc"],
  shirt: ["llllllll", "lwllllwl", "llllllll", "lllwllll", "llllllll", "lwllllll", "lllllwll", "dddddddd"],
  hair: "#cfeeff",
  skin: "#ffe0cc",
  sleeve: "#7fd3ff",
  forearm: "#ffe0cc",
  pants: "#4aa8e8",
  shoes: "#ffffff",
  extra: "crown",
};

export const BANANITO: CharacterSpec = {
  name: "Bananito",
  palette: { y: "#ffe135", w: "#ffffff", k: "#111111", r: "#e0403a", n: "#8a5a1c", o: "#f5c400" },
  face: ["yyyyyyyy", "yyyyyyyy", "ywwyywwy", "ywkyywky", "yyyyyyyy", "yyyyyyyy", "yyrrrryy", "yyyrryyy"],
  shirt: ["yyyyyyyy", "yynyyyyy", "yyyyyyoy", "yoyyyyyy", "yyyyynyy", "yyyyyyyy", "ynyyyoyy", "yyyyyyyy"],
  hair: "#ffe135",
  skin: "#ffe135",
  sleeve: "#ffe135",
  forearm: "#ffe135",
  pants: "#f5c400",
  shoes: "#8a5a1c",
  extra: "stem",
};

export const DISCO_CHICK: CharacterSpec = {
  name: "Disco Chick",
  palette: { w: "#ffffff", k: "#151520", g: "#8f7bff", p: "#ffb3c7", f: "#e9e9f2", o: "#ff9a1f" },
  face: ["wwwwwwww", "wwwwwwww", "kkkkkkkk", "wkgkkgkw", "wwwwwwww", "wpwwwwpw", "wwwwwwww", "wwwwwwww"],
  shirt: ["wwwwwwww", "wfwwfwww", "wwwwwwfw", "wwfwwwww", "wwwwwfww", "wfwwwwww", "wwwwfwww", "wwwwwwww"],
  hair: "#ffffff",
  skin: "#ffffff",
  sleeve: "#ffffff",
  forearm: "#ffffff",
  pants: "#ff9a1f",
  shoes: "#ff9a1f",
  extra: "chick",
};

export const CREW = [CAPE_KID, SNOWY, BANANITO, DISCO_CHICK];
