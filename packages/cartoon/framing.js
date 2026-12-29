// Camera framings that fit upright and wide films alike, and people who breathe, blink and speak by themselves.
import { person, personHeadCenter } from "./figure.js";
import { cameraFromKeys, blinkAt, clamp, idle, smooth } from "./motion.js";
import { move } from "./moves.js";

const UNIT = 2.25 / 1000; // a card of 1000 units is 2.25 m high; the soles stand at 975
const eyeHeight = (spec) => (975 - personHeadCenter(spec)) * UNIT;

// [visible height and least visible width in metres, share of the frame above the eyes]
const SIZES = { wide: [4.2, 3.4, 0.42], full: [2.9, 1.5, 0.3], medium: [1.9, 1.25, 0.34], close: [1.15, 0.95, 0.42], detail: [0.7, 0.6, 0.5], two: [2.2, 2.15, 0.36], three: [2.6, 3.0, 0.36] };
export const CAMERA_SIZES = Object.keys(SIZES);

/** { size, x, z, eye (metres), angle (degrees around the target), up, side, zoom } -> { pos, look, fov } */
const frameOn = ({ size, x, z, eye, angle = 0, up = 0, side = 0, zoom = 1 }, aspect) => {
  const [h, w, above] = SIZES[size];
  const fov = 36;
  const t = Math.tan((fov * Math.PI) / 360);
  const d = Math.max(h / 2 / t, w / 2 / (t * aspect)) / zoom;
  const y = Math.max(0.35, eye + (above - 0.5) * 2 * t * d);
  const r = (angle * Math.PI) / 180;
  return { pos: [x + side + Math.sin(r) * d, Math.max(0.25, y + up), z + Math.cos(r) * d], look: [x + side, y, z], fov };
};

/** The camera of a shot at frame f. shot: { from, to, camera: [...], actors }; one framing = a slow push-in, more = a glide. */
export const cameraAt = (shot, f, aspect, specOf) => {
  const place = (c) => {
    const actor = shot.actors.find((a) => a.who === c.on);
    const everybody = shot.actors.length ? shot.actors : [{ x: 0, z: 0 }];
    const x = c.x ?? (actor ? actor.x : (Math.min(...everybody.map((a) => a.x)) + Math.max(...everybody.map((a) => a.x))) / 2);
    const z = c.z ?? (actor ? actor.z : Math.max(...everybody.map((a) => a.z)));
    return frameOn({ ...c, x, z, eye: c.eye ?? (actor ? eyeHeight(specOf(actor.who)) : 1.6) }, aspect);
  };
  const n = shot.camera.length;
  const keys = shot.camera.map((c, i) => ({ ...place(c), f: Math.round(shot.from + (n > 1 ? i / (n - 1) : 0) * (shot.to - shot.from)) }));
  return cameraFromKeys(keys, f, { kicks: shot.shake ? [{ f: shot.from, a: 0.012 }] : [] });
};

const seedOf = (name) => [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 97, 7);
const round = (v, n) => Math.round(v * 10 ** n) / 10 ** n;
// rounded poses: a card is only drawn again when the difference can be seen
const tidy = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === "number" ? round(v, k === "bob" || k === "step" ? 3 : Math.abs(v) < 2 ? 2 : 0) : v)));
const FACING = { left: -1, front: 0, right: 1 };

/**
 * One actor as a card for the stage. `mouth` is the letter of the sound (undefined: not talking). While somebody talks the hands
 * gesture, unless a move is given.
 */
export const actorCard = (actor, shot, f, spec, mouth) => {
  const seed = seedOf(actor.who);
  const dir = FACING[actor.face];
  const talks = mouth !== undefined;
  const life = idle(talks || actor.move ? f : f - (f % 2), seed);
  let pose = {};
  const start = shot.from + Math.round(actor.moveAt * 30);
  if (actor.move && f >= start) pose = move(actor.move, (f - start) / 30, { seed, dir: dir || 1, side: dir || 1 });
  else if (talks) pose = move("talk", f / 30, { seed });
  const options = tidy({
    ...(dir && pose.view !== "side" ? { view: "threequarter", dir } : {}),
    blink: blinkAt(f, seed),
    ...pose,
    bob: (pose.bob || 0) + life.bob,
    tilt: (pose.tilt || 0) + life.tilt,
    headTilt: (pose.headTilt || 0) + life.headTilt,
    expr: actor.expression,
    ...(talks ? { mouthShape: mouth } : {}),
    ...(actor.pose ?? {}),
  });
  // on the way to another spot: walking is even, sliding starts and stops softly
  const t = clamp((f - start) / Math.max(1, (actor.moveFor ? Math.round(actor.moveFor * 30) : shot.to - start) || 1));
  const way = f < start ? 0 : ["walk", "run", "sneak", "push"].includes(actor.move) ? t : smooth(t);
  const [tx, tz] = actor.to ?? [actor.x, actor.z];
  return { key: actor.who + JSON.stringify(options), draw: (pen) => person(pen, spec, options), x: actor.x + (tx - actor.x) * way, y: 0, z: actor.z + (tz - actor.z) * way };
};
