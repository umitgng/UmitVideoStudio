import { Config } from "@remotion/cli/config";

// Studio and render entry: finds every template and video by itself (studio/Root.tsx).
Config.setEntryPoint("./studio/index.ts");

// Media (songs, images) live next to each video's config under channels/<channel>/<video>/.
// staticFile("example/001-hello-sun/song.wav") resolves from here.
Config.setPublicDir("./channels");

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);

// WebGL for the 3D templates in headless Chrome; the tools use the same choice (packages/tools/lib/browser.mjs).
// VIDEOSTUDIO_GL overrides it, e.g. "swangle" (software drawing) on a machine without a graphics card.
Config.setChromiumOpenGlRenderer((process.env.VIDEOSTUDIO_GL ?? (process.platform === "linux" ? "swangle" : "angle")) as "angle" | "swangle");
