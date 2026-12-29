# Google Flow (Veo, Omni): pictures and clips

Checked 2026-12-29 on Google's help pages: [credits](https://support.google.com/flow/answer/16526234), [models](https://support.google.com/flow/answer/16352836), [making videos](https://support.google.com/flow/answer/16353333), [rights and watermark](https://support.google.com/flow/answer/16353544).

**Good for:** clips of 3 to 15 seconds from a text or a start picture. By hand on the website; there is no official connection. From 18 years, in supported countries.

- **Free:** 50 credits a day; they do not add up. Paid with a Google AI plan: Plus 200 credits a month, Pro 1,000, Ultra 10,000 or 25,000. See the price in the person's country on Google's page; we do not state it here.
- Models: Omni Flash 1.2 (3 to 10 seconds free, up to 15 subscribed), Veo 3.1 Lite (4, 6 or 8 seconds, 720p).
- Google does not claim ownership of what you make; the Google terms of service apply, also to commercial use. Read them with the person if they earn money with it. An invisible mark (SynthID) is always in the clip; a visible one can be switched off or on depending on the plan.

**How**
1. First a still picture for each shot in the agreed style, upright for Shorts. Then "Frames to Video" with that picture as the first frame: people and places stay the same from clip to clip.
2. You write one prompt a shot: what is seen, one movement, one camera move, the light. "No text, no logos, no music." One thing at a time; two movements in a clip often go wrong.
3. The person puts the clips into `inbox/<no-name>/` as `01-lighthouse.mp4`, `02-boat.mp4` and so on. You look at each one: hands, faces, things that appear from nowhere.
4. In `video.json` a shot gets `raw`, and `npm run vs -- retime <channel>/<no-name>` cuts and slows the clips to length ([templates.md](../templates.md)).

With 50 credits a day a film of six clips takes several days. A still picture with a camera move costs nothing and is often enough: use clips for the two or three moments that need movement.
