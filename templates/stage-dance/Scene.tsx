import React, { useMemo } from "react";
import * as THREE from "three";
import { random, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import { CREW, Character, RiggedDancer } from "../../packages/dance";
import type { StageDanceProps } from "./schema";
import { smooth, win, type Clock, type Timeline } from "./timeline";

// A calm evening stage on a hill under the moon: deep violet sky, saturated coloured lights,
// no big white or glaring areas (kids watch this; eye comfort first). The crew dances in place.

export type SceneProps = { c: Clock; v: number; tl: Timeline; p: StageDanceProps; portrait: boolean };

const KK = "_models/kaykit";
export const CLIPS = ["General", "Simulation", "MovementBasic"].map((n) => staticFile(`${KK}/animations/Rig_Medium_${n}.glb`));
export const modelOf = (name: string) => staticFile(`${KK}/characters/${name}.glb`);
const LED_COLORS = ["#ff5fc8", "#ffb347", "#3fd8ff", "#9b6bff", "#5fe08a"];

/** Front leader, two at the sides, one on a riser at the back. */
const SLOTS: [number, number, number][] = [
  [0, 0, 0.9],
  [-1.45, 0, -0.1],
  [1.45, 0, -0.1],
  [0, 0.78, -1.75],
];

export const CameraRig: React.FC<SceneProps> = ({ c, v, tl, portrait }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  // slow orbit: one swing every 16 beats; a slow extra turn while frozen
  const beat = tl.beatOf(c.s);
  const holdTurn = c.hold ? smooth(win(c.hold.since, 0, 2.5)) * 14 * Math.min(1, c.hold.left / 0.5 + 0.0001) : 0;
  const ang = (Math.sin((beat / 16) * Math.PI) * 11 + holdTurn) * (Math.PI / 180);
  const dist = portrait ? 12.2 : 9.2;
  const breathe = Math.sin(v * 0.5) * 0.25;
  camera.position.set(Math.sin(ang) * dist, 2.9 + breathe * 0.4, Math.cos(ang) * dist);
  camera.lookAt(0, portrait ? 2.0 : 1.3, 0);
  camera.fov = portrait ? 42 : 34;
  camera.updateProjectionMatrix();
  return null;
};

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {},
    vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "varying vec3 vP; void main(){ float h = clamp(vP.y*1.4+0.1,0.0,1.0); vec3 low = vec3(0.36,0.17,0.42); vec3 mid = vec3(0.16,0.10,0.36); vec3 top = vec3(0.05,0.04,0.16); vec3 c = mix(low, mid, smoothstep(0.0,0.35,h)); c = mix(c, top, smoothstep(0.35,1.0,h)); gl_FragColor = vec4(c,1.0); }",
  });

/** Soft round glow texture (drawn once) for the moon halo and the fireflies. */
const glowTexture = (() => {
  let tex: THREE.Texture | null = null;
  return () => {
    if (tex) return tex;
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(cv);
    return tex;
  };
})();

export const Sky: React.FC<SceneProps & { moonPulse: number }> = ({ c, v, p, moonPulse }) => {
  const mat = useMemo(skyMaterial, []);
  const stars = useMemo(
    () =>
      Array.from({ length: 220 }, (_, i) => {
        const a = random(`sa${i}`) * Math.PI * 1.2 - Math.PI * 0.6;
        const h = 0.12 + random(`sh${i}`) * 0.8;
        return { pos: [Math.sin(a) * 90, h * 70, -Math.cos(a) * 90] as [number, number, number], s: 0.12 + random(`ss${i}`) * 0.22, ph: random(`sp${i}`) * 6 };
      }),
    [],
  );
  // the moon rises during the title
  const rise = smooth(win(c.s, 0, p.titleUntil + 0.6));
  const moonY = 6 + rise * 9;
  const glow = glowTexture();
  return (
    <group>
      <mesh material={mat} renderOrder={-2}>
        <sphereGeometry args={[120, 32, 16]} />
      </mesh>
      {stars.map((st, i) => (
        <mesh key={i} position={st.pos}>
          <sphereGeometry args={[st.s * (0.75 + 0.25 * Math.sin(v * 2.2 + st.ph)), 6, 6]} />
          <meshBasicMaterial color="#fff3c4" fog={false} />
        </mesh>
      ))}
      <group position={[-4.5, moonY, -48]}>
        <mesh>
          <circleGeometry args={[4.2, 64]} />
          <meshBasicMaterial color={new THREE.Color(1.0, 0.9, 0.62).multiplyScalar(1 + moonPulse * 0.25)} fog={false} toneMapped={false} />
        </mesh>
        {/* a few soft craters */}
        {[
          [-1.2, 0.9, 0.7],
          [1.3, -0.4, 0.9],
          [-0.3, -1.6, 0.5],
        ].map(([x, y, r], i) => (
          <mesh key={i} position={[x, y, 0.01]}>
            <circleGeometry args={[r, 24]} />
            <meshBasicMaterial color="#e6c97a" fog={false} />
          </mesh>
        ))}
        <sprite scale={[22 + moonPulse * 6, 22 + moonPulse * 6, 1]} position={[0, 0, -0.1]}>
          <spriteMaterial map={glow} color="#ffcf7a" transparent opacity={0.32 + moonPulse * 0.2} depthWrite={false} fog={false} />
        </sprite>
      </group>
    </group>
  );
};

