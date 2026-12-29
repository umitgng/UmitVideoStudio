import { z } from "zod";
import { MOVES } from "../../packages/dance/moves";

const moveName = z.enum(Object.keys(MOVES) as [keyof typeof MOVES, ...(keyof typeof MOVES)[]]);

/** A line of the song: subtitle at the bottom, or (`call`) a big word. */
export const lyricSchema = z.object({ at: z.number().min(0), text: z.string(), call: z.boolean().default(false) });

/** Where the run is: on the launch pad, flying along the cloud road, or dancing on a cloud stage. All times are SONG seconds. */
export const segmentSchema = z.object({ kind: z.enum(["intro", "fly", "stage"]), from: z.number().min(0) });

/**
 * The music really stops: the crew freezes from `at` (the sung "freeze"), the song is cut at `cut`
 * and continues after `hold` seconds of silence, right where it stopped.
 */
export const freezeSchema = z.object({
  at: z.number().min(0),
  cut: z.number().min(0),
  hold: z.number().positive().default(3),
  pose: moveName.default("freeze-star"),
});

/** A flying move: the camera and the flying crew act it out at `at`. `hold` keeps a duck down (a low tunnel). */
export const actionSchema = z.object({
  move: z.enum(["jump", "duck"]),
  at: z.number().min(0),
  hold: z.number().min(0).default(0),
  /** No obstacle: a second bounce right after a jump. */
  soft: z.boolean().default(false),
});

/** A phonics letter: collected as a block while flying, then sung on a stage with its picture. */
export const letterSchema = z.object({
  letter: z.enum(["s", "a", "t", "i", "p", "n"]),
  word: z.string(),
  collectAt: z.number().min(0),
  /** The letter sound ("sss", "a, a"): the big letter pops. */
  soundAt: z.number().min(0),
  /** The word ("sun"): the picture and the word pop. */
  wordAt: z.number().min(0),
  /** When it is spelled at the end (outro); optional. */
  spellAt: z.number().min(0).optional(),
});

/** Choreography for the crew on stage: from this song second, everyone dances `move`. */
export const danceSchema = z.object({ from: z.number().min(0), move: moveName, mirror: z.boolean().default(false) });

export const skyDanceSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  timingIsDraft: z.boolean().default(true),
  bpm: z.number().positive(),
  beatOffset: z.number().min(0).default(0),
  /** Flying speed in metres per second. */
  speed: z.number().positive().default(14),
  intro: z.object({
    seatbelt: z.number(),
    clicks: z.array(z.number()),
    helmet: z.number(),
    ready: z.number(),
    steady: z.number(),
    count: z.array(z.number()),
    takeOff: z.number(),
  }),
  /** The crew lifts off at the end ("let's fly again"). */
  flyAgainAt: z.number().optional(),
  segments: z.array(segmentSchema),
  freezes: z.array(freezeSchema).default([]),
  actions: z.array(actionSchema).default([]),
  letters: z.array(letterSchema).default([]),
  dance: z.array(danceSchema).default([]),
  lyrics: z.array(lyricSchema).default([]),
});

export type SkyDanceProps = z.infer<typeof skyDanceSchema>;
