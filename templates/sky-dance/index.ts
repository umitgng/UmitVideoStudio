import { defineTemplate, PORTRAIT } from "../../packages/core";
import { SkyDance, calculateSkyDanceMetadata } from "./SkyDance";
import { skyDanceSchema, type SkyDanceProps } from "./schema";

export { SkyDance, calculateSkyDanceMetadata } from "./SkyDance";
export { skyDanceSchema } from "./schema";
export type { SkyDanceProps } from "./schema";

// Flight above the clouds + freeze dance + phonics; size and length from calculateMetadata.
export const template = defineTemplate<SkyDanceProps>({
  id: "sky-dance",
  component: SkyDance,
  schema: skyDanceSchema,
  calculateMetadata: calculateSkyDanceMetadata,
  size: () => PORTRAIT,
});
