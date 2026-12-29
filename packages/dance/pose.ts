// A pose of the blocky dancer, in degrees, named by SCREEN side so moves read correctly for a child copying
// the dancer who faces the camera: `sl` is the limb on the viewer's left, `sr` on the viewer's right.
//
// arm  [fwd, side, elbow]: fwd raises the arm toward the camera (90 = straight ahead, 180 = up),
//                          side raises it outward (90 = horizontal, 180 = up), elbow bends the forearm forward.
// leg  [fwd, side, knee]:  fwd lifts the thigh forward, side opens it outward, knee bends the shin back.
// head [nod, turn, tilt]
export type Limb = [number, number, number];
export type Pose = {
  /** Hips up/down (m): negative squats, positive is airborne. */
  y: number;
  /** Hips sideways (m), + toward screen right. */
  x: number;
  /** Whole body turn (deg), + turns toward screen right. */
  turn: number;
  /** Upper body bend forward (deg). */
  bend: number;
  /** Upper body lean (deg), + toward screen left. */
  lean: number;
  head: Limb;
  armSL: Limb;
  armSR: Limb;
  legSL: Limb;
  legSR: Limb;
};

export const REST: Pose = {
  y: 0,
  x: 0,
  turn: 0,
  bend: 0,
  lean: 0,
  head: [0, 0, 0],
  armSL: [0, 8, 0],
  armSR: [0, 8, 0],
  legSL: [0, 3, 0],
  legSR: [0, 3, 0],
};

/** A pose from the rest pose plus changes. */
export const P = (p: Partial<Pose>): Pose => ({ ...REST, ...p });

const lerpLimb = (a: Limb, b: Limb, k: number): Limb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export const lerpPose = (a: Pose, b: Pose, k: number): Pose => ({
  y: a.y + (b.y - a.y) * k,
  x: a.x + (b.x - a.x) * k,
  turn: a.turn + (b.turn - a.turn) * k,
  bend: a.bend + (b.bend - a.bend) * k,
  lean: a.lean + (b.lean - a.lean) * k,
  head: lerpLimb(a.head, b.head, k),
  armSL: lerpLimb(a.armSL, b.armSL, k),
  armSR: lerpLimb(a.armSR, b.armSR, k),
  legSL: lerpLimb(a.legSL, b.legSL, k),
  legSR: lerpLimb(a.legSR, b.legSR, k),
});

/** Swap screen sides: the same move led with the other arm or leg. */
export const mirrorPose = (p: Pose): Pose => ({
  ...p,
  x: -p.x,
  turn: -p.turn,
  lean: -p.lean,
  head: [p.head[0], -p.head[1], -p.head[2]],
  armSL: p.armSR,
  armSR: p.armSL,
  legSL: p.legSR,
  legSR: p.legSL,
});
