// Pixel-art pictures for the block world, kept as SVG strings so CSS can animate them.
// Most are drawn with pix(): each character in a row is one pixel, '.' is empty, and a palette maps characters
// to colours. A colour can be a CSS variable (the avatar uses --skin, --hair, --shirt and --pants).
import { AVATAR_DEFAULT } from './data.js';

function rects(rows, pal, ox = 0, oy = 0) {
  let out = '';
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length;) {
      const c = r[x]; let n = 1;
      while (r[x + n] === c) n++;
      const col = pal[c];
      if (col) out += `<rect x="${x + ox}" y="${y + oy}" width="${n}" height="1" ${col[0] === '#' ? `fill="${col}"` : `style="fill:${col}"`}/>`;
      x += n;
    }
  });
  return out;
}
const svg = (vb, body, cls = '', style = '') => `<svg${cls ? ` class="${cls}"` : ''} viewBox="${vb}" shape-rendering="crispEdges"${style ? ` style="${style}"` : ''} aria-hidden="true">${body}</svg>`;
export const pix = (rows, pal, cls) => svg(`0 0 ${Math.max(...rows.map(r => r.length))} ${rows.length}`, rects(rows, pal), cls);

// tiny repeatable random numbers, so textures look the same every time
const seeded = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const texRows = (w, h, seed, fn) => { const r = seeded(seed); return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => fn(x, y, r)).join('')); };

/** Pixel speckle texture laid over every block. Set once on :root as --tex. */
export function makeTextures() {
  const r = seeded(11); let s = '';
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = r();
    if (v < 0.2) s += `<rect x='${x}' y='${y}' width='1' height='1' fill='%23fff' fill-opacity='.14'/>`;
    else if (v > 0.78) s += `<rect x='${x}' y='${y}' width='1' height='1' fill='%23000' fill-opacity='.11'/>`;
  }
  document.documentElement.style.setProperty('--tex', `url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'>${s}</svg>")`);
}

/* ---------- gem (the reward) ---------- */
export const GEM = pix([
  '..kkkkkkkk..',
  '.kwwccccddk.',
  'kwwccccccddk',
  'kccccccccddk',
  '.kccccccddk.',
  '..kccccddk..',
  '...kccddk...',
  '....kddk....',
  '.....kk.....',
], { k: '#0d4f5c', w: '#ffffff', c: '#4ee6f0', d: '#1fa8c4' }, 'gem');

/* ---------- the child's avatar ---------- */
const AV_BODY = [
  '..hhhhhhhh..',
  '..hhhhhhhh..',
  '..hssssssh..',
  '..swessews..',
  '..swessews..',
  '..smssssms..',
  '..ssmmmmss..',
  '..ssssssss..',
  'tttttttttttt',
  'tttttttttttt',
  'tttttttttttt',
  'ssttttttttss',
  'ssttttttttss',
  'ssttttttttss',
  'ssttttttttss',
  'ssTTTTTTTTss',
  '..ppppqqqq..',
  '..ppppqqqq..',
  '..ppppqqqq..',
  '..ppppqqqq..',
  '..ppppqqqq..',
  '..ppppqqqq..',
  '..oooooooo..',
  '..oooooooo..',
];
const AV_PAL = {
  h: 'var(--hair)', s: 'var(--skin)', w: '#ffffff', e: '#1d1630', m: '#7a2b2b',
  t: 'var(--shirt)', T: 'color-mix(in srgb,var(--shirt) 70%,#000)',
  p: 'var(--pants)', q: 'color-mix(in srgb,var(--pants) 78%,#000)', o: '#3a2b25',
};
// Hats are drawn on a 12 x 30 canvas where the head starts at row 6.
const HAT_ROWS = {
  none: [],
  cap: ['', '', '', '...cccccc...', '..cccccccc..', '..cccccccc..', '..ccccccCCCC'],
  phones: ['', '', '', '', '...kkkkkk...', '..k......k..', '.k........k.', '.k........k.', '.k........k.', '.rr......rr.', '.rr......rr.', '.rr......rr.'],
  shades: ['', '', '', '', '', '', '', '', '', '..kkkkkkkk..', '..kkk..kkk..'],
  crown: ['', '', '..y..yy..y..', '..yy.yy.yy..', '..yyyyyyyy..', '..yryyyyry..', '..YYYYYYYY..'],
  wizard: ['......p.....', '.....pp.....', '.....ppp....', '....ppypp...', '....ppppp...', '...ppppppp..', '.PPPPPPPPPP.'],
};
const HAT_PAL = { c: '#e8463b', C: '#b8322a', k: '#2a2a33', r: '#e8463b', y: '#ffcc33', Y: '#e0a000', p: '#7d4ff0', P: '#5a32c8' };
const avStyle = a => `--skin:${a.skin};--hair:${a.hair};--shirt:${a.shirt};--pants:${a.pants}`;

