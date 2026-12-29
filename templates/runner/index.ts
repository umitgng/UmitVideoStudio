import { defineTemplate, LANDSCAPE } from "../../packages/core";
import { Runner, calculateRunnerMetadata } from "./Runner";
import { runnerSchema, type RunnerProps } from "./schema";

export { Runner, calculateRunnerMetadata } from "./Runner";
export { runnerSchema } from "./schema";
export type { RunnerProps } from "./schema";

// First-person running game for movement songs; always landscape.
export const template = defineTemplate<RunnerProps>({
  id: "runner",
  component: Runner,
  schema: runnerSchema,
  calculateMetadata: calculateRunnerMetadata,
  size: () => LANDSCAPE,
});
