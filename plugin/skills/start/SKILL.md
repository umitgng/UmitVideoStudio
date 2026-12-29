---
name: start
description: Sets up UmitVideoStudio and leads a person from an idea to a finished YouTube video (Short or long - story, cartoon, song, dance, 3D run), or goes on with one that was started. Use it when someone wants to make a YouTube video and has no video project open, asks for UmitVideoStudio, or wants to go on with a video made with it.
---

UmitVideoStudio is a folder with templates, tools and a guide. This skill finds it, or sets it up, and hands over to its guide. Speak the person's language and explain in plain words.

1. **Find it.** The folder has `packages/tools/cli.mjs` and `docs/guide/README.md`. Look in the current folder, then in `UmitVideoStudio` inside the current folder and the home folder. If it is not there, ask whether they already have it somewhere.
2. **Set it up**, if there is none. It needs [Node.js](https://nodejs.org) 22 or newer and git; if one is missing, say what it is and let the person install it. Then say what will happen (a new folder, packages of a few hundred MB, later a small browser of about 130 MB; no account, no cost), suggest `UmitVideoStudio` in the home folder, and after a yes run:
   ```
   git clone https://github.com/umitgng/UmitVideoStudio.git
   npm install        (inside the new folder)
   ```
3. **Go on** with `docs/guide/README.md` and `CLAUDE.md` in that folder: read them and follow the guide, stage by stage. Run its commands inside the studio folder.
4. Tell the person that next time they can open Claude Code in that folder and say "let's go on with my video".

What they said with the request: $ARGUMENTS
