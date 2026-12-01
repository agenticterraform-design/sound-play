// Shared state and helpers for every screen and game: worlds, gems, unlocking, the daily chest, the end-of-round chest.
// Games register themselves with register({ id, name, sub, tint, art, start, click }); app.js routes taps to them.
import { WORLDS, LAST_WORLD, UNLOCK_GEMS, G, SOUND, show, STICKERS, CONFETTI } from './data.js';
import { GEM, GRASS, CHEST, avatarSVG } from './art.js';
import { sayList } from './audio.js';
import { store, getStats } from './storage.js';
import { leaveParents } from './parents.js';
import { getAvatar } from './look.js';
import { sfx } from './sfx.js';
import { flyGem, burst, confetti, kick } from './fx.js';

export const $ = s => document.querySelector(s);
export const $$ = s => [...document.querySelectorAll(s)];
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = a => a[Math.floor(Math.random() * a.length)];
const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* ---------- state (gems are stored as "stars" so older progress carries over) ---------- */
const oldLevel = store.get('level', 0);   // before worlds: level 1-3 -> worlds 2-4
export const st = {
  stars: store.get('stars', 0),
  open: store.get('open', oldLevel ? oldLevel + 1 : 1),          // highest world he can enter
  world: store.get('world_now', oldLevel ? oldLevel + 1 : 1),    // world he is playing in
  wg: store.get('wg', {}),                                       // gems won in each world
  daily: store.get('daily', { day: '', rounds: 0, got: false }),
  streak: store.get('streak', { last: '', n: 0 }),
  opened: 0,                                                     // a world just opened (shown on the chest screen)
};
export function save() { ['stars', 'open', 'wg', 'daily', 'streak'].forEach(k => store.set(k, st[k])); store.set('world_now', st.world); }
export const W = () => WORLDS[st.world];
/** The content level games draw from: the listening world uses simple words from worlds 2 to 4. */
export const cw = () => (st.world === 1 ? 4 : st.world);
export function setWorld(n) { st.world = Math.max(1, Math.min(st.open, n)); save(); document.documentElement.dataset.biome = W().biome; }
export function openUpTo(n) { st.open = Math.max(1, Math.min(LAST_WORLD, n)); if (st.world > st.open) st.world = st.open; save(); }

/* ---------- games ---------- */
export const games = {};
export const register = g => { games[g.id] = g; };
export let current = null;          // id of the game being played
export const setCurrent = id => { current = id; };

/* ---------- screens. gen changes on every screen, so async steps from an old screen can tell they are stale ---------- */
export let gen = 0;
let cleanups = [];
export const onLeave = fn => cleanups.push(fn);
export function screen(html, isHome) {
  gen++; cleanups.forEach(f => { try { f(); } catch (e) { /* ignore */ } }); cleanups = [];
  leaveParents();
  $('#homeBtn').hidden = !!isHome;
  $('.bar').classList.toggle('ingame', !isHome);
  const v = $('#view'); v.innerHTML = html; v.scrollTop = 0;
}

/* ---------- gems ---------- */
const pill = () => $('#starPill');
export const showStars = () => { $('#starCount').textContent = st.stars; };
/** One more gem. It flies from the thing he tapped to the gem counter, then dings. Opens the next world when earned. */
export function addStar(from) {
  st.stars++; st.wg[st.world] = (st.wg[st.world] || 0) + 1;
  if (st.world === st.open && st.open < LAST_WORLD && st.wg[st.world] >= UNLOCK_GEMS) { st.open++; st.opened = st.open; }
  save();
  flyGem(from, pill(), () => { showStars(); kick(pill(), 'pop'); sfx.coin(); });
}
export const worldGems = n => st.wg[n] || 0;

/* ---------- daily chest: 3 rounds a day opens it (3 bonus gems); a streak counts days in a row ---------- */
export const DAILY = 3;
export function dailyNow() { if (st.daily.day !== today()) st.daily = { day: today(), rounds: 0, got: false }; return st.daily; }
export function markDay() {
  const t = today(), y = today(new Date(Date.now() - 864e5));
  if (st.streak.last !== t) { st.streak = { last: t, n: st.streak.last === y ? st.streak.n + 1 : 1 }; save(); }
}

