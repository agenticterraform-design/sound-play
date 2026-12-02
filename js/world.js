// My World: a little block world he builds with the gems he earns in the games.
// Every gem earned (all time) = one block to place; mining a block gives it back. Letter blocks are free.
// Letter blocks say their sound when tapped. Lining letters up left to right into a real word
// says the word, and the first time each word is made it gives a bonus gem.
// Word Book: a list of every word he can build. Tapping one starts a guided build: outline blocks
// show where each letter goes, the next one glows, and he hears the sound to put in.
import { L, SOUND, WORDS, WORLDS, BLOCKS, show, graphemesUpTo } from './data.js';
import { PICK, GEM, GRASS } from './art.js';
import { sayList } from './audio.js';
import { store } from './storage.js';
import { sfx } from './sfx.js';
import { burst, kick } from './fx.js';

export const COLS = 7, ROWS = 8;
const FREE = 6;                       // blocks to start with before any gems
const LETTER_COLS = ['#e8463b', '#2f72f0', '#12935a', '#7d4ff0', '#e06f0a'];
let ctx = null, cells = null, sel = 'grass', mode = 'build';
let guide = null;                     // guided build: { w, cells: [cell index per sound], k: next sound }

const isL = c => !!c && c.startsWith('L:');
function load() {
  const w = store.get('world', null);
  if (Array.isArray(w) && w.length === COLS * ROWS) return w;
  const a = Array(COLS * ROWS).fill('');
  for (let x = 0; x < COLS; x++) a[(ROWS - 1) * COLS + x] = 'grass';   // free ground row
  return a;
}
const save = () => store.set('world', cells);
const used = () => cells.filter(c => c && !isL(c)).length - COLS;       // letter blocks are free
const left = () => Math.max(0, ctx.stars() + FREE - used());
const upTo = () => Math.max(2, ctx.world());                            // World 1 has no letters yet: use World 2's
const letters = () => graphemesUpTo(upTo()).filter(g => !L[g].hidden && !g.includes('_'));
// easiest first: by world, then by number of sounds (at, in, ... before pants)
const buildable = () => WORDS.filter(w => !w.split && w.world <= upTo()).sort((a, b) => a.world - b.world || a.g.length - b.g.length);
const colorsOf = id => (isL(id) ? [LETTER_COLS[L[id.slice(2)].i % 5], '#ffffff'] : (BLOCKS.find(b => b.id === id) || BLOCKS[0]).c);
const cellEl = i => document.querySelector(`[data-cell="${i}"]`);

function cellHTML(c, i) {
  if (!c) {
    const k = guide ? guide.cells.indexOf(i) : -1;
    if (k >= 0 && k >= guide.k) {                                          // an outline block: a letter still to put here
      const p = show(guide.w.g[k]);
      return `<button class="cell e ghost${k === guide.k ? ' next' : ''}${p.length > 2 ? ' three' : p.length > 1 ? ' two' : ''}" data-cell="${i}" aria-label="Put ${p} here">${p}</button>`;
    }
    return `<button class="cell e" data-cell="${i}" aria-label="Empty"></button>`;
  }
  if (isL(c)) { const l = c.slice(2); return `<button class="cell blk c${L[l].i % 5}${show(l).length > 1 ? ' two' : ''}" data-cell="${i}" aria-label="Sound ${show(l)}">${show(l)}</button>`; }
  return `<button class="cell bk b-${c}" data-cell="${i}" aria-label="${c}"></button>`;
}
function paletteHTML() {
  const g = ctx.stars();
  const blocks = BLOCKS.map(b => {
    const lock = g < b.need;
    return `<button class="pb bk b-${b.id}${sel === b.id ? ' sel' : ''}${lock ? ' locked' : ''}" data-wblk="${b.id}" aria-label="${b.name}${lock ? `, unlocks at ${b.need} gems` : ''}">${lock ? `<span class="lk">${GEM}${b.need}</span>` : ''}</button>`;
  }).join('');
  const ls = letters().map(l => `<button class="pb blk c${L[l].i % 5}${sel === 'L:' + l ? ' sel' : ''}" data-wblk="L:${l}" aria-label="Sound ${show(l)}">${show(l)}</button>`).join('');
  return `<div class="pal">${blocks}</div><div class="pal">${ls}</div>`;
}

