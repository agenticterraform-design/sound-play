// Sound Play: home screen, world map, routing. The games live in js/games/ and register themselves in core.js.
import { WORLDS, LAST_WORLD, UNLOCK_GEMS, STICKERS, CONFETTI } from './data.js';
import { GEM, GRASS, CLOUD, avatarSVG, makeTextures } from './art.js';
import { sayList, stopAll, initAudio, loadOwnVoices } from './audio.js';
import { markPlayed } from './storage.js';
import { openParents, handleParentsClick } from './parents.js';
import { openWorld, handleWorldClick } from './world.js';
import { openLook, handleLookClick, getAvatar } from './look.js';
import { sfx, unlockSfx } from './sfx.js';
import { confetti, kick } from './fx.js';
import { $, $$, shuffle, st, W, screen, games, current, setCurrent, setWorld, openUpTo, addStar, showStars, worldGems, dailyNow, DAILY, markDay } from './core.js';
import './games/listen.js';
import './games/letters.js';
import './games/read.js';
import './games/build.js';
import './games/tricky.js';
import './games/jump.js';

const view = $('#view');
let lastGame = null;

/* ---------- home: the current world and its games ---------- */
export function home() {
  stopAll(); setCurrent(null);
  const w = W(), n = Math.floor(st.stars / 10), inBar = st.stars % 10, d = dailyNow();
  const have = Array.from({ length: n }, (_, i) => STICKERS[i % STICKERS.length]);
  const slots = Math.max(9, Math.ceil((have.length + 1) / 9) * 9);
  const wg = worldGems(st.world), opening = st.world === st.open && st.open < LAST_WORLD;
  const tile = (g, step) => `<button class="gt" data-go="${g.id}" style="--t:var(--${g.tint})"><span class="art">${g.art()}</span>${step ? `<span class="step">${step}</span>` : ''}<span class="tt">${g.name}</span><span class="ts">${g.sub}</span></button>`;
  screen(`<section class="home">
  <div class="player">
    <button class="me" data-go="look" aria-label="Change how I look">${avatarSVG(getAvatar())}<span class="edit" aria-hidden="true">✏️</span></button>
    <div class="xp">
      <div class="xprow"><span class="streak" title="Days in a row">🔥 <b>${st.streak.n || 0}</b></span><span class="sub">${10 - inBar} more ${GEM} for a sticker</span></div>
      <div class="xpbar" role="img" aria-label="${inBar} of 10 gems to the next sticker">${Array.from({ length: 10 }, (_, k) => `<i class="${k < inBar ? 'on' : ''}"></i>`).join('')}</div>
      <div class="daily" aria-label="Daily chest: ${Math.min(d.rounds, DAILY)} of ${DAILY} games today"><span>Today</span>${Array.from({ length: DAILY }, (_, k) => `<i class="${k < d.rounds ? 'on' : ''}"></i>`).join('')}<b>${d.got ? '🎁✓' : '🎁'}</b></div>
    </div>
  </div>
  <button class="worldbar" data-act="map" aria-label="World map">
    <span class="wicon">${w.icon}</span>
    <span class="wtxt"><b>World <span class="nn">${w.n}</span>: ${w.name}</b>
      <span>${opening ? `${Math.min(wg, UNLOCK_GEMS)} of ${UNLOCK_GEMS} ${GEM} to open World ${w.n + 1}` : st.world < st.open ? 'World done! Tap for the map' : 'The last world!'}</span>
      ${opening ? `<i class="wprog"><i style="width:${Math.min(100, (wg / UNLOCK_GEMS) * 100)}%"></i></i>` : ''}</span>
    <span class="mapbtn">🗺️<b>Map</b></span>
  </button>
  <div class="tiles">
   ${w.games.map((id, i) => tile(games[id], i + 1)).join('')}
   <button class="gt" data-go="world" style="--t:var(--green)"><span class="art"><span class="worldtile">${GRASS}${GRASS}${GRASS}</span></span><span class="tt">My World</span><span class="ts">build with gems</span></button>
  </div>
  <div class="stick"><b class="lbl">My stickers</b><div class="hotbar">${Array.from({ length: slots }, (_, k) => k < have.length ? `<span>${have[k]}</span>` : k === have.length ? `<span class="next" aria-label="Next sticker"><i style="height:${inBar * 10}%"></i></span>` : '<span class="empty"></span>').join('')}</div></div>
  </section>`, true);
}

