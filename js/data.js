// All learning content lives here: the 8 worlds, graphemes (letters and letter teams), words, tricky words,
// sentences, alien (nonsense) words, and the rewards (stickers, blocks, avatar).
// Sound clips are referenced by key: "S:<sound>" (a sound), "W:<word>", "T:<sentence id>", "P:<phrase id>".
// The built-in clip for a key lives at sounds/<key with ":" -> "_">.mp3, e.g. sounds/S_sh.mp3.
// After adding content, run tools/sounds/make_clips.py so every key has a clip, then tools/update_sw.py.

/* ---------- the learning path, in the order his school teaches it ----------
   two-letter and three-letter words with single letters first, then consonant blends, then the other
   "blends" (sh ch th ng ...), then vowel teams, then magic e and other spellings. */
export const WORLDS = [
  null,
  { n: 1, name: 'Sound Meadow', icon: '🌼', biome: 'meadow', teach: 'Listening: sounds in words, rhymes, first sounds', games: ['robot', 'rhyme', 'ispy'] },
  { n: 2, name: 'Letter Forest', icon: '🌲', biome: 'forest', teach: 's a t p i n, two-letter words (at, in, it)', games: ['letters', 'hunt', 'drive', 'jump', 'craft', 'tricky', 'ispy', 'robot'] },
  { n: 3, name: 'Sunny Desert', icon: '🌵', biome: 'desert', teach: 'm d g o c k ck, short words (cat, dog)', games: ['letters', 'hunt', 'drive', 'jump', 'craft', 'tricky', 'story', 'alien'] },
  { n: 4, name: 'Snowy Peaks', icon: '⛄', biome: 'snow', teach: 'e u r h b f l, ff ll ss (bed, sun, bell)', games: ['letters', 'hunt', 'drive', 'jump', 'craft', 'tricky', 'story', 'alien'] },
  { n: 5, name: 'Blend Jungle', icon: '🌴', biome: 'jungle', teach: 'Consonant blends: fr st cl nd mp, then str spl', games: ['blend', 'drive', 'jump', 'craft', 'story', 'alien', 'tricky'] },
  { n: 6, name: 'Crystal Caves', icon: '💎', biome: 'cave', teach: 'sh ch th ng qu, and j v w x y z', games: ['letters', 'hunt', 'drive', 'jump', 'craft', 'story', 'alien', 'tricky'] },
  { n: 7, name: 'Ocean Reef', icon: '🐠', biome: 'ocean', teach: 'Vowel teams: ai ee igh oa oo ar or ur ow oi ear air er', games: ['letters', 'hunt', 'drive', 'jump', 'craft', 'story', 'alien', 'tricky', 'rhyme'] },
  { n: 8, name: 'Sky Castle', icon: '🏰', biome: 'sky', teach: 'Magic e (cake, bike) and new spellings: ay ou ie ea oy ir ue aw wh ph ew', games: ['magic', 'letters', 'hunt', 'drive', 'jump', 'story', 'alien', 'tricky'] },
];
export const LAST_WORLD = 8;
export const UNLOCK_GEMS = 15;   // gems won in a world to open the next one (about 3 rounds)

/* ---------- graphemes ----------
   grapheme, sound key, IPA (only for making placeholder clips), how the parent says it, keyword, picture, action, world, recording tip.
   A grapheme whose sound key is another grapheme shares that clip (c and k, ay and ai ...). */
