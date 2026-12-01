# Sound Play: notes for Claude Code

## What this is and who it is for

A phonics web app for one specific child: a **5-year-old boy in India** whose school started English phonics (two-letter words, then blends) about three months ago. He could not yet read a single word. He loses interest in anything that feels like a lesson, so everything must feel like play. He loves block-building and avatar games, so the app is themed as an **original** pixel-block world (gems, mining, a mine cart, crafting, building). Never copy a real game's name, characters, textures or logos.

The **parent** is the person you are working with. They are not a phonics specialist. Explain changes in plain language and keep the parent-facing text short and practical.

Teaching approach (keep it):
1. Hearing sounds before letters (oral blending: Robot Talk).
2. Letter **sounds**, not names, a few at a time (s a t i p n first), with a body action for each.
3. Blending letters into short CVC words (Ride & Read).
4. Building words from their sounds (Word Craft), with the needed sound available by tapping the slot.
5. Short sessions (about 10 minutes), lots of praise, no penalties.

## How it is built

- Plain HTML, CSS and JavaScript ES modules. **No build step, no framework, no npm.** Keep it that way unless the parent asks; it must stay easy to host as static files.
- Serve locally with `python -m http.server 8000` and open <http://localhost:8000>. Modules do not load from `file://`.
- Offline PWA: `sw.js` is generated from `sw.template.js`. **After changing or adding any file, run `python tools/update_sw.py`**, or phones will keep the old cached files.
- Everything stays on the device: settings and progress in localStorage (`soundplay.*` keys), voice recordings in IndexedDB (database `soundplay`, store `voice`). No analytics, no network calls except Google Fonts.

### Key ideas in the code

- **Clip keys.** Every sound is a key: `S:<letter>` letter sound, `W:<word>` spoken word, `P:<id>` phrase. The built-in file is `sounds/<key with ":" replaced by "_">.mp3`. Content lives in `js/data.js`. If you add a word or phrase, add its MP3 too, or the app falls back to the phone's own voice, which is often missing inside apps.
- **c, k and ck share `S:k`.** `SOUND(g)` maps a grapheme to its key.
- **One audio element** (`js/audio.js`). Phones only allow sound after a tap. The first touch plays `sounds/silent.mp3` on the shared element to unlock it, so later clips can play in sequence. Do not create new `Audio()` objects per clip.
- **Parent recordings override built-in clips** for the same key (`setOwn`, `hasOwn`). Recording needs https or localhost (`canRecord()`).
- **`sayList(keys, gap, onEach)`** plays clips in order. Starting a new list cancels the old one, and it resolves `false` if interrupted.
- **`gen` guard.** `screen()` increments `gen`. Async game steps check `if (g !== gen) return;` so a sound that finishes after the child has left the screen does nothing. Keep this pattern in new games.
- **Stats** (`js/storage.js`): `logLetter` (Sound Mine, first try), `logHeard` (Robot Talk), `logRead` (Ride & Read), `logBuilt` (Word Craft), `markPlayed` (days). The Progress tab reads them.
- **Gems** are stored under the old key `stars` (so old progress carries over). `addStar(fromEl)` in `app.js` adds one and flies a gem from the tapped element to the counter. Stickers come every 10.
- **My World** (`js/world.js`): blocks you can place = gems earned + 6 free - blocks placed (the ground row is free). Saved in `soundplay.world`. Words made with letter blocks are checked left to right against `WORDS`; the first time each one is made gives a bonus gem (`soundplay.found`).
- **Avatar** (`js/look.js`) is saved in `soundplay.avatar`; colours are CSS variables on the SVG (`--skin`, `--hair`, `--shirt`, `--pants`). Hats and blocks unlock by gems earned (`need` in `data.js`).
- **Pixel art** (`js/art.js`): `pix(rows, palette)` turns rows of characters into an SVG, one character per pixel. Block textures come from `makeTextures()`, which sets `--tex` on `:root`.
- **Game sounds** (`js/sfx.js`) are made with Web Audio, separate from the one shared audio element. Never play one at the same moment as a letter sound. Parents can switch them off (`soundplay.sfx`).
- The Parents area sits behind a simple sum (`#gate`) so the child doesn't wander in.

## Design rules

- Child-facing screens: very few words, big pictures, touch targets at least 44px (most are 52px or more), and nothing that punishes a wrong answer. A wrong answer gets a gentle shake and a hint.
- Fonts: **Andika** for letters (school-style single-storey a and g; keep it for anything the child reads), **Pixelify Sans** for titles and buttons, **Fredoka** for parent text and **all numbers** (in the pixel font a 5 looks like an S).
- Colours: day sky `#4fb0ff` to `#c4ecff` with grass and dirt at the bottom (night: indigo `#0b0f2e` sky with pixel stars and a square moon). Block paints are red `#e8463b`, blue `#2f72f0`, green `#12935a`, grape `#7d4ff0` and orange `#e06f0a`; gems are cyan; gold `#ffcc33` means "you did it". Everything is a chunky block: 3px dark outline, light top bevel, dark bottom bevel, hard drop shadow, pixel speckle texture.
- Must look right at 360–400px wide (the phone) and in dark mode. Respect `prefers-reduced-motion`.

## Known limits

- The **built-in letter sounds are machine-made** and not very clear (see `tools/sounds/make_sounds.py` for why). The parent said they are hard to understand. Encourage **My voice** recordings. A better built-in voice is on the roadmap.
- Recordings stay on the phone where they were made. There is no backup or sync yet.
- The Claude chat preview blocks the microphone, so recording only works once the app is hosted on https or run on localhost.

## Roadmap (suggested order; confirm with the parent before big changes)

1. ~~Put it online~~ Done: live at <https://agenticterraform-design.github.io/sound-play/> from the GitHub repository `agenticterraform-design/sound-play` (branch `main`, GitHub Pages from the root). To publish a change: run `python tools/update_sw.py`, commit, and `git push`. The site updates about a minute later.
2. **Guided "Record all sounds"** flow that goes letter by letter and plays each back. Also allow recording words and praise phrases (the keys already support it).
3. **Match his school's programme.** Ask which one they use (often Jolly Phonics in India) and reorder letters and groups to match. Add the next sounds: sh, ch, th, ng, qu, ee, oo, ai, oa, ie, plus a few tricky words (I, the, to, go, no).
4. **Adaptive practice**: Sound Mine, Ride & Read and Word Craft pick letters and words he gets wrong more often, using the stats.
5. **New games**: rhyme match, clap the syllables, then reading a short sentence with a picture. (Build-the-word is done: Word Craft.)
6. **Export and import a voice pack**, so recordings can move to a new phone.
7. **Better built-in voice**: a human recording, or a high-quality TTS voice (the parent has ElevenLabs connected). Generate MP3s into `sounds/` using the same file names.
8. Optional parent instructions in the family's home language (ask which language).

## Checking your work

- Run the local server (or `Start Sound Play.bat`) and play each game at phone size (Chrome DevTools, 390×844), in light and dark mode.
- After content changes, check that every key used has a file in `sounds/`, for example with a small script that imports `js/data.js` keys.
- Run `python tools/update_sw.py` before you finish.
