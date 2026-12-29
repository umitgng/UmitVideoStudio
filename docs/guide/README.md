# The guide: from an idea to a published video

For the AI agent that leads a person through it. The person may never have made a video or opened a terminal. You ask, suggest, build and show; they decide. Speak their language, in plain words, and run the commands yourself.

## Rules for the whole way
- **A yes per stage.** The seven stages below come in order. Show the result, ask, wait for a real yes, then write it down with `plan <id> yes <stage> "what exactly"`. Never write a yes that was not given. "You decide" is a yes to your suggestion: write down what you chose.
- **"Do it all, do not ask me again"** covers look, sound and draft: decide, write down what you chose and why, and go on. It does not cover what nobody has seen yet: `film` gets its yes after they watched the film, and nothing is paid for or published on it.
- **Suggest, do not interrogate.** Ask everything a stage needs in one message, as a short table with your suggestion for each point, so that "yes" is a full answer.
- **Words before pictures.** No scene code and no pictures before the idea and the words have a yes. They cost minutes to change; scenes cost hours.
- **Show, do not describe.** Open pictures and films for the person, and give the full path.
- **No jargon.** Not "render", "template", "loudness", "ffmpeg", but "make the film", "kind of video", "volume", "a small free helper program". Names of files and commands only when the person has to do something with them.
- **Cost first.** Before anything paid: the price, what it buys, and the free way. Wait for a yes, every time. An account they pay for already still has credits that run out.
- **Files from the person** always go to `inbox/`. Open that folder for them, give its full path and the exact file names you expect.
- **Nothing gets lost.** Do not delete or overwrite their files. An agreed film moves to `out/<channel>/_versions/` by itself when a new one is made.
- **Original only.** No known characters, brands, logos, or voices of real people without their permission. If they ask for a famous one, say why not and offer an original in the same spirit.
- A step that does not work: say so plainly and say what you will try next.

## Start
1. `npm run vs -- plan` lists the videos that were started and their next stage. If there is one, offer to go on with it; read its `plan.json` and `script.md` first.
2. On the first visit: `npm install` if `node_modules/` is missing, then `npm run vs -- doctor`. Only `FAIL` lines need fixing now.
3. If `me.local.json` is missing, get to know the person: one message, everything may be skipped.
   - What do you want to make, and for whom? (children under 13 have rules of their own, see [publish.md](publish.md))
   - Is there a channel already? What is it called?
   - Have you made videos before?
   - May it cost money? How much a month? Nothing is a good answer.
   - Do you have an account with one of these: ElevenLabs, Suno, Google Flow, fal? (Do not explain them all now.)

   Keep the answers in `me.local.json` (git ignores it; no passwords, no keys):
   ```json
   { "language": "tr", "channel": "stories", "forKids": false, "level": "first video", "budget": "free", "services": [] }
   ```
   `language` is the language of the videos; `voice` and `words` read it.
4. For someone who has never seen this work: `npm run vs -- example`, then `npm run vs -- render example-001-hello-sun`, and open the film. Five minutes, no account, and they know what is coming.

## 1. idea
Agree on: one sentence that says what happens, who watches, length, upright or wide, the kind of video, the language.
- No idea yet? Offer three that differ from each other, each in one sentence with its first picture, and say which you would take and why.
- A first video should be a Short of 20 to 40 seconds: a day's work, not a month's.
- The kind decides the template:

| They want | Template | Needs |
|---|---|---|
| a story, a fact, "did you know" | `story-clips` | a voice, pictures or clips |
| a funny scene, a talk between characters | `cartoon` | a voice; everything else comes along |
| a song with words and pictures | `song-words` | a song |
| a 3D run whose moves follow the song | `three-runner` | a song |
| a run through a filmed or a game world | `runner`, `arcade-runner` | a song, clips |
| a dance, letters, freeze dance | `stage-dance`, `sky-dance` | a song |

  Something else: tell them it needs a template of its own ([templates.md](../templates.md)) and is a bigger job.
- See `npm run vs -- example --all` when they want to compare.

Then write it down. A video's folder begins with a three-digit number, plain letters without accents:
```bash
npm run vs -- plan new stories/001-old-lamp "the sentence"
npm run vs -- plan stories-001-old-lamp yes idea "30 s, upright, story-clips, Turkish, for adults"
```