const GR = [
  ['s', 's', 's', 'sss', 'snake', '🐍', 'Wiggle your hand like a snake: sss', 2, 'Hold it like a snake: sssss'],
  ['a', 'a', 'æ', 'a', 'apple', '🍎', 'Wiggle your fingers up your arm like ants', 2, 'Short, like the start of apple: a'],
  ['t', 't', 't', 't', 'tiger', '🐯', 'Tap a finger on the table: t, t, t', 2, 'Short and crisp: t (not "tuh")'],
  ['p', 'p', 'p', 'p', 'parrot', '🦜', 'Hold up a finger and puff at it like a candle: p, p, p', 2, 'A little puff of air: p (not "puh")'],
  ['i', 'i', 'ɪ', 'i', 'insect', '🐞', 'Wiggle your fingers on your nose like a tiny insect', 2, 'Short, like the start of insect: i'],
  ['n', 'n', 'n', 'nnn', 'nose', '👃', 'Arms out wide, fly like a plane: nnn', 2, 'Hold it: nnnn'],
  ['m', 'm', 'm', 'mmm', 'mango', '🥭', 'Rub your tummy: mmm, yummy mango', 3, 'Hold it: mmmm'],
  ['d', 'd', 'd', 'd', 'drum', '🥁', 'Bang a drum with both hands: d, d, d', 3, 'Short: d (not "duh")'],
  ['g', 'g', 'g', 'g', 'goat', '🐐', 'Gulp like you are drinking water: g, g, g', 3, 'Short: g (not "guh")'],
  ['o', 'o', 'ɒ', 'o', 'octopus', '🐙', 'Make a big round mouth, surprised: o!', 3, 'Short, like the start of octopus: o'],
  ['c', 'k', 'k', 'k', 'cat', '🐱', 'Click your fingers: k, k, k', 3, 'Short: k (not "kuh")'],
  ['k', 'k', 'k', 'k', 'kite', '🪁', 'Pull a kite string up high: k, k, k', 3, 'Short: k (not "kuh")'],
  ['ck', 'k', 'k', 'k', 'duck', '🦆', 'Two letters, one sound. Quack like a duck: ck, ck', 3, 'Same as c and k'],
  ['e', 'e', 'ɛ', 'e', 'egg', '🥚', 'Crack an egg on the side of a bowl: e, e, e', 4, 'Short, like the start of egg: e'],
  ['u', 'u', 'ʌ', 'u', 'umbrella', '☂️', 'Open an umbrella over your head: u, u, u', 4, 'Short, like the start of umbrella: u'],
  ['r', 'r', 'r', 'rrr', 'rocket', '🚀', 'Rev up a rocket: rrr', 4, 'Hold it: rrrr'],
  ['h', 'h', 'h', 'h', 'horse', '🐴', 'Pant like you ran very fast: h, h, h', 4, 'Just a breath: h'],
  ['b', 'b', 'b', 'b', 'ball', '⚽', 'Bounce a ball: b, b, b', 4, 'Short: b (not "buh")'],
  ['f', 'f', 'f', 'fff', 'fish', '🐟', 'Blow softly like the wind: fff', 4, 'Hold it: ffff'],
  ['l', 'l', 'l', 'lll', 'lion', '🦁', 'Lick a lollipop: lll', 4, 'Hold it: llll'],
  ['ff', 'f', 'f', 'fff', 'puff', '💨', 'Two letters, one sound. Puff out your cheeks: fff', 4, 'Same as f'],
  ['ll', 'l', 'l', 'lll', 'bell', '🔔', 'Two letters, one sound. Ring a bell: lll', 4, 'Same as l'],
  ['ss', 's', 's', 'sss', 'kiss', '💋', 'Two letters, one sound. Blow a kiss: sss', 4, 'Same as s'],
  ['j', 'j', 'dʒ', 'j', 'jam', '🫙', 'Wobble like jelly: j, j, j', 6, 'Short: j (not "juh")'],
  ['v', 'v', 'v', 'vvv', 'van', '🚐', 'Hold the wheel and drive a van: vvv', 6, 'Hold it: vvvv'],
  ['w', 'w', 'w', 'w', 'web', '🕸️', 'Blow like the wind: w, w, w', 6, 'Short: w (not "wuh")'],
  ['x', 'x', 'ks', 'ks', 'box', '📦', 'Cross your arms like an X: ks, ks', 6, 'Two sounds together: ks'],
  ['y', 'y', 'j', 'y', 'yes', '✅', 'Nod your head and say yes: y, y', 6, 'Short: y (not "yuh")'],
  ['z', 'z', 'z', 'zzz', 'zip', '🤐', 'Zip your lips like a bee: zzz', 6, 'Hold it: zzzz'],
  ['zz', 'z', 'z', 'zzz', 'buzz', '🪰', 'Two letters, one sound. Buzz like a fly: zzz', 6, 'Same as z'],
  ['qu', 'qu', 'kw', 'kw', 'queen', '👸', 'Two letters, two sounds. Quack with your hands: kw, kw', 6, 'Two sounds together: kw'],
  ['ch', 'ch', 'tʃ', 'ch', 'chick', '🐤', 'Two letters, one sound. Move your arms like a train: ch, ch, ch', 6, 'Short: ch (not "chuh")'],
  ['sh', 'sh', 'ʃ', 'shhh', 'ship', '🚢', 'Two letters, one sound. Finger on your lips: shhh', 6, 'Hold it: shhhh'],
  ['th', 'th', 'θ', 'th', 'thumb', '👍', 'Two letters, one sound. Stick your tongue out a little: th, th', 6, 'Tongue between your teeth: thhh'],
  ['ng', 'ng', 'ŋ', 'ng', 'ring', '💍', 'Two letters, one sound. Lift heavy weights: nnng', 6, 'Hold it at the back: nnng'],
  ['ai', 'ai', 'eɪ', 'ai', 'rain', '🌧️', 'Wiggle your fingers down like rain: ai', 7, 'Like the name of the letter a: ai'],
  ['ee', 'ee', 'iː', 'ee', 'tree', '🌳', 'Smile wide like a happy bee: ee', 7, 'Long: eeee'],
  ['igh', 'igh', 'aɪ', 'igh', 'night', '🌙', 'Three letters, one sound. Salute and reach up high: igh', 7, 'Like the word "eye": igh'],
  ['oa', 'oa', 'oʊ', 'oa', 'boat', '🚤', 'Rock like a boat on the sea: oa', 7, 'Like "oh": oa'],
  ['oo', 'oo', 'uː', 'oo', 'moon', '🌕', 'Point up at the moon: oooo', 7, 'Long, like in moon: oooo'],
  ['OO', 'oo2', 'ʊ', 'oo (short)', 'book', '📖', 'Open a book: oo, oo (short)', 7, 'Short, like in book: oo'],
  ['ar', 'ar', 'ɑː', 'ar', 'car', '🚗', 'Open wide like at the doctor: ar', 7, 'Like in car: ar'],
  ['or', 'or', 'ɔː', 'or', 'fork', '🍴', 'Pretend to eat with a fork: or', 7, 'Like in fork: or'],
  ['ur', 'ur', 'ɜː', 'ur', 'surf', '🏄', 'Ride a big wave: ur', 7, 'Like in surf: ur'],
  ['ow', 'ow', 'aʊ', 'ow', 'cow', '🐄', 'Pretend you bumped your toe: ow!', 7, 'Like in cow: ow'],
  ['oi', 'oi', 'ɔɪ', 'oi', 'coin', '🪙', 'Flip a coin in the air: oi', 7, 'Like in coin: oi'],
  ['ear', 'ear', 'ɪə', 'ear', 'ear', '👂', 'Three letters, one sound. Cup your ear: ear', 7, 'Like the word ear'],
  ['air', 'air', 'eə', 'air', 'hair', '💇', 'Three letters, one sound. Brush your hair: air', 7, 'Like in hair: air'],
  ['er', 'er', 'ə', 'er', 'hammer', '🔨', 'Bang a hammer: er, er', 7, 'Soft, like the end of hammer: er'],
  ['a_e', 'ai', 'eɪ', 'a-e', 'cake', '🎂', 'Magic e! Wave your wand: a-e says ai', 8, 'Same as ai'],
  ['i_e', 'igh', 'aɪ', 'i-e', 'kite', '🪁', 'Magic e! Wave your wand: i-e says igh', 8, 'Same as igh'],
  ['o_e', 'oa', 'oʊ', 'o-e', 'bone', '🦴', 'Magic e! Wave your wand: o-e says oa', 8, 'Same as oa'],
  ['u_e', 'ue', 'juː', 'u-e', 'cube', '🧊', 'Magic e! Wave your wand: u-e says ue', 8, 'Same as ue'],
  ['ay', 'ai', 'eɪ', 'ay', 'play', '🎮', 'Same sound as ai, a new spelling. Jump to play: ay!', 8, 'Same as ai'],
  ['ou', 'ow', 'aʊ', 'ou', 'cloud', '☁️', 'Same sound as ow. Point at a cloud: ou', 8, 'Same as ow'],
  ['ie', 'igh', 'aɪ', 'ie', 'pie', '🥧', 'Same sound as igh. Eat a yummy pie: ie', 8, 'Same as igh'],
  ['ea', 'ee', 'iː', 'ea', 'tea', '🍵', 'Same sound as ee. Sip your tea: ea', 8, 'Same as ee'],
  ['oy', 'oi', 'ɔɪ', 'oy', 'toy', '🧸', 'Same sound as oi. Hug a toy: oy', 8, 'Same as oi'],
  ['ir', 'ur', 'ɜː', 'ir', 'bird', '🐦', 'Same sound as ur. Flap like a bird: ir', 8, 'Same as ur'],
  ['ue', 'ue', 'juː', 'ue', 'glue', '🧴', 'Squeeze the glue: ue', 8, 'Like "you": ue'],
  ['aw', 'or', 'ɔː', 'aw', 'paw', '🐾', 'Same sound as or. Lift a paw: aw', 8, 'Same as or'],
  ['wh', 'w', 'w', 'wh', 'whale', '🐋', 'Same sound as w. Swim like a whale: wh', 8, 'Same as w'],
  ['ph', 'f', 'f', 'fff', 'phone', '📱', 'Same sound as f. Hold a phone to your ear: ph', 8, 'Same as f'],
  ['ew', 'ue', 'juː', 'ew', 'new', '🆕', 'Same sound as ue. Look, something new: ew', 8, 'Same as ue'],
];
// double letters that only appear inside words (hammer, ladder, letter, egg): same sound as one letter
const DOUBLES = { bb: 'b', dd: 'd', gg: 'g', mm: 'm', nn: 'n', pp: 'p', rr: 'r', tt: 't' };

