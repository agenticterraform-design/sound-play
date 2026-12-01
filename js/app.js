// Sound Play: home screen, the five games, gems and stickers.
// Screens are plain HTML strings rendered into #view; one delegated click handler routes taps.
// (Gems are stored as "stars" so older progress carries over.)
import { L, ORDER, SOUND, WORDS, LEVELS, STICKERS, CONFETTI } from './data.js';
import { ROBOT, SPK, GEM, PICK, ORE, GRASS, CHEST, CLOUD, avatarSVG, cartSVG, makeTextures } from './art.js';
import { sayList, stopAll, initAudio, loadOwnVoices } from './audio.js';
import { store, markPlayed, logLetter, logHeard, logRead, logBuilt } from './storage.js';
import { openParents, handleParentsClick, leaveParents } from './parents.js';
import { openWorld, handleWorldClick } from './world.js';
import { openLook, handleLookClick, getAvatar } from './look.js';
import { sfx, unlockSfx } from './sfx.js';
import { flyGem, burst, confetti, kick } from './fx.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const view = $('#view');
const wait = ms => new Promise(r => setTimeout(r, ms));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];

const st = { stars: store.get('stars', 0), level: store.get('level', 1) };
const save = () => { store.set('stars', st.stars); store.set('level', st.level); };

