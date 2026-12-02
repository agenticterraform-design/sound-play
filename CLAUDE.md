# Sound Play: notes for Claude Code

## What this is and who it is for

A phonics web app for one specific child: a **5-year-old boy in India** whose school started English phonics (two-letter words, then blends) about three months ago. He could not yet read a single word. He loses interest in anything that feels like a lesson, so everything must feel like play. He loves block-building and avatar games, so the app is themed as an **original** pixel-block world (gems, mining, a mine cart, crafting, building). Never copy a real game's name, characters, textures or logos.

The **parent** is the person you are working with. They are not a phonics specialist. Explain changes in plain language and keep the parent-facing text short and practical.

Teaching approach (keep it):
1. The path follows **his school's order** (the parent said: two-letter words first, then consonant blends, then other "blends" like sh ch th): 8 worlds in `WORLDS` (`js/data.js`). World 1 is listening only (Robot Talk, Rhyme Time, I Spy). Worlds 2-4 are single letters with two- and three-letter words; 5 is consonant blends; 6 is sh ch th ng qu + j v w x y z; 7 is vowel teams; 8 is magic e and alternative spellings.
2. Letter **sounds**, not names, a few at a time, with a body action for each.
3. Blending (Ride & Read, Real or Alien), reading to the end of the word (Lava Jump), segmenting (Word Craft, Blend Rocket), tricky words by sight (Tricky Slime), sentences with a comprehension check (Story Bridge), magic e (Magic E).
4. Short sessions (about 10 minutes; the daily chest rewards 3 games), lots of praise, no penalties.

## How it is built

- Plain HTML, CSS and JavaScript ES modules. **No build step, no framework, no npm.** Keep it that way unless the parent asks; it must stay easy to host as static files.
- Serve locally with `python -m http.server 8000` and open <http://localhost:8000>. Modules do not load from `file://`.
- Offline PWA: `sw.js` is generated from `sw.template.js`. **After changing or adding any file, run `python tools/update_sw.py`**, or phones will keep the old cached files.
- Everything stays on the device: settings and progress in localStorage (`soundplay.*` keys), voice recordings in IndexedDB (database `soundplay`, store `voice`). No analytics, no network calls except Google Fonts.

### Key ideas in the code

- **Clip keys.** Every sound is a key: `S:<sound>` (e.g. `S:sh`, `S:oo2` for the short oo in book), `W:<word>`, `T:<sentence id>`, `P:<id>` phrase. The built-in file is `sounds/<key with ":" replaced by "_">.mp3`. Content lives in `js/data.js`. If you add a word or phrase, add its MP3 too, or the app falls back to the phone's own voice, which is often missing inside apps.
- **Graphemes** live in `G` (`js/data.js`): sound key, keyword, picture, action, world. Graphemes that sound the same share a key (c k ck -> `S:k`; ay a_e -> `S:ai`; ph -> `S:f` ...). `SOUND(g)` maps a grapheme to its key; `show(g)` is how it is written on a block (`OO` -> "oo", `a_e` -> "a-e"); `spell(gs)` spells a word (c a_e k -> cake). Words are written "word|sounds|picture" per world in `WL`.
- **Content checks.** `node tools/check_content.mjs` checks every word only uses sounds taught by its world, that its sounds spell it, that alien words are not real, and lists missing clips. Run it after any content change.
- **Making clips.** `python tools/sounds/make_clips.py` makes every missing clip with the free Windows voice (Microsoft Zira, sounds via IPA) as a **placeholder**, listed in `tools/sounds/placeholders.json`. To replace placeholders with ElevenLabs: `python tools/sounds/eleven.py plan <dir>` writes batches; speak each batch's text with the ElevenLabs connector (voice "Kullai- Indian Voice", id `YQE0vNXTnkq9uXCE0qfA`, eleven_multilingual_v2, stability 0.6, speed 0.9, output into `<dir>`); then `python tools/sounds/eleven.py split <file> <dir> <batch id>`, which cuts at the " ..." pauses and only writes when the piece count matches. Keys made this way are in `tools/sounds/voice.json`. The 83 clips from before (World 2-4 letter sounds, early words, praise) are the older Kokoro voice. Never overwrite a clip without the parent agreeing.
- **One audio element** (`js/audio.js`). Phones only allow sound after a tap. The first touch plays `sounds/silent.mp3` on the shared element to unlock it, so later clips can play in sequence. Do not create new `Audio()` objects per clip.
- **Parent recordings override built-in clips** for the same key (`setOwn`, `hasOwn`). Recording needs https or localhost (`canRecord()`).
- **`sayList(keys, gap, onEach)`** plays clips in order. Starting a new list cancels the old one, and it resolves `false` if interrupted.
- **Games** are modules in `js/games/` that call `register({ id, name, sub, tint, art, start, click })` from `js/core.js`. `app.js` routes taps to the current game's `click(b, dataset)`. Each round is 5 turns and ends with `done(score)` (the chest screen, stickers, daily chest, newly opened world). Pick content with `draw`/`drawN` and `wordWeight`, which favour the current world and sounds he misses (`missRate`).
- **Worlds** (`js/core.js` `st`): `open` = highest world he can enter, `world` = the one he is in, `wg` = gems won per world. A world opens after `UNLOCK_GEMS` (15) gems in the one before. Each world sets `data-biome` on `<html>`, which changes the sky and ground colours in CSS.
- **`gen` guard.** `screen()` increments `gen`. Async game steps check `if (g !== gen) return;` so a sound that finishes after the child has left the screen does nothing. Keep this pattern in new games.
- **Stats** (`js/storage.js`): `logLetter` (Sound Mine, first try), `logHeard` (Robot Talk), `logRead` (Ride & Read), `logBuilt` (Word Craft), `logTricky` (Tricky Slime), `markPlayed` (days). The Progress tab reads them.
- **Gems** are stored under the old key `stars` (so old progress carries over). `addStar(fromEl)` in `core.js` adds one and flies a gem from the tapped element to the counter. Stickers come every 10.
- **My World** (`js/world.js`): blocks you can place = gems earned + 6 free - non-letter blocks placed (the ground row is free; **letter blocks are free**, so word building never runs out). Saved in `soundplay.world`. Words made with letter blocks are checked left to right against `WORDS`; the first time each one is made gives a bonus gem (`soundplay.found`).
- **Word Book** (My World, `📖 Words`): every word up to the highest open world (at least World 2), easiest first, with a tick for built ones. Tapping one starts a guided build (`guide`): outline blocks in the lowest free row (not touching other letters), the next one glows, the palette letter pulses, and each step says the sound placed and the next sound to find. Added 2026-12-02 because the parent said he didn't know which words to build.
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