export const G = {};
GR.forEach(([g, k, ipa, say, w, e, a, world, tip], i) => { G[g] = { g, k, ipa, say, w, e, a, world, tip, i }; });
Object.entries(DOUBLES).forEach(([g, b]) => { G[g] = { ...G[b], g, hidden: true }; });
export const L = G;                                       // older name, still used in places
export const ORDER = GR.map(x => x[0]);                   // teaching order
export const SOUND = g => 'S:' + (G[g] ? G[g].k : g);
export const show = g => (g === 'OO' ? 'oo' : g.replace('_', '-'));   // how a grapheme is written on a block
export const isVowel = g => /^[aeiou]$|_e$|^(ai|ee|igh|oa|oo|OO|ar|or|ur|ow|oi|ear|air|er|ay|ou|ie|ea|oy|ir|ue|aw|ew)$/.test(g);
export const graphemesUpTo = n => ORDER.filter(g => G[g].world <= n);
export const graphemesOf = n => ORDER.filter(g => G[g].world === n);

/** Spell a list of graphemes as letters: magic e goes after the next sound (c a_e k -> cake). */
export function spell(gs) {
  let out = '', e = false;
  gs.forEach(g => { if (g.endsWith('_e')) { out += g[0]; e = true; } else { out += show(g); if (e) { out += 'e'; e = false; } } });
  return out;
}

