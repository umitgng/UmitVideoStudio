import React, { useMemo } from "react";
import { random } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BANANITO, CAPE_KID, Character, DISCO_CHICK, SNOWY, blend, pixelTexture, poseAt, type Pose } from "../../packages/dance";
import { Cloud } from "../../packages/core/Sky";
import { LETTERS, LETTER_COLOR } from "./art";
import type { SkyDanceProps } from "./schema";
import { EYE, smooth, type Clock, type Timeline } from "./timeline";

const DRAW = 130;
const RAINBOW = ["#ff4f6d", "#ff9a3c", "#ffd84a", "#5fe07a", "#3fb8ff", "#6f7bff", "#b36bff"];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (t: number, a: number, b: number) => (b <= a ? (t >= a ? 1 : 0) : clamp01((t - a) / (b - a)));
const D = Math.PI / 180;

export type WorldProps = { c: Clock; v: number; tl: Timeline; p: SkyDanceProps };

const repeat = (z: number, step: number, ahead = DRAW) => {
  const first = Math.floor(z / step) * step + step * 2;
  return Array.from({ length: Math.ceil(ahead / step) + 2 }, (_, i) => first - i * step);
};

// ---------- camera ----------

const stageCam = (tl: Timeline, i: number, c: Clock) => {
  const zc = tl.stageZ[i] ?? 0;
  const beat = tl.beatOf(c.s);
  let az = 16 * Math.sin((beat / 16) * Math.PI * 2);
  let radius = 8.2;
  if (c.hold) {
    // during the silent freeze: swing around the frozen crew and come back
    const f = tl.freezes[c.hold.i];
    const u = c.hold.since / f.hold;
    az += 28 * Math.sin(u * Math.PI);
    radius -= 1.6 * Math.sin(u * Math.PI);
  }
  const pos = new THREE.Vector3(Math.sin(az * D) * radius, 2.5, zc + Math.cos(az * D) * radius);
  const look = new THREE.Vector3(0, 1.35, zc + 0.2);
  return { pos, look };
};

export const CameraRig: React.FC<WorldProps & { portrait: boolean }> = ({ c, tl, p, portrait }) => {
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  const s = c.s;
  const g = tl.segAt(s);
  const b = tl.body(s);
  const z = tl.camZ(s);
  const pos = new THREE.Vector3(b.x, EYE + b.y, z);
  const look = new THREE.Vector3(b.x * 0.5, EYE + b.y * 0.4 - 0.35, z - 12);
  if (g.kind === "fly" && g.i > 0) {
    // lift off over the crew we just left
    const u = win(s, g.from, g.from + 1.4);
    pos.y += Math.sin(u * Math.PI) * 3.4;
  }
  let k = 0;
  let stage = -1;
  if (g.kind !== "fly") {
    stage = g.i;
    k = g.i === 0 ? 1 : smooth(win(s, g.from, g.from + 1.0));
  } else if (g.i > 0) {
    stage = g.i - 1;
    k = 1 - smooth(win(s, g.from, g.from + 0.7));
  }
  if (stage >= 0 && k > 0) {
    const sc = stageCam(tl, stage, c);
    pos.lerp(sc.pos, k);
    look.lerp(sc.look, k);
  }
  // the end: everyone flies up, the camera follows
  if (p.flyAgainAt !== undefined && s > p.flyAgainAt) {
    const r = smooth(win(s, p.flyAgainAt, p.flyAgainAt + 2.2));
    pos.y += r * 3;
    look.y += r * 6;
  }
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.fov = portrait ? 72 : 55;
  camera.updateProjectionMatrix();
  return null;
};

export const SunLight: React.FC<WorldProps> = ({ c, tl }) => {
  const light = useMemo(() => new THREE.DirectionalLight("#fff4e0", 2.4), []);
  const z = tl.camZ(c.s);
  light.position.set(8, 18, z + 2);
  light.target.position.set(0, 0, z - 12);
  light.target.updateMatrixWorld();
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, far: 80 });
  light.shadow.camera.updateProjectionMatrix();
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

// ---------- the cloud road ----------

