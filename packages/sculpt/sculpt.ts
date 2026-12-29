import * as THREE from "three";
import type { V3 } from "./geo";

// Digital clay: shapes are signed distance functions (negative inside) that melt into each other with smin;
// mesh() turns one into a smooth surface with exact normals. No models, everything stays a function.
export type Sdf = (x: number, y: number, z: number) => number;

/** Math.hypot is about ten times slower than this in V8, and it runs millions of times here. */
export const hyp = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c);
/** Remembers the last point: several parts of one shape ask for the same base distance. */
export const last = (f: Sdf): Sdf => {
  let a = NaN, b = NaN, c = NaN, v = 0;
  return (x, y, z) => {
    if (x !== a || y !== b || z !== c) { v = f(x, y, z); a = x; b = y; c = z; }
    return v;
  };
};

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const step01 = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const ell = (c: V3, r: V3): Sdf => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = hyp(px / r[0], py / r[1], pz / r[2]);
  const k1 = hyp(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
/** Tapered capsule from a to b. */
export const cone = (a: V3, b: V3, r1: number, r2: number): Sdf => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = Math.min(1, Math.max(0, (px * d[0] + py * d[1] + pz * d[2]) / L));
    return hyp(px - d[0] * t, py - d[1] * t, pz - d[2] * t) - mix(r1, r2, t);
  };
};
/** Smooth union of many. */
export const melt = (k: number, ...s: Sdf[]): Sdf => (x, y, z) => s.reduce((d, f) => smin(d, f(x, y, z), k), 1e3);
/** Tapered tube through points. */
export const tube = (pts: V3[], r: number[], k = 0.02): Sdf => melt(k, ...pts.slice(1).map((p, i) => cone(pts[i], p, r[i], r[i + 1])));

export type Paint = (x: number, y: number, z: number, out: THREE.Color) => void;

export const mesh = (f: Sdf, lo: V3, hi: V3, h: number, paint?: Paint) => net(f, lo, lo.map((l, i) => Math.ceil((hi[i] - l) / h) + 1) as V3, h, paint);
/**
 * One block of a shape on a shared lattice, from node a up to (not with) node b. Blocks side by side join without a seam,
 * so only the block that changes (a mouth, the lids) is built again. skip() leaves out the nodes other blocks own.
 */
export const block = (f: Sdf, a: V3, b: V3, h: number, paint?: Paint, skip?: (i: number, j: number, k: number) => boolean) =>
  net(f, a.map((v) => (v - 1) * h) as V3, a.map((v, i) => b[i] - v + 2) as V3, h, paint, skip && ((i, j, k) => skip(i + a[0] - 1, j + a[1] - 1, k + a[2] - 1)));