export function openWorld(c) {
  ctx = c || ctx; cells = load(); guide = null;
  const bl = BLOCKS.find(b => b.id === sel);
  if (bl && ctx.stars() < bl.need) sel = 'grass';
  const none = !store.get('found', []).length;
  ctx.screen(`<section class="world">
    <div class="wtop">
      <span class="wleft" id="wleft" aria-label="Blocks you can place">${GRASS}<b id="wn">${left()}</b></span>
      <button class="mode book${none ? ' hint' : ''}" data-wbook="1" aria-label="Word book: pick a word to build"><span class="bi" aria-hidden="true">📖</span><span>Words</span></button>
      <div class="modes" role="group" aria-label="Tool">
        <button class="mode${mode === 'build' ? ' on' : ''}" data-wmode="build" aria-pressed="${mode === 'build'}">${GRASS}<span>Build</span></button>
        <button class="mode${mode === 'mine' ? ' on' : ''}" data-wmode="mine" aria-pressed="${mode === 'mine'}">${PICK}<span>Mine</span></button>
      </div>
    </div>
    <div class="wgrid${mode === 'mine' ? ' mining' : ''}" id="wgrid" style="--cols:${COLS}">${cells.map(cellHTML).join('')}</div>
    <p class="wmsg" id="wmsg">Tap <b>📖 Words</b> to build a word!</p>
    <div id="pals">${paletteHTML()}</div>
    <div class="wbook" id="wbook" hidden></div>
  </section>`);
}

function paint(i) { const el = cellEl(i); if (el) el.outerHTML = cellHTML(cells[i], i); return cellEl(i); }
function updateLeft() { const n = document.getElementById('wn'); if (n) n.textContent = left(); }
function msg(t) { const m = document.getElementById('wmsg'); if (m) { m.innerHTML = t; kick(m, 'pop'); } }

/** After a letter goes down, look along its row for a real word that uses it. */
function checkWord(i) {
  const y = Math.floor(i / COLS), x = i % COLS, row = cells.slice(y * COLS, y * COLS + COLS);
  let a = x, b = x;
  while (a > 0 && isL(row[a - 1])) a--;
  while (b < COLS - 1 && isL(row[b + 1])) b++;
  let best = null;
  for (let s = a; s <= x; s++) for (let e = b; e >= x; e--) {
    const w = row.slice(s, e + 1).map(c => show(c.slice(2))).join(''), hit = WORDS.find(o => o.w === w && !o.split);
    if (hit && (!best || w.length > best.w.length)) best = { ...hit, from: s, to: e };
  }
  if (!best) return false;
  const els = [];
  for (let k = best.from; k <= best.to; k++) { const el = cellEl(y * COLS + k); if (el) { kick(el, 'glow'); els.push(el); } }
  sayList([...best.g.map(SOUND), 'W:' + best.w], 90);
  const found = store.get('found', []);
  if (!found.includes(best.w)) {
    store.set('found', [...found, best.w]);
    msg(`<span class="big">${best.e}</span> You made <b class="abc">${best.w}</b>! Bonus gem!`);
    ctx.addStar(els[Math.floor(els.length / 2)]); ctx.confetti(); updateLeft();
    const bk = document.querySelector('.mode.book'); if (bk) bk.classList.remove('hint');
  } else msg(`<span class="big">${best.e}</span> <b class="abc">${best.w}</b>!`);
  return true;
}

