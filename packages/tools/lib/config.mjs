// Read and write a video's video.json, keeping the hand-written layout (one key per line, one cue per line).
import { readFileSync, writeFileSync } from "node:fs";

export const readConfig = (file) => JSON.parse(readFileSync(file, "utf8").replace(/^﻿/, ""));

const inline = (v) =>
  Array.isArray(v)
    ? `[${v.map(inline).join(", ")}]`
    : v && typeof v === "object"
      ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inline(x)}`).join(", ")} }`
      : JSON.stringify(v);

export const formatConfig = (cfg) =>
  "{\n" +
  Object.entries(cfg)
    .map(([k, v]) =>
      // lists of objects (cues, lyrics, actions...): one item per line
      Array.isArray(v) && v.length > 0 && v.every((c) => c && typeof c === "object" && !Array.isArray(c))
        ? `  ${JSON.stringify(k)}: [\n${v.map((c) => "    " + inline(c)).join(",\n")}\n  ]`
        : `  ${JSON.stringify(k)}: ${inline(v)}`,
    )
    .join(",\n") +
  "\n}\n";

export const writeConfig = (file, cfg) => writeFileSync(file, formatConfig(cfg));