/** Dark rolling hills and little trees around the stage. */
export const Hills: React.FC = () => {
  const hills = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: (i - 4) * 14 + (random(`hx${i}`) - 0.5) * 6,
        z: -32 - random(`hz${i}`) * 18,
        r: 10 + random(`hr${i}`) * 9,
        c: i % 2 ? "#241a4a" : "#2c1f56",
      })),
    [],
  );
  const trees = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + random(`ta${i}`) * 0.3;
        const r = 9 + random(`tr${i}`) * 6;
        return { x: Math.sin(a) * r, z: -Math.abs(Math.cos(a)) * r - 2, h: 1.6 + random(`th${i}`) * 1.6 };
      }).filter((t) => t.z < -4),
    [],
  );
  return (
    <group>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.x, -h.r * 0.72, h.z]}>
          <sphereGeometry args={[h.r, 24, 12]} />
          <meshStandardMaterial color={h.c} roughness={1} />
        </mesh>
      ))}
      {trees.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh position={[0, t.h / 2 + 0.3, 0]}>
            <coneGeometry args={[t.h * 0.38, t.h, 7]} />
            <meshStandardMaterial color="#1d3a4a" roughness={1} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.1, 0.12, 0.3, 6]} />
            <meshStandardMaterial color="#3a2418" />
          </mesh>
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[60, 48]} />
        <meshStandardMaterial color="#2a2052" roughness={1} />
      </mesh>
    </group>
  );
};

/** Round stage with a ring of lights that walks around on the beat. */
export const Stage: React.FC<SceneProps> = ({ c, tl }) => {
  const beat = tl.beatOf(c.s);
  const n = 28;
  const lit = Math.floor(beat * 2);
  return (
    <group>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <cylinderGeometry args={[3.3, 3.45, 0.12, 48]} />
        <meshStandardMaterial color="#3d2a6e" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.2, 2.35, 48]} />
        <meshStandardMaterial color="#ff9bd8" emissive="#ff5fc8" emissiveIntensity={0.5 + 0.4 * Math.max(0, Math.cos(beat * Math.PI * 2))} />
      </mesh>
      {/* the riser at the back */}
      <mesh position={[0, 0.45, -1.75]} receiveShadow castShadow>
        <cylinderGeometry args={[0.75, 0.82, 0.7, 24]} />
        <meshStandardMaterial color="#4b3484" roughness={0.7} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const on = (i + lit) % 4 === 0;
        const col = LED_COLORS[i % LED_COLORS.length];
        return (
          <mesh key={i} position={[Math.sin(a) * 3.38, 0.08, Math.cos(a) * 3.38]}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshStandardMaterial color={col} emissive={col} emissiveIntensity={on ? 2.2 : 0.35} />
          </mesh>
        );
      })}
      {/* soft coloured light beams from above (no white) */}
      {[
        [-2.6, "#ff5fc8", 1],
        [2.6, "#3fd8ff", -1],
      ].map(([x, col, dir], i) => {
        const sway = Math.sin(beat * Math.PI * 0.5 + i) * 0.22 * (dir as number);
        return (
          <mesh key={i} position={[x as number, 4.2, -0.8]} rotation={[0, 0, sway - (x as number) * 0.08]}>
            <coneGeometry args={[1.3, 6, 24, 1, true]} />
            <meshBasicMaterial color={col as string} transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Little warm fireflies drifting around the hill. */
export const Fireflies: React.FC<{ v: number }> = ({ v }) => {
  const glow = glowTexture();
  const flies = useMemo(
    () => Array.from({ length: 36 }, (_, i) => ({ x: (random(`fx${i}`) - 0.5) * 16, y: 0.4 + random(`fy${i}`) * 4, z: -2 - random(`fz${i}`) * 12, ph: random(`fp${i}`) * 6 })),
    [],
  );
  return (
    <group>
      {flies.map((f, i) => {
        const on = 0.5 + 0.5 * Math.sin(v * 1.6 + f.ph * 3);
        return (
          <sprite key={i} position={[f.x + Math.sin(v * 0.4 + f.ph) * 0.8, f.y + Math.sin(v * 0.7 + f.ph) * 0.35, f.z]} scale={[0.45, 0.45, 1]}>
            <spriteMaterial map={glow} color="#ffd36a" transparent opacity={0.25 + on * 0.6} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

export const Crew: React.FC<SceneProps & { models: boolean }> = ({ c, v, tl, p, models }) => {
  const clip = tl.clipAt(c);
  return (
    <group>
      {(p.crew.length ? p.crew : CREW.map((k) => k.name)).map((name, i) => {
        const { pose, wobble } = tl.crewPose(c, i === p.lateFreezer);
        const [x, y, z] = SLOTS[i];
        return (
          <group key={name + i} position={[x, y + 0.12, z]} rotation={[0, 0, (wobble * Math.PI) / 180]}>
            {models ? (
              <RiggedDancer url={modelOf(name)} clipUrls={CLIPS} pose={pose} clip={clip} facing={x * -6} />
            ) : (
              <group scale={0.82}>
                <Character spec={CREW[i]} pose={pose} t={v} position={[0, 0, 0]} facing={x * -6} />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
