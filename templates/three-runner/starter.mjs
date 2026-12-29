export default async ({ tune }) => {
  tune("song.wav", 20);
  return {
    audio: "song.wav",
    orientation: "portrait",
    timingIsDraft: false,
    bpm: 120,
    beatOffset: 0,
    title: ["RUN", "WITH ME"],
    titleUntil: 1.9,
    countIn: [2, 2.5, 3, 3.5],
    goAt: 4,
    finaleAt: 17,
    scoreAt: 17.5,
    lyrics: [
      { at: 4, text: "GO!", call: true },
      { at: 5, text: "Here we go, along the road" },
      { at: 7, text: "Jump up high!" },
      { at: 9, text: "Duck down low!" },
      { at: 11, text: "To the left!" },
      { at: 13, text: "To the right!" },
      { at: 15, text: "Clap, clap, clap!" },
      { at: 17, text: "" },
    ],
    actions: [
      { move: "jump", at: 8, warn: 7 },
      { move: "duck", at: 10, warn: 9 },
      { move: "left", at: 12, warn: 11 },
      { move: "right", at: 14, warn: 13 },
      { move: "clap", at: 15, soft: true },
      { move: "clap", at: 15.5, soft: true },
      { move: "clap", at: 16, soft: true },
    ],
  };
};
