import type { StageShot } from "../../packages/cartoon";
import type { CartoonProps } from "./schema";

export type TimedShot = Omit<CartoonProps["shots"][number], "actors"> & StageShot & { actors: CartoonProps["shots"][number]["actors"] };

const LEAD = 4; // a picture changes a moment before its sentence begins

/** The shots with their first frame and the one after their last, in the order of the film. */
export const timeline = ({ shots, words, durationInFrames }: Pick<CartoonProps, "shots" | "words" | "durationInFrames">): TimedShot[] => {
  const starts = shots.map((s) => {
    if (s.start !== undefined) return Math.round(s.start * 30);
    const word = words.find((w) => w.line === s.line);
    if (!word) throw new Error(`shot "${s.id}" starts with sentence ${s.line}, but the words have no such sentence: npm run vs -- words <id> --apply`);
    return Math.max(0, word.from - LEAD);
  });
  starts[0] = 0;
  starts.forEach((from, i) => {
    if (i && from <= starts[i - 1]) throw new Error(`shot "${shots[i].id}" starts at ${(from / 30).toFixed(1)} s, not after "${shots[i - 1].id}"`);
  });
  return shots.map((s, i) => ({ ...s, from: starts[i], to: starts[i + 1] ?? durationInFrames }));
};

/** Names are compared without accents and capitals: PIP, Pip and pip are the same. */
export const sameName = (a: string, b: string) => plain(a) === plain(b);
const plain = (s: string) => s.replace(/[İı]/g, "i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** The letter of the sound an actor says in this frame; undefined while they do not talk. */
export const mouthAt = ({ words, mouths }: Pick<CartoonProps, "words" | "mouths">, frame: number, actor: { who: string; speaks?: boolean }): string | undefined => {
  if (actor.speaks === false) return undefined;
  // a sentence goes on between its words, so the hands do not drop in a short pause
  const i = words.findIndex((w) => frame < w.to);
  const next = words[i];
  if (!next) return undefined;
  const last = words[i - 1];
  const talking = frame >= next.from || (last && last.line === next.line && last.who === next.who && next.from - last.to < 15);
  if (!talking || !(next.who ? sameName(next.who, actor.who) : actor.speaks)) return undefined;
  // without a recording the lips just open and close
  return mouths[frame] ?? (frame >= next.from ? "AEOEIAUE"[Math.floor(frame / 3) % 8] : "X");
};
