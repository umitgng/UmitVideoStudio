import { z } from "zod";

/** Camera key: at shot second `t`, picture point (x, y) sits in the middle of the frame at zoom `s`. Edges never show. */
const cam = z.object({ t: z.number(), s: z.number(), x: z.number().default(0.5), y: z.number().default(0.5) });
/** Light key: everything outside radius `r` (share of the height) around (x, y) is black; `b` = overall brightness. */
const light = z.object({ t: z.number(), r: z.number(), /** horizontal radius when the pool is not round */ w: z.number().optional(), x: z.number(), y: z.number(), b: z.number().default(1) });

export const storyClipsSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  durationInFrames: z.number().int(),
  /** "landscape" makes a 1920x1080 film */
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  rawDir: z.string().optional(),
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
  shots: z.array(
    z.object({
      id: z.string(),
      start: z.number(),
      /** Prepared clip (30 fps, already slowed down by packages/tools/retime.mjs). */
      src: z.string().optional(),
      /** Still shown before the clip starts (the clip's own first frame), or alone when there is no clip. */
      still: z.string().optional(),
      lead: z.number().default(0),
      /** Second picture below the first one: the camera sinks through the ground into it. */
      below: z.object({ still: z.string(), from: z.number(), to: z.number() }).optional(),
      raw: z.object({ file: z.string(), from: z.number(), to: z.number(), seconds: z.number(), reverse: z.boolean().optional() }).optional(),
      cam: z.array(cam).min(1),
      light: z.array(light).optional(),
      flicker: z.object({ x: z.number(), y: z.number(), k: z.number() }).optional(),
      /** Extra darkness at the top, to hide what does not belong there. */
      topShade: z.number().default(0),
      filter: z.string().default("none"),
      enter: z.object({ kind: z.enum(["cut", "dissolve", "dip", "dive", "drop"]), d: z.number() }).default({ kind: "cut", d: 0 }),
    }),
  ),
  /** Spoken words with their first and last frame; `line` numbers the sentence, so captions never mix two sentences. */
  words: z.array(z.object({ text: z.string(), from: z.number(), to: z.number(), line: z.number() })),
  /** On-screen lines that are not spoken; from and to in seconds. */
  texts: z.array(z.object({ from: z.number(), to: z.number(), text: z.string(), kind: z.enum(["caption", "title"]), /** second each title line appears */ at: z.array(z.number()).optional() })).default([]),
});
export type StoryClipsProps = z.infer<typeof storyClipsSchema>;
export type Shot = StoryClipsProps["shots"][number];
