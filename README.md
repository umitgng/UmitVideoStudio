# UmitVideoStudio

Make YouTube Shorts and long videos together with an AI agent such as Claude Code: narrated stories, talking cartoons, songs, dances and 3D runs. It leads you from the idea to the upload, builds the video on your own computer, and asks for your yes at every step. You do not need to know how to code.

[Türkçe](README.tr.md)

> **Early version.** Everything below works today; what comes next is on the [roadmap](docs/roadmap.md).

## Start with an agent

You need [Node.js](https://nodejs.org) 22 or newer, git, and [Claude Code](https://claude.com/claude-code). Type this in Claude Code:

```
/plugin install umit-video-studio --marketplace umitgng/UmitVideoStudio
```

Then say **"I want to make a YouTube video"**. It sets everything up and begins with your idea. Or clone this repository, open Claude Code in the folder and say the same. Other agents find their way through [AGENTS.md](AGENTS.md).

| Stage | You get | You decide |
|---|---|---|
| idea | three suggestions, if you have none | what, for whom, how long |
| words | a script or lyrics | every sentence |
| look | the same moment in several styles | the style |
| sound | a voice, a song, music | which one, and whether it may cost something |
| draft | the whole film | what to change |
| film | the finished, checked film | yes |
| published | title, description, cover, YouTube's questions answered | you press the button |

Stop whenever you like: your decisions are kept with the video, and it goes on from there.

**What does it cost?** This project is free, and every step has a free way. Services such as ElevenLabs, Suno, Google Flow or fal can make more; you hear the price before anything is ordered ([what they do and cost](docs/services/README.md)). Your AI agent has a price of its own.

## Or by hand

Only [Node.js](https://nodejs.org) is needed. No account, no key, no payment.

```bash
npm install
npm run vs -- example                          # writes a small example video: its tune and pictures are made by code
npm run vs -- render example-001-hello-sun     # makes the film: out/example/001-hello-sun.mp4
```

The first render downloads a small browser (about 130 MB). To watch and change the video live, run `npm run dev` and open http://localhost:3000. To see what every template does, run `npm run vs -- example --all`. If something does not work, run `npm run vs -- doctor`.

Every change is tested on Windows and Linux. It is made to run on a Mac too, but is not tested there regularly; if something needs adapting, your agent can do it, and a pull request is welcome.

## What is in it

| Template | Makes | You bring |
|---|---|---|
| `song-words` | a song with bouncing pictures and big words | song, pictures or short clips |
| `three-runner` | a 3D first-person run locked to the song | song |
| `runner` | a first-person run through a filmed path | song, a path clip, pictures |
| `arcade-runner` | an arcade game run with levels and coins | song, a clip per level, pictures |
| `sky-dance` | a flight over the clouds, letters and freeze dance | song |
| `stage-dance` | a 3D crew dancing on a stage | song (free KayKit models if you like) |
| `story-clips` | a narrated story from short clips, with captions | a voice (or the computer's, for a draft), pictures or clips |
| `cartoon` | drawn people who move and talk in 3D places, lips on the voice | a voice; people, places and effects come along |

Around them: captions timed to a recorded voice, mixing voice and music, music, sound effects and pictures made by code, tempo measuring, frame checks before rendering, a check of the finished film (loudness, frozen or black picture, the opening of a Short), a one-page view of a whole film, background removal and a sound library.

- [The guide](docs/guide/README.md) · [Commands](docs/commands.md) · [Templates and video.json](docs/templates.md) · [Cartoons](docs/cartoon.md) · [Craft notes](docs/craft.md) · [Roadmap](docs/roadmap.md)

## Your files stay yours

Videos (`channels/`), films (`out/`) and raw files (`inbox/`) live on your computer and are ignored by git. Keys and local settings are ignored too.

## Licence

The code is [MIT](LICENSE). Remotion, which makes the films, is free for individuals and companies of up to 3 people; larger companies need a [company licence](https://www.remotion.dev/license). Details and credits: [THIRD_PARTY.md](THIRD_PARTY.md).
