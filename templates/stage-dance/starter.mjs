export default async ({ tune }) => {
  tune("song.wav", 20);
  return {
    audio: "song.wav",
    orientation: "portrait",
    timingIsDraft: false,
    bpm: 120,
    beatOffset: 0,
    crew: [],
    title: "MOON DANCE",
    titleUntil: 2.6,
    freezes: [{ at: 15, cut: 15.5, hold: 2.5, pose: "freeze-flamingo" }],
    letters: [
      { letter: "c", sound: "kuh", word: "cat", soundAt: 4, wordAt: 5, spellAt: 17 },
      { letter: "h", sound: "huh", word: "hat", soundAt: 8, wordAt: 9, spellAt: 17.5 },
    ],
    dance: [
      { from: 0, move: "bounce" },
      { from: 4, move: "clap" },
      { from: 8, move: "side-step" },
      { from: 12, move: "disco" },
      { from: 15.5, move: "star-jump" },
      { from: 17.5, move: "clap" },
    ],
    lyrics: [
      { at: 2.7, text: "Dance with us tonight!" },
      { at: 4, text: "Kuh, kuh, cat!" },
      { at: 8, text: "Huh, huh, hat!" },
      { at: 12, text: "Dance, dance, dance..." },
      { at: 13, text: "CLAP!", call: true },
      { at: 15, text: "" },
      { at: 15.6, text: "And jump again!" },
    ],
  };
};
