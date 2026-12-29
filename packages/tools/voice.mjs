// A free trial voice: the computer itself reads script.md. Good for hearing the text and its length before a real voice is
// recorded or paid for; it sounds like a machine, so do not publish it.
//   npm run vs -- voice --list                       the voices of this computer
//   npm run vs -- voice stories-001-lighthouse [--lang=tr] [--name=Tolga] [--rate=1.1]
// Writes voice-draft.wav into the video's folder and names it in video.json when no other voice is named there.
// Windows and macOS have voices built in (more under the system's language settings); Linux needs espeak-ng.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readScript } from "./lib/align.mjs";
import { readConfig, writeConfig } from "./lib/config.mjs";
import { root } from "./lib/local.mjs";
import { videoDir } from "./lib/public.mjs";
import { remotion } from "./lib/remotion.mjs";

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
const run = (cmd, params, env = {}) => spawnSync(cmd, params, { encoding: "utf8", env: { ...process.env, ...env } });

// Windows has newer voices and older ones ("... Desktop"), each behind its own door; both open from the PowerShell every Windows has
const WINDOWS = `
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime, System.Speech
$old = New-Object System.Speech.Synthesis.SpeechSynthesizer
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$voices = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
if (-not $env:VS_TEXT) { $voices | ForEach-Object { $_.DisplayName + "\`t" + $_.Language }; $old.GetInstalledVoices() | Where-Object { $_.Enabled } | ForEach-Object { $_.VoiceInfo.Name + "\`t" + $_.VoiceInfo.Culture.Name }; exit }
$rate = [double]::Parse($env:VS_RATE, [Globalization.CultureInfo]::InvariantCulture)
if (-not ($voices | Where-Object { $_.DisplayName -eq $env:VS_NAME })) { $old.SelectVoice($env:VS_NAME); $old.Rate = [int][Math]::Round(9 * [Math]::Log($rate, 3)); $old.SetOutputToWaveFile($env:VS_OUT); $old.Speak([IO.File]::ReadAllText($env:VS_TEXT)); $old.Dispose(); exit }
function Wait-For($op, $type) { $m = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' } | Select-Object -First 1; $t = $m.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
$s = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$s.Voice = $voices | Where-Object { $_.DisplayName -eq $env:VS_NAME } | Select-Object -First 1
$s.Options.SpeakingRate = $rate
$stream = Wait-For ($s.SynthesizeTextToStreamAsync([IO.File]::ReadAllText($env:VS_TEXT))) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
$io = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
$f = [IO.File]::Create($env:VS_OUT); $io.CopyTo($f); $f.Close()
`;
const windows = (env) => run("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-EncodedCommand", Buffer.from(WINDOWS, "utf16le").toString("base64")], env);

