# Sound Play

A complete phonics app for a 5-year-old learning to read English, from hearing sounds to reading sentences. It is set in a bright block world (an original pixel-art look made for a child who loves block-building games). He travels across **8 worlds**, wins gems, builds his own world with them, and dresses up his own blocky character. A parent can record their own voice for every sound.

**The worlds, in the order his school teaches**

| World | He learns |
|---|---|
| 1 Sound Meadow | Listening: hearing the sounds in a word, rhymes, first sounds |
| 2 Letter Forest | s a t p i n, two-letter words (at, in, it), tricky words I, the, is |
| 3 Sunny Desert | m d g o c k ck, short words (cat, dog, sock) |
| 4 Snowy Peaks | e u r h b f l, ff ll ss (bed, sun, bell) |
| 5 Blend Jungle | Consonant blends: fr st cl nd mp (frog, tent), then str spl spr |
| 6 Crystal Caves | sh ch th ng qu and j v w x y z (ship, chip, king, box) |
| 7 Ocean Reef | Vowel teams: ai ee igh oa oo ar or ur ow oi ear air er (rain, tree, night) |
| 8 Sky Castle | Magic e (cake, bike, bone) and new spellings: ay ou ie ea oy ir ue aw wh ph ew |

A world opens when he wins 15 gems in the one before. A parent can open worlds early (Parents > Progress).

**The games** (each world shows the ones that fit it)

- **Robot Talk**: a robot says a word in sounds, slowly and then fast ("c... a... t", "c-a-t"), so he hears them join into the word; he taps the picture.
- **Rhyme Time**: which picture rhymes? Each picture's name is said as it lights up.
- **I Spy**: which picture starts with this sound?
- **Letter Sounds**: meet each new sound with a picture word and an action to do together.
- **Sound Mine**: hear a sound and mine the block with that letter (or letter team).
- **Ride & Read**: ride a mine cart over each sound, then zoom to read the word.
- **Word Craft**: hear a word and put its sounds into the crafting slots in order.
- **Blend Rocket**: fix the rocket by choosing the blend that starts (fr-og) or ends (te-nt) the word, then blast off.
- **Lava Jump**: the floor is lava! He hears a word and sees its picture, then jumps onto the block with that word. The other blocks differ by one sound, usually the last (cat, cap, can), so he has to read to the end of the word.
- **Real or Alien**: read a word: is it a real word (treasure) or a made-up alien word (the alien eats it)?
- **Tricky Slime**: tricky words (the, said, was) are shown and said, then he finds them among wobbly slimes.
- **Story Bridge**: tap each word of a sentence to lay a plank, cross the river, then pick the picture that matches.
- **Magic E**: tap the magic e and watch cap turn into cape, kit into kite; then find the word he hears.

**Rewards**

- Every right answer wins a **gem** that flies up to the gem counter. Every 10 gems gives a new **sticker**.
- **Daily chest**: three games a day opens it for 3 bonus gems. The flame counts days in a row.
- **My World**: each gem is one block to build with; letter blocks are free. Letter blocks (including sh, ee, oa ...) say their sound when tapped, and lining them up into a real word (c a t, sh i p) says the word and gives a bonus gem, once per word.
- **Word Book** (in My World): every word he can build, with its picture. Tap one and it is said; glowing outline blocks show where each letter goes, the next one glows, and he hears the sound to put in. Built words get a tick, and **Next word** goes on to the next one.
- **My Look**: tap the avatar on the home screen to change its shirt, hair, skin and hat. Hats like the crown unlock with gems.
- Every world has its own sky and ground (forest, desert, snow, jungle, caves, ocean, sky castle).
- Little game sounds (dings, block thuds) never play over a letter sound, and can be switched off in Parents > Tips.

The games pick the sounds and words of the world he is in most often, and repeat sounds he tends to miss.

