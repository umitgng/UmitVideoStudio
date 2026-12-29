import { z } from "zod";
import { MOVES } from "../../packages/dance/moves";

const moveName = z.enum(Object.keys(MOVES) as [keyof typeof MOVES, ...(keyof typeof MOVES)[]]);

/** A line of the song: subtitle at the bottom, or (`call`) a big word for the kids to do ("CLAP!"). */
export const lyricSchema = z.object({ at: z.number().min(0), text: z.string(), call: z.boolean().default(false) });

/**
 * The music really stops: the crew freezes from `at` (the sung "freeze"), the song is cut at `cut`
 * and continues after `hold` seconds of silence, right where it stopped. Times are SONG seconds.
 */
export const freezeSchema = z.object({
  at: z.number().min(0),
  cut: z.number().min(0),
  hold: z.number().positive().default(3),
  pose: moveName.default("freeze-star"),
});

/** A phonics letter: the sound pops the big letter, the word pops its picture. */
export const letterSchema = z.object({
  letter: z.string().length(1),
  /** The sound as sung, shown small under the letter ("kuh"). */
  sound: z.string(),
  word: z.string(),
  soundAt: z.number().min(0),
  wordAt: z.number().min(0),
  /** When it lights up in the closing letter round (optional). */
  spellAt: z.number().min(0).optional(),
});

/** Choreography: from this song second everyone dances `move` in place. */
export const danceSchema = z.object({ from: z.number().min(0), move: moveName, mirror: z.boolean().default(false) });

/** A ready-made clip of the rig (KayKit: Cheering, Waving, ...) played by the whole crew. */
export const clipSchema = z.object({ name: z.string(), at: z.number().min(0), dur: z.number().positive() });

export const stageDanceSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  timingIsDraft: z.boolean().default(true),
  bpm: z.number().positive(),
  beatOffset: z.number().min(0).default(0),
  /** Big title while the moon rises, until `titleUntil`. */
  title: z.string().default("MOON DISCO"),
  titleUntil: z.number().min(0).default(2.6),
  /** KayKit character names (channels/_models/kaykit/characters/<name>.glb); the first one leads in front. Empty: our own blocky crew. */
  crew: z.array(z.string()).max(4).default(["Mage", "Knight", "Ranger", "Rogue"]),
  /** Index of the funny one who freezes a moment late and wobbles. */
  lateFreezer: z.number().int().min(-1).default(1),
  freezes: z.array(freezeSchema).default([]),
  letters: z.array(letterSchema).default([]),
  dance: z.array(danceSchema).default([]),
  clips: z.array(clipSchema).default([]),
  lyrics: z.array(lyricSchema).default([]),
});

export type StageDanceProps = z.infer<typeof stageDanceSchema>;
