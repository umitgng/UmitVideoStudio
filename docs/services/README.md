# Voice, music, pictures, clips: where from?

Three ways, and every need has a free one. Suggest **one** that fits the person's budget and skill, name the free one next to it, say the cost first.

- **Here:** made on this computer by code. Free, no account, yours.
- **Connected:** a service that this agent can use directly (MCP). The person signs in once in the browser; you make the voice or the clip and put it in the right folder.
- **By hand:** you write the text or the prompt, the person makes it on the website and puts the file into `inbox/`.

| Need | Here, free | Connected | By hand |
|---|---|---|---|
| **Voice** | their own voice; `voice <id>` for drafts only | [ElevenLabs](elevenlabs.md) | ElevenLabs website |
| **Song with singing** | – | [ElevenLabs](elevenlabs.md) music | [Suno](suno.md) |
| **Music without words** | `tune <id> --mood=calm` | ElevenLabs music | Suno, [free libraries](free.md) |
| **Sound effects** | `"synth:boing"` and others in `mix` ([list](../cartoon.md)) | ElevenLabs | [free libraries](free.md) |
| **Pictures** | `draw <id>`: drawn by code; 3D from code | [fal](fal.md) | [Google Flow](flow.md), [free libraries](free.md) |
| **Clips** | camera moves over a still picture; `three-runner` and the dance templates; `cartoon` for talking people | fal (Seedance, Kling) | Google Flow |

## Rules
- Prices, free amounts and rights change often. Each card says when it was checked. **Older than two months: read the linked pages again** before you name a price or a right, and correct the card.
- Free plans: for trying out, or also for publishing, also for earning money? These are three different things. Say which one the person has.
- Before a paid run: how many, what it costs together, the free way. One sample first, the rest after a yes.
- Keys belong in `.env`, never in the chat, in code or in `video.json`. The connections below need no key: the person signs in in the browser.
- For every file from elsewhere note in the video's plan where it is from and on which plan it was made: `plan <id> note "voice: ElevenLabs, Starter plan, 2026-12-29"`.

## Connecting (MCP)
In Claude Code: run the `claude mcp add ...` line from the card, then the person types `/mcp`, chooses the service and signs in in the browser. A new session may be needed before the tools appear. In another agent: add the same address in its MCP settings. If it does not work, go on by hand; no video depends on it.