let round = {}, gen = 0, curL = 's', carRO = null;
const unlocked = () => ORDER.filter(l => L[l].lv <= st.level);
const tint = g => 'c' + (L[g === 'ck' ? 'k' : g].i % 5);
const dots = i => `<div class="dots" aria-label="Turn ${i + 1} of 5">${[0, 1, 2, 3, 4].map(k => `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>`;
const markDot = () => { const d = $$('.dots i')[round.i]; if (d) d.classList.add('done'); };

const pill = $('#starPill');
const showStars = () => { $('#starCount').textContent = st.stars; };
/** One more gem. It flies from the thing he tapped to the gem counter, then dings. */
function addStar(from) {
  st.stars++; save();
  flyGem(from, pill, () => { showStars(); kick(pill, 'pop'); sfx.coin(); });
}

/** Render a screen. gen changes on every screen, so async steps from an old screen can tell they are stale. */
export function screen(html, isHome) {
  gen++; if (carRO) { carRO.disconnect(); carRO = null; }
  leaveParents();
  $('#homeBtn').hidden = !!isHome;
  $('.bar').classList.toggle('ingame', !isHome);
  view.innerHTML = html; view.scrollTop = 0;
}

/* ---------- home ---------- */
export function home() {
  stopAll();
  const n = Math.floor(st.stars / 10), inBar = st.stars % 10, left = 10 - inBar;
  const have = Array.from({ length: n }, (_, i) => STICKERS[i % STICKERS.length]);
  const slots = Math.max(9, Math.ceil((have.length + 1) / 9) * 9);
  const tile = (go, step, t, s, art, tint) => `<button class="gt" data-go="${go}" style="--t:var(--${tint})"><span class="art">${art}</span>${step ? `<span class="step">${step}</span>` : ''}<span class="tt">${t}</span><span class="ts">${s}</span></button>`;
  screen(`<section class="home">
  <div class="player">
    <button class="me" data-go="look" aria-label="Change how I look">${avatarSVG(getAvatar())}<span class="edit" aria-hidden="true">✏️</span></button>
    <div class="xp">
      <div class="xpbar" role="img" aria-label="${inBar} of 10 gems to the next sticker">${Array.from({ length: 10 }, (_, k) => `<i class="${k < inBar ? 'on' : ''}"></i>`).join('')}</div>
      <span class="sub">${left} more ${GEM} for a new sticker</span>
    </div>
  </div>
  <div class="tiles">
   ${tile('robot', 1, 'Robot Talk', 'listen &amp; guess', ROBOT, 'blue')}
   ${tile('letters', 2, 'Letter Sounds', 'tap, hear, move', '<span class="mini"><b class="blk c0">s</b><b class="blk c2">a</b><b class="blk c3">t</b></span>', 'green')}
   ${tile('hunt', 3, 'Sound Mine', 'find the sound', `<span class="minetile"><span class="ore c1">${ORE}<b>a</b></span>${PICK}</span>`, 'grape')}
   ${tile('drive', 4, 'Ride &amp; Read', 'read a word', `<span class="ridetile">${cartSVG(getAvatar())}</span>`, 'orange')}
   ${tile('craft', 5, 'Word Craft', 'build a word', '<span class="crafttile"><span class="slots2"><span class="slot filled"><b class="blk c0">c</b></span><span class="slot filled"><b class="blk c2">a</b></span><span class="slot"></span></span><span class="e">🐱</span></span>', 'red')}
   ${tile('world', 0, 'My World', 'build with gems', `<span class="worldtile">${GRASS}${GRASS}${GRASS}</span>`, 'green')}
  </div>
  <div class="stick"><b class="lbl">My stickers</b><div class="hotbar">${Array.from({ length: slots }, (_, k) => k < have.length ? `<span>${have[k]}</span>` : k === have.length ? `<span class="next" aria-label="Next sticker"><i style="height:${inBar * 10}%"></i></span>` : '<span class="empty"></span>').join('')}</div></div>
  <div class="levels" role="group" aria-label="Letters learned so far"><span class="lab">Letters learned:</span>${LEVELS.map((x, i) => `<button class="chip${st.level === i + 1 ? ' on' : ''}" data-lv="${i + 1}" aria-pressed="${st.level === i + 1}">Level ${i + 1}<span class="ab">${x}</span></button>`).join('')}</div>
  </section>`, true);
}

/* ---------- step 1: Robot Talk (hearing sounds, no letters) ---------- */
function robotGame() { round = { kind: 'robot', i: 0, score: 0 }; nextRobot(); }
function nextRobot() {
  if (round.i >= 5) return done();
  const pool = shuffle(WORDS.filter(w => w.r)); const t = pool[0];
  const opts = shuffle([t, ...pool.slice(1).filter(w => w.e !== t.e && w.w !== t.w).slice(0, 2)]);
  round.target = t; round.lock = false; round.missed = false;
  screen(`<section class="game">
   <div class="stage robotstage">${ROBOT}<div class="beads" id="beads">${t.g.map(() => '<i></i>').join('')}</div></div>
   <p class="prompt">Robot says a word in little sounds. Which picture is it?</p>
   <div class="choices">${opts.map(w => `<button class="pic" data-pick="${w.w}" aria-label="${w.w}">${w.e}</button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="again">${SPK} Hear again</button></div>
   ${dots(round.i)}</section>`);
  robotSay();
}
async function robotSay() {
  const rb = $('.stage .robot'), bs = $$('#beads i');
  bs.forEach(b => b.classList.remove('on')); if (rb) rb.classList.add('talk');
  const ok = await sayList(round.target.g.map(SOUND), 420, i => bs.forEach((b, k) => b.classList.toggle('on', k <= i)));
  if (ok && rb) rb.classList.remove('talk');
}
async function robotPick(b) {
  if (round.lock || b.disabled) return; const g = gen, t = round.target;
  if (b.dataset.pick === t.w) {
    round.lock = true; b.classList.add('right'); round.score++; addStar(b); markDot(); logHeard(t.w, !round.missed);
    const rb = $('.stage .robot'); if (rb) rb.classList.add('talk', 'happy');
    await sayList(['P:yes', 'W:' + t.w], 80); if (g !== gen) return; if (rb) rb.classList.remove('talk');
    await wait(500); if (g !== gen) return; round.i++; nextRobot();
  } else {
    b.classList.add('wrong'); b.disabled = true; round.lock = true; round.missed = true;
    await sayList(['P:oops'], 0); if (g !== gen) return; round.lock = false; robotSay();
  }
}

/* ---------- step 2: Letter Sounds ---------- */
function lettersGame() {
  const ls = unlocked(); if (!ls.includes(curL)) curL = ls[0];
  screen(`<section class="game">
   <div class="spot" id="spot"></div>
   <div class="blocks">${ls.map(l => `<button class="blk c${L[l].i % 5}" data-l="${l}" aria-label="Letter ${l}">${l}</button>`).join('')}</div>
   ${st.level < 3 ? `<p class="note">More letters open at Level ${st.level + 1}. Change the level on the home screen.</p>` : ''}
  </section>`);
  showLetter(curL, true);
}
function showLetter(l, quiet) {
  curL = l; const d = L[l];
  $('#spot').innerHTML = `<div class="blk bigblk c${d.i % 5}">${l}</div><div><div class="emo">${d.e}</div><p class="key">Says <b>${d.s}</b>, like ${d.w}</p><p class="act">Do it together: ${d.a}</p><div class="row"><button class="btn" style="--c:var(--green)" data-act="hear">${SPK} Hear it</button><button class="btn ghost" data-act="nextL">Next &rarr;</button></div></div>`;
  $$('.blocks .blk').forEach(b => b.classList.toggle('sel', b.dataset.l === l));
  if (!quiet) { kick($('#spot .bigblk'), 'bump'); sayLetter(); }
}
function sayLetter() { const k = SOUND(curL); sayList([k, k, 'W:' + L[curL].w], 300); }

