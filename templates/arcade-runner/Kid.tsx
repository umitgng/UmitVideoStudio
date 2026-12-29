import React from "react";
import type { Motion } from "./motion";
import { C, mix } from "./theme";

/** Joint angles in degrees from straight down, positive = forward (the kid faces right). */
type Pose = { lean: number; armF: number; elbF: number; armB: number; elbB: number; legF: number; kneeF: number; legB: number; kneeB: number };
const KEYS = ["lean", "armF", "elbF", "armB", "elbB", "legF", "kneeF", "legB", "kneeB"] as const;

const JUMP: Pose = { lean: 4, armF: 150, elbF: 15, armB: 205, elbB: -15, legF: 62, kneeF: 95, legB: -8, kneeB: 80 };
const HIT: Pose = { lean: -8, armF: 158, elbF: 8, armB: -35, elbB: 95, legF: 58, kneeF: 100, legB: -14, kneeB: 50 };
const DUCK: Pose = { lean: 48, armF: 160, elbF: 70, armB: 130, elbB: 95, legF: 98, kneeF: 132, legB: 72, kneeB: 128 };
const CROUCH: Pose = { lean: 30, armF: -50, elbF: 20, armB: -60, elbB: 20, legF: 55, kneeF: 90, legB: 40, kneeB: 85 };
const SIDE: Pose = { lean: 12, armF: 95, elbF: 10, armB: -80, elbB: -10, legF: 35, kneeF: 12, legB: -30, kneeB: 20 };

/** One step per beat. */
const running = (beat: number): Pose => {
  const s = Math.sin(Math.PI * beat), c = Math.cos(Math.PI * beat);
  return {
    lean: 10, armF: -48 * s, elbF: 85, armB: 48 * s, elbB: 85,
    legF: 12 + 44 * s, kneeF: 14 + 78 * Math.max(0, c), legB: 12 - 44 * s, kneeB: 14 + 78 * Math.max(0, -c),
  };
};
const blend = (a: Pose, b: Pose, w: number) => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], w)])) as Pose;

type P = [number, number];
const step = ([x, y]: P, deg: number, len: number): P => [x + Math.sin((deg * Math.PI) / 180) * len, y + Math.cos((deg * Math.PI) / 180) * len];
const limb = (o: P, a: number, b: number, l1: number, l2: number): P[] => { const joint = step(o, a, l1); return [o, joint, step(joint, b, l2)]; };
const path = (pts: P[]) => `M${pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join("L")}`;

const Stroke: React.FC<{ pts: P[]; w: number; color: string }> = ({ pts, w, color }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={path(pts)} stroke={C.ink} strokeWidth={w + 9} />
    <path d={path(pts)} stroke={color} strokeWidth={w} />
  </g>
);

const Shoe: React.FC<{ at: P; angle: number }> = ({ at, angle }) => (
  <path
    d="M-7 -8 L6 -8 Q18 -3 18 8 L-8 8 Z" transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`}
    fill={C.pink} stroke={C.ink} strokeWidth={5} strokeLinejoin="round"
  />
);

const GROUND = 236;

/** Vector silhouette of a running kid (cap, rounded limbs, sneakers): a small skeleton driven by the beat and the current move. */
export const Kid: React.FC<{ beat: number; motion: Motion; color: string }> = ({ beat, motion: m, color }) => {
  let pose = blend(running(beat), CROUCH, m.crouch);
  pose = blend(pose, blend(JUMP, HIT, m.fist), Math.min(1, m.up * 2.5));
  pose = blend(pose, DUCK, m.duck);
  pose = blend(pose, SIDE, Math.abs(m.side));

  // skeleton around the hip, then dropped so the lowest foot stands on the ground
  const hip: P = [0, 0], shoulder = step(hip, 180 - pose.lean, 44);
  const head = step(step(hip, 180 - pose.lean, 50), 180 - pose.lean * 0.6, 30);
  const legF = limb(hip, pose.legF, pose.legF - pose.kneeF, 34, 34), legB = limb(hip, pose.legB, pose.legB - pose.kneeB, 34, 34);
  const reach = 1 + 0.25 * m.fist; // the punch stretches, comic style
  const armF = limb(shoulder, pose.armF, pose.armF + pose.elbF, 28 * reach, 27 * reach), armB = limb(shoulder, pose.armB, pose.armB + pose.elbB, 28, 27);
  const bounce = Math.abs(Math.cos(Math.PI * beat)) * 7 * (1 - Math.min(1, m.duck + Math.abs(m.side)));
  const drop = -8 - Math.max(legF[2][1], legB[2][1]) - bounce - m.up * 44;

  const back = `color-mix(in srgb, ${color} 62%, ${C.purple})`;
  const shadow = 1 - m.up * 0.5;
  return (
    <svg viewBox="0 0 200 250" style={{ width: "100%", height: "100%", overflow: "visible" }}>
      <ellipse cx={100} cy={GROUND + 4} rx={46 * shadow} ry={7 * shadow} fill="rgba(0,0,0,0.55)" />
      <g transform={`translate(100 ${GROUND}) scale(${m.side < 0 ? -1 : 1} 1) rotate(${Math.abs(m.side) * 20}) translate(0 ${drop})`}>
        <Stroke pts={armB} w={15} color={back} />
        <Stroke pts={legB} w={19} color={back} />
        <Shoe at={legB[2]} angle={(pose.kneeB - pose.legB) * 0.7} />
        <Stroke pts={legF} w={19} color={color} />
        <Shoe at={legF[2]} angle={(pose.kneeF - pose.legF) * 0.7} />
        <Stroke pts={[hip, shoulder]} w={31} color={color} />
        <g transform={`translate(${head[0]} ${head[1]}) rotate(${pose.lean * 0.6})`}>
          <circle r={25} fill={color} stroke={C.ink} strokeWidth={5} />
          {/* cap with the brim forward */}
          <path d="M-26 -4 A26 26 0 0 1 25 -8 L42 -3 Q43 5 34 4 L-25 3 Z" fill={color === C.pink ? C.cyan : C.pink} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        </g>
        <Stroke pts={armF} w={15} color={color} />
        <circle cx={armF[2][0]} cy={armF[2][1]} r={mix(9, 18, m.fist)} fill={m.fist > 0.3 ? C.yellow : color} stroke={C.ink} strokeWidth={5} />
      </g>
    </svg>
  );
};