/* ---------- Word Book and guided building ---------- */
function bookHTML() {
  const found = new Set(store.get('found', [])), list = buildable(), groups = {};
  list.forEach(w => (groups[w.world] = groups[w.world] || []).push(w));
  const got = list.filter(w => found.has(w.w)).length;
  return `<div class="wbhead"><b>📖 Word Book</b><span class="wbcount"><span class="nn">${got}</span> / <span class="nn">${list.length}</span> built</span>
      <button class="wbx" data-wbookx="1" aria-label="Close the word book">✕</button></div>
    <p class="wbtip">Tap a word, then put its letters in the glowing blocks.</p>
    ${Object.entries(groups).map(([n, ws]) => `<h4>${WORLDS[n].icon} ${WORLDS[n].name}</h4>
      <div class="wbgrid">${ws.map(w => `<button class="wcard${found.has(w.w) ? ' got' : ''}" data-wbuild="${w.w}" aria-label="Build ${w.w}"><span class="e">${w.e || '🔤'}</span><b class="abc">${w.w}</b></button>`).join('')}</div>`).join('')}`;
}
function openBook() {
  const b = document.getElementById('wbook'); if (!b) return;
  b.innerHTML = bookHTML(); b.hidden = false; b.scrollTop = 0;
  sayList(['P:book'], 0);
}
function closeBook() { const b = document.getElementById('wbook'); if (b) b.hidden = true; }

/** Where a word of n blocks fits: the lowest row with n empty cells in a row (as central as possible),
 *  not touching other letters, so the finished word is read on its own. */