/* ---------- step 3: Sound Mine (find the letter for a sound) ---------- */
function huntGame() { round = { kind: 'hunt', i: 0, score: 0 }; nextHunt(); }
function nextHunt() {
  if (round.i >= 5) return done();
  const ls = unlocked(); const t = pick(ls.filter(l => SOUND(l) !== SOUND(round.target || '')));
  const others = shuffle(ls.filter(l => SOUND(l) !== SOUND(t))).slice(0, 2);
  const opts = shuffle([t, ...others]); round.target = t; round.miss = 0; round.lock = false;
  screen(`<section class="game">
   <div class="stage minestage"><div class="mrow">${PICK}<button class="ear" data-act="again" aria-label="Hear the sound again">${SPK}</button></div><p class="hint" id="hint"></p></div>
   <p class="prompt">Listen. Mine the block that makes that sound!</p>
   <div class="choices">${opts.map(l => `<button class="ore c${L[l].i % 5}" data-hunt="${l}" aria-label="Letter ${l}">${ORE}<b>${l}</b></button>`).join('')}</div>
   ${dots(round.i)}</section>`);
  huntSay();
}
const huntSay = () => { const k = SOUND(round.target); sayList([k, k], 350); };
async function huntPick(b) {
  if (round.lock || b.disabled) return; const g = gen, d = L[round.target];
  if (b.dataset.hunt === round.target) {
    round.lock = true; round.score++; markDot(); logLetter(round.target, round.miss === 0);
    kick($('.minestage .pick'), 'swing');
    burst(b, ['#8e939c', '#6d717a', getComputedStyle(b).getPropertyValue('--c').trim() || '#fff']); sfx.crack(); addStar(b);
    b.classList.add('broken');
    $('#hint').textContent = d.e + ' ' + d.w;
    await sayList(['P:yes', SOUND(round.target), 'W:' + d.w], 200); if (g !== gen) return;
    await wait(500); if (g !== gen) return; round.i++; nextHunt();
  } else {
    b.classList.add('wrong'); b.disabled = true; round.miss++; round.lock = true;
    $('#hint').textContent = d.e + ' ' + d.w;
    await sayList(['P:try', SOUND(round.target), 'P:like', 'W:' + d.w], 150); if (g !== gen) return; round.lock = false;
  }
}

/* ---------- step 4: Ride & Read (ride the cart over each letter, then zoom to read) ---------- */
function driveGame() { const ws = shuffle(WORDS.filter(w => w.lv <= st.level)); round = { kind: 'drive', i: 0, score: 0, list: ws.slice(0, 5) }; nextDrive(); }
function nextDrive() {
  if (round.i >= 5) return done();
  const w = round.list[round.i]; round.target = w; round.pos = -1; round.lock = false; round.read = false;
  screen(`<section class="game">
   <div class="reveal" id="reveal"><span class="q">?</span></div>
   <div class="track"><div class="trow">${w.g.map((g, i) => `<button class="blk tile ${tint(g)}${g.length > 1 ? ' two' : ''}" data-tile="${i}" aria-label="Sound ${g}">${g}</button>`).join('')}</div>
    <div class="road" id="road"><button class="car notr" id="car" data-act="car" aria-label="Ride the cart">${cartSVG(getAvatar())}</button></div></div>
   <p class="prompt" id="dp">Tap the cart to ride to each letter.</p>
   <div class="row"><button class="btn" style="--c:var(--green)" data-act="nextW" id="nextW" hidden>Next word &rarr;</button></div>
   ${dots(round.i)}</section>`);
  carRO = new ResizeObserver(() => placeCar()); carRO.observe($('#road'));
  requestAnimationFrame(() => { placeCar(); requestAnimationFrame(() => { const c = $('#car'); if (c) c.classList.remove('notr'); }); });
}
function placeCar() {
  const car = $('#car'), road = $('#road'); if (!car || !road || round.read) return;
  const ts = $$('.tile'); if (!ts.length) return;
  const rr = road.getBoundingClientRect(), cw = car.offsetWidth;
  let x;
  if (round.pos < 0) x = ts[0].getBoundingClientRect().left - rr.left - cw - 6;
  else { const tr = ts[round.pos].getBoundingClientRect(); x = tr.left + tr.width / 2 - rr.left - cw / 2; }
  car.style.transform = `translateX(${Math.max(4, x)}px)`;
}
async function driveStep() {
  const w = round.target, g = gen, car = $('#car');
  if (round.read) return;
  if (round.lock) { kick(car, 'rev'); return; }          // tapped while a sound plays: the cart revs, so it never feels broken
  if (round.pos >= w.g.length - 1) return driveFast();
  round.lock = true; round.pos++; placeCar();
  const t = $$('.tile')[round.pos]; if (t) t.classList.add('lit');
  await sayList([SOUND(w.g[round.pos])], 0); if (g !== gen) return; round.lock = false;
  if (round.pos === w.g.length - 1) { $('#dp').textContent = 'Now say it fast! Tap the cart to zoom.'; kick(car, 'ready'); }
}
async function driveFast() {
  if (round.lock || round.read) return; round.lock = true;
  const w = round.target, g = gen, car = $('#car'), road = $('#road');
  car.classList.add('zoom'); car.style.transform = `translateX(${road.clientWidth + 30}px)`; round.read = true;
  $('#dp').textContent = 'Zoom!'; sfx.whoosh();
  await sayList(w.g.map(SOUND), 60); if (g !== gen) return;
  const rv = $('#reveal'); rv.innerHTML = `<span class="e">${w.e}</span><span class="wd">${w.w}</span>`; kick(rv, 'pop');
  round.score++; addStar(rv); markDot(); logRead(w.w); $('#dp').textContent = 'You read it!';
  await sayList(['W:' + w.w, 'P:read'], 250); if (g !== gen) return;
  $('#nextW').hidden = false; round.lock = false;
}

