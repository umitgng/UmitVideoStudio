// How headless Chrome draws WebGL for the 3D templates; keep in step with remotion.config.ts, which the Remotion CLI reads.
export const chromiumOptions = { gl: process.env.VIDEOSTUDIO_GL ?? (process.platform === "linux" ? "swangle" : "angle") };
