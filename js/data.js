// All learning content lives here: letters, words, levels, stickers.
// Sound clips are referenced by key: "S:<letter>" (letter sound), "W:<word>", "P:<phrase id>".
// Built-in clip for a key lives at sounds/<key with ":" -> "_">.mp3, e.g. sounds/S_s.mp3.

// letter, fallback voice text, sound shown to the parent, keyword, picture, action, level, recording tip
export const LETTERS = [
  ['s', 'sss', 'sss', 'snake', '🐍', 'Wiggle your hand like a snake: sss', 1, 'Hold it like a snake: sssss'],
  ['a', 'ah', 'a', 'apple', '🍎', 'Wiggle your fingers up your arm like ants', 1, 'Short, like the start of apple: a'],
  ['t', 'tuh', 't', 'tiger', '🐯', 'Tap a finger on the table: t, t, t', 1, 'Short and crisp: t (not "tuh")'],
  ['i', 'ih', 'i', 'insect', '🐞', 'Wiggle your fingers on your nose like a tiny insect', 1, 'Short, like the start of insect: i'],
  ['p', 'puh', 'p', 'parrot', '🦜', 'Hold up a finger and puff at it like a candle: p, p, p', 1, 'A little puff of air: p (not "puh")'],
  ['n', 'nnn', 'nnn', 'nose', '👃', 'Arms out wide, fly like a plane: nnn', 1, 'Hold it: nnnn'],
  ['m', 'mmm', 'mmm', 'mango', '🥭', 'Rub your tummy: mmm, yummy mango', 2, 'Hold it: mmmm'],
  ['d', 'duh', 'd', 'drum', '🥁', 'Bang a drum with both hands: d, d, d', 2, 'Short: d (not "duh")'],
  ['g', 'guh', 'g', 'goat', '🐐', 'Gulp like you are drinking water: g, g, g', 2, 'Short: g (not "guh")'],
  ['o', 'aw', 'o', 'octopus', '🐙', 'Make a big round mouth, surprised: o!', 2, 'Short, like the start of octopus: o'],
  ['c', 'kuh', 'k', 'cat', '🐱', 'Click your fingers: k, k, k', 2, 'Short: k (not "kuh")'],
  ['k', 'kuh', 'k', 'kite', '🪁', 'Pull a kite string up high: k, k, k', 2, 'Short: k (not "kuh")'],
  ['e', 'eh', 'e', 'egg', '🥚', 'Crack an egg on the side of a bowl: e, e, e', 3, 'Short, like the start of egg: e'],
  ['u', 'uh', 'u', 'umbrella', '☂️', 'Open an umbrella over your head: u, u, u', 3, 'Short, like the start of umbrella: u'],
  ['r', 'rrr', 'rrr', 'rocket', '🚀', 'Rev up a rocket: rrr', 3, 'Hold it: rrrr'],
  ['h', 'huh', 'h', 'horse', '🐴', 'Pant like you ran very fast: h, h, h', 3, 'Just a breath: h'],
  ['b', 'buh', 'b', 'ball', '⚽', 'Bounce a ball: b, b, b', 3, 'Short: b (not "buh")'],
  ['f', 'fff', 'fff', 'fish', '🐟', 'Blow softly like the wind: fff', 3, 'Hold it: ffff'],
  ['l', 'lll', 'lll', 'lion', '🦁', 'Lick a lollipop: lll', 3, 'Hold it: llll'],
];

export const L = {};
LETTERS.forEach(([l, v, s, w, e, a, lv, tip], i) => { L[l] = { l, v, s, w, e, a, lv, tip, i }; });
export const ORDER = LETTERS.map(x => x[0]);

// c, k and ck share one sound clip.
export const SOUND = g => 'S:' + (g === 'ck' || g === 'c' ? 'k' : g);
const lvOf = g => (g === 'ck' ? 2 : L[g].lv);