/* ---------- step 5: Word Craft (hear a word, put its letters in the crafting slots) ---------- */
function craftGame() { const ws = shuffle(WORDS.filter(w => w.lv <= st.level)); round = { kind: 'craft', i: 0, score: 0, list: ws.slice(0, 5) }; nextCraft(); }
function nextCraft() {
  if (round.i >= 5) return done();
  const w = round.list[round.i]; round.target = w; round.slot = 0; round.lock = false; round.miss = 0; round.slotMiss = 0;
  const need = new Set(w.g.map(SOUND));
  const extra = shuffle(unlocked().filter(l => !need.has(SOUND(l)))).slice(0, w.g.length > 3 ? 1 : 2);
  const tray = shuffle([...w.g, ...extra]);
  screen(`<section class="game craft">
   <button class="result" id="result" data-act="sayw" aria-label="Hear the word"><span class="e">${w.e}</span></button>
   <div class="slots2" id="slots">${w.g.map((_, i) => `<button class="slot${i === 0 ? ' now' : ''}" data-slot="${i}" aria-label="Sound ${i + 1}, tap to hear">${i === 0 ? SPK : ''}</button>`).join('')}</div>
   <p class="prompt" id="cp">Build the word! Which sound comes first?</p>
   <div class="tray">${tray.map(g => `<button class="blk ${tint(g)}${g.length > 1 ? ' two' : ''}" data-craft="${g}" aria-label="Letter ${g}">${g}</button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="sayw">${SPK} Hear word</button></div>
   ${dots(round.i)}</section>`);
  sayList(['W:' + w.w], 0);
}
function slotTap(i) {
  const w = round.target; if (!w || round.lock) return;
  if (i === round.slot) sayList([SOUND(w.g[i])], 0);
  else if (i < round.slot) sayList([SOUND(w.g[i])], 0);
  else sayList(['W:' + w.w], 0);
}
async function craftPick(b) {
  if (round.lock || b.disabled) return; const w = round.target, g = gen, want = w.g[round.slot];
  if (b.dataset.craft === want) {
    round.lock = true; b.disabled = true; b.classList.add('used');
    const slot = $$('.slot')[round.slot];
    slot.classList.remove('now'); slot.classList.add('filled');
    slot.innerHTML = `<span class="blk ${tint(want)}${want.length > 1 ? ' two' : ''}">${want}</span>`; kick(slot, 'drop');
    $$('.tray .hint').forEach(x => x.classList.remove('hint'));
    sfx.place(); round.slot++; round.slotMiss = 0;
    await sayList([SOUND(want)], 0); if (g !== gen) return;
    if (round.slot < w.g.length) {
      const nx = $$('.slot')[round.slot]; nx.classList.add('now'); nx.innerHTML = SPK;
      $('#cp').textContent = 'What sound comes next?'; round.lock = false; return;
    }
    const res = $('#result'); res.classList.add('made'); $('#slots').classList.add('done'); sfx.craft();
    round.score++; markDot(); logBuilt(w.w, round.miss === 0); addStar(res);
    $('#cp').innerHTML = `You built <b class="abc">${w.w}</b>!`;
    await sayList([...w.g.map(SOUND), 'W:' + w.w], 90); if (g !== gen) return;
    await sayList(['P:yes'], 0); if (g !== gen) return;
    await wait(600); if (g !== gen) return; round.i++; nextCraft();
  } else {
    kick(b, 'nope'); round.miss++; round.slotMiss++; round.lock = true;
    if (round.slotMiss >= 2) { const hb = $$('.tray .blk').find(x => x.dataset.craft === want && !x.disabled); if (hb) hb.classList.add('hint'); }
    await sayList(['P:try', SOUND(want)], 150); if (g !== gen) return; round.lock = false;
  }
}

/* ---------- end of a round: a treasure chest ---------- */
function done() {
  const before = Math.floor((st.stars - round.score) / 10), after = Math.floor(st.stars / 10);
  const ns = after > before ? STICKERS[(after - 1) % STICKERS.length] : null;
  screen(`<section class="game done">
   <div class="treasure"><div class="chest" id="chest">${CHEST}</div><div class="cheer">${avatarSVG(getAvatar())}</div></div>
   <h2>Hooray!</h2>
   <p class="got">${GEM}<b>+${round.score}</b></p>
   ${ns ? `<div class="newst">New sticker!<span>${ns}</span></div>` : ''}
   <div class="row"><button class="btn" style="--c:var(--green)" data-act="replay">Play again</button><button class="btn" style="--c:var(--orange)" data-go="world">${GRASS} Build!</button><button class="btn ghost" data-act="home">Home</button></div></section>`);
  confetti(CONFETTI); sfx.fanfare(); sayList([ns ? 'P:sticker' : 'P:hooray'], 0);
  const g = gen; setTimeout(() => { if (g === gen) burst($('#chest'), ['#4ee6f0', '#ffcc33', '#ffffff', '#1fa8c4'], 22); }, 750);
}

/* ---------- routing ---------- */
const GAMES = { robot: robotGame, letters: lettersGame, hunt: huntGame, drive: driveGame, craft: craftGame };
const PLACES = {
  world: () => openWorld({ screen, stars: () => st.stars, level: () => st.level, addStar, confetti: () => confetti(CONFETTI) }),
  look: () => openLook({ screen, stars: () => st.stars }),
};
view.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !view.contains(b)) return; const ds = b.dataset;
  if (handleParentsClick(b) || handleWorldClick(b) || handleLookClick(b)) return;
  if (ds.go) { if (GAMES[ds.go]) { markPlayed(); return GAMES[ds.go](); } return PLACES[ds.go] && PLACES[ds.go](); }
  if (ds.lv) { st.level = +ds.lv; save(); sfx.tick(); return home(); }
  if (ds.pick) return robotPick(b);
  if (ds.hunt) return huntPick(b);
  if (ds.craft) return craftPick(b);
  if (ds.slot) return slotTap(+ds.slot);
  if (ds.l) return showLetter(ds.l);
  if (ds.tile) { const g = round.target && round.target.g[+ds.tile]; if (g) sayList([SOUND(g)], 0); return; }
  const a = ds.act;
  if (a === 'again') return round.kind === 'robot' ? robotSay() : huntSay();
  if (a === 'hear') return sayLetter();
  if (a === 'nextL') { const ls = unlocked(); return showLetter(ls[(ls.indexOf(curL) + 1) % ls.length]); }
  if (a === 'car') return driveStep();
  if (a === 'nextW') { round.i++; return nextDrive(); }
  if (a === 'sayw') { if (round.target) { kick($('#result'), 'bump'); sayList(['W:' + round.target.w], 0); } return; }
  if (a === 'replay') { markPlayed(); return GAMES[round.kind](); }
  if (a === 'home') return home();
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
  if (b.dataset.ok === 'true') { gate.hidden = true; stopAll(); openParents({ screen, stars: () => st.stars }); }
  else { b.classList.add('wrong'); setTimeout(askGate, 450); }
});
$('#gateClose').addEventListener('click', () => { gate.hidden = true; });
gate.addEventListener('click', e => { if (e.target === gate) gate.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') gate.hidden = true; });

/* ---------- start ---------- */
makeTextures();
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
