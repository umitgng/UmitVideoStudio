# Templates and video.json

A video is a folder: `channels/<channel>/<no-name>/` with `video.json`, its song and an `images/` folder. `"template"` in `video.json` picks the template. The complete list of settings is the template's `schema.ts`; Studio shows the same list in its right panel.

Common to all: `"orientation": "landscape"` gives 1920x1080, otherwise a film is 1080x1920. Times are seconds of the song unless a field says otherwise. A picture may be `.png`, `.jpg` or `.webp`, or in most places a short `.mp4` or `.webm` clip.

Every template has a `starter.mjs`: `npm run vs -- new <channel>/<no-name> --template=<name>` writes a short video that uses its main features, with a tune, pictures and clips made by code. It is the quickest way to see what a setting does.

- **song-words**: `cues` hold the words, their time and a picture; `palette` the background colours, the first for the first cue and so on, then from the beginning again. A cue may have a `move` (jump, duck, left, right) that turns it into a command for the children watching.
- **three-runner**: a 3D run built by code. `actions` are the moves, `lyrics` the captions, `boosts` the fast parts, `goAt` and `finaleAt` the start and the end. `fx` switches glow, sky, reflections, sparkles and vignette; with all of them on a render takes roughly twice as long.
- **runner**: a looping clip of a path (`path`), obstacles that come from the horizon (`obstacles`), a coach in the corner (`coach`) and closing clips (`scenes`). An obstacle's `pass` is when it reaches the camera: about 0.35 s after a jump command, 0.3 s after a duck, 0.4 s after a side step.
- **arcade-runner**: like `runner`, in `levels` with a clip each, plus `coins` and a `finale`. Children count along, so the coins on screen must add up to the goal.
- **sky-dance**: a flight, letters to collect, and a freeze dance. In `freezes` the music really stops for `hold` seconds and the film gets that much longer.
- **stage-dance**: `crew` names the dancers, `dance` their moves, `letters` and `freezes` as above. With `"crew": []` our own blocky crew dances. For rounder, rigged characters get two free CC0 packs from [KayKit](https://kaylousberg.itch.io), Adventurers and Character Animations, and place the files as `channels/_models/kaykit/characters/<Name>.glb` and `channels/_models/kaykit/animations/Rig_Medium_General.glb`, `Rig_Medium_Simulation.glb`, `Rig_Medium_MovementBasic.glb`.
- **story-clips**: `shots` and `texts` count in seconds, `words` in frames (30 a second). `audio` is the finished mix (the `mix` command makes it from `sound`: voice, music, effects), `shots` the clips with their camera moves, `words` the spoken words (`text`, `from`, `to`, `line`) for the captions, `texts` titles that are not spoken. The `words` command writes them from the script and the recording. A shot with `still` alone is a picture with a camera move. A shot with `raw` is cut from `rawDir` by the `retime` command.
- **cartoon**: `shots` with a `place`, a `camera` and `actors`; `cast` for people of your own. `words` and `mouths` come from the `words` command. Everything about it: [cartoon.md](cartoon.md).

## Fonts
The fonts come with the project, so a film looks the same on every computer: Archivo Black for big words, Open Sans for captions, Gelasio for story titles, Press Start 2P for the pixel templates. They cover English, Turkish and the other languages with Latin letters; Open Sans also Cyrillic and Greek. For another script add its font in `packages/core/fonts.ts`.

## A template of your own
Make `templates/<name>/index.ts` that exports `template = defineTemplate({ id, component, schema, size, calculateMetadata })`, or `labs` for experiments (their ids start with `lab-`). Add a `starter.mjs` next to it so `new --template=` can use it. Nothing else has to be registered. `song-words` is the shortest one to read first.
