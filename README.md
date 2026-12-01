# Sound Play

Phonics games for a 5-year-old learning to read English, set in a bright block world (an original pixel-art look made for a child who loves block-building games). The child hears sounds, learns letters, reads and builds his first words, and spends the gems he wins building his own little world. A parent can record their own voice for every letter sound.

**Games, in teaching order**

1. **Robot Talk**: a robot says a word in pieces ("c-a-t") and the child taps the matching picture. Ears first, no letters yet.
2. **Letter Sounds**: tap a letter block to hear its sound and a picture word, with an action to do together.
3. **Sound Mine**: hear a sound and mine the stone block with that letter. The right block breaks into bits.
4. **Ride & Read**: ride a mine cart over the letters of a word, then zoom to read it.
5. **Word Craft**: hear a word and put its letters into the crafting slots in order. Tap a slot to hear the sound it needs.

**Rewards**

- Every right answer wins a **gem** that flies up to the gem counter. Every 10 gems gives a new **sticker**.
- **My World**: each gem is one block to build with. Letter blocks say their sound when tapped, and lining letters up into a real word (like c a t) says the word and gives a bonus gem, once per word. New blocks (water, glass, gold, lamp, rainbow) unlock as he earns more gems.
- **My Look**: tap the avatar on the home screen to change its shirt, hair, skin and hat. Hats like the crown unlock with gems. The avatar rides the cart and cheers at the end of each round.
- Little game sounds (dings, block thuds) play on top. They never play over a letter sound, and can be switched off in Parents > Tips.

There are three letter levels (s a t i p n, then m d g o c k, then e u r h b f l).

**Parents area** (tap *Parents*, then answer a sum so children can't get in):

- **My voice**: record each letter sound once. Your voice replaces the built-in voice in every game. Recordings are trimmed and stored only on that phone.
- **Progress**: days played, words read and built, and which letters he finds hard in Sound Mine.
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
js/app.js               home screen, the five games, routing, gems and stickers
js/world.js             My World: build with gems, letter blocks, word bonus
js/look.js              My Look: the avatar editor
js/sfx.js               little game sounds made with Web Audio (no files)
js/fx.js                flying gems, block-break bits, confetti
js/parents.js           Parents area: My voice, Progress, Tips
js/data.js              letters, words, levels, phrases, blocks, avatar options (edit content here)
js/audio.js             plays clips in order; parent recordings override built-in clips
js/recorder.js          microphone recording, trimming, WAV encoding
js/storage.js           settings and progress (localStorage), recordings (IndexedDB)
js/art.js               pixel-art pictures (avatar, robot, cart, pickaxe, chest, gem)
sounds/                 built-in clips: S_<letter>.mp3, W_<word>.mp3, P_<phrase>.mp3
icons/                  app icons
manifest.webmanifest    home-screen app settings
sw.template.js, sw.js   offline support (run tools/update_sw.py after changing files)
tools/update_sw.py      refreshes the offline file list
tools/sounds/           how the built-in clips were generated
```