/* ---------- world map ---------- */
function map() {
  stopAll(); setCurrent(null);
  screen(`<section class="map">
   <h2 class="ph">World map</h2>
   <div class="path">${WORLDS.slice(1).map(w => {
     const open = w.n <= st.open, here = w.n === st.world;
     return `<button class="island bi-${w.biome}${here ? ' here' : ''}${open ? '' : ' locked'}" data-goworld="${w.n}" aria-label="World ${w.n}: ${w.name}${open ? '' : ', locked'}">
       <span class="iblock"><span class="iicon">${open ? w.icon : '🔒'}</span></span>
       <span class="itxt"><b><span class="nn">${w.n}.</span> ${w.name}</b><span>${w.teach}</span>${open ? '' : `<span class="ilock">Win ${UNLOCK_GEMS} ${GEM} in World ${w.n - 1} to open</span>`}</span>
       ${here ? `<span class="ime">${avatarSVG(getAvatar())}</span>` : ''}</button>`;
   }).join('')}</div>
  </section>`);
  const h = $('.island.here'); if (h) h.scrollIntoView({ block: 'center' });
}

/* ---------- routing ---------- */
const PLACES = {
  world: () => openWorld({ screen, stars: () => st.stars, world: () => st.open, addStar, confetti: () => confetti(CONFETTI) }),
  look: () => openLook({ screen, stars: () => st.stars }),
};
function go(id) {
  if (games[id]) { markPlayed(); markDay(); setCurrent(id); lastGame = id; return games[id].start(); }
  setCurrent(null); return PLACES[id] && PLACES[id]();
}
view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !view.contains(b)) return; const ds = b.dataset;
  if (handleParentsClick(b) || handleWorldClick(b) || handleLookClick(b)) return;
  if (ds.go) return go(ds.go);
  if (ds.goworld) {
    const n = +ds.goworld;
    if (n > st.open) { sfx.boop(); kick(b, 'nope'); return; }
    setWorld(n); sfx.tick(); return home();
  }
  if (ds.act === 'map') return map();
  if (ds.act === 'home') return home();
  if (ds.act === 'replay' && lastGame) return go(lastGame);
  if (current && games[current] && games[current].click(b, ds)) return;
});
$('#homeBtn').addEventListener('click', home);

/* ---------- grown-ups check before the Parents area ---------- */
const gate = $('#gate');
function askGate() {
  const a = 5 + Math.floor(Math.random() * 5), b = 4 + Math.floor(Math.random() * 6), ans = a + b;
  const opts = shuffle([ans, ans + 1 + Math.floor(Math.random() * 3), ans - 1 - Math.floor(Math.random() * 3)]);
  $('#gateQ').textContent = `What is ${a} + ${b}?`;
  $('#gateOpts').innerHTML = opts.map(n => `<button class="btn ghost" data-n="${n}" data-ok="${n === ans}">${n}</button>`).join('');
  gate.hidden = false;
}
$('#helpBtn').addEventListener('click', askGate);
$('#gateOpts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ok === 'true') {
    gate.hidden = true; stopAll(); setCurrent(null);
    openParents({ screen, stars: () => st.stars, open: () => st.open, setOpen: n => { openUpTo(n); setWorld(st.world); }, worldGems });
  } else { b.classList.add('wrong'); setTimeout(askGate, 450); }
});
$('#gateClose').addEventListener('click', () => { gate.hidden = true; });
gate.addEventListener('click', e => { if (e.target === gate) gate.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') gate.hidden = true; });

/* ---------- start ---------- */
makeTextures();
setWorld(st.world);
$('#gemIco').innerHTML = GEM;
$$('.sky .cloud').forEach(c => { c.innerHTML = CLOUD; });
const unmute = $('#unmute');
initAudio(() => { unmute.hidden = false; });
document.addEventListener('pointerdown', unlockSfx, true);
unmute.addEventListener('click', () => { unmute.hidden = true; sayList(['P:hooray'], 0); });
showStars();
home();
loadOwnVoices();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname))) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
