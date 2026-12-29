import { defineTemplate, sizeFromOrientation } from "../../packages/core";
import { SongWords, calculateSongWordsMetadata } from "./SongWords";
import { songWordsSchema, type SongWordsProps } from "./schema";

export { SongWords, calculateSongWordsMetadata } from "./SongWords";
export { songWordsSchema } from "./schema";
export type { SongWordsProps, Cue } from "./schema";

// Lyrics with bouncing images or clips.
export const template = defineTemplate<SongWordsProps>({
  id: "song-words",
  component: SongWords,
  schema: songWordsSchema,
  calculateMetadata: calculateSongWordsMetadata,
  size: sizeFromOrientation,
});