/* ---------- words ----------
   "word|sounds|picture" per world. An empty picture means the word is read, not pictured.
   Words are taught in their world and reviewed later. */
const WL = {
  2: 'pants|p a n t s|👖 at|a t| an|a n| in|i n|📥 it|i t| tap|t a p|🚰 nap|n a p|😴 pan|p a n|🍳 pin|p i n|📌 tin|t i n|🥫 sit|s i t| sip|s i p|🥤 pit|p i t|🕳️ ant|a n t|🐜 sat|s a t| pat|p a t| tip|t i p| nip|n i p| tan|t a n|',
  3: 'sad|s a d|😢 mad|m a d|😠 kick|k i ck|⚽ pop|p o p|🎈 pack|p a ck|🎒 mom|m o m|👩 mint|m i n t|🌿 cop|c o p|👮 tick|t i ck|✔️ am|a m| on|o n| man|m a n|👨 map|m a p|🗺️ mat|m a t| dad|d a d| dog|d o g|🐶 dig|d i g|⛏️ dot|d o t|🔵 pig|p i g|🐷 pot|p o t|🍲 cat|c a t|🐱 cap|c a p|🧢 kid|k i d|🧒 kit|k i t|🧰 tag|t a g|🏷️ sock|s o ck|🧦 mop|m o p|🧹 top|t o p|🔝 sick|s i ck|🤒 can|c a n| sack|s a ck|🛍️ cot|c o t| pick|p i ck|',
  4: 'elf|e l f|🧝 puff|p u ff|💨 pill|p i ll|💊 lock|l o ck|🔒 rock|r o ck|🪨 luck|l u ck|🍀 lick|l i ck|👅 hop|h o p|🐇 bag|b a g|👜 cab|c a b|🚕 bin|b i n|🗑️ pup|p u p|🐕 ram|r a m|🐏 fog|f o g|🌫️ big|b i g| get|g e t| let|l e t| had|h a d| did|d i d| fit|f i t| lot|l o t| him|h i m| up|u p|⬆️ us|u s| if|i f| bed|b e d|🛏️ hen|h e n|🐔 sun|s u n|☀️ bus|b u s|🚌 cup|c u p|☕ pen|p e n|🖊️ bat|b a t|🦇 hat|h a t|🎩 nut|n u t|🥜 rat|r a t|🐀 bug|b u g|🐛 duck|d u ck|🦆 leg|l e g|🦵 hot|h o t|🔥 net|n e t|🥅 ten|t e n|🔟 red|r e d|🔴 log|l o g|🪵 bell|b e ll|🔔 doll|d o ll|🪆 hill|h i ll|⛰️ kiss|k i ss|💋 fan|f a n|🪭 run|r u n|🏃 hug|h u g|🤗 egg|e gg|🥚 hut|h u t|🛖 cub|c u b|🐻 fun|f u n| mud|m u d| bib|b i b| rug|r u g| off|o ff| mess|m e ss| fell|f e ll| not|n o t| bun|b u n| cut|c u t|✂️',
  5: 'snack|s n a ck|🍪 black|b l a ck|⚫ camp|c a m p|🏕️ trap|t r a p|🪤 mask|m a s k|🎭 list|l i s t|📋 fist|f i s t|✊ golf|g o l f|⛳ film|f i l m|🎞️ grin|g r i n|😁 clip|c l i p|📎 plus|p l u s|➕ rocket|r o ck e t|🚀 hotdog|h o t d o g|🌭 laptop|l a p t o p|💻 sunset|s u n s e t|🌇 helmet|h e l m e t|⛑️ magnet|m a g n e t|🧲 muffin|m u ff i n|🧁 cactus|c a c t u s|🌵 bucket|b u ck e t|🪣 ticket|t i ck e t|🎟️ comet|c o m e t|☄️ basket|b a s k e t|🧺 rabbit|r a bb i t|🐰 frog|f r o g|🐸 crab|c r a b|🦀 drum|d r u m|🥁 flag|f l a g|🚩 stop|s t o p|🛑 sled|s l e d|🛷 plug|p l u g|🔌 clock|c l o ck|⏰ truck|t r u ck|🚚 dress|d r e ss|👗 brick|b r i ck|🧱 tent|t e n t|⛺ milk|m i l k|🥛 hand|h a n d|✋ lamp|l a m p|🪔 nest|n e s t|🪺 gift|g i f t|🎁 sand|s a n d|🏖️ plant|p l a n t|🌱 clap|c l a p|👏 drip|d r i p|💧 step|s t e p| spot|s p o t| crisp|c r i s p| belt|b e l t| desk|d e s k| trip|t r i p| grab|g r a b| snap|s n a p| spin|s p i n| frost|f r o s t| pond|p o n d| help|h e l p| slid|s l i d| glob|g l o b| strap|s t r a p| strip|s t r i p| scrap|s c r a p| split|s p l i t| sprint|s p r i n t|',
  6: 'chess|ch e ss|♟️ lunch|l u n ch|🍱 cash|c a sh|💵 math|m a th|➗ sing|s i ng|🎤 vest|v e s t|🦺 win|w i n|🏆 yum|y u m|😋 chop|ch o p|🪓 shelf|sh e l f|📚 ship|sh i p|🚢 shop|sh o p|🛒 fish|f i sh|🐟 dish|d i sh|🍽️ shell|sh e ll|🐚 chip|ch i p|🍟 chick|ch i ck|🐤 bath|b a th|🛁 ring|r i ng|💍 king|k i ng|👑 wing|w i ng|🪽 song|s o ng|🎵 jam|j a m|🫙 jet|j e t|✈️ van|v a n|🚐 web|w e b|🕸️ box|b o x|📦 fox|f o x|🦊 zip|z i p|🤐 quiz|qu i z|❓ yes|y e s|✅ shrimp|sh r i m p|🦐 chimp|ch i m p|🐒 crash|c r a sh|💥 brush|b r u sh|🪥 splash|s p l a sh|💦 twin|t w i n|👯 chin|ch i n| much|m u ch| thin|th i n| path|p a th| long|l o ng| vet|v e t| wig|w i g| six|s i x|6️⃣ yell|y e ll| buzz|b u zz| quack|qu a ck| rich|r i ch| shed|sh e d| shut|sh u t| moth|m o th| swing|s w i ng| chest|ch e s t| fresh|f r e sh| jump|j u m p|',
  7: 'nail|n ai l|💅 chain|ch ai n|⛓️ jeep|j ee p|🚙 teeth|t ee th|🦷 pool|p oo l|🏊 wool|w OO l|🧶 card|c ar d|🃏 scarf|s c ar f|🧣 dart|d ar t|🎯 torch|t or ch|🔦 burger|b ur g er|🍔 flower|f l ow er|🌸 tower|t ow er|🗼 point|p oi n t|👉 toilet|t oi l e t|🚽 rain|r ai n|🌧️ snail|s n ai l|🐌 train|t r ai n|🚆 mail|m ai l|📬 paint|p ai n t|🎨 bee|b ee|🐝 tree|t r ee|🌳 feet|f ee t|👣 sheep|sh ee p|🐑 queen|qu ee n|👸 green|g r ee n|🟢 night|n igh t|🌙 light|l igh t|💡 boat|b oa t|🚤 goat|g oa t|🐐 coat|c oa t|🧥 soap|s oa p|🧼 toast|t oa s t|🍞 road|r oa d|🛣️ moon|m oo n|🌕 spoon|s p oo n|🥄 zoo|z oo|🦓 boot|b oo t|👢 book|b OO k|📖 foot|f OO t|🦶 look|l OO k|👀 cook|c OO k|🧑‍🍳 hook|h OO k|🪝 car|c ar|🚗 star|s t ar|⭐ jar|j ar|🍯 shark|sh ar k|🦈 farm|f ar m|🚜 park|p ar k|🏞️ arm|ar m|💪 fork|f or k|🍴 corn|c or n|🌽 horn|h or n|📯 storm|s t or m|⛈️ surf|s ur f|🏄 church|ch ur ch|⛪ hurt|h ur t|🤕 cow|c ow|🐄 owl|ow l|🦉 town|t ow n|🏘️ down|d ow n|⬇️ clown|c l ow n|🤡 coin|c oi n|🪙 oil|oi l|🛢️ ear|ear|👂 beard|b ear d|🧔 hair|h air|💇 chair|ch air|🪑 fair|f air|🎡 letter|l e tt er|✉️ hammer|h a mm er|🔨 ladder|l a dd er|🪜 butter|b u tt er|🧈 winter|w i n t er|❄️ silver|s i l v er|🥈 tail|t ai l| high|h igh| food|f oo d| roof|r oo f| wood|w OO d| fur|f ur| turn|t ur n| soil|s oi l| boil|b oi l| near|n ear| far|f ar| deep|d ee p| swim|s w i m| look|l OO k|',
  8: 'grapes|g r a_e p s|🍇 skate|s k a_e t|⛸️ game|g a_e m|🎲 wave|w a_e v|👋 dive|d i_e v|🤿 nine|n i_e n|9️⃣ rope|r o_e p|🪢 couch|c ou ch|🛋️ seal|s ea l|🦭 meat|m ea t|🍖 first|f ir s t|🥇 draw|d r aw|✏️ yawn|y aw n|🥱 white|wh i_e t|⚪ jewel|j ew e l|💎 news|n ew s|📰 cake|c a_e k|🎂 cape|c a_e p|🦸 snake|s n a_e k|🐍 lake|l a_e k| gate|g a_e t| tape|t a_e p|📼 cane|c a_e n|🦯 bike|b i_e k|🚲 kite|k i_e t|🪁 five|f i_e v| slide|s l i_e d|🛝 smile|s m i_e l|😊 pine|p i_e n|🌲 ride|r i_e d| rose|r o_e s|🌹 bone|b o_e n|🦴 cone|c o_e n|🍦 home|h o_e m|🏠 nose|n o_e s|👃 note|n o_e t|📝 globe|g l o_e b|🌍 cube|c u_e b|🧊 tube|t u_e b|🧪 cute|c u_e t|🥰 flute|f l u_e t|🪈 ate|a_e t| make|m a_e k| play|p l ay|🎮 tray|t r ay| day|d ay| hay|h ay| cloud|c l ou d|☁️ mouth|m ou th|👄 shout|sh ou t|📢 loud|l ou d|🔊 count|c ou n t| pie|p ie|🥧 tie|t ie|👔 sea|s ea|🌊 leaf|l ea f|🍃 tea|t ea|🍵 peach|p ea ch|🍑 beach|b ea ch| boy|b oy|👦 toy|t oy|🧸 bird|b ir d|🐦 girl|g ir l|👧 shirt|sh ir t|👕 glue|g l ue|🧴 blue|b l ue| saw|s aw|🪚 paw|p aw|🐾 claw|c l aw| straw|s t r aw| whale|wh a_e l|🐋 wheel|wh ee l|🛞 phone|ph o_e n|📱 dolphin|d o l ph i n|🐬 screw|s c r ew|🔩 new|n ew|🆕 chew|ch ew| crew|c r ew|',
};
export const WORDS = [];
const seen = new Set();
Object.entries(WL).forEach(([world, s]) => {
  // "w|g|e w|g|e ...": the picture and the next word share one field, split at the last space
  const t = s.trim().split('|'); let w = t[0].trim();
  for (let i = 1; i < t.length && w; i += 2) {
    const gs = t[i].trim().split(' '), rest = (t[i + 1] || '').trim(), sp = rest.lastIndexOf(' '), last = i + 1 >= t.length - 1;
    const e = last ? rest : sp < 0 ? '' : rest.slice(0, sp);
    if (!seen.has(w)) { seen.add(w); WORDS.push({ w, g: gs, e, r: !!e, world: +world, split: gs.some(x => x.includes('_')) }); }
    w = last ? '' : sp < 0 ? rest : rest.slice(sp + 1);
  }
});
// keyword words used in Letter Sounds (they need a clip, but they are not reading words)
export const KEYWORDS = [...new Set(GR.map(x => x[4]))];
export const wordsUpTo = n => WORDS.filter(w => w.world <= n);
export const wordsOf = n => WORDS.filter(w => w.world === n);
export const word = w => WORDS.find(x => x.w === w);