- **The built-in voice** is ElevenLabs "Kullai- Indian Voice" for every word, sentence and spoken instruction (made 2026-12-01 with the parent's OK). Letter sounds are the hard part, because a voice says letter names or adds "uh". The parent said the letter sounds were "not clear at all", so on 2026-12-01 they were rebuilt with `tools/sounds/clear_sounds.py` (all in the same voice, same loudness):
  - bouncy sounds **t p k ch**: the voice said "tuh" ... (one call each); the click is kept and the "uh" becomes a short breath puff. **b d g j qu**: the click plus a sliver of voice. **h**: only the breath. The hum some voices make before b d g is cut off.
  - short vowels **a e i o u**: cut from the start of the spoken words at, egg, it, on, up and stretched to about 0.4 s (rubberband keeps the pitch).
  - stretchy sounds **s m n f l r v z sh th ng**: held at least 0.6 s.
  - The recordings it starts from are in `tools/sounds/src/`, so it can be re-run safely. The clips from before are in git history (commit 4112a8a) if a new one sounds wrong.
  - Nobody has listened to them yet: no tool here can judge a single sound (local Whisper and the connector's speech-to-text were tried; the key has no speech-to-text permission). Ask the parent which sounds still sound wrong, and suggest **My voice** for those.
  - `S:oo2` (short oo) is still the Windows voice. w y x and the vowel teams are unchanged. Lone sounds in one batch run together, so never batch letter sounds.
- **Robot Talk** says the sounds slowly (one bead lights at a time), then fast (the beads squeeze together), so the child hears them join into the word; after a right answer it says the sounds fast, then the word. In worlds 1-2 it prefers short words that start with a stretchy sound, with pictures that start with different sounds.
- **Clear last sounds in words.** The voice often doesn't release a final t p k b d g ("cat" sounds like "ca" on a phone). `tools/sounds/final_release.py --write` finds word clips with no clear release after the vowel and adds one: the word up to the vowel, a short silent closure, then the clean letter sound from `sounds/S_<x>.mp3`, 9 dB below the vowel. Originals are kept in `tools/sounds/src/words/`. Run it again after making new word clips (it is safe to re-run). The parent said the last letter was unclear (2026-12-02); 117 words were fixed.
- **Lava Jump** (`js/games/jump.js`, worlds 2-8): a word is said and pictured, and he jumps onto the block with that word. The two other blocks are real words that differ by one sound, preferring the last sound (`decoys()`), so he must read to the end. The avatar's jump is a Web Animation with a timer backup, so the game never waits forever if a phone pauses animations.
- **Game sounds never cover a letter sound**: each effect in `js/sfx.js` records how long it lasts (`sfxQuietIn()`), and `sayList` waits for it before every clip.
- Recordings stay on the phone where they were made. There is no backup or sync yet.
- The Claude chat preview blocks the microphone, so recording only works once the app is hosted on https or run on localhost.

## Roadmap (suggested order; confirm with the parent before big changes)

1. ~~Put it online~~ Done: live at <https://agenticterraform-design.github.io/sound-play/> from the GitHub repository `agenticterraform-design/sound-play` (branch `main`, GitHub Pages from the root). To publish a change: run `python tools/update_sw.py`, commit, and `git push`. The site updates about a minute later.
2. ~~Clean stop sounds~~ Done with `clear_sounds.py` (see Known limits); still to do: short oo, and fixes for any sound the parent says is still unclear.
3. **Guided "Record all sounds"** flow that goes sound by sound and plays each back. Also allow recording words and praise phrases (the keys already support it).
4. ~~Match his school's programme~~ Done as the parent described it (two-letter words, blends, then sh ch th ...). If they name the exact programme (often Jolly Phonics in India), reorder `GR` worlds and `WL` to match.
5. ~~Adaptive practice~~ Done (weighted picks by world and miss rate). ~~New games~~ Done: Rhyme Time, I Spy, Real or Alien, Story Bridge, Blend Rocket, Magic E, Tricky Slime, Lava Jump. About 100 more words were added on 2026-12-02 (two-syllable words like rocket, laptop, muffin in World 5). Ideas next: clap the syllables, longer stories (a few sentences with page turns), sorting words by spelling (ai / ay / a-e).
6. **Export and import a voice pack**, so recordings can move to a new phone.
7. Optional parent instructions in the family's home language (ask which language).

## Checking your work

- Run the local server (or `Start Sound Play.bat`) and play each game at phone size (Chrome DevTools, 390×844), in light and dark mode.
- After content changes, run `node tools/check_content.mjs` (content OK, 0 missing clips). If clips are missing, `python tools/sounds/make_clips.py`.
- Quick smoke test in the browser: open every world from the map and start every game; watch the console for errors.
- Run `python tools/update_sw.py` before you finish.