/** Full avatar. crop = how many rows to show from the top (16 shows just the head and hat). */
export function avatarSVG(a = AVATAR_DEFAULT, cls = 'ava', crop = 30) {
  return svg(`0 0 12 ${crop}`, rects(AV_BODY, AV_PAL, 0, 6) + rects(HAT_ROWS[a.hat] || [], HAT_PAL), cls, avStyle(a));
}

/* ---------- mine cart, with the avatar riding in it ---------- */
const CART = [
  'kkkkkkkkkkkkkkkkkkkk',
  'kllllllllllllllllllk',
  'kggggggggggggggggggk',
  '.kgggrggggggggrgggk.',
  '.kggggggggggggggggk.',
  '.kggggggggggggggggk.',
  '..kddddddddddddddk..',
  '..kkkkkkkkkkkkkkkk..',
  '...kwwk......kwwk...',
  '....kk........kk....',
];
const CART_PAL = { k: '#2a2a33', l: '#d2d5de', g: '#8d93a3', r: '#5d6272', d: '#6b7080', w: '#50535e' };
export function cartSVG(a = AVATAR_DEFAULT) {
  return svg('0 0 20 25', rects(AV_BODY.slice(0, 10), AV_PAL, 4, 6) + rects(HAT_ROWS[a.hat] || [], HAT_PAL, 4, 0) + rects(CART, CART_PAL, 0, 15), 'cart', avStyle(a));
}

/* ---------- the robot (Robot Talk). .bulb and .mouth animate while it talks ---------- */
export const ROBOT = `<svg class="robot" viewBox="0 0 32 36" shape-rendering="crispEdges" aria-hidden="true">
<rect x="6" y="34" width="20" height="2" fill="#000" opacity=".15"/>
<rect x="15" y="3" width="2" height="4" fill="#3b3360"/>
<rect class="bulb" x="13" y="0" width="6" height="4" fill="#e8463b"/><rect x="14" y="1" width="2" height="1" fill="#fff" opacity=".7"/>
<rect x="2" y="10" width="3" height="7" fill="#e06f0a"/><rect x="27" y="10" width="3" height="7" fill="#e06f0a"/>
<rect x="5" y="7" width="22" height="14" fill="#2f72f0"/><rect x="5" y="7" width="22" height="2" fill="#fff" opacity=".22"/><rect x="5" y="19" width="22" height="2" fill="#000" opacity=".18"/>
<rect x="8" y="10" width="16" height="8" fill="#dff0ff"/>
<rect x="11" y="12" width="3" height="3" fill="#231b3a"/><rect x="18" y="12" width="3" height="3" fill="#231b3a"/>
<rect x="11" y="12" width="1" height="1" fill="#fff"/><rect x="18" y="12" width="1" height="1" fill="#fff"/>
<rect class="mouth" x="13" y="16" width="6" height="1" fill="#e8463b"/>
<rect x="14" y="21" width="4" height="2" fill="#3b3360"/>
<rect x="3" y="23" width="4" height="8" fill="#0e7a4a"/><rect x="25" y="23" width="4" height="8" fill="#0e7a4a"/>
<rect x="3" y="29" width="4" height="2" fill="#3b3360"/><rect x="25" y="29" width="4" height="2" fill="#3b3360"/>
<rect x="8" y="23" width="16" height="9" fill="#12935a"/><rect x="8" y="23" width="16" height="1" fill="#fff" opacity=".2"/>
<rect class="chest" x="14" y="25" width="4" height="3" fill="#ffd84d"/>
<rect x="10" y="32" width="4" height="2" fill="#0e7a4a"/><rect x="18" y="32" width="4" height="2" fill="#0e7a4a"/>
</svg>`;

