import { defineTemplate, sizeFromOrientation } from "../../packages/core";
import { StoryClips, calculateStoryClipsMetadata } from "./StoryClips";
import { storyClipsSchema, type StoryClipsProps } from "./schema";

export * from "./schema";
export { StoryClips, calculateStoryClipsMetadata } from "./StoryClips";

// Story videos from generated clips + narration.
export const template = defineTemplate<StoryClipsProps>({
  id: "story-clips",
  component: StoryClips,
  schema: storyClipsSchema,
  calculateMetadata: calculateStoryClipsMetadata,
  size: sizeFromOrientation,
});
