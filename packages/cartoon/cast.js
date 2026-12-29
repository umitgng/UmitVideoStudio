// The people that come with the engine, invented for it. A video adds its own under "cast" in video.json; the settings of a
// person are described at the head of figure.js. Two people in one scene should differ in silhouette, not only in colour.
export const PEOPLE = {
  // 8, takes everything apart and nearly always puts it back together
  pip: { seed: 31, skin: "#f0bd92", body: "kid", head: "round", hair: { style: "spiky", color: "#c4571f" }, face: { eyes: "big", eyeSize: 1.2, glasses: "round", glassesColor: "#2a6f78", nose: "button", brows: "thin", freckles: true },
    top: { kind: "hoodie", color: "#2f9a96" }, bottom: { kind: "shorts", color: "#4b5a8a" }, shoes: { kind: "sneaker", color: "#f2c230" } },
  // 9, asks the question nobody thought of
  luna: { seed: 47, skin: "#a8714c", body: "kid", head: "bean", hair: { style: "bun", color: "#1e1714" }, face: { eyes: "big", eyeSize: 1.25, nose: "dot", brows: "arched", lashes: true },
    top: { kind: "dress", color: "#f0b32e", hem: 0.6 }, shoes: { kind: "boot", color: "#c8483c" } },
  // 55, baker, up since four, sings while he kneads
  otto: { seed: 58, skin: "#f8d2ac", body: "round", head: "wide", hair: { style: "baldsides", color: "#7a4a2a" }, hat: { kind: "chef", color: "#ffffff" }, moustache: "handlebar", facial: "#7a4a2a", face: { eyes: "bean", nose: "big", ears: 1, brows: "bushy", blush: true },
    top: { kind: "shirt", color: "#eef2f4" }, bottom: { kind: "pants", color: "#5a5f6a" }, shoes: { kind: "loafer", color: "#3a2a24" }, extras: [{ kind: "apron", color: "#d8584c" }] },
  // 29, always on her way somewhere, never late
  mira: { seed: 66, skin: "#c99067", body: "skinny", head: "egg", hair: { style: "curly", color: "#2b211c" }, face: { eyes: "bean", eyeSize: 1.1, nose: "point", brows: "arched", lashes: true },
    top: { kind: "sweater", color: "#7a5ab8" }, bottom: { kind: "skirt", color: "#2d3350" }, shoes: { kind: "boot", color: "#8a4b22" }, extras: ["earring"] },
  // 34, has a plan; the plan has a hole
  rufus: { seed: 73, skin: "#ffe2c2", body: "skinny", head: "long", hair: { style: "short", color: "#d9a441" }, hat: { kind: "beanie", color: "#c8483c" }, beard: "stubble", facial: "#a87828", face: { eyes: "small", nose: "point", ears: 1.2, brows: "thick" },
    top: { kind: "jacket", color: "#4a6a4f", color2: "#f0e4c8" }, bottom: { kind: "pants", color: "#3f5f8f" }, shoes: { kind: "sneaker", color: "#f4efe4" } },
  // 78, has seen it all and says so
  odette: { seed: 82, skin: "#f0bd92", body: "elder", head: "round", hair: { style: "bun", color: "#e4e0ea" }, face: { eyes: "bean", glasses: "square", glassesColor: "#6a3f7a", nose: "button", brows: "thin", wrinkles: true },
    top: { kind: "dress", color: "#4f7fae", hem: 0.4 }, shoes: { kind: "slipper", color: "#c86a8a" }, extras: [{ kind: "scarf", color: "#e8a83c" }] },
};
