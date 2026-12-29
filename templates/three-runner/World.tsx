import React, { useMemo } from "react";
import { random } from "remotion";
import { useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { EYE, LANE, smooth, type Motion } from "./motion";
import type { ThreeRunnerProps } from "./schema";

export const NEON = ["#ff2bd6", "#2bf0ff", "#ffe600", "#7dff3c", "#ff7a1a"];
const DRAW = 130; // metres of world drawn ahead of the camera
const neon = (k: number) => NEON[((k % NEON.length) + NEON.length) % NEON.length];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type W = { t: number; m: Motion; p: ThreeRunnerProps };

/** Positions repeated every `step` metres within the draw distance of the camera. */
const repeat = (z: number, step: number) => {
  const first = Math.floor(z / step) * step + step * 2;
  return Array.from({ length: Math.ceil(DRAW / step) + 2 }, (_, i) => first - i * step);
};

export const CameraRig: React.FC<W & { portrait: boolean }> = ({ t, m, p, portrait }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const z = m.camZ(t);
  const b = m.body(t);
  const bob = m.beatPulse(t) * 0.07;
  const boost = m.boostEnv(t);

  const pov = new THREE.Vector3(b.x, EYE + b.y + bob, z);
  const povLook = new THREE.Vector3(b.x * 0.6, EYE + b.y * 0.5 - (portrait ? 0.45 : 0.15), z - 12);
  // intro: hover high above the track with a slow drift, then swoop down onto it
  const ti = smooth(clamp01((t - (p.goAt - 1.6)) / 1.8));
  const high = new THREE.Vector3(Math.sin(t * 0.5) * 3, portrait ? 16 : 13, z + (portrait ? 9 : 16));
  const highLook = new THREE.Vector3(0, 0, z - 22);
  // finale: crane up and back to reveal the world
  const tf = smooth(clamp01((t - p.finaleAt) / 1.6));
  const crane = new THREE.Vector3(-2.5, portrait ? 11 : 9, z + 11);
  const craneLook = new THREE.Vector3(0, 1, z - 24);

  const pos = high.clone().lerp(pov, ti).lerp(crane, tf);
  pos.y += Math.sin(ti * Math.PI) * 1.5;
  const look = highLook.clone().lerp(povLook, ti).lerp(craneLook, tf);
  const sh = b.shake * ti * (1 - tf);
  pos.x += Math.sin(t * 71) * 0.07 * sh;
  pos.y += Math.sin(t * 53) * 0.09 * sh;
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.rotateZ(b.roll * ti * (1 - tf));
  camera.fov = (portrait ? 80 : 62) + boost * 12;
  camera.updateProjectionMatrix();
  return null;
};

/** Sun light moves with the camera so shadows stay sharp along the whole run. */
export const SunLight: React.FC<W> = ({ t, m }) => {
  const light = useMemo(() => new THREE.DirectionalLight("#fff4e0", 2.4), []);
  const z = m.camZ(t);
  light.position.set(8, 16, z + 4);
  light.target.position.set(0, 0, z - 14);
  light.target.updateMatrixWorld();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 80 });
  light.shadow.camera.updateProjectionMatrix();
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

