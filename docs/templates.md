# Templates and video.json

A video is a folder: `channels/<channel>/<no-name>/` with `video.json`, its song and an `images/` folder. `"template"` in `video.json` picks the template. The complete list of settings is the template's `schema.ts`; Studio shows the same list in its right panel.

Common to all: `"orientation": "landscape"` gives 1920x1080, otherwise a film is 1080x1920. Times are seconds of the song unless a field says otherwise. A picture may be `.png`, `.jpg` or `.webp`, or in most places a short `.mp4` or `.webm` clip.

- **song-words**: `cues` hold the words, their time and a picture. A cue may have a `move` (jump, duck, left, right) that turns it into a command for the children watching.
- **three-runner**: a 3D run built by code. `actions` are the moves, `lyrics` the captions, `boosts` the fast parts, `goAt` and `finaleAt` the start and the end. `fx` switches glow, sky, reflections, sparkles and vignette; with all of them on a render takes roughly twice as long.
- **runner**: a looping clip of a path (`path`), obstacles that come from the horizon (`obstacles`), a coach in the corner (`coach`) and closing clips (`scenes`). An obstacle's `pass` is when it reaches the camera: about 0.35 s after a jump command, 0.3 s after a duck, 0.4 s after a side step.
- **arcade-runner**: like `runner`, in `levels` with a clip each, plus `coins` and a `finale`. Children count along, so the coins on screen must add up to the goal.
- **sky-dance**: a flight, letters to collect, and a freeze dance. In `freezes` the music really stops for `hold` seconds and the film gets that much longer.
- **stage-dance**: `crew` names the dancers, `dance` their moves, `letters` and `freezes` as above. Get two free CC0 packs from [KayKit](https://kaylousberg.itch.io), Adventurers and Character Animations, and place the files as `channels/_models/kaykit/characters/<Name>.glb` and `channels/_models/kaykit/animations/Rig_Medium_General.glb`, `Rig_Medium_Simulation.glb`, `Rig_Medium_MovementBasic.glb`.
- **story-clips**: times are frames here. `audio` is the finished mix, `shots` the clips with their camera moves, `words` the spoken words (`text`, `from`, `to`, `line`) for the captions, `texts` titles that are not spoken. A shot with `raw` is cut from `rawDir` by the `retime` command.

## A template of your own
Make `templates/<name>/index.ts` that exports `template = defineTemplate({ id, component, schema, size, calculateMetadata })`, or `labs` for experiments (their ids start with `lab-`). Nothing else has to be registered. `song-words` is the shortest one to read first.
