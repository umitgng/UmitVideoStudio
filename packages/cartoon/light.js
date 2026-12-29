// Light and colour of a scene, and the looks of a genre laid over it. card = tint of the people: they are drawn flat and
// not lit by the lamps of the scene.
const BASE = { fogNear: 60, fogFar: 600, skyLight: 1.2, sunLight: 1.9, saturation: 1.1, vignette: 0.22, shadowSize: 14, azimuth: 50, elevation: 52, card: "#ffffff" };
export const LIGHTS = {
  day: { ...BASE, skyTop: "#4f9fe0", skyLow: "#d8eefa", sky: "#dff0ff", ground: "#b8a888", sun: "#fff2d8", fog: "#d8eefa" },
  evening: { ...BASE, azimuth: 25, elevation: 20, skyTop: "#5a5aa8", skyLow: "#ffb070", sky: "#ffd0b0", ground: "#8a6078", skyLight: 1.05, sun: "#ffb060", sunLight: 2.1, fog: "#f0a880", sunDisc: "#ffcf90", sunSize: 0.0025, card: "#ffe2c8", vignette: 0.3 },
  night: { ...BASE, skyTop: "#0e1234", skyLow: "#37407c", sky: "#8a9ae8", ground: "#3a3a64", skyLight: 1.1, sun: "#b8c8ff", sunLight: 1.1, fog: "#2a3266", saturation: 1.12, vignette: 0.42, card: "#b9c2f0" },
  inside: { ...BASE, azimuth: 62, elevation: 58, skyTop: "#4f9fe0", skyLow: "#d8eefa", sky: "#fff2de", ground: "#b09080", skyLight: 1.5, sun: "#fff0d0", sunLight: 1.8, fog: "#e8dcc8", vignette: 0.24, shadowSize: 8, card: "#fffaf0" },
  "inside-night": { ...BASE, azimuth: 70, elevation: 62, skyTop: "#0e1234", skyLow: "#2a3266", sky: "#ffd8a8", ground: "#5a4058", skyLight: 1.0, sun: "#ffdca0", sunLight: 1.35, fog: "#2a2038", vignette: 0.46, shadowSize: 8, card: "#fff0da" },
};
export const MOODS = {
  comedy: { saturation: 1.18, vignette: 0.18 },
  thriller: { saturation: 0.98, vignette: 0.62, skyLight: 0.85, sunLight: 1.1, gain: "#e6f0e4", card: "#d4dccc" },
  fairytale: { saturation: 1.2, vignette: 0.34, gain: "#fff4e0", lift: "#060208" },
  documentary: { saturation: 0.96, vignette: 0.28, gain: "#fff6e6" },
  drama: { saturation: 0.92, vignette: 0.44, skyLight: 1.0 },
  memory: { saturation: 0.72, vignette: 0.5, gain: "#ffe8c4" },
};
