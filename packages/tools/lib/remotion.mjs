// Runs the Remotion command line without a shell, so a space or a quote in a folder name cannot break a command.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { root } from "./local.mjs";

const cli = path.join(path.dirname(createRequire(import.meta.url).resolve("@remotion/cli/package.json")), "remotion-cli.js");
/** remotion(["render", ...]) -> { status, stdout, stderr }; the output goes to the terminal unless `quiet` */
export const remotion = (args, { quiet = false } = {}) =>
  spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: "utf8", stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit" });