/** [{ name, lang }] */
const voices = () => {
  if (process.platform === "win32") {
    const r = windows({ VS_TEXT: "" });
    return r.status === 0 ? r.stdout.trim().split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")).map(([name, lang]) => ({ name, lang })) : [];
  }
  if (process.platform === "darwin")
    return [...(run("say", ["-v", "?"]).stdout ?? "").matchAll(/^(.+?)\s+([a-z]{2,3}[_-]\w+)\s+#/gm)].map((m) => ({ name: m[1].trim(), lang: m[2].replace("_", "-") }));
  return [...(run("espeak-ng", ["--voices"]).stdout ?? "").matchAll(/^\s*\d+\s+(\S+)\s+\S+\s+(\S+)/gm)].map((m) => ({ name: m[1], lang: m[1] }));
};
const NONE = {
  win32: "Settings > Time & language > Speech > Add voices",
  darwin: "System Settings > Accessibility > Spoken Content > System voice > Manage voices",
  linux: "install espeak-ng with your package manager (ask first)",
}[process.platform];

const all = voices();
if (args.includes("--list")) {
  for (const v of all) console.log(`${v.name.padEnd(28)} ${v.lang}`);
  if (!all.length) console.log(`no voices found: ${NONE}`);
  process.exit(0);
}
const id = args.find((a) => !a.startsWith("--"));
if (!id) stop("Usage: npm run vs -- voice <video-id> [--lang=tr] [--name=<voice>] [--rate=1]   or   voice --list");
const dir = path.join(root, "channels", videoDir(id));
const file = path.join(dir, "video.json");
const script = path.join(dir, "script.md");
if (!fs.existsSync(script)) stop(`${path.relative(root, script)} is missing: the text to read`);
const cfg = fs.existsSync(file) ? readConfig(file) : undefined;
const me = path.join(root, "me.local.json");
const lang = option("lang") ?? cfg?.language ?? (fs.existsSync(me) ? readConfig(me).language : undefined) ?? "en";
const wanted = option("name")?.toLowerCase();
// macOS lists its joke voices among the others, and espeak its accents in alphabetical order
const JOKES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;
const rank = (v) => (process.platform === "darwin" && JOKES.test(v.name) ? 9 : 0) + (/premium|enhanced/i.test(v.name) ? 0 : 1) + (["en-us", "en-gb", lang, `${lang}-${lang}`].includes(v.lang.toLowerCase()) ? 0 : 2);
const fits = all.filter((v) => (wanted ? v.name.toLowerCase().includes(wanted) : v.lang.toLowerCase().split(/[-_]/)[0] === lang.toLowerCase().split("-")[0]));
const voice = fits.sort((a, b) => rank(a) - rank(b))[0];
if (!voice) stop(`This computer has no ${wanted ? `voice "${wanted}"` : `"${lang}" voice`}. ${all.length ? `It has: ${all.map((v) => `${v.name} (${v.lang})`).join(", ")}. ` : ""}More: ${NONE}`);

const lines = [];
for (const w of readScript(fs.readFileSync(script, "utf8"), lang)) (lines[w.line] ??= []).push(w.text);
const text = lines.filter(Boolean).map((l) => l.join(" ")).join("\n");
if (!text) stop(`${path.relative(root, script)} has no spoken words`);
const rate = Math.min(2, Math.max(0.5, Number(option("rate") ?? 1) || 1));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "vs-voice-"));
const out = path.join(dir, "voice-draft.wav");
try {
  const said = path.join(tmp, "voice.wav");
  const read = path.join(tmp, "text.txt");
  fs.writeFileSync(read, text);
  const r =
    process.platform === "win32"
      ? windows({ VS_TEXT: read, VS_NAME: voice.name, VS_RATE: String(rate), VS_OUT: said })
      : process.platform === "darwin"
        ? run("say", ["-v", voice.name, "-r", String(Math.round(175 * rate)), "-f", read, "-o", said, "--file-format=WAVE", "--data-format=LEI16@22050"])
        : run("espeak-ng", ["-v", voice.name, "-s", String(Math.round(160 * rate)), "-f", read, "-w", said]);
  if (r.status !== 0 || !fs.existsSync(said)) stop(`the computer's voice failed: ${(r.stderr || String(r.error ?? "")).trim().split("\n")[0]}`);
  const c = remotion(["ffmpeg", "-y", "-loglevel", "error", "-i", said, "-ac", "1", "-ar", "48000", "-c:a", "pcm_s16le", out], { quiet: true });
  if (c.status !== 0) stop(`could not write ${path.relative(root, out)}: ${(c.stderr ?? "").toString().trim().split("\n")[0]}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
const seconds = (fs.statSync(out).size - 44) / 96000;
console.log(`${path.relative(root, out)}  ${seconds.toFixed(1)} s, ${voice.name}`);
if (cfg && !cfg.sound?.voice) {
  writeConfig(file, { ...cfg, sound: { ...cfg.sound, voice: "voice-draft.wav" } });
  console.log('named in video.json ("sound"). Next: npm run vs -- words ' + id);
}
