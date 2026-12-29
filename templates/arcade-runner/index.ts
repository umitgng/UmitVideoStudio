import { defineTemplate, LANDSCAPE } from "../../packages/core";
import { ArcadeRunner, calculateArcadeRunnerMetadata } from "./ArcadeRunner";
import { arcadeRunnerSchema, type ArcadeRunnerProps } from "./schema";

export { ArcadeRunner, calculateArcadeRunnerMetadata } from "./ArcadeRunner";
export { arcadeRunnerSchema } from "./schema";
export type { ArcadeRunnerProps } from "./schema";

// Arcade-style first-person run; always landscape.
export const template = defineTemplate<ArcadeRunnerProps>({
  id: "arcade-runner",
  component: ArcadeRunner,
  schema: arcadeRunnerSchema,
  calculateMetadata: calculateArcadeRunnerMetadata,
  size: () => LANDSCAPE,
});