/* ---------- small building blocks ---------- */
export const tint = g => 'c' + ((G[g] ? G[g].i : 0) % 5);
export const sizeCls = t => (t.length > 2 ? ' three' : t.length > 1 ? ' two' : '');
export const dots = i => `<div class="dots" aria-label="Turn ${i + 1} of 5">${[0, 1, 2, 3, 4].map(k => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>`;
export const markDot = i => { const d = $$('.dots i')[i]; if (d) d.classList.add('done'); };
export const wkey = w => 'W:' + (w === 'I' ? 'I' : w.toLowerCase());

/** Letter tiles for a list of graphemes. Magic e is split: a_e becomes an "a" tile and an "e" tile that share a colour. */
export function tiles(gs, attr = 'data-tile', cls = 'blk tile') {
  const out = []; let pend = null;
  gs.forEach((g, i) => {
    if (g.endsWith('_e')) { out.push({ t: g[0], i, g, split: 1 }); pend = { t: 'e', i, g, split: 2 }; return; }
    out.push({ t: show(g), i, g }); if (pend) { out.push(pend); pend = null; }
  });
  return out.map(x => `<button class="${cls} ${tint(x.g)}${sizeCls(x.t)}${x.split ? ' split s' + x.split : ''}" ${attr}="${x.i}" aria-label="Sound ${show(x.g)}">${x.t}</button>`).join('');
}

/** Pick items with weights: the current world counts more, and so do sounds he often misses. */
export function weighted(items, wf) {
  const ws = items.map(x => Math.max(0.01, wf(x))), tot = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
export function missRate(g) { const r = getStats().letters[g]; return r && r.ok + r.miss >= 2 ? r.miss / (r.ok + r.miss) : 0; }
/** Weight for a word: words of the world being played are 3x, and words with tricky sounds a bit more. */
export const wordWeight = w => (w.world === cw() ? 3 : 1) + Math.max(...w.g.map(missRate)) * 2;
/** n different items, weighted, with no repeats. */
export function draw(items, n, wf) { const pool = [...items], out = []; while (out.length < n && pool.length) { const x = weighted(pool, wf); out.push(x); pool.splice(pool.indexOf(x), 1); } return out; }
/** Like draw, but repeats items when there are fewer than n (never the same one twice in a row). */
export function drawN(items, n, wf) { let out = []; while (out.length < n && items.length) { const more = draw(items, n - out.length, wf); if (out.length && more[0] === out[out.length - 1] && more.length > 1) more.push(more.shift()); out = out.concat(more); } return out; }

/** Say a word sound by sound, then the whole word (used after he reads something). */
export const blendKeys = gs => gs.map(SOUND);

/* ---------- end of a round: a treasure chest ---------- */
export function done(score) {
  const before = Math.floor((st.stars - score) / 10);
  const d = dailyNow(); let daily = false;
  d.rounds++; if (d.rounds >= DAILY && !d.got) { d.got = true; daily = true; }
  if (daily) { st.stars += 3; st.wg[st.world] = (st.wg[st.world] || 0) + 3; }
  save();
  const after = Math.floor(st.stars / 10);
  const ns = after > before ? STICKERS[(after - 1) % STICKERS.length] : null;
  const opened = st.opened; st.opened = 0;
  screen(`<section class="game done">
   <div class="treasure"><div class="chest" id="chest">${CHEST}</div><div class="cheer">${avatarSVG(getAvatar())}</div></div>
   <h2>Hooray!</h2>
   <p class="got">${GEM}<b>+${score + (daily ? 3 : 0)}</b></p>
   ${daily ? `<div class="newst daily">Daily chest! <b>+3</b> ${GEM}</div>` : ''}
   ${ns ? `<div class="newst">New sticker!<span>${ns}</span></div>` : ''}
   ${opened ? `<div class="newworld"><span class="wicon">${WORLDS[opened].icon}</span><div><b>New world open!</b><span>${WORLDS[opened].name}</span></div></div>` : ''}
   <div class="row">
     ${opened ? `<button class="btn" style="--c:var(--grape)" data-goworld="${opened}">Go there!</button>` : `<button class="btn" style="--c:var(--green)" data-act="replay">Play again</button>`}
     <button class="btn" style="--c:var(--orange)" data-go="world">${GRASS} Build!</button>
     <button class="btn ghost" data-act="home">Home</button>
   </div></section>`);
  confetti(CONFETTI); sfx.fanfare();
  sayList([opened ? 'P:world' : daily ? 'P:chest' : ns ? 'P:sticker' : 'P:hooray'], 0);
  showStars();
  const g = gen; setTimeout(() => { if (g === gen) burst($('#chest'), ['#4ee6f0', '#ffcc33', '#ffffff', '#1fa8c4'], 22); }, 750);
}