/* Magic e: the e jumps on the end and the vowel says its name. [short word, magic-e word] */
export const MAGIC = [['cap', 'cape'], ['kit', 'kite'], ['pin', 'pine'], ['cub', 'cube'], ['tap', 'tape'], ['not', 'note'], ['can', 'cane'], ['cut', 'cute'], ['slid', 'slide'], ['glob', 'globe']];

/* ---------- tricky words: cannot be sounded out yet, so they are learned by sight ---------- */
const TR = { 2: 'I the is', 3: 'to no go into', 4: 'he she we me be was my', 5: 'you they all are her said', 6: 'have like so do some come', 7: 'were there little one out what when oh', 8: 'their people could where who again any many' };
export const TRICKY = [];
Object.entries(TR).forEach(([world, s]) => s.split(' ').forEach(w => TRICKY.push({ w, world: +world })));
export const trickyUpTo = n => TRICKY.filter(t => t.world <= n);

/* ---------- sentences for Story Bridge: decodable at their world, with a picture ---------- */
const SN = {
  3: ['A cat on a mat.|🐱', 'The dog is in a pit.|🐶🕳️', 'I can dig.|⛏️', 'A pig in a cap.|🐷🧢', 'The cat can nap.|🐱😴', 'Dad has a map.|🗺️'],
  4: ['The red hen is in the pen.|🐔', 'A bug is on a cup.|🐛☕', 'The sun is hot.|☀️🔥', 'A rat ran up a log.|🐀🪵', 'We get on the bus.|🚌', 'He has a big hat.|🎩', 'The duck is in the mud.|🦆'],
  5: ['A frog on a log.|🐸🪵', 'The crab is on the sand.|🦀🏖️', 'Stop the truck!|🛑🚚', 'I hit the drum.|🥁', 'Mum has a gift.|🎁', 'The tent is big.|⛺', 'A plant in a pot.|🌱🍲'],
  6: ['A fish in a dish.|🐟🍽️', 'The king has a ring.|👑💍', 'A fox in a box.|🦊📦', 'The ship is big.|🚢', 'Six chicks in a shed.|🐤🐤', 'Zip up the bag.|🤐', 'The chimp can swing.|🐒'],
  7: ['A goat in the rain.|🐐🌧️', 'The moon is up at night.|🌕🌙', 'A bee on a tree.|🐝🌳', 'The car is far.|🚗', 'A cow and an owl.|🐄🦉', 'Look at the boat!|👀🚤', 'The shark can swim.|🦈'],
  8: ['A snake ate the cake!|🐍🎂', 'I ride my bike home.|🚲🏠', 'The boy has a toy.|👦🧸', 'A whale in the sea.|🐋🌊', 'The bird is blue.|🐦', 'The cow is loud.|🐄🔊', 'The kite is up high.|🪁'],
};
export const SENTENCES = [];
Object.entries(SN).forEach(([world, list]) => list.forEach((s, i) => {
  const [t, e] = s.split('|');
  SENTENCES.push({ id: `s${world}${i}`, t, e, world: +world, words: t.replace(/[.!?]/g, '').split(' ') });
}));
export const sentencesUpTo = n => SENTENCES.filter(s => s.world <= n);

