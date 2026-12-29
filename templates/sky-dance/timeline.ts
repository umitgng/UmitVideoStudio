import { blend, poseAt, REST, type MoveName, type Pose } from "../../packages/dance";
import type { SkyDanceProps } from "./schema";

// Everything is a pure function of time. Two clocks:
//   video time v: what the viewer sees (includes the silent freeze holds)
//   song time  s: position in the song (stands still during a hold)
// The world, the camera path and the choreography run on s; the freeze camera orbit runs on v.

export const EYE = 1.6;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const win = (t: number, a: number, b: number) => (b <= a ? (t >= a ? 1 : 0) : clamp01((t - a) / (b - a)));
export const smooth = (v: number) => v * v * (3 - 2 * v);

export type Clock = {
  s: number;
  /** Inside a silent hold: which freeze, and seconds since the music stopped. */
  hold: { i: number; since: number; left: number } | null;
};

export const makeTimeline = (p: SkyDanceProps, songSeconds: number, fps: number) => {
  const freezes = [...p.freezes].sort((a, b) => a.cut - b.cut);
  const totalSeconds = songSeconds + freezes.reduce((s, f) => s + f.hold, 0);

  const clock = (v: number): Clock => {
    let offset = 0;
    for (let i = 0; i < freezes.length; i++) {
      const f = freezes[i];
      const start = f.cut + offset;
      if (v < start) break;
      if (v < start + f.hold) return { s: f.cut, hold: { i, since: v - start, left: start + f.hold - v } };
      offset += f.hold;
    }
    return { s: v - offset, hold: null };
  };

  /** Audio pieces: [video start, song start, song end]. */
  const audioPieces = (() => {
    const out: { videoFrom: number; songFrom: number; songTo: number }[] = [];
    let songFrom = 0;
    let offset = 0;
    for (const f of freezes) {
      out.push({ videoFrom: songFrom + offset, songFrom, songTo: f.cut });
      offset += f.hold;
      songFrom = f.cut;
    }
    out.push({ videoFrom: songFrom + offset, songFrom, songTo: songSeconds });
    return out;
  })();

  // ---------- segments ----------
  const segs = [...p.segments].sort((a, b) => a.from - b.from);
  const segAt = (s: number) => {
    let i = 0;
    while (i + 1 < segs.length && s >= segs[i + 1].from) i++;
    return { i, kind: segs[i].kind, from: segs[i].from, to: segs[i + 1]?.from ?? Infinity };
  };

  // ---------- speed and distance (song time) ----------
  // flying at full speed; slowing down for the last second before a stage, speeding up after take-off
  const speedAt = (s: number) => {
    const g = segAt(s);
    if (g.kind !== "fly") return 0;
    const up = smooth(win(s, g.from, g.from + 0.9));
    const down = 1 - smooth(win(s, g.to - 1.1, g.to));
    return p.speed * Math.min(up, down);
  };
  const N = Math.ceil(songSeconds * fps) + 2;
  const table = new Float64Array(N + 1);
  for (let f = 0; f < N; f++) table[f + 1] = table[f] + speedAt(f / fps) / fps;
  const distance = (s: number) => {
    const x = Math.max(0, s * fps);
    const i = Math.min(N - 1, Math.floor(x));
    return table[i] + (table[i + 1] - table[i]) * (x - i);
  };
  const camZ = (s: number) => -distance(s);

  /** Stage centres (intro pad and every stage segment): ahead of where the camera stops. */
  const STAGE_AHEAD = 9;
  const stageZ = segs.map((g) => (g.kind === "fly" ? null : camZ(g.from + 0.01) - STAGE_AHEAD));

  // ---------- flying body path ----------
  const body = (s: number) => {
    let y = 0;
    for (const a of p.actions) {
      if (a.move === "jump") {
        const u = win(s, a.at - (a.soft ? 0.18 : 0.28), a.at + (a.soft ? 0.25 : 0.5));
        y += (a.soft ? 0.7 : 1.6) * 4 * u * (1 - u);
      } else {
        y -= 0.95 * smooth(win(s, a.at - 0.25, a.at)) * (1 - smooth(win(s, a.at + Math.max(0.3, a.hold), a.at + Math.max(0.3, a.hold) + 0.3)));
      }
    }
    // gentle banking sway while flying
    const g = segAt(s);
    const sway = g.kind === "fly" ? Math.sin(s * 1.7) * 0.6 * smooth(win(s, g.from + 0.5, g.from + 1.5)) * (1 - smooth(win(s, g.to - 1.5, g.to - 0.5))) : 0;
    return { x: sway, y };
  };

  // ---------- obstacles ----------
  type Ob = { kind: "bubbles"; z: number } | { kind: "tunnel"; z: number; len: number };
  const obstacles: Ob[] = p.actions
    .filter((a) => !a.soft)
    .map((a) =>
      a.move === "jump"
        ? { kind: "bubbles" as const, z: camZ(a.at + 0.11) }
        : { kind: "tunnel" as const, z: camZ(a.at + 0.1), len: distance(a.at + Math.max(0.3, a.hold)) - distance(a.at + 0.1) },
    );

  // ---------- crew pose on stage ----------
  const period = 60 / p.bpm;
  const beatOf = (s: number) => (s - p.beatOffset) / period;
  const dance = [...p.dance].sort((a, b) => a.from - b.from);
  const dancePose = (s: number): Pose => {
    let i = -1;
    while (i + 1 < dance.length && s >= dance[i + 1].from) i++;
    if (i < 0) return REST;
    const d = dance[i];
    const pose = poseAt(d.move as MoveName, beatOf(s) - beatOf(d.from), d.mirror);
    // ease from the previous move over 0.25 s
    if (i > 0 && s < d.from + 0.25) {
      const prev = dance[i - 1];
      return blend(poseAt(prev.move as MoveName, beatOf(s) - beatOf(prev.from), prev.mirror), pose, (s - d.from) / 0.25);
    }
    return pose;
  };
  /** Freeze pose from the sung "freeze" until the music comes back, then 0.3 s back into the dance. */
  const crewPose = (c: Clock): Pose => {
    for (const f of freezes) {
      if (c.s >= f.at && c.s <= f.cut) {
        const frozen = poseAt(f.pose as MoveName, 0);
        return c.s < f.at + 0.2 ? blend(dancePose(c.s), frozen, (c.s - f.at) / 0.2) : frozen;
      }
      if (c.s > f.cut && c.s < f.cut + 0.3) return blend(poseAt(f.pose as MoveName, 0), dancePose(c.s), (c.s - f.cut) / 0.3);
    }
    return dancePose(c.s);
  };

  return { totalSeconds, clock, audioPieces, segAt, segs, distance, camZ, stageZ, body, obstacles, beatOf, period, crewPose, dancePose, freezes, STAGE_AHEAD };
};

export type Timeline = ReturnType<typeof makeTimeline>;
