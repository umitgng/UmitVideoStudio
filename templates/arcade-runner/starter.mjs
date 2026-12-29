import { BLOCK, CLOUD, COIN, CONE, DAY, LOG, STAR, SUN, SUNSET, road } from "../../packages/tools/lib/art.mjs";

export default async ({ tune, picture, clip }) => {
  tune("song.wav", 24);
  await Promise.all([
    picture("images/coin.png", COIN),
    picture("images/block.png", BLOCK),
    picture("images/star.png", STAR),
    picture("images/sun.png", SUN),
    picture("images/log.png", LOG, 800, 360),
    picture("images/cloud.png", CLOUD, 800, 480),
    picture("images/cone.png", CONE, 600, 700),
  ]);
  // one after the other: each clip already uses several processor threads
  await clip("images/day.mp4", 3, (s) => road({ travel: s * 2, ...DAY }));
  await clip("images/sunset.mp4", 3, (s) => road({ travel: s * 2, ...SUNSET }));
  // slows down in front of the finish arch
  await clip("images/finish.mp4", 4, (s) => {
    const way = 5 * (1 - (1 - Math.min(1, s / 3.6)) ** 2);
    return road({ travel: way, arch: 6.4 - way, ...DAY });
  });
  return {
    audio: "song.wav",
    bpm: 120,
    beatOffset: 0,
    title: ["COIN", "RUN"],
    titleUntil: 2.4,
    levels: [
      { at: 0, clip: "day.mp4", start: 0, end: 2.5, crossfade: 0.5, label: "LEVEL 1", name: "GREEN ROAD", color: "#00c2a8", bannerAt: 2.5 },
      { at: 11, clip: "sunset.mp4", start: 0, end: 2.5, crossfade: 0.5, label: "LEVEL 2", name: "PURPLE HILLS", color: "#7B2CBF", bannerAt: 11 },
    ],
    speedups: [{ from: 16, to: 18, rate: 1.5 }],
    coins: { image: "coin.png", streams: [{ from: 4.5, to: 6, count: 4 }, { from: 16, to: 18, count: 6 }], travel: 3, perBlock: 5 },
    actions: [
      { move: "jump", warn: 6, at: 7 },
      { move: "left", warn: 8.5, at: 9.5 },
      { move: "hit", warn: 13, at: 14, strike: 14.5 },
      { move: "duck", warn: 18, at: 19 },
    ],
    obstacles: [
      { image: "log.png", appear: 4.4, pass: 7.4, kind: "ground", width: 620 },
      { image: "cone.png", appear: 6.9, pass: 9.9, kind: "ground", lane: 0.5, width: 380 },
      { image: "block.png", appear: 11.5, pass: 14.5, kind: "block", strike: 14.5, width: 330 },
      { image: "cloud.png", appear: 16.3, pass: 19.3, kind: "air", width: 560, sway: true },
    ],
    lyrics: [
      { at: 4, text: "Run and catch the coins!" },
      { at: 7, text: "JUMP!", call: true },
      { at: 9.5, text: "LEFT!", call: true },
      { at: 12.6, text: "Here comes a block!" },
      { at: 14.5, text: "HIT!", call: true },
      { at: 16, text: "Faster, faster!" },
      { at: 19, text: "DUCK!", call: true },
    ],
    finale: { at: 20, clip: "finish.mp4", loopFrom: 3.4, winAt: 21.5, title: "YOU WIN!", dancers: ["star.png", "sun.png"] },
  };
};
