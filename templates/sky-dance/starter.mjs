export default async ({ tune }) => {
  tune("song.wav", 22);
  return {
    audio: "song.wav",
    orientation: "portrait",
    timingIsDraft: false,
    bpm: 120,
    beatOffset: 0,
    intro: { seatbelt: 0.4, clicks: [0.8, 1.1], helmet: 1.5, ready: 2, steady: 2.5, count: [3, 3.5, 4], takeOff: 4.5 },
    flyAgainAt: 20,
    segments: [{ kind: "intro", from: 0 }, { kind: "fly", from: 4.5 }, { kind: "stage", from: 12 }],
    freezes: [{ at: 17, cut: 17.5, hold: 2, pose: "freeze-star" }],
    actions: [{ move: "jump", at: 6.5 }, { move: "jump", at: 7, soft: true }, { move: "duck", at: 9.5, hold: 1 }],
    letters: [
      { letter: "s", word: "sun", collectAt: 5.5, soundAt: 12.1, wordAt: 13, spellAt: 18.5 },
      { letter: "a", word: "apple", collectAt: 8.5, soundAt: 14.1, wordAt: 15, spellAt: 19 },
    ],
    dance: [
      { from: 0, move: "wave" },
      { from: 3, move: "bounce" },
      { from: 12, move: "clap" },
      { from: 14, move: "twist" },
      { from: 16, move: "disco" },
      { from: 18.5, move: "clap" },
    ],
    lyrics: [
      { at: 0.4, text: "Seatbelt on... click, click!" },
      { at: 1.5, text: "Helmet on... ready, steady..." },
      { at: 3, text: "Three, two, one... take off!" },
      { at: 5, text: "Fly, fly, up so high!" },
      { at: 6.5, text: "Jump, jump, touch the sky!" },
      { at: 9.5, text: "Duck, duck, down, down, down!" },
      { at: 12.1, text: "Sss, sss, sun!" },
      { at: 14.1, text: "A, a, apple!" },
      { at: 16, text: "Dance, dance... freeze!" },
      { at: 17.5, text: "" },
      { at: 18.5, text: "S... a...!" },
      { at: 20, text: "Let's fly again!" },
    ],
  };
};
