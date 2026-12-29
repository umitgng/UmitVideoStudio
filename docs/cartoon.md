# Cartoons: people who talk

The `cartoon` template puts drawn people into small 3D places. They breathe, blink, move and speak with the lips of the recorded voice. Everything is code: no pictures, no account, no cost. `npm run vs -- new stories/001-toaster --template=cartoon` makes a short scene that renders at once.

## How a film is made
1. **script.md** with the name of the speaker in capitals at the beginning of a line. The name stays until the next one. A name that is nobody in the picture (`NARRATOR:`) is a voice from outside.
   ```
   PIP: Luna, I fixed the toaster!
   LUNA: Great. What are those?
   PIP: [proud] Those are the parts I did not need.
   ```
2. **Shots and people** in `video.json`, first with the pace of the starter. Look at them with `frames`.
3. **One recording** with every voice in the order of the script: `"sound": { "voice": "voice.mp3" }`. `voice <id>` lets the computer read it for a draft.
4. `words <id> --apply` finds every word and writes `words` (with the speaker) and `mouths` (the lips, one letter a frame). Shots that start with `line` move along with a new recording.
5. `mix`, `render`, `qa` as for every told film. Effects made by code need no file: `{ "file": "synth:boing", "at": 4.2 }`. There are: whoosh, thunk, slap, splat, rumble, steps, creak, boing, squeak, pop, horn, bell, tada, cheer, wind, tick.

## A shot
```json
{
  "id": "answer", "line": 3, "place": "kitchen",
  "camera": [{ "size": "close", "on": "pip", "angle": 10 }, { "size": "medium", "on": "pip", "angle": 10 }],
  "actors": [
    { "who": "pip", "x": -0.55, "z": 1.2, "face": "right", "expression": "smug" },
    { "who": "luna", "x": 0.6, "z": 1.2, "face": "left", "expression": "surprised", "move": "startle", "moveAt": 0.4 }
  ],
  "effects": [{ "kind": "burst", "x": 0.6, "y": 1.6, "z": 1.3, "at": 0.4 }]
}
```
- **When:** `line` is the number of the sentence, counted from 0 as `words <id>` lists them (a sentence ends with `.`, `!` or `?`). Or `start` in seconds.
- **Where:** metres. `x` to the right, `z` towards the camera, the back wall at -2.6. Tables stand between z 0 and 0.8, so people in front of them stand at 1.2. Two people talking: x -0.55 and 0.6.
- **place:** livingroom, kitchen, street, park, classroom (`"board": "2 + 2 = 5"`), office, shop, hospital (`"flatline": true`), beach, cafe. `"night": 1` makes it night.
- **mood:** comedy, thriller, fairytale, documentary, drama, memory. **light** only to override: day, evening, night, inside, inside-night.
- **camera:** wide, full, medium, close, detail, two, three. One framing creeps closer by itself, two or more glide from one to the next. `on` an actor, `angle` in degrees around them, `zoom`, `side`, `up`. `"shake": true` for a bang at the cut.
- **expression:** neutral, happy, smile, smile_closed, grin, laugh, proud, smug, whistle, thinking, surprised, shock, worried, nervous, scared, sad, pained, angry, furious, stern, bored, sleepy, dazed, relief, relief_open, lick.
- **move:** walk, run, sneak, sit, fall, hug, push, point, startle, shrug, wave, cheer, clap, laugh, cry, think, angry, talk, dance, carry. `moveAt` in seconds after the cut. With `"to": [1.5, 1.2]` they go there on the way. Who speaks without a move gestures by themselves.
- **pose:** more control, laid over the move: `{ "R": { "shoulder": 95, "elbow": -20, "hand": "point" } }`. The head of `packages/cartoon/figure.js` lists everything.
- **effects:** dust, puff, burst, splash, stars, sleep, notes, leaf, drop. `x`, `y`, `z` in metres, `size` 0.5 is about 0.6 m.
- **Whole film:** `captions` big, plain or none; `texts` for titles; `signs` for other words on the shops: `{ "BAKERY": "PANADERÍA" }`.

## People
Six come along (`packages/cartoon/cast.js`): **pip** (8, repairs things), **luna** (9, asks), **mira** (29), **rufus** (34, has a plan), **otto** (55, baker), **odette** (78). Your own go into `cast`, from nothing or `like` one of them:
```json
"cast": {
  "nora": { "seed": 12, "skin": "#c99067", "body": "tall", "head": "egg", "hair": { "style": "pony", "color": "#8a3b22" },
            "face": { "eyes": "big", "nose": "point", "lashes": true }, "top": { "kind": "jacket", "color": "#c8483c" }, "bottom": { "kind": "pants", "color": "#2d3350" }, "shoes": { "kind": "boot", "color": "#2a2630" } },
  "uncle": { "like": "otto", "hat": { "kind": "bowler", "color": "#2a2630" }, "extras": [] }
}
```
The lists of bodies, heads, hair, hats, clothes, beards and glasses are at the top of `packages/cartoon/figure.js`; `extras` are scarf, apron, tie, bowtie, necklace, badge, earring and bow. Two people in one scene should differ as black shapes, not only in colour. Nobody real, nobody from a known film.

## What makes it good
- A new picture every 2 to 4 seconds, and never the same framing twice in a row: two people, then the one who speaks, then the one who hears it.
- The laugh is on the face of the listener. Show it for half a second after the sentence.
- Change the expression with every shot; a move where something happens, not all the time.
- One film stays in one or two places.

## More places and moves
A place is one file in `packages/cartoon/places/` built from blocks, tubes and balls (`toolkit.js`), named in `index.js`. A move is a function of time in `moves.js`. `npm run vs -- frames <id>` shows the result in seconds.