/* ---------- alien words (not real words) for Real or Alien: read by sounding out ---------- */
const AL = {
  3: 'p i d|m i p|g a n|k o m|n o p|s i g|p i m|g o p|t i d|s o g|d a p|n i d',
  4: 'b e m|l u t|h i b|f e p|r u d|n e l|b u p|h e g|l o m|f i p|r e b|g u b',
  5: 'b l a p|t r i n|s t i p|f r o d|c l e m|s n a t|d r i b|p l o n|g l e p|b r o m|n u s t|p e l k',
  6: 'sh o m|ch u t|th i p|v o p|j e b|w u x|z a n|qu i m|y e d|ch a b|sh e ck|th u b',
  7: 'f ee p|t oa k|n air|j ar b|v ee k|d oi l|k ur p|m ow t|v oo n|sh oa p|z oo k|g or p',
  8: 'b a_e p|k i_e s|l o_e m|f u_e t|t ay|j ir t|b l aw|ph e p|wh i d|v ew|m oy|z ou d',
};
export const ALIENS = [];
Object.entries(AL).forEach(([world, s]) => s.split('|').forEach(g => { const gs = g.split(' '); ALIENS.push({ w: spell(gs), g: gs, world: +world }); }));
export const aliensUpTo = n => ALIENS.filter(a => a.world <= n);