/** Surface nets on a grid of size h; vertices are then pulled exactly onto the surface. */
const net = (f: Sdf, lo: V3, n: V3, h: number, paint?: Paint, skip?: (i: number, j: number, k: number) => boolean) => {
  const [nx, ny, nz] = n;
  const V = new Float32Array(nx * ny * nz).fill(1);
  const B = 6;
  const reach = B * h * 0.87 * 1.7;
  for (let bz = 0; bz < nz; bz += B)
    for (let by = 0; by < ny; by += B)
      for (let bx = 0; bx < nx; bx += B) {
        const c = f(lo[0] + (bx + B / 2) * h, lo[1] + (by + B / 2) * h, lo[2] + (bz + B / 2) * h);
        const far = Math.abs(c) > reach;
        for (let k = bz; k < Math.min(nz, bz + B); k++)
          for (let j = by; j < Math.min(ny, by + B); j++)
            for (let i = bx; i < Math.min(nx, bx + B); i++) V[i + nx * (j + ny * k)] = far ? c : f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
      }
  const id = new Int32Array(nx * ny * nz).fill(-1);
  const P: number[] = [], N: number[] = [], C: number[] = [], I: number[] = [];
  const col = new THREE.Color();
  const e = h * 0.35;
  const grad = (x: number, y: number, z: number): V3 => [(f(x + e, y, z) - f(x - e, y, z)) / (2 * e), (f(x, y + e, z) - f(x, y - e, z)) / (2 * e), (f(x, y, z + e) - f(x, y, z - e)) / (2 * e)];
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let sx = 0, sy = 0, sz = 0, c = 0;
        const edge = (a: number, b: number, x: number, y: number, z: number, ax: number) => {
          if (V[a] < 0 === V[b] < 0) return;
          const t = V[a] / (V[a] - V[b]);
          sx += x + (ax === 0 ? t : 0); sy += y + (ax === 1 ? t : 0); sz += z + (ax === 2 ? t : 0); c++;
        };
        for (const u of [0, 1]) for (const v of [0, 1]) {
          edge(at(i, j + u, k + v), at(i + 1, j + u, k + v), 0, u, v, 0);
          edge(at(i + u, j, k + v), at(i + u, j + 1, k + v), u, 0, v, 1);
          edge(at(i + u, j + v, k), at(i + u, j + v, k + 1), u, v, 0, 2);
        }
        if (!c) continue;
        let x = lo[0] + (i + sx / c) * h, y = lo[1] + (j + sy / c) * h, z = lo[2] + (k + sz / c) * h;
        let g: V3 = [0, 1, 0];
        for (let q = 0; q < 3; q++) {
          g = grad(x, y, z);
          const l2 = g[0] ** 2 + g[1] ** 2 + g[2] ** 2;
          if (q === 2 || l2 < 1e-6) break;
          const s = Math.max(-h * 0.6, Math.min(h * 0.6, f(x, y, z))) / Math.max(l2, 0.3);
          x -= g[0] * s; y -= g[1] * s; z -= g[2] * s;
        }
        const l = Math.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2) || 1;
        id[at(i, j, k)] = P.length / 3;
        P.push(x, y, z);
        N.push(g[0] / l, g[1] / l, g[2] / l);
        if (paint) { paint(x, y, z, col); C.push(col.r, col.g, col.b); }
      }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (Math.min(a, b, c, d) < 0) return;
    if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        if (skip?.(i, j, k)) continue;
        const v = V[at(i, j, k)] < 0;
        if (v !== V[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !v);
        if (v !== V[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !v);
        if (v !== V[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !v);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  if (paint) g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
};

const PATTERN = {
  none: "0.0",
  skin: "0.35*vn(p*60.0)+0.25*vn(p*140.0)",
  weave: "fade(260.0)*sin((p.x+p.z)*260.0)*sin(p.y*260.0)*0.35+1.1*vn(p*16.0)",
  knit: "fade(60.0)*(abs(sin(p.x*46.0+p.z*46.0))*0.9+0.5*abs(sin(p.y*60.0+3.0*abs(sin(p.x*46.0+p.z*46.0)))))",
  denim: "fade(240.0)*sin((p.x+p.y+p.z)*240.0)*0.3+1.0*vn(p*20.0)",
  leather: "0.9*vn(p*38.0)+0.5*vn(p*90.0)",
  strands: "fade(60.0)*0.8*vn(vec3(p.x*48.0,p.y*3.0,p.z*48.0))",
};
export type Pattern = keyof typeof PATTERN;

/** Printed cloth: wrapped round the body (angle, height), so it follows the garment. */
const PRINT = {
  sunflowers: `vec2 q = vec2(atan(p.x, p.z) * 0.36, p.y) * 5.2; q.x += 0.5 * mod(floor(q.y), 2.0);
vec2 id = floor(q); vec2 d = fract(q) - 0.5 + 0.16 * (vec2(h3(vec3(id, 1.0)), h3(vec3(id, 2.0))) - 0.5);
float r = length(d), a = atan(d.y, d.x) + 6.28 * h3(vec3(id, 3.0)), w = fwidth(r) + 0.004;
float leaf = smoothstep(w, -w, length(vec2(d.x * 0.8 + d.y * 0.6 - 0.02, (d.y * 0.8 - d.x * 0.6 + 0.3) * 1.9)) - 0.15);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.27, 0.06), leaf);
float edge = 0.31 * (0.78 + 0.22 * abs(cos(a * 6.0)));
diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.85, 0.27, 0.01), vec3(0.98, 0.55, 0.03), smoothstep(0.1, 0.28, r)), smoothstep(w, -w, r - edge));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.035, 0.012), smoothstep(w, -w, r - 0.115));`,
  check: `vec2 q = vec2((p.x + p.z * 0.6) * 9.0, p.y * 9.0); vec2 s = smoothstep(vec2(0.0), fwidth(q) + 0.02, abs(fract(q) - 0.5) - 0.25);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.14, 0.33), (s.x + s.y) * 0.42);`,
};
export type Print = keyof typeof PRINT;

/** Names every material of a set, so a tool that exports the scene knows what it is made of. */
export const named = <T extends Record<string, THREE.Material>>(set: string, m: T): T => { for (const k in m) m[k].name = `${set}.${k}`; return m; };

/** Physical material with a procedural surface grain and, for skin, light that bleeds softly past the shadow edge. */
export const clay = (o: THREE.MeshPhysicalMaterialParameters, pattern: Pattern = "none", depth = 0.002, soft = 0, print?: Print) => {
  const m = new THREE.MeshPhysicalMaterial(o);
  m.userData = { pattern, depth, soft, print };
  m.customProgramCacheKey = () => `clay-${pattern}-${depth}-${soft}-${!!o.vertexColors}-${print}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRest;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vRest;
#define fade(k) (1.0 - smoothstep(0.35, 1.3, fw * (k)))
float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec3 p = vRest; float fw = length(fwidth(p)); float hh = (${PATTERN[pattern]}) * ${depth.toFixed(5)};
vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
normal = normalize(abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`);
    if (print) s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 p = vRest; ${PRINT[print]} }`);
    // painted almost black = inside of the mouth: no sheen or reflections in there
    if (o.vertexColors) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= mix(0.12, 1.0, smoothstep(0.045, 0.14, vColor.r));\n#include <opaque_fragment>");
    if (soft)
      s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace(
        "reflectedLight.directDiffuse += irradiance * diffuseBRDF",
        `{ float nl = dot( geometryNormal, directLight.direction ); vec3 w = vec3(0.55, 0.22, 0.12) * ${soft.toFixed(2)};
irradiance = saturate((vec3(nl) + w) / (1.0 + w)) * directLight.color; }
reflectedLight.directDiffuse += irradiance * diffuseBRDF`));
  };
  return m;
};
