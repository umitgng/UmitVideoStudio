import { z } from "zod";

export const moveSchema = z.enum(["jump", "duck", "left", "right", "hit"]);

/** A line of the song: a subtitle at the bottom, or (`call`) one big word in the middle. An empty text ends the previous line. */
export const lyricSchema = z.object({ at: z.number().min(0), text: z.string(), call: z.boolean().default(false) });

/** A movement the viewer should make: the guide box shows it from `warn` until `at` + `hold`, the camera acts it out at `at`. */
export const actionSchema = z.object({
  move: moveSchema,
  warn: z.number().min(0),
  at: z.number().min(0),
  hold: z.number().min(0).default(1.1),
  /** "hit" only: second of the punch, the top of the jump. */
  strike: z.number().optional(),
  /** A small move without an obstacle (the "jump, jump, jump" of a chorus): short, with a light camera reaction. */
  soft: z.boolean().default(false),
});

/** Something coming from the horizon, reaching the camera at `pass`. */
export const obstacleSchema = z.object({
  image: z.string(),
  appear: z.number().min(0),
  pass: z.number().min(0),
  /** ground: on the road with a growing shadow; air: upper half; block: waits overhead until `strike`; star: collected at `pass`. */
  kind: z.enum(["ground", "air", "block", "star"]),
  /** Sideways position: -1 left, 0 middle, 1 right. */
  lane: z.number().min(-1.5).max(1.5).default(0),
  /** Width in px at scale 1 (ground and air pass the camera at scale 1.5); block and star: width when they arrive. */
  width: z.number().positive().default(420),
  /** Rocks from side to side on the beat, like walking or floating. */
  sway: z.boolean().default(false),
  /** block only: second it is hit; coins burst out of it. */
  strike: z.number().optional(),
});

/** One part of the run: its own road clip and a comic banner. */
export const levelSchema = z.object({
  at: z.number().min(0),
  clip: z.string(),
  start: z.number().min(0).default(0),
  end: z.number().optional(),
  crossfade: z.number().min(0).default(0.6),
  label: z.string(),
  name: z.string(),
  color: z.string(),
  /** Second the banner bursts (1.5 s); default: when the level starts. */
  bannerAt: z.number().optional(),
});

export const arcadeRunnerSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  /** End the video here (seconds), e.g. when the file closes with silence. */
  endAt: z.number().optional(),
  bpm: z.number().positive().default(120),
  /** Second of the first beat. */
  beatOffset: z.number().default(0),
  /** Big title lines at the start, until `titleUntil`. */
  title: z.array(z.string()).default([]),
  titleUntil: z.number().default(3),
  levels: z.array(levelSchema).min(1),
  /** Faster running between two seconds of the song, with speed lines. */
  speedups: z.array(z.object({ from: z.number(), to: z.number(), rate: z.number().positive() })).default([]),
  coins: z.object({
    image: z.string(),
    /** Coins that reach the camera, evenly spread between two seconds. */
    streams: z.array(z.object({ from: z.number(), to: z.number(), count: z.number().int().positive() })).default([]),
    /** Seconds a coin travels from the horizon to the camera. */
    travel: z.number().positive().default(4),
    /** Coins that jump out of each block. */
    perBlock: z.number().int().min(0).default(5),
  }),
  actions: z.array(actionSchema).default([]),
  obstacles: z.array(obstacleSchema).default([]),
  lyrics: z.array(lyricSchema),
  /** Ending: the clip runs once up to the finish, then drifts back and forth between `loopFrom` and its end. */
  finale: z.object({
    at: z.number().min(0),
    clip: z.string(),
    loopFrom: z.number().min(0),
    /** The finish line: progress bar full, the win title bursts. */
    winAt: z.number().min(0),
    title: z.string().default("YOU WIN!"),
    lines: z.array(z.object({ at: z.number(), text: z.string() })).default([]),
    /** Characters dancing in the bottom corners. */
    dancers: z.array(z.string()).default([]),
  }),
  /** Filled in by calculateMetadata: files that exist, and clip lengths. */
  availableFiles: z.array(z.string()).default([]),
  clipSeconds: z.record(z.string(), z.number()).default({}),
});

export type ArcadeRunnerProps = z.infer<typeof arcadeRunnerSchema>;
export type Move = z.infer<typeof moveSchema>;
export type Action = z.infer<typeof actionSchema>;
export type Obstacle = z.infer<typeof obstacleSchema>;
export type Level = z.infer<typeof levelSchema>;