/* ---------- short spoken phrases ---------- */
export const PHRASES = {
  yes: 'Yes!', oops: 'Oops, listen again.', try: 'Try again.', like: 'like',
  read: 'You read it!', hooray: 'Hooray! Great job!', sticker: 'Hooray! You got a new sticker!',
  rhyme: 'Which one rhymes?', starts: 'Which picture starts with this sound?', find: 'Find the word.',
  realq: 'Real word, or alien word?', real: 'Real word!', alien: 'Alien word!', magic: 'Tap the magic e!',
  world: 'A new world is open!', chest: 'You opened the daily chest!', bridge: 'Read the words to build the bridge.',
  pick: 'Which picture matches?', jump: 'The floor is lava! Jump on the right word.', book: 'Pick a word to build!', glow: 'Tap the glowing block.', bstart: 'Which blend starts the word?', bend: 'Which blend ends the word?',
};

// One recording slot per distinct sound, in teaching order (c, k and ck share "S:k"; ay shares "S:ai" ...).
export const SOUND_SLOTS = [];
ORDER.forEach(g => {
  const key = SOUND(g), s = SOUND_SLOTS.find(x => x.key === key);
  if (s) s.letter += ' ' + show(g); else SOUND_SLOTS.push({ key, letter: show(g), info: G[g] });
});

