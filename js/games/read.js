// Reading games: Ride & Read (blend a word), Real or Alien (real word or made-up word?), Story Bridge (read a sentence).
import { SOUND, wordsUpTo, aliensUpTo, sentencesUpTo, trickyUpTo, word, SENTENCES } from '../data.js';
import { SPK, cartSVG, avatarSVG } from '../art.js';
import { sayList } from '../audio.js';
import { logRead } from '../storage.js';
import { $, $$, wait, shuffle, st, cw, gen, screen, addStar, dots, markDot, draw, weighted, wordWeight, tiles, wkey, onLeave, register, done } from '../core.js';
import { getAvatar } from '../look.js';
import { kick, burst } from '../fx.js';
import { sfx } from '../sfx.js';

let R = {};

/* ---------- Ride & Read: ride the cart over each sound, then zoom to read the word ---------- */
function driveStart() { R = { i: 0, score: 0, list: draw(wordsUpTo(cw()).filter(w => !w.split), 5, wordWeight) }; driveNext(); }
function driveNext() {
  if (R.i >= 5) return done(R.score);
  const w = R.list[R.i]; R.t = w; R.pos = -1; R.lock = false; R.read = false;
  screen(`<section class="game">
   <div class="reveal" id="reveal"><span class="q">?</span></div>
   <div class="track"><div class="trow">${tiles(w.g)}</div>
    <div class="road" id="road"><button class="car notr" id="car" data-act="car" aria-label="Ride the cart">${cartSVG(getAvatar())}</button></div></div>
   <p class="prompt" id="dp">Tap the cart to ride to each sound.</p>
   <div class="row"><button class="btn" style="--c:var(--green)" data-act="nextW" id="nextW" hidden>Next word &rarr;</button></div>
   ${dots(R.i)}</section>`);
  const ro = new ResizeObserver(() => placeCar()); ro.observe($('#road')); onLeave(() => ro.disconnect());
  requestAnimationFrame(() => { placeCar(); requestAnimationFrame(() => { const c = $('#car'); if (c) c.classList.remove('notr'); }); });
}
function placeCar() {
  const car = $('#car'), road = $('#road'); if (!car || !road || R.read) return;
  const ts = $$('.trow .tile'); if (!ts.length) return;
  const rr = road.getBoundingClientRect(), cw2 = car.offsetWidth;
  let x;
  if (R.pos < 0) x = ts[0].getBoundingClientRect().left - rr.left - cw2 - 6;
  else { const tr = ts[R.pos].getBoundingClientRect(); x = tr.left + tr.width / 2 - rr.left - cw2 / 2; }
  car.style.transform = `translateX(${Math.max(4, x)}px)`;
}
async function driveStep() {
  const w = R.t, g = gen, car = $('#car');
  if (R.read) return;
  if (R.lock) { kick(car, 'rev'); return; }          // tapped while a sound plays: the cart revs, so it never feels broken
  if (R.pos >= w.g.length - 1) return driveFast();
  R.lock = true; R.pos++; placeCar();
  const t = $$('.trow .tile')[R.pos]; if (t) t.classList.add('lit');
  await sayList([SOUND(w.g[R.pos])], 0); if (g !== gen) return; R.lock = false;
  if (R.pos === w.g.length - 1) { $('#dp').textContent = 'Now say it fast! Tap the cart to zoom.'; kick(car, 'ready'); }
}
async function driveFast() {
  if (R.lock || R.read) return; R.lock = true;
  const w = R.t, g = gen, car = $('#car'), road = $('#road');
  car.classList.add('zoom'); car.style.transform = `translateX(${road.clientWidth + 30}px)`; R.read = true;
  $('#dp').textContent = 'Zoom!'; sfx.whoosh();
  await sayList(w.g.map(SOUND), 60); if (g !== gen) return;
  const rv = $('#reveal'); rv.innerHTML = `<span class="e">${w.e || '✨'}</span><span class="wd">${w.w}</span>`; kick(rv, 'pop');
  R.score++; addStar(rv); markDot(R.i); logRead(w.w); $('#dp').textContent = 'You read it!';
  await sayList(['W:' + w.w, 'P:read'], 250); if (g !== gen) return;
  $('#nextW').hidden = false; R.lock = false;
}
register({
  id: 'drive', name: 'Ride &amp; Read', sub: 'read a word', tint: 'orange', art: () => `<span class="ridetile">${cartSVG(getAvatar())}</span>`, start: driveStart,
  click(b, d) {
    if (d.act === 'car') { driveStep(); return true; }
    if (d.act === 'nextW') { R.i++; driveNext(); return true; }
    if (d.tile !== undefined && R.t) { sayList([SOUND(R.t.g[+d.tile])], 0); return true; }
    return false;
  },
});

