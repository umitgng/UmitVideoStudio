import { defineTemplate, PORTRAIT } from "../../packages/core";
import { ThreeRunner, calculateThreeRunnerMetadata } from "./ThreeRunner";
import { threeRunnerSchema, type ThreeRunnerProps } from "./schema";

export { ThreeRunner, calculateThreeRunnerMetadata } from "./ThreeRunner";
export { threeRunnerSchema } from "./schema";
export type { ThreeRunnerProps } from "./schema";

// Song-locked 3D first-person run; size from calculateMetadata (orientation).
export const template = defineTemplate<ThreeRunnerProps>({
  id: "three-runner",
  component: ThreeRunner,
  schema: threeRunnerSchema,
  calculateMetadata: calculateThreeRunnerMetadata,
  size: () => PORTRAIT,
});
