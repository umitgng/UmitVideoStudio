import React, { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";

// Sky dome, glowing sun, low-poly clouds and hazy mountains. All follow the camera's z
// (dome, sun) or repeat along the run (clouds, mountains) so the world never ends.

/** z: the camera z; everything is placed relative to it. */
type S = { z: number };

const repeat = (z: number, step: number, ahead: number) => {
  const first = Math.floor(z / step) * step + step * 2;
  return Array.from({ length: Math.ceil(ahead / step) + 2 }, (_, i) => first - i * step);
};

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color("#2b5cff") },
      mid: { value: new THREE.Color("#b06cff") },
      low: { value: new THREE.Color("#ff9a6b") },
      horizon: { value: new THREE.Color("#ffd9a0") },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 horizon; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 c = mix(horizon, low, smoothstep(0.0, 0.08, h));
        c = mix(c, mid, smoothstep(0.08, 0.3, h));
        c = mix(c, top, smoothstep(0.3, 0.75, h));
        if (h < 0.0) c = horizon;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

export const SkyDome: React.FC<S> = ({ z }) => {
  const mat = useMemo(skyMaterial, []);
  return (
    <group position={[0, 0, z]}>
      <mesh material={mat} renderOrder={-1}>
        <sphereGeometry args={[240, 32, 16]} />
      </mesh>
      {/* sun: brighter than white so bloom turns it into a glow */}
      <mesh position={[0, 34, -200]}>
        <circleGeometry args={[24, 64]} />
        <meshBasicMaterial color={new THREE.Color(2.2, 1.7, 0.9)} fog={false} toneMapped={false} />
      </mesh>
      <mesh position={[0, 34, -201]}>
        <circleGeometry args={[40, 64]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.25} fog={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const Cloud: React.FC<{ seed: string; scale: number }> = ({ seed, scale }) => {
  const puffs = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        x: (i - 2) * 1.6 + (random(`${seed}x${i}`) - 0.5),
        y: (1 - Math.abs(i - 2) / 2) * 0.9 + random(`${seed}y${i}`) * 0.4,
        r: 1.2 + (1 - Math.abs(i - 2) / 2) * 0.9 + random(`${seed}r${i}`) * 0.4,
      })),
    [seed],
  );
  return (
    <group scale={scale}>
      {puffs.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, 0]}>
          <icosahedronGeometry args={[p.r, 1]} />
          <meshStandardMaterial color="#ffffff" emissive="#ffc6e8" emissiveIntensity={0.35} flatShading />
        </mesh>
      ))}
    </group>
  );
};

export const Clouds: React.FC<S> = ({ z }) => {
  return (
    <group>
      {repeat(z, 28, 160).map((cz) => {
        const k = Math.round(-cz / 28);
        const side = k % 2 === 0 ? -1 : 1;
        const r = random(`cloud${k}`);
        return (
          <group key={cz} position={[side * (14 + r * 30), 16 + r * 14, cz]}>
            <Cloud seed={`c${k}`} scale={1.4 + r * 1.6} />
          </group>
        );
      })}
    </group>
  );
};

export const Mountains: React.FC<S> = ({ z }) => {
  return (
    <group>
      {repeat(z, 22, 170).flatMap((mz) => {
        const k = Math.round(-mz / 22);
        return [-1, 1].map((side) => {
          const r = random(`mt${k}${side}`);
          const h = 16 + r * 22;
          return (
            <mesh key={`${mz}${side}`} position={[side * (55 + r * 40), h / 2 - 1, mz + r * 10]}>
              <coneGeometry args={[h * 0.9, h, 5]} />
              <meshStandardMaterial color={r > 0.5 ? "#7a5cc8" : "#9a6bd8"} flatShading />
            </mesh>
          );
        });
      })}
    </group>
  );
};
