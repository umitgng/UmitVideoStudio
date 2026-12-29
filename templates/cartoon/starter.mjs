// A small talking scene without a voice: words at a steady pace, so the captions, the lips and the cuts show how one is built.
const SAID = [
  ["pip", 0.7, "Luna, I fixed the toaster!"],
  ["luna", 3.3, "Great. What are those?"],
  ["pip", 5.7, "Those are the parts I did not need."],
  ["otto", 9.2, "And why is my toast on the moon?"],
];
const PACE = 9; // frames a word

export default async ({ tune }) => {
  tune("mix.wav", 13);
  return {
    audio: "mix.wav",
    durationInFrames: 390,
    language: "en",
    shots: [
      { id: "news", line: 0, place: "kitchen", camera: [{ size: "two" }, { size: "two", zoom: 1.12 }], actors: [{ who: "pip", x: -0.55, z: 1.2, face: "right", expression: "happy", move: "cheer" }, { who: "luna", x: 0.6, z: 1.2, face: "left", expression: "happy" }] },
      { id: "question", line: 1, place: "kitchen", camera: [{ size: "close", on: "luna", angle: -12 }], actors: [{ who: "pip", x: -0.55, z: 1.2, face: "right", expression: "happy" }, { who: "luna", x: 0.6, z: 1.2, face: "left", expression: "thinking" }] },
      { id: "answer", line: 2, place: "kitchen", camera: [{ size: "close", on: "pip", angle: 10 }, { size: "medium", on: "pip", angle: 10 }], actors: [{ who: "pip", x: -0.55, z: 1.2, face: "right", expression: "smug" }, { who: "luna", x: 0.6, z: 1.2, face: "left", expression: "surprised" }] },
      { id: "moon", line: 3, place: "street", night: 1, shake: true, camera: [{ size: "full", on: "otto", zoom: 0.8 }, { size: "medium", on: "otto" }], actors: [{ who: "otto", x: 0.2, expression: "shock" }], effects: [{ kind: "stars", x: 0.2, y: 2.05, z: 0.1, at: 0.2, size: 0.5 }] },
    ],
    words: SAID.flatMap(([who, at, text], line) => text.split(" ").map((word, i) => ({ text: word, from: Math.round(at * 30) + i * PACE, to: Math.round(at * 30) + (i + 1) * PACE - 1, line, who }))),
  };
};
