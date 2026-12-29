// Open Remotion Studio (http://localhost:3000): every template, video and lab, with live preview.   npm run dev
import { remotion } from "./lib/remotion.mjs"; // lib/local.mjs makes channels/ on a fresh clone

process.exit(remotion(["studio", ...process.argv.slice(2)]).status ?? 1);
