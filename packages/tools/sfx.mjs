// Shared sound library (channels/_sounds).
//   vs sfx list [word]
//   vs sfx add <file> --name=till-beep --prompt="..." [--tags=shop,till] [--kind=hit|bed] [--from=s] [--to=s] [--source=ElevenLabs]
// The download is copied to raw/ untouched; the cleaned copy (trimmed, levelled, 48 kHz wav) is what films use.
import fs from "node:fs";
import path from "node:path";
import { readAudio, writeWav } from "./lib/audio.mjs";
import { LIB, clean, readIndex, writeIndex } from "./lib/sfx.mjs";

const [cmd = "list", ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.join("=") || true]; }));
const [arg] = rest.filter((a) => !a.startsWith("--"));
const index = readIndex();
const row = (n, s) => console.log(`${n.padEnd(20)} ${s.kind.padEnd(4)} ${s.seconds.toFixed(2).padStart(6)} s  hit ${s.hit.toFixed(2)}  ${s.tags.join(", ")}`);

if (cmd === "list") {
  for (const [n, s] of Object.entries(index)) if (!arg || `${n} ${s.tags.join(" ")} ${s.prompt}`.toLowerCase().includes(arg.toLowerCase())) row(n, s);
} else if (cmd === "add") {
  const stop = (m) => { console.error(m); process.exit(1); };
  if (!arg || !fs.existsSync(arg)) stop(`no such file: ${arg}`);
  if (!/^[a-z0-9-]+$/.test(opt.name ?? "")) stop("--name= is needed (a-z, 0-9, dashes)");
  if (index[opt.name] && !opt.replace) stop(`"${opt.name}" is already in the library (--replace writes over it)`);
  const SR = 48000, kind = opt.kind ?? "hit", raw = `raw/${opt.name}${path.extname(arg).toLowerCase()}`, file = `${opt.name}.wav`;
  const { y, hit } = clean(readAudio(arg, SR), SR, { kind, from: +(opt.from ?? 0), to: +(opt.to ?? Infinity) });
  fs.mkdirSync(path.join(LIB, "raw"), { recursive: true });
  fs.copyFileSync(arg, path.join(LIB, raw));
  writeWav(path.join(LIB, file), y, SR);
  index[opt.name] = { file, raw, kind, seconds: +(y.length / SR).toFixed(2), hit, tags: String(opt.tags ?? "").split(",").filter(Boolean), prompt: opt.prompt ?? "", source: opt.source ?? "", added: new Date().toISOString().slice(0, 10) };
  writeIndex(index);
  row(opt.name, index[opt.name]);
} else {
  console.error("vs sfx list [word] | vs sfx add <file> --name=...");
  process.exit(1);
}
