import { CLOUD, DAY, KID, LOG, road } from "../../packages/tools/lib/art.mjs";

export default async ({ tune, picture, clip }) => {
  tune("song.wav", 18);
  await Promise.all([
    ...Object.entries(KID).map(([pose, body]) => picture(`images/kid-${pose}.png`, body, 500, 700)),
    picture("images/log.png", LOG, 800, 360),
    picture("images/cloud.png", CLOUD, 800, 480),
  ]);
  // the way repeats every half second, so the 2 s between two copies of the loop hide the seam
  await clip("images/path.mp4", 3, (s) => road({ travel: s * 2, horizon: [0.48, 0.56], ...DAY }));
  return {
    audio: "song.wav",
    bpm: 120,
    title: "RUN WITH ME!",
    path: { clip: "path.mp4", start: 0, end: 2.5, crossfade: 0.5 },
    speedups: [{ from: 12, to: 14.5, rate: 1.5 }],
    coach: {
      idle: [{ image: "kid-runA.png" }, { image: "kid-runB.png" }],
      poses: { jump: "kid-jump.png", duck: "kid-duck.png", left: "kid-left.png" },
    },
    lyrics: [
      { at: 2, text: "Running, running, here we go!" },
      { at: 4, text: "Something is lying on the road..." },
      { at: 6, text: "JUMP!", call: true },
      { at: 7.5, text: "A little cloud is flying low..." },
      { at: 10, text: "DUCK!", call: true },
      { at: 12, text: "Faster, faster!" },
      { at: 15, text: "What a run! See you soon!" },
    ],
    actions: [{ move: "jump", warn: 4.5, at: 6 }, { move: "duck", warn: 8.5, at: 10 }],
    obstacles: [
      { image: "log.png", appear: 3.4, pass: 6.35, kind: "ground", width: 640 },
      { image: "cloud.png", appear: 7.4, pass: 10.3, kind: "air", from: 1, width: 620, flap: true },
    ],
  };
};