/* ---------- rewards ---------- */
export const STICKERS = ['🦁', '🐼', '🦒', '🐘', '🦄', '🐬', '🦋', '🐢', '🦉', '🐙', '🦕', '🐝', '🦖', '🐧', '🦊', '🐨', '🐳', '🦩', '🐯', '🐸'];
export const CONFETTI = ['#e8463b', '#2f72f0', '#12935a', '#7d4ff0', '#e06f0a', '#ffcc33', '#3fd6e6'];

// My World blocks. "need" = gems earned (all time) before the block unlocks. c = colours for the break particles.
export const BLOCKS = [
  { id: 'grass', name: 'Grass', need: 0, c: ['#5dbb3f', '#8b5a2b'] },
  { id: 'dirt', name: 'Dirt', need: 0, c: ['#8b5a2b', '#6b4220'] },
  { id: 'stone', name: 'Stone', need: 0, c: ['#8e939c', '#6d717a'] },
  { id: 'wood', name: 'Wood', need: 0, c: ['#b98546', '#8a5f2c'] },
  { id: 'leaves', name: 'Leaves', need: 0, c: ['#3f9b35', '#2c7426'] },
  { id: 'sand', name: 'Sand', need: 5, c: ['#ead58f', '#cdb46a'] },
  { id: 'snow', name: 'Snow', need: 10, c: ['#ffffff', '#dbe9f5'] },
  { id: 'water', name: 'Water', need: 15, c: ['#3a7bdc', '#6aa8f0'] },
  { id: 'glass', name: 'Glass', need: 25, c: ['#cdeffc', '#ffffff'] },
  { id: 'brick', name: 'Brick', need: 40, c: ['#b5452f', '#d9c7b3'] },
  { id: 'gold', name: 'Gold', need: 60, c: ['#ffcc33', '#e0a000'] },
  { id: 'gem', name: 'Gem', need: 90, c: ['#4ee6f0', '#1fa8c4'] },
  { id: 'lamp', name: 'Lamp', need: 120, c: ['#ffe27a', '#ffb800'] },
  { id: 'rainbow', name: 'Rainbow', need: 150, c: ['#e8463b', '#ffd84d', '#5dbb3f', '#2f72f0', '#7d4ff0'] },
];

// The child's blocky avatar. Hats unlock with gems earned (all time).
export const SKINS = ['#f6d2b0', '#e0a97c', '#c68b59', '#9a6338', '#6b4226'];
export const HAIRS = ['#1c1410', '#5a3418', '#c98a2c', '#b8402a', '#3a64d8', '#2fbf71'];
export const SHIRTS = ['#2f72f0', '#e8463b', '#12935a', '#7d4ff0', '#e06f0a', '#ffcc33', '#3fd6e6', '#ff6fb5', '#2a2a33'];
export const PANTS = ['#2b3a77', '#3d6fb6', '#2a2a33', '#6b4a2b', '#2f6b3a'];
export const HATS = [
  { id: 'none', name: 'No hat', need: 0 }, { id: 'cap', name: 'Cap', need: 0 }, { id: 'phones', name: 'Headphones', need: 0 },
  { id: 'shades', name: 'Sunglasses', need: 10 }, { id: 'crown', name: 'Crown', need: 30 }, { id: 'wizard', name: 'Wizard hat', need: 60 },
];
export const AVATAR_DEFAULT = { skin: '#c68b59', hair: '#1c1410', shirt: '#2f72f0', pants: '#2b3a77', hat: 'cap' };

/* ---------- fallback text when a clip is missing (the phone's own voice, if any) ---------- */
const SOUND_TEXT = { a: 'ah', e: 'eh', i: 'ih', o: 'aw', u: 'uh', s: 'sss', t: 'tuh', p: 'puh', n: 'nnn', m: 'mmm', d: 'duh', g: 'guh', k: 'kuh', r: 'rrr', h: 'huh', b: 'buh', f: 'fff', l: 'lll', j: 'juh', v: 'vvv', w: 'wuh', x: 'ks', y: 'yuh', z: 'zzz', qu: 'kw', ch: 'ch', sh: 'shh', th: 'th', ng: 'ng', ai: 'ay', ee: 'ee', igh: 'eye', oa: 'oh', oo: 'oo', oo2: 'oo', ar: 'ar', or: 'or', ur: 'er', ow: 'ow', oi: 'oy', ear: 'ear', air: 'air', er: 'uh', ue: 'you' };
export function textOf(key) {
  const t = key[0], v = key.slice(2);
  if (t === 'S') return SOUND_TEXT[v] || v;
  if (t === 'P') return PHRASES[v] || '';
  if (t === 'T') { const s = SENTENCES.find(x => x.id === v); return s ? s.t : ''; }
  return v;
}