/** Grass: soft patches of greens, painted once into a small repeating texture. */
const makeGrass = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#58c46a";
  g.fillRect(0, 0, 256, 256);
  const greens = ["#4fb862", "#63cf74", "#4aa95c", "#6fd67e"];
  for (let i = 0; i < 260; i++) {
    g.fillStyle = greens[i % greens.length];
    g.globalAlpha = 0.35 + random(`g${i}`) * 0.4;
    g.beginPath();
    // patches wrap around the edges so the tile repeats without seams
    const x = random(`gx${i}`) * 256;
    const y = random(`gy${i}`) * 256;
    const r = 6 + random(`gr${i}`) * 18;
    for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) g.ellipse(x + ox, y + oy, r, r * 0.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

const GROUND_LEN = DRAW + 60;
const GRASS_TILE = 10; // metres per texture tile

export const Track: React.FC<W & { glossy: boolean; detailed: boolean }> = ({ t, m, glossy, detailed }) => {
  const z = m.camZ(t);
  const grass = useMemo(() => (detailed ? makeGrass() : null), [detailed]);
  const centre = z - DRAW / 2;
  if (grass) {
    grass.repeat.set(400 / GRASS_TILE, GROUND_LEN / GRASS_TILE);
    // keep the pattern fixed to the world while the plane follows the camera
    grass.offset.set(0, (-centre / GRASS_TILE) % 1);
  }
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, centre]} receiveShadow>
        <planeGeometry args={[400, GROUND_LEN]} />
        <meshStandardMaterial color={grass ? "#7fe07f" : "#58c46a"} map={grass} roughness={0.9} envMapIntensity={0.2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, centre]} receiveShadow>
        <planeGeometry args={[7, GROUND_LEN]} />
        <meshStandardMaterial color={glossy ? "#2f1f6e" : "#3b2a7a"} roughness={glossy ? 0.4 : 0.6} metalness={glossy ? 0.2 : 0} envMapIntensity={0.3} />
      </mesh>
      {[-3.5, 3.5].map((x, i) => (
        <mesh key={x} position={[x, 0.08, centre]}>
          <boxGeometry args={[0.16, 0.16, GROUND_LEN]} />
          <meshStandardMaterial color={NEON[i]} emissive={NEON[i]} emissiveIntensity={2} />
        </mesh>
      ))}
      {repeat(z, 4).map((dz) =>
        [-LANE / 2, LANE / 2].map((x) => (
          <mesh key={`${dz}${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, dz]}>
            <planeGeometry args={[0.12, 1.8]} />
            <meshBasicMaterial color={new THREE.Color(1.1, 1, 1.6)} toneMapped={false} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** Thin light streaks flying past at the sides: the sense of speed, stronger in a boost. */
export const Streaks: React.FC<W> = ({ t, m }) => {
  const z = m.camZ(t);
  const boost = m.boostEnv(t);
  return (
    <group>
      {repeat(z, 1.5)
        .filter((sz) => sz > z - 40 && sz < z + 3)
        .map((sz) => {
          const k = Math.round(-sz / 1.5);
          const side = random(`ss${k}`) > 0.5 ? 1 : -1;
          const x = side * (3.9 + random(`sx${k}`) * 4);
          const y = 0.4 + random(`sy${k}`) * 3.2;
          const len = 2.5 + boost * 4;
          return (
            <mesh key={sz} position={[x, y, sz]}>
              <boxGeometry args={[0.03, 0.03, len]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.18 + boost * 0.45} toneMapped={false} depthWrite={false} />
            </mesh>
          );
        })}
    </group>
  );
};

/** Glowing pillars that pulse on the beat (and flash white on a clap), arches, trees. */
export const Scenery: React.FC<W & { flash: number }> = ({ t, m, flash }) => {
  const z = m.camZ(t);
  const pulse = 1 + m.beatPulse(t) * 0.35;
  return (
    <group>
      {repeat(z, 9).map((pz) => {
        const k = Math.round(-pz / 9);
        const c = flash > 0.05 ? new THREE.Color(neon(k)).lerp(new THREE.Color("#ffffff"), flash).getStyle() : neon(k);
        return (
          <mesh key={pz} position={[(k % 2 === 0 ? -1 : 1) * 5.2, 1.4 * pulse, pz]} scale={[1, pulse, 1]} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 2.8, 16]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9 * pulse + flash} />
          </mesh>
        );
      })}
      {repeat(z, 45).map((az) => {
        const c = neon(Math.round(-az / 45) + 2);
        return (
          <mesh key={az} position={[0, 0, az]}>
            <torusGeometry args={[5.6, 0.22, 16, 64, Math.PI]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.2} />
          </mesh>
        );
      })}
      {repeat(z, 6).map((tz) =>
        [-1, 1].map((side) => {
          const r = random(`tree${tz}${side}`);
          const h = 2 + random(`h${tz}${side}`) * 3;
          return (
            <mesh key={`${tz}${side}`} position={[side * (9 + r * 14), h / 2, tz + r * 3]} castShadow>
              <coneGeometry args={[h * 0.32, h, 12]} />
              <meshStandardMaterial color={r > 0.5 ? "#1f8a4c" : "#2fa35e"} flatShading />
            </mesh>
          );
        }),
      )}
    </group>
  );
};

export const Sun: React.FC<W> = ({ t, m }) => (
  <mesh position={[0, 30, m.camZ(t) - 170]}>
    <circleGeometry args={[26, 64]} />
    <meshBasicMaterial color="#ffd27a" fog={false} />
  </mesh>
);

export const Obstacles: React.FC<W> = ({ t, m }) => {
  const z = m.camZ(t);
  return (
    <group>
      {m.obstacles.map((o, i) => {
        if (o.z > z + 6 || o.z < z - DRAW) return null;
        if (o.kind === "hurdle")
          return (
            <group key={i} position={[0, 0, o.z]}>
              {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x, j) => (
                <RoundedBox key={x} args={[1.2, 0.7, 0.6]} radius={0.08} position={[x, 0.35, 0]} castShadow>
                  <meshStandardMaterial color={j % 2 ? "#ffffff" : "#ff3355"} />
                </RoundedBox>
              ))}
            </group>
          );
        if (o.kind === "bar")
          return (
            <group key={i} position={[0, 0, o.z]}>
              {[-3.4, 3.4].map((x) => (
                <mesh key={x} position={[x, 1.1, 0]} castShadow>
                  <boxGeometry args={[0.3, 2.2, 0.3]} />
                  <meshStandardMaterial color="#222244" />
                </mesh>
              ))}
              <mesh position={[0, 1.5, 0]} castShadow>
                <boxGeometry args={[7, 0.35, 0.35]} />
                <meshStandardMaterial color="#ffe600" emissive="#ffb300" emissiveIntensity={1.2} />
              </mesh>
            </group>
          );
        if (o.kind === "wall")
          return (
            <RoundedBox key={i} args={[4.6, 3, 0.8]} radius={0.15} position={[o.x, 1.5, o.z]} castShadow>
              <meshStandardMaterial color="#2bf0ff" emissive="#0a6b80" emissiveIntensity={0.6} />
            </RoundedBox>
          );
        return (
          <mesh key={i} position={[o.x, o.y, o.z]}>
            <torusGeometry args={[2.1, 0.18, 20, 80]} />
            <meshStandardMaterial color="#ff2bd6" emissive="#ff2bd6" emissiveIntensity={1.5} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Gems on the beat, collected (shrink away) as the camera reaches them. */
export const Gems: React.FC<W & { sparkles: boolean }> = ({ t, m, sparkles }) => {
  const z = m.camZ(t);
  return (
    <group>
      {m.gems.map((g, i) => {
        const dz = g.z - z; // > 0 once passed
        const since = t - g.t;
        // collect burst: sparks fly out for 0.4 s after the gem is reached, just in front of the (moving) camera
        const burst =
          sparkles && since >= 0 && since < 0.4
            ? Array.from({ length: 8 }, (_, j) => {
                const a = (j / 8) * Math.PI * 2 + i;
                const r = 0.2 + since * 2.2;
                return (
                  <mesh key={`b${j}`} position={[g.x + Math.cos(a) * r, g.y + Math.sin(a) * r * 0.7 + since * 0.8, z - 2.5]} scale={1 - since / 0.4}>
                    <tetrahedronGeometry args={[0.035]} />
                    <meshBasicMaterial color={new THREE.Color(neon(i)).multiplyScalar(2)} toneMapped={false} />
                  </mesh>
                );
              })
            : null;
        if (dz > 0.5 || dz < -DRAW) return burst ? <group key={i}>{burst}</group> : null;
        const pop = clamp01((0.5 - dz) / 2);
        return (
          <group key={i}>
            <mesh position={[g.x, g.y, g.z]} rotation={[0.3, t * 3.6 + i, 0]} scale={pop}>
              <octahedronGeometry args={[0.24]} />
              <meshStandardMaterial color={neon(i)} emissive={neon(i)} emissiveIntensity={0.9} metalness={0.5} roughness={0.15} flatShading />
            </mesh>
            {burst}
          </group>
        );
      })}
    </group>
  );
};

/** Ground shock rings for stomps. */
export const Shockwaves: React.FC<W> = ({ t, m, p }) => (
  <group>
    {p.actions
      .filter((a) => a.move === "stomp" && t >= a.at && t < a.at + 0.6)
      .map((a, i) => {
        const u = (t - a.at) / 0.6;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[m.body(a.at).x, 0.05, m.camZ(a.at) - 4]}>
            <ringGeometry args={[0.6 + u * 6, 0.9 + u * 6.4, 64]} />
            <meshBasicMaterial color="#ffe600" transparent opacity={1 - u} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
  </group>
);

export const Confetti: React.FC<W & { fps: number }> = ({ t, m, p, fps }) => {
  const since = (t - p.finaleAt) * fps;
  // falls in front of the (still moving) camera for the whole finale
  const base = m.camZ(t) - 4;
  const bits = useMemo(
    () =>
      Array.from({ length: 220 }, (_, i) => ({
        x: (random(`cx${i}`) - 0.5) * 16,
        dz: -random(`cz${i}`) * 24,
        y0: 7 + random(`cy${i}`) * 10,
        fall: 0.07 + random(`cf${i}`) * 0.06,
        spin: 0.1 + random(`cs${i}`) * 0.2,
        color: neon(i),
      })),
    [],
  );
  if (since < 0) return null;
  return (
    <group>
      {bits.map((b, i) => {
        // keep falling past the end of the first burst: wrap back to the top
        const y = b.y0 - ((since * b.fall * 3) % 18);
        return (
          <mesh key={i} position={[b.x + Math.sin(since * 0.08 + i) * 0.6, y, base + b.dz]} rotation={[since * b.spin, since * b.spin * 0.7, i]}>
            <planeGeometry args={[0.7, 0.4]} />
            <meshStandardMaterial color={b.color} emissive={b.color} emissiveIntensity={0.5} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};