/* ---------- Real or Alien: read the word, is it real (treasure) or an alien word (feed the alien)? ---------- */
function alienStart() {
  const real = draw(wordsUpTo(cw()), 3, wordWeight), fake = draw(aliensUpTo(cw()), 2, a => (a.world === cw() ? 3 : 1));
  R = { i: 0, score: 0, list: shuffle([...real.map(w => ({ ...w, real: true })), ...fake.map(a => ({ ...a, real: false }))]), first: true };
  alienNext();
}
function alienNext() {
  if (R.i >= 5) return done(R.score);
  const t = R.list[R.i]; R.t = t; R.lock = false; R.miss = false;
  screen(`<section class="game">
   <div class="stage alienstage"><span class="alien" id="alien" aria-hidden="true">👽</span><div class="sign"><div class="trow">${tiles(t.g)}</div></div><span class="reward" id="reward" aria-hidden="true"></span></div>
   <p class="prompt">Read it! Is it a real word, or an alien word?</p>
   <div class="row big2"><button class="btn choice" style="--c:var(--orange)" data-real="1">💎 Real</button><button class="btn choice" style="--c:var(--green)" data-real="0">👽 Alien</button></div>
   <div class="row"><button class="btn ghost" data-act="sound">${SPK} Sound it out</button></div>
   ${dots(R.i)}</section>`);
  if (R.first) { R.first = false; sayList(['P:realq'], 0); }
}
function soundOut() { const ts = $$('.sign .tile'); return sayList(R.t.g.map(SOUND), 250, i => ts.forEach(x => x.classList.toggle('lit', +x.dataset.tile === i))); }
async function alienPick(b) {
  if (R.lock || b.disabled) return; const g = gen, t = R.t, said = b.dataset.real === '1';
  R.lock = true;
  if (said === t.real) {
    b.classList.add('right'); R.score++; markDot(R.i);
    if (t.real) { $('#reward').textContent = t.e || '✨'; kick($('#reward'), 'pop'); addStar($('#reward')); logRead(t.w); }
    else { const a = $('#alien'); kick(a, 'munch'); kick($('.sign'), 'eaten'); addStar(a); }
    await sayList([...t.g.map(SOUND), ...(t.real ? ['W:' + t.w, 'P:real'] : ['P:alien'])], 120); if (g !== gen) return;
    await wait(500); if (g !== gen) return; R.i++; alienNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.miss = true;
    await sayList(['P:try'], 0); if (g !== gen) return;
    await soundOut(); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'alien', name: 'Real or Alien', sub: 'real word?', tint: 'green', art: () => '<span class="alientile">👽<b>zib?</b></span>', start: alienStart,
  click(b, d) {
    if (d.real !== undefined) { alienPick(b); return true; }
    if (d.act === 'sound') { soundOut(); return true; }
    if (d.tile !== undefined && R.t) { sayList([SOUND(R.t.g[+d.tile])], 0); return true; }
    return false;
  },
});

/* ---------- Story Bridge: tap each word to lay a plank, cross the river, then pick the matching picture ---------- */
function storyStart() { R = { i: 0, score: 0, list: draw(sentencesUpTo(cw()), 5, s => (s.world === cw() ? 3 : 1)) }; storyNext(); }
function storyNext() {
  if (R.i >= 5 || !R.list[R.i]) return done(R.score);
  const s = R.list[R.i], tricky = new Set(trickyUpTo(8).map(t => t.w.toLowerCase()));
  R.t = s; R.k = 0; R.lock = false; R.crossed = false;
  screen(`<section class="game">
   <div class="river" id="river">
     <span class="bank l">${avatarSVG(getAvatar(), 'ava walker')}</span>
     <div class="planks">${s.words.map((w, i) => `<button class="plank${tricky.has(w.toLowerCase()) && !word(w.toLowerCase()) ? ' tricky' : ''}${i === 0 ? ' next' : ''}" data-plank="${i}">${w}</button>`).join('')}</div>
     <span class="bank r">💎</span>
   </div>
   <p class="prompt" id="sp">Tap each word to build the bridge!</p>
   <div class="choices" id="spics" hidden></div>
   <div class="row"><button class="btn ghost" data-act="sayall">${SPK} Read it to me</button></div>
   ${dots(R.i)}</section>`);
  if (R.i === 0) sayList(['P:bridge'], 0);
}
async function plankTap(b) {
  const i = +b.dataset.plank, s = R.t, g = gen;
  sayList([wkey(s.words[i])], 0);
  if (i !== R.k || R.lock) { kick(b, 'bump'); return; }
  b.classList.remove('next'); b.classList.add('laid'); sfx.place(); R.k++;
  const nx = $$('.plank')[R.k]; if (nx) { nx.classList.add('next'); return; }
  // every plank is down: walk across, hear the whole sentence, then pick the picture
  R.lock = true; await wait(500); if (g !== gen) return;
  $('#river').classList.add('crossed');
  await sayList(['T:' + s.id], 0); if (g !== gen) return;
  const others = shuffle(SENTENCES.filter(x => x.e !== s.e)).slice(0, 2);
  const pics = $('#spics'); pics.hidden = false;
  pics.innerHTML = shuffle([s, ...others]).map(x => `<button class="pic sent" data-spic="${x.id}" aria-label="Picture">${x.e}</button>`).join('');
  $('#sp').textContent = 'Which picture matches?';
  sayList(['P:pick'], 0); R.lock = false; R.crossed = true;
}
async function storyPick(b) {
  if (R.lock || b.disabled) return; const g = gen;
  if (b.dataset.spic === R.t.id) {
    R.lock = true; b.classList.add('right'); R.score++; addStar(b); markDot(R.i);
    await sayList(['P:yes', 'T:' + R.t.id], 200); if (g !== gen) return;
    await wait(400); if (g !== gen) return; R.i++; storyNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true;
    await sayList(['P:try', 'T:' + R.t.id], 200); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'story', name: 'Story Bridge', sub: 'read a sentence', tint: 'blue', art: () => '<span class="storytile"><i>The</i><i>cat</i><i>sat</i></span>', start: storyStart,
  click(b, d) {
    if (d.plank !== undefined) { plankTap(b); return true; }
    if (d.spic) { storyPick(b); return true; }
    if (d.act === 'sayall') { sayList(R.crossed ? ['T:' + R.t.id] : R.t.words.slice(0, R.k + 1).map(wkey), 120); return true; }
    return false;
  },
});
