import React, { useMemo } from "react";
import * as THREE from "three";
import type { CharacterSpec } from "./crew";
import { pixelTexture } from "./pixel";
import type { Limb, Pose } from "./pose";

// A blocky dancer built from boxes on a joint hierarchy (hips > legs/torso > head/arms).
// It faces +z (the camera). Everything comes from `pose`, so it is a pure function of the frame.

const D = Math.PI / 180;
export const HIP_HEIGHT = 0.95;

const Box: React.FC<{ size: [number, number, number]; y?: number; z?: number; color?: string; map?: THREE.Texture; mats?: THREE.Material[] }> = ({
  size,
  y = 0,
  z = 0,
  color,
  map,
  mats,
}) => (
  <mesh position={[0, y, z]} castShadow material={mats}>
    <boxGeometry args={size} />
    {mats ? null : <meshStandardMaterial color={color} map={map} roughness={0.7} />}
  </mesh>
);

/** One arm or leg: upper part from the joint, then a bending lower part. side: -1 screen left, +1 screen right. */
const Arm: React.FC<{ limb: Limb; side: number; spec: CharacterSpec }> = ({ limb: [fwd, out, elbow], side, spec }) => (
  <group position={[side * 0.52, 0.72, 0]} rotation={[-fwd * D, 0, side * out * D]}>
    <Box size={[0.24, 0.42, 0.24]} y={-0.2} color={spec.sleeve} />
    <group position={[0, -0.4, 0]} rotation={[-elbow * D, 0, 0]}>
      <Box size={[0.22, 0.36, 0.22]} y={-0.18} color={spec.forearm} />
      <Box size={[0.26, 0.22, 0.26]} y={-0.42} color={spec.extra === "chick" ? "#e9e9f2" : spec.skin} />
    </group>
  </group>
);

const Leg: React.FC<{ limb: Limb; side: number; spec: CharacterSpec }> = ({ limb: [fwd, out, knee], side, spec }) => (
  <group position={[side * 0.2, 0, 0]} rotation={[-fwd * D, 0, side * out * D]}>
    <Box size={[0.3, 0.46, 0.3]} y={-0.23} color={spec.pants} />
    <group position={[0, -0.45, 0]} rotation={[knee * D, 0, 0]}>
      <Box size={[0.28, 0.4, 0.28]} y={-0.2} color={spec.extra === "chick" ? "#ff9a1f" : spec.pants} />
      <Box size={[0.34, 0.12, 0.44]} y={-0.44} z={0.06} color={spec.shoes} />
    </group>
  </group>
);

const Extras: React.FC<{ spec: CharacterSpec; t: number }> = ({ spec, t }) => {
  if (spec.extra === "crown")
    return (
      <group position={[0, 0.78, 0]}>
        {[0, 60, 120].map((a) => (
          <mesh key={a} rotation={[0, 0, a * D]}>
            <boxGeometry args={[0.5, 0.07, 0.07]} />
            <meshStandardMaterial color="#bff4ff" emissive="#5fd8ff" emissiveIntensity={1.6} />
          </mesh>
        ))}
      </group>
    );
  if (spec.extra === "stem")
    return (
      <mesh position={[0.08, 0.8, 0]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={[0.14, 0.26, 0.14]} />
        <meshStandardMaterial color="#6b4a16" />
      </mesh>
    );
  if (spec.extra === "chick")
    return (
      <group>
        {/* comb */}
        {[-0.12, 0, 0.12].map((x, i) => (
          <mesh key={x} position={[x, 0.78 + (i === 1 ? 0.06 : 0), 0]}>
            <boxGeometry args={[0.12, 0.2, 0.16]} />
            <meshStandardMaterial color="#ff3355" />
          </mesh>
        ))}
        {/* beak */}
        <mesh position={[0, 0.24, 0.42]}>
          <boxGeometry args={[0.2, 0.14, 0.16]} />
          <meshStandardMaterial color="#ff9a1f" />
        </mesh>
      </group>
    );
  return null;
};

export const Character: React.FC<{
  spec: CharacterSpec;
  pose: Pose;
  /** Seconds, for the cape and other secondary motion. */
  t: number;
  position?: [number, number, number];
  /** Facing in degrees (0 = toward the camera). */
  facing?: number;
  scale?: number;
  /** Extra sideways wobble in degrees (a dancer who cannot keep still). */
  wobble?: number;
}> = ({ spec, pose, t, position = [0, 0, 0], facing = 0, scale = 1, wobble = 0 }) => {
  const headMats = useMemo(() => {
    const face = pixelTexture(`${spec.name}-face`, spec.face, spec.palette);
    const solid = new THREE.MeshStandardMaterial({ color: spec.hair, roughness: 0.7 });
    return [solid, solid, solid, solid, new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }), solid];
  }, [spec]);
  const torsoMats = useMemo(() => {
    const shirt = pixelTexture(`${spec.name}-shirt`, spec.shirt, spec.palette);
    const plain = new THREE.MeshStandardMaterial({ color: spec.sleeve === spec.skin ? spec.skin : spec.sleeve, roughness: 0.7 });
    return [plain, plain, plain, plain, new THREE.MeshStandardMaterial({ map: shirt, roughness: 0.6 }), plain];
  }, [spec]);

  return (
    <group position={position} rotation={[0, (facing + pose.turn) * D, wobble * D]} scale={scale}>
      <group position={[pose.x, HIP_HEIGHT + pose.y, 0]}>
        <Leg limb={pose.legSL} side={-1} spec={spec} />
        <Leg limb={pose.legSR} side={1} spec={spec} />
        {spec.extra === "crown" ? (
          // a short ice skirt at the hips
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.44, 0.6, 0.34, 8]} />
            <meshStandardMaterial color="#9fe3ff" roughness={0.3} metalness={0.2} />
          </mesh>
        ) : null}
        <group rotation={[pose.bend * D, 0, pose.lean * D]}>
          <Box size={[0.8, 0.82, 0.46]} y={0.4} mats={torsoMats} />
          {spec.extra === "cape" ? (
            <group position={[0, 0.8, -0.25]} rotation={[0.18 + Math.max(0, pose.y) * 0.6 + Math.sin(t * 5) * 0.06, 0, 0]}>
              <mesh position={[0, -0.5, -0.02]} castShadow>
                <boxGeometry args={[0.86, 1.0, 0.04]} />
                <meshStandardMaterial color="#d8262f" />
              </mesh>
            </group>
          ) : null}
          <group position={[0, 0.82, 0]} rotation={[pose.head[0] * D, pose.head[1] * D, pose.head[2] * D]}>
            <Box size={[0.72, 0.72, 0.72]} y={0.36} mats={headMats} />
            <group position={[0, 0, 0]}>
              <Extras spec={spec} t={t} />
            </group>
          </group>
          <Arm limb={pose.armSL} side={-1} spec={spec} />
          <Arm limb={pose.armSR} side={1} spec={spec} />
        </group>
      </group>
    </group>
  );
};