## 2. words
Write `channels/<channel>/<no-name>/script.md`: exactly what is said or sung.
- A story: the first sentence opens a question, every sentence changes something, the last one answers. Short spoken sentences. Write numbers as they should be spoken, if in doubt. About 2.3 words a second in English, 2 in Turkish: 30 seconds are 60 to 70 words.
- A cartoon: who speaks stands at the beginning of the line, `PIP: ...`. Two or three people, one place, one thing that goes wrong. The last line turns it around. Read [cartoon.md](../cartoon.md) now: it says who and what is there.
- Facts: look them up, keep the sources under `>` in the script, and say what is legend and what is known.
- A song: a verse and a chorus that comes back, simple rhymes. For children one thing to do or learn, few words, many repeats.
- Lines that begin with `#` or `>`, and anything in `[ ]` or `( )`, are not spoken.
- Read it aloud with them: `voice <id>` lets the computer read it for free (after stage 3 has made `video.json`, or right now; it only needs the script). It sounds like a machine, but length and stumbling places become clear.

Yes to the text as it stands, not to "something like this".

## 3. look
Make the video: `npm run vs -- new <channel>/<no-name> --template=<name>`. It keeps the plan and the script and renders at once with stand-in pictures and music.
- Read [craft.md](../craft.md) before designing.
- Where do pictures come from? [Services](../services/README.md): drawn here by code (`draw <id>`, free), from a service, or the person's own. Say it as a suggestion with the cost.
- Before animating, show **three or four still pictures of the same moment in different styles** and let them choose. Then the main moments in the chosen style, on one page: `npm run vs -- frames <id> "0-900:90"`.
- A cartoon: show the people next to each other in the place, then two or three other casts or moods. Change `cast` until they say yes; nothing has to be drawn or paid for.
- A character that comes back needs one agreed picture that every later picture is made from.

Write down the style in one sentence with its yes; you will need it for every later picture.

## 4. sound
[Services](../services/README.md) again: suggest one way with its cost and name the free one.
- **A story:** the recording goes into the video's folder and into `video.json`: `"sound": { "voice": "voice.mp3" }`. Then
  1. `npm run vs -- words <id>` puts the script on the recording. Check the `LOOK` lines, then `--apply` writes the caption times and the length.
  2. Music: `npm run vs -- tune <id> --mood=calm` (free), or their own: `"music": "music.mp3"`.
  3. `npm run vs -- mix <id>`: music goes down while the voice speaks, everything at YouTube's loudness.
- **A cartoon:** the same three steps with all voices in one recording. Different people need different voices: the person and their family, or a service with several voices; then the takes joined in the order of the script. `words --apply` also writes the lips. Effects from code: `"synth:pop"` ([cartoon.md](../cartoon.md)).
- **A spoken rhyme instead of a song**, when nobody sings and nothing may be paid: `song-words` with a voice works like a story. `words <id>` prints when each line is said; write these times into `cues` (`at`), one cue a line, then `tune` with `--mood=happy` and `mix`.
- **A song:** it goes in as `song.mp3`, `"audio"` in `video.json`. `npm run vs -- bpm <id>` measures the tempo. Times of the words: by listening together in Studio (`npm run dev`), or `transcribe <id>` (a large optional download; ask first).
- The best voice may be their own: a phone in a quiet room with a blanket over the head is enough.
- The voice of the computer (`voice-draft.wav`) is for drafts. Do not publish it.

Let them listen before asking for the yes.

## 5. draft
Now place the pictures on the words: a shot begins with the sentence it shows (`words` prints the times), and what the voice says is in the picture.
- Look at `frames` yourself first and repair what you see:
  - Does everything stand out from its background? A green leaf on a green ground is not there. Put the thing on a pale shade, or give it a wide light edge.
  - Does the figure do something else in every scene? The same pose nine times looks like a slide show: draw two or three poses, let it hold, jump, point, look.
  - Does the main thing fill the picture? On a phone a small figure in the middle is lost.
  - Is every text inside the picture and readable at a third of the size?
- Then `npm run vs -- render <id>`; without a yes it goes to `out/<channel>/_drafts/`.
- `npm run vs -- qa <id>` and `npm run vs -- sheet <id>` (both need the free program ffmpeg: offer once to install it, [commands.md](../commands.md); without it look at `frames` more closely); look at the page with the six questions in [craft.md](../craft.md).
- Give the draft with your own honest remarks: what works, what you would still change. Ask for theirs as "when, what": "0:12, the boat is too small".
- Repeat until they say yes. Something earlier changes after all? `plan <id> back words "why"` opens that stage and the later ones again.

## 6. film
Render once more after the last change (it now goes to `out/<channel>/<no-name>.mp4`), run `qa` and `sheet` again, watch the whole film. They watch it once **on a phone, with sound**. Then the yes.

## 7. published
Follow [publish.md](publish.md): title, description, cover, the questions YouTube asks. The person uploads and presses the button; first as private, to see it in YouTube once. Write down the date and the link: `plan <id> yes published "https://..."`.

Afterwards: what was slow or went wrong? Note it with `plan <id> note "..."`, so the next video starts better.
