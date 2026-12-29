import { z } from "zod";

export const moveSchema = z.enum(["jump", "duck", "left", "right"]);

/** A line of the song, shown as a subtitle; `call` lines ("JUMP!", "RUN!") pop big in the middle instead. */
export const lyricSchema = z.object({
  at: z.number().min(0),
  text: z.string(),
  call: z.boolean().default(false),
});

/** A movement the viewer should make. The coach box shows it from `warn` (e.g. "Get ready to...") until `at` + `hold`. */
export const actionSchema = z.object({
  move: moveSchema,
  /** Second the warning starts (the coach box turns into an action card). */
  warn: z.number().min(0),
  /** Second of the call itself: the camera acts it out here. */
  at: z.number().min(0),
  /** Seconds the action card stays after the call. */
  hold: z.number().min(0).default(1.2),
});

/** Something coming down the path from the horizon, passing the camera at `pass`. */
export const obstacleSchema = z.object({
  /** File under images/ (transparent PNG). */
  image: z.string(),
  /** Second it appears at the horizon. */
  appear: z.number().min(0),
  /** Second it reaches the camera (usually the call + a beat, so the jump or duck clears it). */
  pass: z.number().min(0),
  /** ground: on the path with a contact shadow; air: in the upper half, at head height. */
  kind: z.enum(["ground", "air"]),
  /** Sideways position: -1 left lane, 0 middle, 1 right lane. */
  lane: z.number().min(-1.5).max(1.5).default(0),
  /** Air only: comes in from this side and drifts to the middle (-1 left, 1 right). */
  from: z.number().min(-1).max(1).default(0),
  /** Width in px when it is close (scale 1). */
  width: z.number().positive().default(520),
  /** Rolls toward the camera (spins). */
  roll: z.boolean().default(false),
  /** Bobs up and down like flapping wings or buzzing. */
  flap: z.boolean().default(false),
});

/** A full-screen clip that replaces the path from `at` on (finale, celebration). */
export const sceneSchema = z.object({
  at: z.number().min(0),
  /** Clip (.mp4) or image under images/. Images get a slow zoom. */
  media: z.string(),
  /** Optional big title over the scene. */
  title: z.string().optional(),
});

export const runnerSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  /** Song tempo; the running head-bob steps on the beat. */
  bpm: z.number().positive().default(120),
  /** Big title at the start, before the first lyric. */
  title: z.string().optional(),
  /** First-person path clip under images/, looped without a seam. */
  path: z.object({
    clip: z.string(),
    /** Use only this part of the clip (seconds). */
    start: z.number().min(0).default(0),
    end: z.number().optional(),
    crossfade: z.number().min(0).default(0.75),
  }),
  /** Faster running between two seconds of the song, e.g. a "TURBO MODE" part. */
  speedups: z.array(z.object({ from: z.number(), to: z.number(), rate: z.number().positive() })).default([]),
  /** Coach box (top left, upright): a character on a plain background, one pose image per move. "right" may reuse the "left" pose mirrored. */
  coach: z.object({
    /**
     * Running in place between calls: a transparent image sequence under images/ (folder/f001.png ...), e.g. a
     * blue-screen clip keyed frame by frame. Preferred; `idle` is the fallback when it is missing.
     */
    run: z
      .object({
        folder: z.string(),
        fps: z.number().positive(),
        /** Loop these frames (1-based, inclusive): pick two that match, so the wrap looks like any other step. */
        first: z.number().int().positive(),
        last: z.number().int().positive(),
      })
      .optional(),
    /** Fallback: pose images that alternate on the beat (e.g. right foot / left foot forward). */
    idle: z.array(z.object({ image: z.string(), mirror: z.boolean().default(false) })).min(1),
    poses: z.object({ jump: z.string(), duck: z.string(), left: z.string(), right: z.string().optional() }),
    /** Plain backdrop of the box between calls; calm, so the moving path behind it does not tire the eye. */
    background: z.string().default("#e3f5d6"),
  }),
  lyrics: z.array(lyricSchema),
  actions: z.array(actionSchema).default([]),
  obstacles: z.array(obstacleSchema).default([]),
  scenes: z.array(sceneSchema).default([]),
  /** Filled in by calculateMetadata: files that exist, and clip lengths. */
  availableFiles: z.array(z.string()).default([]),
  clipSeconds: z.record(z.string(), z.number()).default({}),
});

export type RunnerProps = z.infer<typeof runnerSchema>;
export type Move = z.infer<typeof moveSchema>;
export type Action = z.infer<typeof actionSchema>;
export type Obstacle = z.infer<typeof obstacleSchema>;
