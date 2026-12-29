// Open Remotion Studio (http://localhost:3000): every template, video and lab, with live preview.   npm run dev
import { spawnSync } from "node:child_process";
import { root } from "./lib/local.mjs"; // makes channels/ on a fresh clone

const r = spawnSync(`npx remotion studio ${process.argv.slice(2).join(" ")}`, { cwd: root, stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
