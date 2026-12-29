import { defineTemplate, PORTRAIT } from "../../packages/core";
import { StageDance, calculateStageDanceMetadata } from "./StageDance";
import { stageDanceSchema, type StageDanceProps } from "./schema";

export { StageDance, calculateStageDanceMetadata } from "./StageDance";
export { stageDanceSchema } from "./schema";
export type { StageDanceProps } from "./schema";

// Rigged-model crew dancing on a stage; size and length (song + freeze holds) from calculateMetadata.
export const template = defineTemplate<StageDanceProps>({
  id: "stage-dance",
  component: StageDance,
  schema: stageDanceSchema,
  calculateMetadata: calculateStageDanceMetadata,
  size: () => PORTRAIT,
});
