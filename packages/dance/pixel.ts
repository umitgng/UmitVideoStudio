import * as THREE from "three";

// Pixel-art textures from text grids: each character of a row is one pixel, looked up in a palette.
// Nearest-neighbour filtering keeps the pixels crisp however big they are drawn.

const cache = new Map<string, THREE.CanvasTexture>();

export const pixelTexture = (key: string, rows: string[], palette: Record<string, string>) => {
  const hit = cache.get(key);
  if (hit) return hit;
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const col = palette[ch];
      if (!col) return; // unknown or "." = transparent
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }),
  );
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
};

/** The same grid as an SVG data URL, for 2D overlays (icons in the HUD). */
export const pixelSvg = (rows: string[], palette: Record<string, string>) => {
  const rects = rows
    .flatMap((row, y) => [...row].map((ch, x) => (palette[ch] ? `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${palette[ch]}"/>` : "")))
    .join("");
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${rects}</svg>`,
  )}`;
};