export const Road: React.FC<WorldProps> = ({ c, tl }) => {
  const z = tl.camZ(c.s);
  const centre = z - DRAW / 2 + 20;
  const len = DRAW + 60;
  return (
    <group>
      {/* sea of clouds far below */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -9, centre]}>
        <planeGeometry args={[500, len + 200]} />
        <meshStandardMaterial color="#fff4fb" emissive="#ffd9ec" emissiveIntensity={0.35} />
      </mesh>
      {/* rainbow road */}
      {RAINBOW.map((col, i) => (
        <mesh key={col} rotation={[-Math.PI / 2, 0, 0]} position={[-2.5 + (i + 0.5) * (5 / 7), 0, centre]} receiveShadow>
          <planeGeometry args={[5 / 7 + 0.01, len]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.25} roughness={0.5} />
        </mesh>
      ))}
      {[-2.55, 2.55].map((x) => (
        <mesh key={x} position={[x, 0.06, centre]}>
          <boxGeometry args={[0.12, 0.12, len]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.6} />
        </mesh>
      ))}
      {/* white dashes moving under us: the sense of speed */}
      {repeat(z, 3).map((dz) => (
        <mesh key={dz} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, dz]}>
          <planeGeometry args={[0.14, 1.4]} />
          <meshBasicMaterial color={new THREE.Color(1.4, 1.4, 1.4)} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Clouds along the road edges, puffs below, and thin wisps on the road the camera flies through. */
export const RoadClouds: React.FC<WorldProps> = ({ c, tl }) => {
  const z = tl.camZ(c.s);
  return (
    <group>
      {repeat(z, 4.5).flatMap((cz) => {
        const k = Math.round(-cz / 4.5);
        return [-1, 1].map((side) => {
          const r = random(`rc${k}${side}`);
          return (
            <group key={`${cz}${side}`} position={[side * (3.4 + r * 0.9), -0.55 - r * 0.3, cz]} scale={[1, 0.6, 1]}>
              <Cloud seed={`rc${k}${side}`} scale={0.24 + r * 0.16} />
            </group>
          );
        });
      })}
      {repeat(z, 11).map((cz) => {
        const k = Math.round(-cz / 11);
        const r = random(`lo${k}`);
        return (
          <group key={`lo${cz}`} position={[(r - 0.5) * 40, -4 - r * 3, cz]}>
            <Cloud seed={`lo${k}`} scale={1.6 + r * 1.4} />
          </group>
        );
      })}
      {repeat(z, 17).map((cz) => {
        const k = Math.round(-cz / 17);
        const r = random(`w${k}`);
        if (r < 0.55) return null;
        return (
          <mesh key={`w${cz}`} position={[(r - 0.5) * 3, 0.5 + r * 0.6, cz]} scale={[2.2, 0.7, 1.6]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.22} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------- obstacles and letters ----------

export const Obstacles: React.FC<WorldProps> = ({ c, tl }) => {
  const z = tl.camZ(c.s);
  return (
    <group>
      {tl.obstacles.map((o, i) => {
        if (o.z > z + 4 || o.z < z - DRAW) return null;
        if (o.kind === "bubbles")
          return (
            <group key={i} position={[0, 0, o.z]}>
              {[-2, -1, 0, 1, 2].map((x) => (
                <mesh key={x} position={[x, 0.5 + Math.sin(c.s * 4 + x) * 0.05, 0]} castShadow>
                  <sphereGeometry args={[0.5, 32, 20]} />
                  <meshStandardMaterial color="#c9f3ff" emissive="#7fd3ff" emissiveIntensity={0.35} transparent opacity={0.55} roughness={0.05} metalness={0.3} />
                </mesh>
              ))}
            </group>
          );
        const arches = Math.max(2, Math.round(o.len / 1.6) + 1);
        return (
          <group key={i}>
            {Array.from({ length: arches }, (_, j) => {
              const col = RAINBOW[j % RAINBOW.length];
              return (
                <mesh key={j} position={[0, 0, o.z - (j * o.len) / Math.max(1, arches - 1)]}>
                  <torusGeometry args={[1.25, 0.14, 12, 40, Math.PI]} />
                  <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.4} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

export const LetterBlocks: React.FC<WorldProps> = ({ c, tl, p }) => {
  const z = tl.camZ(c.s);
  return (
    <group>
      {p.letters.map((l) => {
        const lz = tl.camZ(l.collectAt) - 0.6;
        const since = c.s - l.collectAt;
        const b = tl.body(l.collectAt);
        if (lz > z + 3 || lz < z - DRAW) return null;
        const col = LETTER_COLOR[l.letter];
        const tex = pixelTexture(`L-${l.letter}`, LETTERS[l.letter], { ".": col, x: "#ffffff" });
        const pop = since < -0.25 ? 1 : 1 - clamp01((since + 0.25) / 0.25);
        const burst =
          since >= 0 && since < 0.45
            ? Array.from({ length: 10 }, (_, j) => {
                const a = (j / 10) * Math.PI * 2;
                const r = 0.25 + since * 2.4;
                return (
                  <mesh key={j} position={[b.x + Math.cos(a) * r, EYE + b.y - 0.3 + Math.sin(a) * r * 0.7, z - 2.6]} scale={1 - since / 0.45}>
                    <boxGeometry args={[0.06, 0.06, 0.06]} />
                    <meshBasicMaterial color={new THREE.Color(col).multiplyScalar(2)} toneMapped={false} />
                  </mesh>
                );
              })
            : null;
        return (
          <group key={l.letter}>
            {pop > 0 ? (
              <mesh position={[b.x, EYE + b.y - 0.15, lz]} rotation={[0.25, c.s * 2.4, 0]} scale={pop}>
                <boxGeometry args={[0.8, 0.8, 0.8]} />
                <meshStandardMaterial map={tex} emissive={col} emissiveIntensity={0.35} emissiveMap={tex} roughness={0.4} />
              </mesh>
            ) : null}
            {burst}
          </group>
        );
      })}
    </group>
  );
};

// ---------- stages and crew ----------

/** Cloud platform with a pixel LED dance floor that lights up on the beat, and two sweeping spotlights. */
const Stage: React.FC<{ zc: number; beat: number }> = ({ zc, beat }) => {
  const step = Math.floor(beat);
  return (
    <group position={[0, 0, zc]}>
      {/* a flat cushion of cloud under the floor (wide and low, never in front of the dancers) */}
      {[-2.6, 0, 2.6].map((x, i) => (
        <group key={x} position={[x, -0.75, (i - 1) * 0.3]} scale={[1.2, 0.42, 0.9]}>
          <Cloud seed={`stage${i}`} scale={1} />
        </group>
      ))}
      {Array.from({ length: 6 * 4 }, (_, n) => {
        const ix = n % 6;
        const iz = Math.floor(n / 6);
        const on = (ix + iz + step) % 3 === 0;
        const col = RAINBOW[(ix + iz * 2 + step) % RAINBOW.length];
        return (
          <mesh key={n} position={[(ix - 2.5) * 1.15, 0.02, (iz - 1.5) * 1.15]} receiveShadow>
            <boxGeometry args={[1.08, 0.1, 1.08]} />
            <meshStandardMaterial color={on ? col : "#3a2a6a"} emissive={col} emissiveIntensity={on ? 1.5 : 0.08} />
          </mesh>
        );
      })}
      {[-1, 1].map((side) => {
        const a = Math.sin(beat * 0.5 + side) * 0.35;
        return (
          <mesh key={side} position={[side * 3.5, 6, -1]} rotation={[0, 0, side * 0.35 + a]}>
            <coneGeometry args={[1.6, 7, 24, 1, true]} />
            <meshBasicMaterial color={side < 0 ? "#ff7ae0" : "#7fe7ff"} transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Slots on a stage, relative to its centre: leader in front, a V behind. */
const SLOTS: [number, number, number][] = [
  [0, 0, 1.3],
  [-2.0, 0, -0.1],
  [2.0, 0, -0.1],
  [0, 0, -1.4],
];
const FLY_SIDE = [0, -2.7, 2.7, 0];

export const Crew: React.FC<WorldProps> = ({ c, v, tl, p }) => {
  const s = c.s;
  const g = tl.segAt(s);
  const beat = tl.beatOf(s);
  const crewPose = tl.crewPose(c);
  const rise = p.flyAgainAt !== undefined ? smooth(win(s, p.flyAgainAt, p.flyAgainAt + 2.2)) : 0;
  const finalPose = (pose: Pose) => (rise > 0 ? blend(pose, poseAt("fly", beat), Math.min(1, rise * 3)) : pose);

  // Bananito freezes late and wobbles: the funny one
  let wobble = 0;
  let bananaPose = crewPose;
  for (const f of tl.freezes) {
    if (s >= f.at && s <= f.cut) {
      const since = s - f.at + (c.hold && tl.freezes[c.hold.i] === f ? c.hold.since : 0);
      if (since < 0.45) bananaPose = tl.dancePose(f.at + since);
      wobble = since < 1.4 ? Math.sin(since * 16) * 12 * (1 - since / 1.4) : 0;
    }
  }

  const stages = tl.segs.map((sg, i) => (sg.kind === "fly" ? null : { i, zc: tl.stageZ[i]! }));
  // Snowy and Bananito fly beside the camera between stages
  const flyer = (k: 1 | 2): { pos: [number, number, number]; pose: Pose; facing: number } => {
    const side = FLY_SIDE[k];
    const z = tl.camZ(s);
    const lead = tl.body(s + 0.75); // ~10 m ahead: they reach each bubble a moment before us
    const flying: [number, number, number] = [side, 0.7 + lead.y + Math.sin(v * 3 + k) * 0.08, z - 10.5];
    if (g.kind !== "fly") {
      const zc = tl.stageZ[g.i]!;
      return { pos: [SLOTS[k][0], SLOTS[k][1], zc + SLOTS[k][2]], pose: k === 2 ? bananaPose : crewPose, facing: 0 };
    }
    const prev = stages[g.i - 1];
    const next = stages[g.i + 1];
    const up = prev ? smooth(win(s, g.from, g.from + 1.0)) : 1;
    const down = next ? smooth(win(s, g.to - 1.1, g.to)) : 0;
    let pos = flying;
    if (prev && up < 1) {
      const from: [number, number, number] = [SLOTS[k][0], 0, prev.zc + SLOTS[k][2]];
      pos = from.map((a, j) => a + (flying[j] - a) * up) as [number, number, number];
      pos[1] += Math.sin(up * Math.PI) * 1.6;
    }
    if (next && down > 0) {
      const to: [number, number, number] = [SLOTS[k][0], 0, next.zc + SLOTS[k][2]];
      pos = pos.map((a, j) => a + (to[j] - a) * down) as [number, number, number];
      pos[1] += Math.sin(down * Math.PI) * 1.6;
    }
    const flyPose = poseAt("fly", beat);
    const pose = down > 0 ? blend(flyPose, tl.dancePose(s), down) : up < 1 ? blend(crewPose, flyPose, up) : flyPose;
    const facing = (side < 0 ? 150 : -150) * (1 - down) * Math.min(1, up * 2);
    return { pos, pose, facing };
  };

  const f1 = flyer(1);
  const f2 = flyer(2);
  return (
    <group>
      {stages.map((st) => {
        if (!st) return null;
        // when the music drops back in, the stage dancers shoot up out of the camera's way
        const end = tl.segs[st.i + 1]?.from ?? Infinity;
        const go = smooth(win(s, end, end + 0.8));
        const pose = go > 0 ? blend(crewPose, poseAt("fly", beat), Math.min(1, go * 3)) : finalPose(crewPose);
        return (
          <group key={st.i}>
            <Stage zc={st.zc} beat={beat} />
            {go < 1 ? (
              <>
                <Character spec={CAPE_KID} pose={pose} t={v} position={[SLOTS[0][0] - go * 2, rise * 8 + go * go * 9, st.zc + SLOTS[0][2]]} />
                <Character spec={DISCO_CHICK} pose={pose} t={v} position={[SLOTS[3][0] + go * 2, rise * 7 + go * go * 8, st.zc + SLOTS[3][2]]} />
              </>
            ) : null}
          </group>
        );
      })}
      <Character spec={SNOWY} pose={finalPose(f1.pose)} t={v} position={[f1.pos[0], f1.pos[1] + rise * 7.5, f1.pos[2]]} facing={f1.facing} />
      <Character spec={BANANITO} pose={finalPose(f2.pose)} t={v} position={[f2.pos[0], f2.pos[1] + rise * 7.5, f2.pos[2]]} facing={f2.facing} wobble={wobble} />
    </group>
  );
};

/** Pixel confetti (little cubes) around the last stage from `from` on. */
export const Confetti: React.FC<WorldProps & { from: number; zc: number }> = ({ c, from, zc }) => {
  const bits = useMemo(
    () =>
      Array.from({ length: 160 }, (_, i) => ({
        x: (random(`kx${i}`) - 0.5) * 12,
        z: zc + 3 - random(`kz${i}`) * 10,
        y0: 6 + random(`ky${i}`) * 9,
        fall: 1.2 + random(`kf${i}`) * 1.2,
        spin: 2 + random(`ks${i}`) * 4,
        col: RAINBOW[i % RAINBOW.length],
      })),
    [zc],
  );
  if (c.s < from) return null;
  const t = c.s - from; // the outro has no freeze holds, song time runs with video time
  return (
    <group>
      {bits.map((b, i) => (
        <mesh key={i} position={[b.x + Math.sin(t + i) * 0.3, b.y0 - ((t * b.fall) % 15), b.z]} rotation={[t * b.spin, t * b.spin * 0.6, 0]}>
          <boxGeometry args={[0.16, 0.16, 0.04]} />
          <meshStandardMaterial color={b.col} emissive={b.col} emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
};

