import { P, REST, lerpPose, mirrorPose, type Pose } from "./pose";

// The move library. A move is a loop of key poses placed on beats; `poseAt` finds the pose for any beat position,
// so every dancer stays locked to the song. Add a move here and it appears in the gallery (lab-move-gallery).

export type Level = "easy" | "medium" | "hard" | "freeze";
type Key = { at: number; pose: Pose };
export type Move = {
  label: string;
  level: Level;
  /** Loop length in beats. */
  beats: number;
  keys: Key[];
  /** "smooth" eases between keys, "snap" jumps late (robot), "hold" never moves (freezes). */
  style?: "smooth" | "snap" | "hold";
};

const arms = (sl: Pose["armSL"], sr: Pose["armSR"] = sl) => ({ armSL: sl, armSR: sr });
const legs = (sl: Pose["legSL"], sr: Pose["legSR"] = sl) => ({ legSL: sl, legSR: sr });

const clapOpen = P({ y: -0.04, ...arms([55, 40, 70]), ...legs([8, 3, 14]) });
const clapShut = P({ y: -0.1, ...arms([75, -18, 35]), ...legs([14, 3, 26]) });

export const MOVES = {
  // ---------- easy ----------
  bounce: {
    label: "BOUNCE",
    level: "easy",
    beats: 1,
    keys: [
      { at: 0, pose: P({ y: -0.12, ...arms([20, 14, 40]), ...legs([18, 4, 34]), head: [8, 0, 0] }) },
      { at: 0.5, pose: P({ y: 0.02, ...arms([-10, 10, 20]) }) },
    ],
  },
  march: {
    label: "MARCH",
    level: "easy",
    beats: 2,
    keys: [
      { at: 0, pose: P({ y: 0.02, armSL: [-35, 8, 20], armSR: [45, 8, 60], legSL: [55, 2, 70], legSR: [0, 3, 0] }) },
      { at: 1, pose: P({ y: 0.02, armSL: [45, 8, 60], armSR: [-35, 8, 20], legSL: [0, 3, 0], legSR: [55, 2, 70] }) },
    ],
  },
  clap: {
    label: "CLAP",
    level: "easy",
    beats: 1,
    keys: [
      { at: 0, pose: clapShut },
      { at: 0.5, pose: clapOpen },
    ],
  },
  wave: {
    label: "WAVE",
    level: "easy",
    beats: 2,
    keys: [
      { at: 0, pose: P({ lean: 14, x: -0.08, ...arms([0, 150, 10], [0, 160, 10]), head: [0, 0, 10] }) },
      { at: 1, pose: P({ lean: -14, x: 0.08, ...arms([0, 160, 10], [0, 150, 10]), head: [0, 0, -10] }) },
    ],
  },
  fly: {
    label: "FLY",
    level: "easy",
    beats: 4,
    keys: [
      { at: 0, pose: P({ bend: 14, lean: 16, turn: -8, ...arms([0, 88, 0]), legSL: [-20, 3, 30], legSR: [10, 3, 20] }) },
      { at: 2, pose: P({ bend: 14, lean: -16, turn: 8, ...arms([0, 88, 0]), legSL: [10, 3, 20], legSR: [-20, 3, 30] }) },
    ],
  },
  // ---------- medium ----------
  "star-jump": {
    label: "STAR JUMP",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: P({ y: -0.08, ...arms([0, 12, 0]), ...legs([6, 2, 16]) }) },
      { at: 0.5, pose: P({ y: 0.28, ...arms([0, 165, 0]), ...legs([0, 32, 0]) }) },
      { at: 1, pose: P({ y: -0.06, ...arms([0, 155, 0]), ...legs([6, 30, 14]) }) },
      { at: 1.5, pose: P({ y: 0.25, ...arms([0, 20, 0]), ...legs([0, 4, 0]) }) },
    ],
  },
  "side-step": {
    label: "SIDE STEP",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: { ...clapShut, x: -0.35, lean: 6, legSL: [6, 24, 14], legSR: [10, 4, 22] } },
      { at: 0.5, pose: { ...clapOpen, x: -0.15 } },
      { at: 1, pose: { ...clapShut, x: 0.35, lean: -6, legSL: [10, 4, 22], legSR: [6, 24, 14] } },
      { at: 1.5, pose: { ...clapOpen, x: 0.15 } },
    ],
  },
  "squat-jump": {
    label: "SQUAT JUMP",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: P({ y: -0.42, bend: 22, ...arms([80, 10, 20]), ...legs([80, 10, 110]), head: [-18, 0, 0] }) },
      { at: 0.75, pose: P({ y: -0.42, bend: 22, ...arms([80, 10, 20]), ...legs([80, 10, 110]), head: [-18, 0, 0] }) },
      { at: 1.2, pose: P({ y: 0.4, ...arms([0, 170, 0]), ...legs([-6, 6, 20]), head: [-10, 0, 0] }) },
    ],
  },
  "knee-tap": {
    label: "KNEE TAP",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: P({ bend: 12, turn: 10, legSL: [95, 0, 95], armSR: [55, -25, 50], armSL: [-20, 30, 20] }) },
      { at: 0.5, pose: P({ y: -0.04 }) },
      { at: 1, pose: P({ bend: 12, turn: -10, legSR: [95, 0, 95], armSL: [55, -25, 50], armSR: [-20, 30, 20] }) },
      { at: 1.5, pose: P({ y: -0.04 }) },
    ],
  },
  twist: {
    label: "TWIST",
    level: "medium",
    beats: 1,
    keys: [
      { at: 0, pose: P({ y: -0.14, turn: 32, armSL: [70, 10, 95], armSR: [20, 30, 95], ...legs([22, 6, 40]) }) },
      { at: 0.5, pose: P({ y: -0.14, turn: -32, armSL: [20, 30, 95], armSR: [70, 10, 95], ...legs([22, 6, 40]) }) },
    ],
  },
  swim: {
    label: "SWIM",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: P({ bend: 10, armSL: [170, 0, 0], armSR: [20, 10, 30], lean: -6, ...legs([10, 3, 18]) }) },
      { at: 1, pose: P({ bend: 10, armSL: [20, 10, 30], armSR: [170, 0, 0], lean: 6, ...legs([10, 3, 18]) }) },
    ],
  },
  jump: {
    label: "JUMP",
    level: "medium",
    beats: 1,
    keys: [
      { at: 0, pose: P({ y: -0.2, ...arms([-30, 15, 20]), ...legs([30, 4, 55]) }) },
      { at: 0.45, pose: P({ y: 0.5, ...arms([0, 165, 0]), ...legs([20, 6, 60]) }) },
    ],
  },
  duck: {
    label: "DUCK",
    level: "medium",
    beats: 2,
    keys: [
      { at: 0, pose: P({ y: -0.55, bend: 30, ...arms([150, 30, 100]), ...legs([90, 12, 120]), head: [25, 0, 0] }) },
      { at: 1, pose: P({ y: -0.5, bend: 26, ...arms([150, 30, 100]), ...legs([85, 12, 115]), head: [20, 0, 0] }) },
    ],
  },
  // ---------- hard ----------
  robot: {
    label: "ROBOT",
    level: "hard",
    beats: 4,
    style: "snap",
    keys: [
      { at: 0, pose: P({ armSL: [90, 0, 90], armSR: [0, 10, 0], head: [0, 30, 0] }) },
      { at: 1, pose: P({ armSL: [0, 10, 0], armSR: [90, 0, 90], head: [0, -30, 0] }) },
      { at: 2, pose: P({ turn: 45, armSL: [0, 90, 90], armSR: [0, 90, 90], head: [0, -20, 0], y: -0.08, ...legs([14, 3, 24]) }) },
      { at: 3, pose: P({ turn: -45, armSL: [0, 90, -60], armSR: [0, 90, -60], head: [0, 20, 0], y: -0.08, ...legs([14, 3, 24]) }) },
    ],
  },
  disco: {
    label: "DISCO",
    level: "hard",
    beats: 2,
    keys: [
      { at: 0, pose: P({ x: 0.12, lean: -10, turn: 12, armSR: [30, 150, 0], armSL: [0, 40, 110], legSR: [4, 14, 10], legSL: [20, 3, 40] }) },
      { at: 1, pose: P({ x: -0.12, lean: 12, turn: -12, armSR: [40, -30, 0], armSL: [0, 40, 110], legSR: [20, 3, 40], legSL: [4, 14, 10], y: -0.08 }) },
    ],
  },
  shimmy: {
    label: "SHIMMY",
    level: "hard",
    beats: 1,
    keys: [
      { at: 0, pose: P({ y: -0.1, lean: 9, turn: 10, ...arms([40, 30, 90]), ...legs([16, 8, 30]) }) },
      { at: 0.25, pose: P({ y: -0.1, lean: -9, turn: -10, ...arms([40, 30, 90]), ...legs([16, 8, 30]) }) },
      { at: 0.5, pose: P({ y: -0.1, lean: 9, turn: 10, ...arms([40, 30, 90]), ...legs([16, 8, 30]) }) },
      { at: 0.75, pose: P({ y: -0.1, lean: -9, turn: -10, ...arms([40, 30, 90]), ...legs([16, 8, 30]) }) },
    ],
  },
  "cross-punch": {
    label: "PUNCH",
    level: "hard",
    beats: 1,
    keys: [
      { at: 0, pose: P({ y: -0.12, turn: -28, armSL: [92, -22, 0], armSR: [40, 10, 120], ...legs([18, 12, 34]) }) },
      { at: 0.5, pose: P({ y: -0.12, turn: 28, armSR: [92, -22, 0], armSL: [40, 10, 120], ...legs([18, 12, 34]) }) },
    ],
  },
  "hop-spin": {
    label: "HOP SPIN",
    level: "hard",
    beats: 4,
    keys: [
      { at: 0, pose: P({ y: -0.15, ...arms([0, 60, 60]), ...legs([24, 4, 44]) }) },
      { at: 1, pose: P({ y: 0.3, turn: 90, ...arms([0, 120, 20]), legSL: [50, 4, 80] }) },
      { at: 2, pose: P({ y: 0.3, turn: 180, ...arms([0, 120, 20]), legSR: [50, 4, 80] }) },
      { at: 3, pose: P({ y: 0.3, turn: 270, ...arms([0, 120, 20]), legSL: [50, 4, 80] }) },
      { at: 4, pose: P({ y: -0.15, turn: 360, ...arms([0, 60, 60]), ...legs([24, 4, 44]) }) },
    ],
  },
  // ---------- freezes ----------
  "freeze-flamingo": { label: "FLAMINGO", level: "freeze", beats: 1, style: "hold", keys: [{ at: 0, pose: P({ lean: -4, ...arms([0, 95, 0]), legSR: [70, 30, 120], head: [0, 0, -6] }) }] },
  "freeze-star": { label: "STAR", level: "freeze", beats: 1, style: "hold", keys: [{ at: 0, pose: P({ ...arms([0, 140, 0]), ...legs([0, 30, 0]) }) }] },
  "freeze-hero": { label: "HERO", level: "freeze", beats: 1, style: "hold", keys: [{ at: 0, pose: P({ turn: 15, armSR: [0, 170, 0], armSL: [0, 40, 110], legSL: [0, 14, 0], legSR: [0, 14, 0], head: [-10, 10, 0] }) }] },
  "freeze-ball": { label: "BALL", level: "freeze", beats: 1, style: "hold", keys: [{ at: 0, pose: P({ y: -0.6, bend: 40, ...arms([110, 0, 120]), ...legs([110, 6, 140]), head: [30, 0, 0] }) }] },
  "freeze-airplane": { label: "AIRPLANE", level: "freeze", beats: 1, style: "hold", keys: [{ at: 0, pose: P({ bend: 30, ...arms([0, 90, 0]), legSR: [-45, 0, 0], lean: 6 }) }] },
} satisfies Record<string, Move>;

