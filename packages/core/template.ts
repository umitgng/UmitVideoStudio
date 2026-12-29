// A template is a self-contained module: templates/<name>/index.ts exports `template` and/or `labs`.
// studio/Root.tsx finds every template module and every channels/<channel>/<video>/video.json by itself,
// so adding a template or a video touches no central file. video.json names its template: "template": "<id>".
import type React from "react";
import type { CalculateMetadataFunction } from "remotion";
import type { z } from "zod";

export type Size = { width: number; height: number };
export const PORTRAIT: Size = { width: 1080, height: 1920 };
export const LANDSCAPE: Size = { width: 1920, height: 1080 };

/** 9:16 (Shorts) unless video.json says "orientation": "landscape". */
export const sizeFromOrientation = (props: object): Size =>
  (props as { orientation?: unknown }).orientation === "landscape" ? LANDSCAPE : PORTRAIT;

export type TemplateDef<P extends Record<string, unknown>> = {
  /** The value of "template" in video.json. */
  id: string;
  component: React.ComponentType<P>;
  /** Validates video.json and fills defaults; also drives the Studio props panel. */
  schema: z.ZodType<P>;
  /** Length (and often size) from the media: song duration, clip lengths. */
  calculateMetadata?: CalculateMetadataFunction<P>;
  /** Size before calculateMetadata runs; it may still change it. */
  size: (props: P) => Size;
  fps?: number;
};

/** An experiment shown in Studio's "lab" folder: npm run vs -- render lab-<name> -> out/lab/<name>.mp4 */
export type LabDef = {
  id: `lab-${string}`;
  component: React.ComponentType;
  durationInFrames: number;
  width?: number;
  height?: number;
  fps?: number;
};

export const defineTemplate = <P extends Record<string, unknown>>(t: TemplateDef<P>): TemplateDef<P> => t;