// word, sounds (graphemes), picture, clear enough to use as a Robot Talk picture
export const WORDS = [
  ['pin', 'p i n', '📌', 1], ['tap', 't a p', '🚰', 1], ['nap', 'n a p', '😴', 0], ['pan', 'p a n', '🍳', 1],
  ['tin', 't i n', '🥫', 0], ['sit', 's i t', '🪑', 0], ['ant', 'a n t', '🐜', 1], ['sip', 's i p', '🥤', 0],
  ['cat', 'c a t', '🐱', 1], ['dog', 'd o g', '🐶', 1], ['map', 'm a p', '🗺️', 1], ['pig', 'p i g', '🐷', 1],
  ['cap', 'c a p', '🧢', 1], ['pot', 'p o t', '🍲', 1], ['kid', 'k i d', '🧒', 0], ['dig', 'd i g', '⛏️', 0],
  ['man', 'm a n', '👨', 1], ['dot', 'd o t', '🔵', 0], ['sock', 's o ck', '🧦', 1], ['tag', 't a g', '🏷️', 0],
  ['bed', 'b e d', '🛏️', 1], ['hen', 'h e n', '🐔', 1], ['sun', 's u n', '☀️', 1], ['bus', 'b u s', '🚌', 1],
  ['cup', 'c u p', '☕', 1], ['pen', 'p e n', '🖊️', 1], ['bat', 'b a t', '🦇', 1], ['hat', 'h a t', '🎩', 1],
  ['nut', 'n u t', '🥜', 1], ['rat', 'r a t', '🐀', 1], ['bug', 'b u g', '🐛', 1], ['duck', 'd u ck', '🦆', 1],
  ['leg', 'l e g', '🦵', 1], ['hot', 'h o t', '🔥', 0], ['net', 'n e t', '🥅', 1], ['ten', 't e n', '🔟', 1],
  ['red', 'r e d', '🔴', 1], ['log', 'l o g', '🪵', 1], ['frog', 'f r o g', '🐸', 1], ['crab', 'c r a b', '🦀', 1],
  ['drum', 'd r u m', '🥁', 1],
].map(([w, g, e, r]) => { const gs = g.split(' '); return { w, g: gs, e, r: !!r, lv: Math.max(...gs.map(lvOf)) }; });

export const LEVELS = ['s a t i p n', '+ m d g o c k', '+ e u r h b f l'];

export const PHRASES = {
  yes: 'Yes!', oops: 'Oops! Listen again.', try: 'Try again.', like: 'like',
  read: 'You read it!', hooray: 'Hooray! Great job!', sticker: 'Hooray! You got a new sticker!',
};

// One recording slot per distinct letter sound (c and k share "S:k").
export const SOUND_SLOTS = ORDER.filter(l => l !== 'c').map(l => ({
  key: SOUND(l), letter: l === 'k' ? 'c k' : l, info: L[l],
}));

export const STICKERS = ['🦁', '🐼', '🦒', '🐘', '🦄', '🐬', '🦋', '🐢', '🦉', '🐙', '🦕', '🐝'];
export const CONFETTI = ['#e8463b', '#2f72f0', '#12935a', '#7d4ff0', '#e06f0a', '#ffcc33', '#3fd6e6'];

// My World blocks. "need" = gems earned (all time) before the block unlocks. c = colours for the break particles.
export const BLOCKS = [
  { id: 'grass', name: 'Grass', need: 0, c: ['#5dbb3f', '#8b5a2b'] },
  { id: 'dirt', name: 'Dirt', need: 0, c: ['#8b5a2b', '#6b4220'] },
  { id: 'stone', name: 'Stone', need: 0, c: ['#8e939c', '#6d717a'] },
  { id: 'wood', name: 'Wood', need: 0, c: ['#b98546', '#8a5f2c'] },
  { id: 'leaves', name: 'Leaves', need: 0, c: ['#3f9b35', '#2c7426'] },
  { id: 'sand', name: 'Sand', need: 5, c: ['#ead58f', '#cdb46a'] },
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

// Fallback text if a clip is missing (used with the phone's own voice, if any).
export function textOf(key) {
  const t = key[0], v = key.slice(2);
  return t === 'S' ? L[v].v : t === 'P' ? PHRASES[v] : v;
}