export type MoveName = keyof typeof MOVES;
export const MOVE_NAMES = Object.keys(MOVES) as MoveName[];

const ease = (k: number) => k * k * (3 - 2 * k);

/** The pose of `move` at a position in beats since the move started. `mirror` leads with the other side. */
export const poseAt = (name: MoveName, beat: number, mirror = false): Pose => {
  const mv = MOVES[name] as Move;
  const keys = mv.keys;
  let pose: Pose;
  if (mv.style === "hold" || keys.length === 1) pose = keys[0].pose;
  else {
    const b = ((beat % mv.beats) + mv.beats) % mv.beats;
    let i = keys.findIndex((k, j) => b >= k.at && (j === keys.length - 1 || b < keys[j + 1].at));
    if (i < 0) i = keys.length - 1;
    const a = keys[i];
    const next = keys[i + 1] ?? { at: mv.beats + keys[0].at, pose: keys[0].pose };
    const span = next.at - a.at;
    let k = span > 0 ? (b - a.at) / span : 0;
    k = mv.style === "snap" ? Math.min(1, Math.max(0, (k - 0.7) / 0.15)) : ease(k);
    pose = lerpPose(a.pose, next.pose, k);
    // hop-spin ends a full turn later: keep turning forward instead of unwinding
    if (name === "hop-spin") pose = { ...pose, turn: pose.turn % 360 };
  }
  return mirror ? mirrorPose(pose) : pose;
};

/** Blend two moves (e.g. 0.25 s around a change of move) so dancers never jump between poses. */
export const blend = (a: Pose, b: Pose, k: number) => lerpPose(a, b, ease(Math.min(1, Math.max(0, k))));
export { REST };
