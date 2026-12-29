# Commands

`npm run vs` lists everything. `<id>` is a video id such as `example-001-hello-sun`, which is the folder `channels/example/001-hello-sun`.

| Command | What it does |
|---|---|
| `npm run dev` | Remotion Studio at http://localhost:3000: live preview and settings of every video |
| `npm run vs -- doctor` | checks the computer; only `FAIL` lines need fixing |
| `npm run vs -- example` | writes a small example video; `--all` writes one of every template, all made by code |
| `npm run vs -- list` | videos and templates |
| `npm run vs -- new <channel>/<no-name> --template=<name>` | a new video that renders at once, with a stand-in tune and pictures to replace, for example `new songs/001-rainy-day --template=song-words` |
| `npm run vs -- new <channel>/<no-name> --from=<id>` | a new video with the settings of a similar one, without its song and pictures |
| `npm run vs -- plan` | every planned video and its next stage; `plan new <channel>/<no-name> "idea"` starts one, `plan <id> yes <stage> "what was agreed"` records a yes, `back` reopens a stage, `skip` and `note` as they say |
| `npm run vs -- frames <id> "0-359:30"` | draws every 30th frame and a contact sheet, before you render |
| `npm run vs -- render <id>` | the film; `--out=<file>` writes elsewhere, `--crf=<n>` sets the quality (lower is better and bigger). A video with a plan goes to `out/<channel>/_drafts/` until its draft has a yes; an agreed film moves to `_versions/` before a new one takes its place |
| `npm run vs -- qa <id>` | checks a finished film; exit code 1 when it finds a problem. `LOOK` lines are to weigh, not errors |
| `npm run vs -- sheet <id>` | the finished film on one page, a frame per scene |
| `npm run vs -- smoke` | one frame of every video, compared with the last accepted one; run it after changing shared code |
| `npm run vs -- voice <id>` | a free trial voice: the computer reads `script.md`; `--lang=tr`, `--name=`, `--rate=1.1`, `voice --list`. For drafts, not for publishing |
| `npm run vs -- words <id>` | puts `script.md` on the recorded voice and shows when each sentence is said; `--apply` writes the caption times and the length into `video.json`, for a cartoon also the lips |
| `npm run vs -- tune <id> --mood=calm` | music made by code (`happy`, `calm`, `night`), as long as the video |
| `npm run vs -- mix <id>` | voice, music and effects of `"sound"` in `video.json` into one file at YouTube's loudness. `"file": "synth:boing"` is an effect made by code ([the list](cartoon.md)) |
| `npm run vs -- bpm <id>` | tempo and first beat of the song |
| `npm run vs -- transcribe <id>` | lyric times with Whisper (optional, a large download; the command says how) |
| `npm run vs -- draw <id>` | pictures and clips drawn by code: runs `draw.mjs` in the video's folder; keeps what is there, `--again=<file>` draws it anew |
| `npm run vs -- clear-bg <image.png>` | removes a white, checkerboard or green background; keeps the original in `orig/` |
| `npm run vs -- to-png <in.jpg> <out.png>` | JPG to PNG |
| `npm run vs -- sfx add <file> --name=<name> --prompt="..."` | adds a sound to your library in `channels/_sounds` |
| `npm run vs -- retime <channel>/<video>` | cuts, slows down and fits the clips of a `story-clips` video |
| `npm run vs -- clean` | lists what can be made again; `--apply` deletes only that, never media |

## ffmpeg
Films render without it, and so do `voice`, `words`, `tune`, `mix` and `sfx`. `qa`, `sheet`, `retime` and levelling the sound of a finished film to YouTube's loudness need a full ffmpeg:
- **Windows:** `winget install Gyan.FFmpeg`, or put `ffmpeg.exe` and `ffprobe.exe` in `.tools/ffmpeg/`
- **macOS:** `brew install ffmpeg`
- **Linux:** your package manager, for example `sudo apt install ffmpeg`

An ffmpeg elsewhere: set `"ffmpeg"` in `videostudio.local.json`, or the `FFMPEG` environment variable.

## Keeping videos in another folder
By default everything is inside this folder. To move it, copy `videostudio.local.example.json` to `videostudio.local.json`, set `content` (and `out`, if films should go elsewhere), move your `channels/` there, then run `npm run vs -- link`.

## A computer without a graphics card
On Linux the 3D templates are drawn in software. Set `VIDEOSTUDIO_GL=swangle` to do the same elsewhere, or `VIDEOSTUDIO_GL=angle` to use the graphics card.
