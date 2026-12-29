# UmitVideoStudio

Make YouTube Shorts and long videos with code: songs, dances, 3D runs and narrated stories. Everything runs on your own computer, and you can work on it together with an AI coding agent such as Claude Code.

[Türkçe](README.tr.md)

> **Early version.** The templates and tools below work today. The part that will lead a complete beginner from an idea to a published video is being written; see the [roadmap](docs/roadmap.md).

## Your first film

You need [Node.js](https://nodejs.org) 22 or newer. No account, no key, no payment.

```bash
npm install
npm run vs -- example                          # writes a small example video: its tune and pictures are made by code
npm run vs -- render example-001-hello-sun     # makes the film: out/example/001-hello-sun.mp4
```

The first render downloads a small browser (about 100 MB). To watch and change the video live, run `npm run dev` and open http://localhost:3000. To see what every template does, run `npm run vs -- example --all`. If something does not work, run `npm run vs -- doctor`.

## What is in it

| Template | Makes | You bring |
|---|---|---|
| `song-words` | a song with bouncing pictures and big words | song, pictures or short clips |
| `three-runner` | a 3D first-person run locked to the song | song |
| `runner` | a first-person run through a filmed path | song, a path clip, pictures |
| `arcade-runner` | an arcade game run with levels and coins | song, a clip per level, pictures |
| `sky-dance` | a flight over the clouds, letters and freeze dance | song |
| `stage-dance` | a 3D crew dancing on a stage | song (free KayKit models if you like) |
| `story-clips` | a narrated story from short clips, with captions | narration mix, clips |

Around them: tempo measuring, frame checks before rendering, a check of the finished film (loudness, frozen or black picture, the opening of a Short), a one-page view of a whole film, background removal and a sound library.

- [Commands](docs/commands.md) · [Templates and video.json](docs/templates.md) · [Craft notes](docs/craft.md) · [Roadmap](docs/roadmap.md)

## Your files stay yours

Videos (`channels/`), films (`out/`) and raw files (`inbox/`) live on your computer and are ignored by git. Keys and local settings are ignored too.

## Licence

The code is [MIT](LICENSE). Remotion, which makes the films, is free for individuals and companies of up to 3 people; larger companies need a [company licence](https://www.remotion.dev/license). Details and credits: [THIRD_PARTY.md](THIRD_PARTY.md).