function findSpot(n) {
  const xs = [...Array(COLS - n + 1).keys()].sort((a, b) => Math.abs(a + n / 2 - COLS / 2) - Math.abs(b + n / 2 - COLS / 2));
  for (let y = ROWS - 2; y >= 0; y--) for (const x of xs) {
    const r = y * COLS;
    if ([...Array(n).keys()].some(k => cells[r + x + k])) continue;
    if (x > 0 && isL(cells[r + x - 1])) continue;
    if (x + n < COLS && isL(cells[r + x + n])) continue;
    return r + x;
  }
  return -1;
}
function wantLetter() {
  document.querySelectorAll('.pb.want').forEach(x => x.classList.remove('want'));
  if (!guide) return;
  const id = 'L:' + guide.w.g[guide.k], pb = document.querySelector(`.pb[data-wblk="${id}"]`);
  sel = id; document.querySelectorAll('.pb.sel').forEach(x => x.classList.remove('sel'));
  if (pb) { pb.classList.add('want', 'sel'); try { pb.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch (e) { /* old browsers */ } }
}
function startGuide(w) {
  stopGuide();
  const spot = findSpot(w.g.length);
  if (spot < 0) { sfx.boop(); msg(`No room for <b class="abc">${w.w}</b>. Tap Mine and clear some blocks first!`); return; }
  if (mode !== 'build') setMode('build', true);
  guide = { w, cells: w.g.map((_, k) => spot + k), k: 0 };
  guide.cells.forEach(paint); wantLetter();
  msg(`<span class="big">${w.e || '🔤'}</span> Build <b class="abc">${w.w}</b>: tap the glowing block! <button class="wstop" data-wstop="1" aria-label="Stop building this word">✕</button>`);
  const first = !store.get('guided', false); store.set('guided', true);
  sayList(['W:' + w.w, ...(first ? ['P:glow'] : []), SOUND(w.g[0])], 450);
}
function stopGuide() {
  if (!guide) return;
  const rest = guide.cells.slice(guide.k); guide = null; rest.forEach(paint); wantLetter();
}
/** A tap on an empty cell during a guided build. */
function guideTap(i) {
  const want = guide.cells[guide.k], g = guide.w.g[guide.k];
  if (i !== want) { kick(cellEl(want), 'bump'); sayList([SOUND(g)], 0); return; }
  cells[i] = 'L:' + g; save(); sfx.place(); guide.k++;
  kick(paint(i), 'drop'); updateLeft();
  if (guide.k >= guide.cells.length) {                 // the last letter: the word is finished
    const w = guide.w; guide = null; wantLetter();
    if (!checkWord(i)) { sayList([...w.g.map(SOUND), 'W:' + w.w], 90); msg(`<span class="big">${w.e}</span> <b class="abc">${w.w}</b>!`); }
    const m = document.getElementById('wmsg');
    if (m) m.insertAdjacentHTML('beforeend', ` <button class="wnext" data-wnext="1">Next word ▶</button>`);
    return;
  }
  paint(guide.cells[guide.k]); wantLetter();
  sayList([SOUND(g), SOUND(guide.w.g[guide.k])], 450);   // the sound he put in, then the next one to find
}
function nextWord() {
  const found = new Set(store.get('found', [])), list = buildable();
  const w = list.find(x => !found.has(x.w)) || list[Math.floor(Math.random() * list.length)];
  if (w) startGuide(w);
}

function tapCell(i, el) {
  const cur = cells[i];
  if (mode === 'mine') {
    if (!cur) return;
    burst(el, colorsOf(cur)); sfx.crack();
    cells[i] = ''; save(); paint(i); updateLeft(); return;
  }
  if (isL(cur)) { kick(el, 'bump'); sayList([SOUND(cur.slice(2))], 0); return; }
  if (guide) {                                         // building a word: an empty cell goes to the guide, any other cell points at the glowing block
    if (!cur) { guideTap(i); return; }
    kick(cellEl(guide.cells[guide.k]), 'bump'); sayList([SOUND(guide.w.g[guide.k])], 0); return;
  }
  if (cur === sel) { kick(el, 'bump'); return; }
  if (!cur && !isL(sel) && left() <= 0) {
    sfx.boop(); kick(document.getElementById('wleft'), 'nope');
    msg(`Out of blocks! Play a game to win more ${GEM}`); return;
  }
  cells[i] = sel; save(); sfx.place();
  const n = paint(i); kick(n, 'drop'); updateLeft();
  if (isL(sel)) { if (!checkWord(i)) sayList([SOUND(sel.slice(2))], 0); }
}

/** Returns true when the tap belonged to My World. */
export function handleWorldClick(b) {
  const d = b.dataset;
  if (d.cell !== undefined) { tapCell(+d.cell, b); return true; }
  if (d.wbook) { sfx.tick(); openBook(); return true; }
  if (d.wbookx) { closeBook(); return true; }
  if (d.wbuild) { closeBook(); const w = WORDS.find(x => x.w === d.wbuild); if (w) startGuide(w); return true; }
  if (d.wstop) { stopGuide(); msg('Tap <b>📖 Words</b> to build a word!'); return true; }
  if (d.wnext) { nextWord(); return true; }
  if (d.wblk) {
    const bl = BLOCKS.find(x => x.id === d.wblk);
    if (bl && ctx.stars() < bl.need) { sfx.boop(); kick(b, 'nope'); msg(`${bl.name} opens at ${bl.need} ${GEM}. You have ${ctx.stars()}.`); return true; }
    sel = d.wblk; if (mode !== 'build') setMode('build');
    document.querySelectorAll('.pb.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sfx.tick();
    if (isL(sel)) sayList([SOUND(sel.slice(2))], 0);
    return true;
  }
  if (d.wmode) { setMode(d.wmode); sfx.tick(); return true; }
  return false;
}
function setMode(m, quiet) {
  mode = m;
  if (m === 'mine') stopGuide();
  document.querySelectorAll('[data-wmode]').forEach(x => { const on = x.dataset.wmode === m; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  const g = document.getElementById('wgrid'); if (g) g.classList.toggle('mining', m === 'mine');
  if (!quiet) msg(m === 'mine' ? 'Tap a block to mine it. You get it back!' : 'Pick a block, then tap the sky to build.');
}
