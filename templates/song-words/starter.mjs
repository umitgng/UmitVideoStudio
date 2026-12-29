import { MOON, STAR, SUN } from "../../packages/tools/lib/art.mjs";

export default async ({ tune, picture }) => {
  tune("song.wav", 12, { phrases: [[1, [72, 76, 79, 76]], [3, [74, 77, 81, 77]], [5, [76, 79, 84, 79]], [7, [79, 76, 72, 72]]] });
  await Promise.all([picture("images/sun.png", SUN), picture("images/star.png", STAR), picture("images/moon.png", MOON)]);
  return {
    audio: "song.wav",
    orientation: "portrait",
    palette: ["#4fc3f7", "#ffb74d", "#7e57c2", "#ff8a65"],
    timingIsDraft: false,
    cues: [
      { at: 0, text: "Hello, sun!", image: "sun.png" },
      { at: 2.9, text: "Hello, star!", image: "star.png" },
      { at: 4.9, text: "Good night, moon!", image: "moon.png" },
      { at: 6.9, text: "Sleep tight!", image: "moon.png" },
      { at: 8.9, text: "Good night!", image: "star.png" },
    ],
  };
};