**Parents area** (tap *Parents*, then answer a sum so children can't get in):

- **My voice**: record each sound once (grouped by world). Your voice replaces the built-in voice in every game. Recordings are trimmed and stored only on that phone.
- **Progress**: worlds open and gems in each, tricky words he knows, days played, words read and built, and which sounds he finds hard. You can open worlds here to match his school.
- **Tips**: how to use the app, a sound test, and the game-sounds switch.

It works offline after the first visit and can be added to the phone's home screen like an app.

---

## Try it on this computer

The app has to be opened through a small local web server. Double-clicking `index.html` will not work, because browsers block it.

**Easiest (Windows):** double-click **`Start Sound Play.bat`** in this folder. It opens the game in your browser. Keep the black window open while playing, and close it to stop. It needs Python, which is free from <https://www.python.org/downloads/> (tick "Add python.exe to PATH" when installing).

**Or by hand**, in a terminal inside this folder:

```
python -m http.server 8000
```

(On Windows you can also use `py -m http.server 8000`.) Then open <http://localhost:8000> in Chrome or Edge. Recording works here too, because browsers trust `localhost`.

## Put it on the phone

The phone needs to open the app from an **https** web address. That is needed for recording your voice and for installing it on the home screen. Two free ways:

**A. Netlify Drop (easiest, no account setup needed at first)**

1. Go to <https://app.netlify.com/drop>.
2. Drag this whole `sound-play` folder onto the page.
3. You get an address like `https://something.netlify.app`. Open it on the phone.
4. Phone menu → **Add to Home screen**. On iPhone, use the Share button → **Add to Home Screen**.

**B. GitHub Pages (this is set up)**

Sound Play is live at **<https://agenticterraform-design.github.io/sound-play/>**. Open it on the phone, then add it to the home screen as above. To publish changes, ask Claude Code: *"Publish my changes to the website."*

Recordings and progress are saved in the phone's browser, so record your voice **on the phone** your child uses.

## Keep improving it with Claude Code

Open this folder in Claude Code. In the Claude desktop app, use the **Code** tab and pick this folder, or run `claude` in a terminal here. `CLAUDE.md` tells Claude what the project is, how it is built and what to do next. Example requests:

- "Publish my changes to the website."
- "Add a guided Record all sounds flow so I can record every sound in one go."
- "Change the letter order to match Jolly Phonics, which his school uses."
- "Add a rhyming game."
- "Make Sound Mine repeat the letters he gets wrong more often."

## Folder map

```
Start Sound Play.bat    double-click to play on a Windows computer
index.html              page shell (sky, ground, header, gate dialog, toast)
css/app.css             all styles
js/app.js               home screen, world map, routing
js/core.js              shared state: worlds, gems, unlocking, daily chest, end-of-round chest
js/games/               the games: listen.js, letters.js, read.js, build.js, tricky.js
js/world.js             My World: build with gems, letter blocks, word bonus
js/look.js              My Look: the avatar editor
js/sfx.js               little game sounds made with Web Audio (no files)
js/fx.js                flying gems, block-break bits, confetti
js/parents.js           Parents area: My voice, Progress, Tips
js/data.js              the 8 worlds, sounds, words, tricky words, sentences, alien words (edit content here)
js/audio.js             plays clips in order; parent recordings override built-in clips
js/recorder.js          microphone recording, trimming, WAV encoding
js/storage.js           settings and progress (localStorage), recordings (IndexedDB)
js/art.js               pixel-art pictures (avatar, robot, cart, pickaxe, chest, gem)
sounds/                 built-in clips: S_<letter>.mp3, W_<word>.mp3, P_<phrase>.mp3
icons/                  app icons
manifest.webmanifest    home-screen app settings
sw.template.js, sw.js   offline support (run tools/update_sw.py after changing files)
tools/update_sw.py      refreshes the offline file list
tools/check_content.mjs checks every word against the curriculum and lists missing clips
tools/sounds/           how the built-in clips were made (make_clips.py makes any missing ones)
```
