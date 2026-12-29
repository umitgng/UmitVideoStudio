import { defineTemplate, sizeFromOrientation } from "../../packages/core";
import { Cartoon, calculateCartoonMetadata } from "./Cartoon";
import { cartoonSchema, type CartoonProps } from "./schema";

export * from "./schema";
export { Cartoon, calculateCartoonMetadata } from "./Cartoon";

// Cartoon people who talk and move in small 3D places; everything is drawn by code.
export const template = defineTemplate<CartoonProps>({
  id: "cartoon",
  component: Cartoon,
  schema: cartoonSchema,
  calculateMetadata: calculateCartoonMetadata,
  size: sizeFromOrientation,
});
