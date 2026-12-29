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
| `npm run vs -- frames <id> "0-359:30"` | draws every 30th frame and a contact sheet, before you render |
| `npm run vs -- render <id>` | the film; `--out=<file>` for a draft, `--crf=<n>` for quality (lower is better and bigger) |
| `npm run vs -- qa <id>` | checks a finished film; exit code 1 when it finds a problem. `LOOK` lines are to weigh, not errors |
| `npm run vs -- sheet <id>` | the finished film on one page, a frame per scene |
| `npm run vs -- smoke` | one frame of every video, compared with the last accepted one; run it after changing shared code |
| `npm run vs -- bpm <id>` | tempo and first beat of the song |
| `npm run vs -- transcribe <id>` | lyric times with Whisper (optional, a large download; the command says how) |
| `npm run vs -- clear-bg <image.png>` | removes a white, checkerboard or green background; keeps the original in `orig/` |
| `npm run vs -- to-png <in.jpg> <out.png>` | JPG to PNG |
| `npm run vs -- sfx add <file> --name=<name> --prompt="..."` | adds a sound to your library in `channels/_sounds` |
| `npm run vs -- retime <channel>/<video>` | cuts, slows down and fits the clips of a `story-clips` video |
| `npm run vs -- clean` | lists what can be made again; `--apply` deletes only that, never media |

## ffmpeg
Films render without it. Levelling the sound to YouTube's loudness, `qa`, `sheet`, `sfx` and `retime` need a full ffmpeg:
- **Windows:** `winget install Gyan.FFmpeg`, or put `ffmpeg.exe` and `ffprobe.exe` in `.tools/ffmpeg/`
- **macOS:** `brew install ffmpeg`
- **Linux:** your package manager, for example `sudo apt install ffmpeg`

An ffmpeg elsewhere: set `"ffmpeg"` in `videostudio.local.json`, or the `FFMPEG` environment variable.

## Keeping videos in another folder
By default everything is inside this folder. To move it, copy `videostudio.local.example.json` to `videostudio.local.json`, set `content` (and `out`, if films should go elsewhere), move your `channels/` there, then run `npm run vs -- link`.

## A computer without a graphics card
On Linux the 3D templates are drawn in software. Set `VIDEOSTUDIO_GL=swangle` to do the same elsewhere, or `VIDEOSTUDIO_GL=angle` to use the graphics card.
