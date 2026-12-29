import { z } from "zod";

export const cueSchema = z.object({
  /** Second in the song the cue starts at; it lasts until the next cue. */
  at: z.number().min(0),
  /** Words shown big on screen. */
  text: z.string(),
  /** File name under the video's images/ folder: an image (.png .jpg .webp) or a short clip (.mp4 .webm). Skipped if the file is not there yet. */
  image: z.string().optional(),
  /** Clips only: play silent, so the clip never competes with the song. */
  muted: z.boolean().default(true),
  /** Clips only: repeat the clip when the scene is longer than it. */
  loop: z.boolean().default(true),
  /** Clips only: playback speed, e.g. 2 for a "faster, faster!" part. */
  speed: z.number().positive().default(1),
  /** Landscape, images only: show the image over the whole frame (slow zoom) instead of a bouncing object. Clips always fill. */
  fill: z.boolean().default(false),
  /** Action cue: the scene acts it out and the word turns into a big yellow call. For movement songs. */
  move: z.enum(["jump", "duck", "left", "right"]).optional(),
});

export const songWordsSchema = z.object({
  /** The video's folder under channels/; set by studio/Root.tsx from where the video.json is. */
  assetDir: z.string(),
  audio: z.string(),
  /** Frame shape: portrait 1080x1920 (Shorts) or landscape 1920x1080. */
  orientation: z.enum(["portrait", "landscape"]).default("portrait"),
  /** Optional image under images/ used as a soft, blurred backdrop behind every scene; the palette then only tints it. */
  background: z.string().optional(),
  palette: z.array(z.string()).min(1),
  /** True while cue times are placeholders, not matched to the song yet. */
  timingIsDraft: z.boolean(),
  cues: z.array(cueSchema).min(1),
  /** Filled in by calculateMetadata: images and clips that actually exist. */
  availableImages: z.array(z.string()).default([]),
  /** Filled in by calculateMetadata: clip length in seconds, per clip file name. */
  clipSeconds: z.record(z.string(), z.number()).default({}),
});

export type SongWordsProps = z.infer<typeof songWordsSchema>;
export type Cue = z.infer<typeof cueSchema>;
