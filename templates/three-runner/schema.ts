import { z } from "zod";

export const moveSchema = z.enum(["jump", "duck", "left", "right", "spin", "clap", "stomp"]);
export type Move = z.infer<typeof moveSchema>;

/** A line of the song: a subtitle at the bottom, or (`call`) one big word in the middle ("READY?", "GO!"). */
export const lyricSchema = z.object({ at: z.number().min(0), text: z.string(), call: z.boolean().default(false) });

/**
 * A move the viewer makes. The camera acts it out at `at` (the sung command).
 * Without `soft`, jump/duck/left/right/spin also put an obstacle on the track that the move clears,
 * and the big word with a countdown ring shows from `warn`.
 */
export const actionSchema = z.object({
  move: moveSchema,
  at: z.number().min(0),
  warn: z.number().min(0).optional(),
  /** Chorus moves: no obstacle, a smaller and quicker camera move, the word pops only briefly. */
  soft: z.boolean().default(false),
  /** left/right: seconds in the side lane before returning to the middle (unless the next left/right comes first). */
  hold: z.number().min(0).default(0.9),
});
export type Action = z.infer<typeof actionSchema>;

/** A faster stretch (an instrumental break): speed lines, wider view, a gem slalom. */
export const boostSchema = z.object({
  from: z.number().min(0),
  to: z.number().min(0),
  rate: z.number().min(1).default(1.6),
  label: z.string().default("TURBO!"),
});

/** Visual polish, each switchable in Studio to see what it adds. */
export const fxSchema = z
  .object({
    /** Glow around bright and neon things (post-processing). */
    bloom: z.boolean().default(true),
    /** Gradient sky dome, drifting clouds, hazy mountains. */
    sky: z.boolean().default(true),
    /** Soft studio lights reflected in gems, track and obstacles. */
    reflections: z.boolean().default(true),
    /** Gem bursts, speed streaks, flashes on landing and turbo. */
    sparkles: z.boolean().default(true),
    /** Darker corners, eye to the middle. */
    vignette: z.boolean().default(true),
  })
  .prefault({});

export const threeRunnerSchema = z.object({
  fx: fxSchema,
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  timingIsDraft: z.boolean().default(true),
  /** Cut the video here (seconds); default: the end of the song. */
  endAt: z.number().optional(),
  /** Measured from the audio: npm run vs -- bpm <id> --apply */
  bpm: z.number().positive(),
  beatOffset: z.number().min(0).default(0),
  title: z.array(z.string()).default([]),
  titleUntil: z.number().min(0).default(4.5),
  /** Seconds of a sung count-in ("one, two, three, four"): a big number pops at each. */
  countIn: z.array(z.number().min(0)).default([]),
  /** The camera has swooped down onto the track and the run is at full speed. */
  goAt: z.number().min(0),
  /** The camera cranes up and back, confetti falls. */
  finaleAt: z.number().min(0),
  /** The gem total shows from here. */
  scoreAt: z.number().min(0).optional(),
  /** Running speed in metres per second. */
  speed: z.number().positive().default(9),
  /** A gem on every n-th beat between goAt and finaleAt (skipped where an obstacle passes). */
  gemsEvery: z.number().int().positive().default(1),
  lyrics: z.array(lyricSchema),
  actions: z.array(actionSchema),
  boosts: z.array(boostSchema).default([]),
});

export type ThreeRunnerProps = z.infer<typeof threeRunnerSchema>;