/* ---------- pickaxe (Sound Mine) ---------- */
export const PICK = pix([
  '....kkkkkkkk....',
  '..kkwccccccckk..',
  '.kcckkkhhkkkcck.',
  'kcck..khhk..kcck',
  'kck...khhk...kck',
  'kk....khhk....kk',
  '......khhk......',
  '......khhk......',
  '......khHk......',
  '......khhk......',
  '......khhk......',
  '......khHk......',
  '......khhk......',
  '......khhk......',
  '......khhk......',
  '......kkkk......',
], { k: '#2a2230', c: '#6fe3ef', w: '#e6feff', h: '#a86b32', H: '#7d4d22' }, 'pick');

/** Ore speckles drawn over a stone block, in the block's colour (currentColor). */
export const ORE = `<svg class="specks" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${[[1, 1], [5, 2], [11, 1], [14, 5], [1, 7], [13, 10], [3, 13], [8, 14], [12, 13], [0, 11], [9, 4]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2" height="2" fill="currentColor"/><rect x="${x}" y="${y}" width="1" height="1" fill="#fff" fill-opacity=".5"/>`).join('')}</svg>`;

/* ---------- grass block (My World) ---------- */
export const GRASS = pix(texRows(16, 16, 7, (x, y, r) => (y < 3 ? (r() < 0.22 ? 'G' : 'g') : y === 3 ? (r() < 0.5 ? 'g' : 'd') : y === 4 && r() < 0.2 ? 'g' : r() < 0.16 ? 'D' : 'd')),
  { g: '#5dbb3f', G: '#7fd65a', d: '#8b5a2b', D: '#6b4220' }, 'grassblk');

/* ---------- treasure chest (end of a round). The lid opens with CSS ---------- */
const CH_PAL = { k: '#4a2c14', b: '#b8763a', B: '#9a5f2b', g: '#ffcc33', y: '#ffe58a', c: '#4ee6f0' };
export const CHEST = svg('0 -8 16 18',
  `<g class="loot">${rects(['...yg..cc..gy...', '..gyyg.ccc.gyyg.'], CH_PAL, 0, 2)}</g>` +
  `<g class="base">${rects(['kkkkkkkyykkkkkkk', 'kgbbbbbyybbbbbgk', 'kgbbbbbbbbbbbbgk', 'kgbbbbbbbbbbbbgk', 'kgBBBBBBBBBBBBgk', 'kkkkkkkkkkkkkkkk'], CH_PAL, 0, 4)}</g>` +
  `<g class="lid">${rects(['.kkkkkkkkkkkkkk.', 'kbbbbbbbbbbbbbbk', 'kgbbbbbbbbbbbbgk', 'kgBBBBBBBBBBBBgk'], CH_PAL)}</g>`, 'chestsvg');

/* ---------- sky ---------- */
export const CLOUD = pix(['....wwww........', '..wwwwwwww..ww..', '.wwwwwwwwwwwwww.', 'wwwwwwwwwwwwwwww', '.ssssssssssssss.'], { w: '#ffffff', s: '#dcefff' });

/* ---------- small icons (unchanged from before) ---------- */
export const SPK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4.2v14.4l-5-4.2h-4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.3 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;

export const MIC = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8.5 21.5h7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;

export const STOP = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>`;

export const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>`;
