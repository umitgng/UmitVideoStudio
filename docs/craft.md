# Craft notes: motion, colour, type, cover

Starting values for designing a scene and for looking at a finished film. Your own taste and the style of your channel come first.

Many of these measures come from the guides of [agent-video-toolkit](https://github.com/digitalsamba/agent-video-toolkit) (Digital Samba, MIT) and, for motion, from [HyperFrames](https://github.com/heygen-com/hyperframes) (HeyGen, Apache-2.0), shortened and adapted here.

## The first seconds of a Short
- Something moves within 2 seconds, sound starts within 1, the picture is a new one before 5. `qa` measures this and writes `LOOK`; it is a question to you, not an error.
- Open with the result or the question, not with the title. The first frame should not be an empty background.

## Motion (30 fps)
- A quick move takes 9 to 18 frames. An exit is 40 to 50 percent shorter than an entrance.
- The next part starts before the previous one is half done. One by one looks robotic, all at once looks cheap.
- Arrivals slow down (`Easing.out(Easing.exp)`), a camera eases at both ends (`inOut(cubic)`), exits speed up (`in(poly(4))`).
- Position and size may overshoot; opacity and colour may not.
- A headline that has landed stays still. A line to read stays 0.5 s plus 0.3 s per word, the last one at least 2 s.
- Wait 0.3 to 0.75 s before the moment that matters.
- The frame of a beat is `Math.round(i * fps * 60 / bpm)`, counted from its number. Adding up a rounded beat length drifts.

## Colour and type
- The background changes when the story turns, not with every scene. Neighbours differ in lightness, not only in hue.
- The accent colour belongs to one thing: what is being told right now.
- At most five type sizes in a video. Text to read is never under 28 px at 1080 px width. A headline has at most two lines, broken by hand.

## Defaults that look machine-made
Avoid these without a reason: small parts floating in a dark void, glow and neon, purple-to-blue gradients, everything fading in and sliding up together, the same entrance in every scene, objects that breathe for decoration, three cards in a row.

## Looking at a finished film
`npm run vs -- sheet <id>` puts a frame of every scene on one page.
1. Look for one second, then away. What stayed?
2. Do the colours show where the story turns?
3. Is there one thing to look at in every frame?
4. Does the same layout come three times in a row?
5. Shrink the page to a third. Is the text still readable on a phone?
6. Is what the voice says really in the picture?

Write each finding as one line: time, place, problem, exact change. Fix text first, then timing, then details.

## Cover
- The cover and the title work together: the cover does not repeat the title and does not promise what the video does not give.
- Look at it at 160 and 320 pixels next to other covers. If it disappears, change its lightness, not its hue.
