import { blend, poseAt, REST, type ClipMix, type MoveName, type Pose } from "../../packages/dance";
import type { StageDanceProps } from "./schema";

// Two clocks, as in sky-dance: video time v (includes the silent freeze holds) and song time s
// (stands still during a hold). The dance runs on s, the camera and the twinkles on v.

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const win = (t: number, a: number, b: number) => (b <= a ? (t >= a ? 1 : 0) : clamp01((t - a) / (b - a)));
export const smooth = (v: number) => v * v * (3 - 2 * v);

export type Clock = { s: number; hold: { i: number; since: number; left: number } | null };

export const makeTimeline = (p: StageDanceProps, songSeconds: number) => {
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

  /** Audio pieces: the song cut at every freeze, each piece shifted by the holds before it. */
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

  const period = 60 / p.bpm;
  const beatOf = (s: number) => (s - p.beatOffset) / period;

  const dance = [...p.dance].sort((a, b) => a.from - b.from);
  const moveAt = (s: number) => {
    let i = -1;
    while (i + 1 < dance.length && s >= dance[i + 1].from) i++;
    return i;
  };
  const dancePose = (s: number): Pose => {
    const i = moveAt(s);
    if (i < 0) return REST;
    const d = dance[i];
    // moves count beats from the nearest beat to their start, so every move lands on the music
    const start = Math.round(beatOf(d.from));
    const pose = poseAt(d.move as MoveName, beatOf(s) - start, d.mirror);
    if (i > 0 && s < d.from + 0.3) {
      const prev = dance[i - 1];
      const prevPose = poseAt(prev.move as MoveName, beatOf(s) - Math.round(beatOf(prev.from)), prev.mirror);
      return blend(prevPose, pose, (s - d.from) / 0.3);
    }
    return pose;
  };

  /** The crew's pose: dancing, or frozen. `late` freezes 0.45 s after the others (the funny one). */
  const crewPose = (c: Clock, late = false): { pose: Pose; wobble: number } => {
    for (const f of freezes) {
      const at = f.at + (late ? 0.45 : 0);
      const frozen = poseAt(f.pose as MoveName, 0);
      if (c.s >= f.at && c.s <= f.cut) {
        if (c.s < at) return { pose: dancePose(c.s), wobble: 0 };
        const since = c.s - at + (c.hold && freezes[c.hold.i] === f ? c.hold.since : 0);
        const wobble = late && since < 1.4 ? Math.sin(since * 16) * 10 * (1 - since / 1.4) : 0;
        return { pose: c.s < at + 0.2 ? blend(dancePose(c.s), frozen, (c.s - at) / 0.2) : frozen, wobble };
      }
      if (c.s > f.cut && c.s < f.cut + 0.3) return { pose: blend(frozen, dancePose(c.s), (c.s - f.cut) / 0.3), wobble: 0 };
    }
    return { pose: dancePose(c.s), wobble: 0 };
  };

  /** A ready-made rig clip, faded in and out over 0.25 s; none during a freeze. */
  const clipAt = (c: Clock): ClipMix | undefined => {
    if (c.hold) return undefined;
    for (const k of p.clips) {
      if (c.s >= k.at && c.s < k.at + k.dur) {
        const w = Math.min(1, (c.s - k.at) / 0.25, (k.at + k.dur - c.s) / 0.25);
        return { name: k.name, time: c.s - k.at, weight: smooth(clamp01(w)) };
      }
    }
    return undefined;
  };

  return { totalSeconds, clock, audioPieces, period, beatOf, dancePose, crewPose, clipAt, freezes };
};

export type Timeline = ReturnType<typeof makeTimeline>;
