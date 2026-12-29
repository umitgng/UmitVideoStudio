# UmitVideoStudio: notes for AI agents

Videos for YouTube made with Remotion (React + TypeScript) and Node tools. Speak the user's language; code, comments, identifiers and commit messages are in English. Many users have never coded: explain in plain words, run the commands yourself, show pictures instead of describing them.

**Someone wants to make, continue or publish a video:** follow [docs/guide/README.md](docs/guide/README.md), stage by stage, with their yes at each one. `npm run vs -- plan` shows what is under way.

## Where things are
- `templates/<name>/`: a kind of video. `index.ts` exports `defineTemplate(...)`, settings are a zod schema in `schema.ts`. Studio finds templates and videos by itself; there is no central list to edit.
- `packages/core/` shared parts, `packages/dance/` 3D dancers and moves, `packages/sculpt/` 3D shapes from code, `packages/cartoon/` cartoon people and places (plain JavaScript, a pure function of the frame), `packages/tools/` the command line (`npm run vs -- <command>`).
- `channels/<channel>/<no-name>/video.json`: one video with its song and pictures next to it. Its id is `<channel>-<no-name>`. Films go to `out/<channel>/<no-name>.mp4`. `inbox/` is where the user drops files for you.
- A new video: `npm run vs -- new <channel>/<no-name> --template=<name>`; it renders at once, then replace the stand-in song, pictures and words.
- Next to it `plan.json` (what was agreed, written by `plan`) and `script.md` (what is said). `me.local.json` in the root: the person's language, channel, budget.
- `docs/`: [guide](docs/guide/README.md), [publishing](docs/guide/publish.md), [services and what they cost](docs/services/README.md), [commands](docs/commands.md), [templates and video.json](docs/templates.md), [cartoons](docs/cartoon.md), [craft](docs/craft.md) (read before designing a scene or judging a film), [roadmap](docs/roadmap.md).

## How to work
1. Agree on the idea, the words and the look before building. Show a few still frames (`frames`) and get a yes before the full render.
2. After a render run `qa`, then `sheet`, and look at the picture yourself before calling the film done.
3. Times in a song come from measuring (`bpm`, listening, `transcribe`), never from a guess. `--apply` overwrites times the user may have tuned by hand: ask first.
4. A paid service, a large download or a system-wide install: say what it costs and why, and wait for a yes.

## Rules
- Never delete or overwrite the user's songs, pictures, videos or an approved film without asking. A planned video renders to `_drafts/` until its draft has a yes.
- Keys go in `.env` (ignored by git), never in chat, code or `video.json`.
- Original characters only: no known characters, logos or brand looks. Note the licence of every file that comes from elsewhere. Several free plans do not allow commercial use.
- Motion comes from `useCurrentFrame()`. No CSS animation, no `useFrame`, no `Math.random()`: a render draws frames out of order (`random(seed)` from Remotion is fine).
- `three` stays at 0.187.0 while `postprocessing` is 6.x. All `@remotion/*` packages keep the same version as `remotion`.
- Before finishing a code change: `npm run typecheck`, and `npm run vs -- smoke` when a template or `packages/` changed.
