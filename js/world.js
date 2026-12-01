// My World: a little block world he builds with the gems he earns in the games.
// Every gem earned (all time) = one block to place; mining a block gives it back.
// Letter blocks say their sound when tapped. Lining letters up left to right into a real word
// says the word, and the first time each word is made it gives a bonus gem.
import { L, SOUND, WORDS, BLOCKS, show, graphemesUpTo } from './data.js';
import { PICK, GEM, GRASS } from './art.js';
import { sayList } from './audio.js';
import { store } from './storage.js';
import { sfx } from './sfx.js';
import { burst, kick } from './fx.js';

export const COLS = 7, ROWS = 8;
const FREE = 6;                       // blocks to start with before any gems
const LETTER_COLS = ['#e8463b', '#2f72f0', '#12935a', '#7d4ff0', '#e06f0a'];
let ctx = null, cells = null, sel = 'grass', mode = 'build';

const isL = c => !!c && c.startsWith('L:');
function load() {
  const w = store.get('world', null);
  if (Array.isArray(w) && w.length === COLS * ROWS) return w;
  const a = Array(COLS * ROWS).fill('');
  for (let x = 0; x < COLS; x++) a[(ROWS - 1) * COLS + x] = 'grass';   // free ground row
  return a;
}
const save = () => store.set('world', cells);
const used = () => cells.filter(Boolean).length - COLS;
const left = () => Math.max(0, ctx.stars() + FREE - used());
const letters = () => graphemesUpTo(ctx.world()).filter(g => !L[g].hidden && !g.includes('_'));
const colorsOf = id => (isL(id) ? [LETTER_COLS[L[id.slice(2)].i % 5], '#ffffff'] : (BLOCKS.find(b => b.id === id) || BLOCKS[0]).c);

function cellHTML(c, i) {
  if (!c) return `<button class="cell e" data-cell="${i}" aria-label="Empty"></button>`;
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
  ctx = c || ctx; cells = load();
  const bl = BLOCKS.find(b => b.id === sel);
  if (bl && ctx.stars() < bl.need) sel = 'grass';
  ctx.screen(`<section class="world">
    <div class="wtop">
      <span class="wleft" id="wleft" aria-label="Blocks you can place">${GRASS}<b id="wn">${left()}</b></span>
      <div class="modes" role="group" aria-label="Tool">
        <button class="mode${mode === 'build' ? ' on' : ''}" data-wmode="build" aria-pressed="${mode === 'build'}">${GRASS}<span>Build</span></button>
        <button class="mode${mode === 'mine' ? ' on' : ''}" data-wmode="mine" aria-pressed="${mode === 'mine'}">${PICK}<span>Mine</span></button>
      </div>
    </div>
    <div class="wgrid${mode === 'mine' ? ' mining' : ''}" id="wgrid" style="--cols:${COLS}">${cells.map(cellHTML).join('')}</div>
    <p class="wmsg" id="wmsg">Put letters in a row to make a word!</p>
    <div id="pals">${paletteHTML()}</div>
  </section>`);
}

function paint(i) { const el = document.querySelector(`[data-cell="${i}"]`); if (el) el.outerHTML = cellHTML(cells[i], i); return document.querySelector(`[data-cell="${i}"]`); }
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
  for (let k = best.from; k <= best.to; k++) { const el = document.querySelector(`[data-cell="${y * COLS + k}"]`); if (el) { kick(el, 'glow'); els.push(el); } }
  sayList([...best.g.map(SOUND), 'W:' + best.w], 90);
  const found = store.get('found', []);
  if (!found.includes(best.w)) {
    store.set('found', [...found, best.w]);
    msg(`<span class="big">${best.e}</span> You made <b class="abc">${best.w}</b>! Bonus gem!`);
    ctx.addStar(els[Math.floor(els.length / 2)]); ctx.confetti(); updateLeft();
  } else msg(`<span class="big">${best.e}</span> <b class="abc">${best.w}</b>!`);
  return true;
}

function tapCell(i, el) {
  const cur = cells[i];
  if (mode === 'mine') {
    if (!cur) return;
    burst(el, colorsOf(cur)); sfx.crack();
    cells[i] = ''; save(); paint(i); updateLeft(); return;
  }
  if (isL(cur)) { kick(el, 'bump'); sayList([SOUND(cur.slice(2))], 0); return; }
  if (cur === sel) { kick(el, 'bump'); return; }
  if (!cur && left() <= 0) {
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
function setMode(m) {
  mode = m;
  document.querySelectorAll('[data-wmode]').forEach(x => { const on = x.dataset.wmode === m; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  const g = document.getElementById('wgrid'); if (g) g.classList.toggle('mining', m === 'mine');
  msg(m === 'mine' ? 'Tap a block to mine it. You get it back!' : 'Pick a block, then tap the sky to build.');
}
