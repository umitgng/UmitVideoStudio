import { random } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];
export const vec = (p: V3) => new THREE.Vector3(...p);

/** Grid surface: fn(u, v) with u, v in 0..1 gives a point. */
export const surface = (nu: number, nv: number, fn: (u: number, v: number) => V3, uvOf?: (p: V3, u: number, v: number) => [number, number]) => {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      pos.push(...p);
      uv.push(...(uvOf ? uvOf(p, i / nu, j / nv) : ([i / nu, j / nv] as [number, number])));
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i;
        idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // whichever way fn winds, normals must point away from the middle
  g.computeBoundingBox();
  const mid = g.boundingBox!.getCenter(new THREE.Vector3());
  if (g.boundingBox!.getSize(new THREE.Vector3()).y < 0.6) mid.y = g.boundingBox!.min.y;
  const n = g.attributes.normal;
  let out = 0;
  for (let i = 0; i < n.count; i++) out += Math.sign(n.getX(i) * (pos[i * 3] - mid.x) + n.getY(i) * (pos[i * 3 + 1] - mid.y) + n.getZ(i) * (pos[i * 3 + 2] - mid.z));
  if (out < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return g;
};

/** Round tapered limb along +Y from 0 to len; radii are samples from base to tip. */
export const limb = (len: number, radii: number[], sides = 32) =>
  new THREE.LatheGeometry(
    Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      const x = t * (radii.length - 1);
      const k = Math.min(radii.length - 2, Math.floor(x));
      const r = THREE.MathUtils.lerp(radii[k], radii[k + 1], THREE.MathUtils.smoothstep(x - k, 0, 1));
      const cap = Math.min(1, Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, Math.min(t, 1 - t) / 0.05), 2))));
      return new THREE.Vector2(Math.max(0.0005, r * cap), t * len);
    }),
    sides,
  );

/** A limb with stiff spines, as on a cockroach's tibia. */
export const spiny = (len: number, radii: number[], count: number, size: number, seed: string) => {
  const parts: THREE.BufferGeometry[] = [limb(len, radii)];
  for (let i = 0; i < count; i++) {
    const t = 0.12 + (0.84 * i) / (count - 1);
    const a = [0.4, 2.7, 4.6][i % 3] + (random(`${seed}${i}`) - 0.5) * 0.6;
    const s = size * (0.75 + random(`${seed}s${i}`) * 0.5);
    const c = new THREE.ConeGeometry(s * 0.085, s, 6);
    c.translate(0, s / 2, 0);
    c.rotateZ(-0.95);
    c.rotateY(-a);
    c.translate(Math.cos(a) * radii[1] * 0.7, t * len, Math.sin(a) * radii[1] * 0.7);
    parts.push(c);
  }
  return mergeGeometries(parts)!;
};

/** Bent tapered tube through a curve; cheap enough to rebuild every frame (antennae, palps). */
export const whip = (pts: THREE.Vector3[], r0: number, r1: number, rings = 60, beads = 0) => {
  const curve = new THREE.CatmullRomCurve3(pts);
  const fr = curve.computeFrenetFrames(rings, false);
  const sides = 7;
  const P: number[] = [];
  const I: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const c = curve.getPointAt(t);
    const r = THREE.MathUtils.lerp(r0, r1, Math.pow(t, 0.7)) * (beads ? 1 + 0.07 * Math.cos(t * beads * Math.PI * 2) : 1);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const n = fr.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[j], Math.sin(a));
      P.push(c.x + n.x * r, c.y + n.y * r, c.z + n.z * r);
      if (i < sides && j < rings) {
        const k = j * (sides + 1) + i;
        I.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};

/** Two-bone IK: the joint between a and c, bent towards `pole`. */
export const knee = (a: THREE.Vector3, c: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) => {
  const d = c.clone().sub(a);
  const L = Math.min(d.length(), (l1 + l2) * 0.999);
  d.normalize();
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  return { k: a.clone().addScaledVector(d, x).addScaledVector(p, h), end: a.clone().addScaledVector(d, L) };
};

export const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, color = true) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Fine hairs standing on a surface: random points of g, along their normals. keep() filters by position. */
export const hairs = (g: THREE.BufferGeometry, count: number, len: number, seed: string, keep: (p: THREE.Vector3) => boolean = () => true) => {
  const P = g.attributes.position;
  const N = g.attributes.normal;
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < count; i++) {
    const k = Math.floor(random(`${seed}${i}`) * P.count);
    const p = new THREE.Vector3().fromBufferAttribute(P, k);
    const n = new THREE.Vector3().fromBufferAttribute(N, k);
    if (!keep(p) || n.lengthSq() < 0.5) continue;
    n.x += (random(`${seed}x${i}`) - 0.5) * 0.7;
    n.y += (random(`${seed}y${i}`) - 0.5) * 0.7 - 0.25;
    n.normalize();
    const l = len * (0.5 + random(`${seed}l${i}`));
    const c = new THREE.ConeGeometry(l * 0.028, l, 4);
    c.translate(0, l / 2, 0);
    c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n));
    c.translate(p.x, p.y, p.z);
    parts.push(c);
  }
  return mergeGeometries(parts)!;
};
