import { z } from "zod";
import { CAMERA_SIZES, EFFECT_KINDS, LIGHTS, MOODS, MOVE_NAMES, PLACES, faceNames } from "../../packages/cartoon";

const oneOf = (names: string[]) => z.enum(names as [string, ...string[]]);

/** One framing. Several in a shot: the camera glides from one to the next. */
const framing = z.object({
  size: oneOf(CAMERA_SIZES).default("medium"),
  /** the actor it looks at; without it, the middle of everybody in the shot */
  on: z.string().optional(),
  x: z.number().optional(),
  z: z.number().optional(),
  /** height in metres that sits at eye level, for looking at a thing */
  eye: z.number().optional(),
  /** degrees around the target: 20 = a little from the right */
  angle: z.number().default(0),
  up: z.number().default(0),
  side: z.number().default(0),
  zoom: z.number().positive().default(1),
});

const actor = z.object({
  /** a name from "cast" or from packages/cartoon/cast.js */
  who: z.string(),
  /** metres: x to the right, z towards the camera; the back wall of a room is at -2.6 */
  x: z.number().default(0),
  z: z.number().default(0),
  /** walks or slides here during the move */
  to: z.tuple([z.number(), z.number()]).optional(),
  face: z.enum(["left", "front", "right"]).default("front"),
  expression: oneOf(faceNames()).default("neutral"),
  move: oneOf(MOVE_NAMES).optional(),
  /** seconds from the start of the shot; moveFor: how long the way to `to` takes, else to the end of the shot */
  moveAt: z.number().min(0).default(0),
  moveFor: z.number().positive().optional(),
  /** says whatever is said in this shot, also words without a name; false keeps the lips still */
  speaks: z.boolean().optional(),
  /** more of the options at the head of packages/cartoon/figure.js, laid over the move */
  pose: z.record(z.string(), z.any()).optional(),
});

const shot = z
  .object({
    id: z.string(),
    /** second it starts, or the number of the sentence it starts with (a new recording then moves the pictures along) */
    start: z.number().min(0).optional(),
    line: z.number().int().min(0).optional(),
    place: oneOf(Object.keys(PLACES)),
    /** 0 day, 1 night */
    night: z.number().min(0).max(1).default(0),
    light: oneOf(Object.keys(LIGHTS)).optional(),
    mood: oneOf(Object.keys(MOODS)).optional(),
    /** what is written on the blackboard of the classroom */
    board: z.string().optional(),
    /** hospital: no pulse on the screen */
    flatline: z.boolean().optional(),
    shake: z.boolean().default(false),
    camera: z.array(framing).min(1),
    actors: z.array(actor).default([]),
    effects: z.array(z.object({ kind: oneOf(EFFECT_KINDS), x: z.number().default(0), y: z.number().default(0), z: z.number().default(0), at: z.number().min(0).default(0), for: z.number().positive().optional(), size: z.number().positive().default(0.5) })).default([]),
  })
  .refine((s) => (s.start === undefined) !== (s.line === undefined), "a shot has either start (seconds) or line (sentence number)");

export const cartoonSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string().optional(),
  durationInFrames: z.number().int(),
  /** "landscape" makes a 1920x1080 film */
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  /** language of the words; capitals and the signs in the places follow it (signs: en, tr) */
  language: z.string().default("en"),
  /** What `npm run vs -- mix` puts together into `audio`: files in the video's folder, times in seconds, levels in dB against the voice. */
  sound: z
    .object({
      voice: z.string().optional(),
      voiceAt: z.number().min(0).default(0.5),
      music: z.string().optional(),
      musicLevel: z.number().default(-18),
      effects: z.array(z.object({ file: z.string(), at: z.number().min(0), level: z.number().default(-8) })).default([]),
    })
    .optional(),
  /** people of this film; "like" takes everything that is not given from one of packages/cartoon/cast.js */
  cast: z.record(z.string(), z.looseObject({ like: z.string().optional() })).default({}),
  /** other words on the signs of the places: { "BAKERY": "PANADERÍA" } */
  signs: z.record(z.string(), z.string()).default({}),
  shots: z.array(shot).min(1),
  /** Spoken words with first and last frame, sentence number and speaker; written by `npm run vs -- words <id> --apply`. */
  words: z.array(z.object({ text: z.string(), from: z.number(), to: z.number(), line: z.number(), who: z.string().optional() })).default([]),
  /** The shape of the lips, one letter per frame; written by the same command. */
  mouths: z.string().default(""),
  /** "big": a few words at a time, the spoken one lit; "plain": a quiet line */
  captions: z.enum(["big", "plain", "none"]).default("big"),
  /** Titles on the picture; from and to in seconds. */
  texts: z.array(z.object({ from: z.number(), to: z.number(), text: z.string() })).default([]),
});
export type CartoonProps = z.infer<typeof cartoonSchema>;
