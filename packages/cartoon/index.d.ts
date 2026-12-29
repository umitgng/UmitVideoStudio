// What the cartoon template uses of the engine. The engine itself is plain JavaScript.
/** the settings of a person; see the head of figure.js */
export type Person = Record<string, unknown>;
export type StageActor = {
  who: string;
  x: number;
  z: number;
  to?: [number, number];
  face: "left" | "front" | "right";
  expression: string;
  move?: string;
  moveAt: number;
  moveFor?: number;
  pose?: Record<string, unknown>;
};
export type StageShot = {
  from: number;
  to: number;
  place: string;
  /** 0 day, 1 night */
  night: number;
  light?: string;
  mood?: string;
  board?: string;
  flatline?: boolean;
  shake: boolean;
  camera: { size: string; on?: string; x?: number; z?: number; eye?: number; angle: number; up: number; side: number; zoom: number }[];
  actors: StageActor[];
  effects: { kind: string; x: number; y: number; z: number; at: number; for?: number; size: number }[];
};
export type Stage = {
  draw: (shot: StageShot, frame: number, mouthOf: (actor: StageActor) => string | undefined) => void;
  dispose: () => void;
};
export const createStage: (options: { canvas: HTMLCanvasElement; width: number; height: number; places: string[]; signs?: Record<string, string>; people: Record<string, Person> }) => Stage;
export const PEOPLE: Record<string, Person>;
/** a new person from a number; brief: { sex, age, vibe, build, hair, ... } */
export const makePerson: (seed: number, brief?: Record<string, unknown>) => Person;
export const faceNames: () => string[];
export const CAMERA_SIZES: string[];
export const EFFECT_KINDS: string[];
export const MOVE_NAMES: string[];
export const PLACES: Record<string, unknown>;
export const LIGHTS: Record<string, unknown>;
export const MOODS: Record<string, unknown>;
