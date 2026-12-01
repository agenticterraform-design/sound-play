// Building games: Word Craft (put the sounds of a word in order), Blend Rocket (pick the blend that finishes the word),
// Magic E (an e jumps on the end and the vowel says its name: cap -> cape).
import { SOUND, show, isVowel, wordsUpTo, graphemesUpTo, word, MAGIC, G } from '../data.js';
import { SPK } from '../art.js';
import { sayList } from '../audio.js';
import { logBuilt, logLetter } from '../storage.js';
import { $, $$, wait, shuffle, cw, gen, screen, addStar, dots, markDot, draw, wordWeight, tint, sizeCls, tiles, register, done } from '../core.js';
import { kick, burst } from '../fx.js';
import { sfx } from '../sfx.js';

let R = {};
const blockSpan = g => `<span class="blk ${tint(g)}${sizeCls(show(g))}">${show(g)}</span>`;

/* ---------- Word Craft ---------- */
function craftStart() { R = { i: 0, score: 0, list: draw(wordsUpTo(cw()).filter(w => !w.split), 5, wordWeight) }; craftNext(); }
function craftNext() {
  if (R.i >= 5) return done(R.score);
  const w = R.list[R.i]; R.t = w; R.slot = 0; R.lock = false; R.miss = 0; R.slotMiss = 0;
  const need = new Set(w.g.map(SOUND));
  const looks = new Set(w.g.map(show));
  const extra = shuffle(graphemesUpTo(cw()).filter(g => !G[g].hidden && !g.includes('_') && !need.has(SOUND(g)) && !looks.has(show(g))))
    .sort((a, b) => (G[b].world === cw()) - (G[a].world === cw())).slice(0, w.g.length > 3 ? 1 : 2);
  screen(`<section class="game craft">
   <button class="result" id="result" data-act="sayw" aria-label="Hear the word"><span class="e">${w.e || '✨'}</span><span class="wd" hidden>${w.w}</span></button>
   <div class="slots2" id="slots">${w.g.map((_, i) => `<button class="slot${i === 0 ? ' now' : ''}" data-slot="${i}" aria-label="Sound ${i + 1}, tap to hear">${i === 0 ? SPK : ''}</button>`).join('')}</div>
   <p class="prompt" id="cp">Build the word! Which sound comes first?</p>
   <div class="tray">${shuffle([...w.g, ...extra]).map(g => `<button class="blk ${tint(g)}${sizeCls(show(g))}" data-craft="${g}" aria-label="Sound ${show(g)}">${show(g)}</button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="sayw">${SPK} Hear word</button></div>
   ${dots(R.i)}</section>`);
  sayList(['W:' + w.w], 0);
}
function slotTap(i) { const w = R.t; if (!w || R.lock) return; sayList(i <= R.slot ? [SOUND(w.g[i])] : ['W:' + w.w], 0); }
async function craftPick(b) {
  if (R.lock || b.disabled) return; const w = R.t, g = gen, want = w.g[R.slot];
  if (show(b.dataset.craft) === show(want)) {
    R.lock = true; b.disabled = true; b.classList.add('used'); logLetter(want, R.slotMiss === 0);
    const slot = $$('.slot')[R.slot];
    slot.classList.remove('now'); slot.classList.add('filled'); slot.innerHTML = blockSpan(want); kick(slot, 'drop');
    $$('.tray .hint').forEach(x => x.classList.remove('hint'));
    sfx.place(); R.slot++; R.slotMiss = 0;
    await sayList([SOUND(want)], 0); if (g !== gen) return;
    if (R.slot < w.g.length) {
      const nx = $$('.slot')[R.slot]; nx.classList.add('now'); nx.innerHTML = SPK;
      $('#cp').textContent = 'What sound comes next?'; R.lock = false; return;
    }
    const res = $('#result'); res.classList.add('made'); res.querySelector('.wd').hidden = false; $('#slots').classList.add('done'); sfx.craft();
    R.score++; markDot(R.i); logBuilt(w.w, R.miss === 0); addStar(res);
    $('#cp').innerHTML = `You built <b class="abc">${w.w}</b>!`;
    await sayList([...w.g.map(SOUND), 'W:' + w.w], 90); if (g !== gen) return;
    await sayList(['P:yes'], 0); if (g !== gen) return;
    await wait(600); if (g !== gen) return; R.i++; craftNext();
  } else {
    kick(b, 'nope'); R.miss++; R.slotMiss++; R.lock = true;
    if (R.slotMiss >= 2) { const hb = $$('.tray .blk').find(x => x.dataset.craft === want && !x.disabled); if (hb) hb.classList.add('hint'); }
    await sayList(['P:try', SOUND(want)], 150); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'craft', name: 'Word Craft', sub: 'build a word', tint: 'red',
  art: () => '<span class="crafttile"><span class="slots2"><span class="slot filled"><b class="blk c0">c</b></span><span class="slot filled"><b class="blk c2">a</b></span><span class="slot"></span></span><span class="e">🐱</span></span>',
  start: craftStart,
  click(b, d) {
    if (d.craft) { craftPick(b); return true; }
    if (d.slot !== undefined) { slotTap(+d.slot); return true; }
    if (d.act === 'sayw') { if (R.t) { kick($('#result'), 'bump'); sayList(['W:' + R.t.w], 0); } return true; }
    return false;
  },
});

/* ---------- Blend Rocket ---------- */
// The blend is the cluster of consonant sounds at the start (fr-og) or the end (te-nt) of a word.
function cluster(w) {
  const g = w.g; let a = 0; while (a < g.length && !isVowel(g[a])) a++;
  if (a >= 2) return { part: g.slice(0, a), rest: g.slice(a), start: true };
  let b = g.length; while (b > 0 && !isVowel(g[b - 1])) b--;
  if (g.length - b >= 2) return { part: g.slice(b), rest: g.slice(0, b), start: false };
  return null;
}
const pj = p => p.map(show).join('');
function blendStart() {
  const pool = wordsUpTo(cw()).filter(w => !w.split && cluster(w));
  R = { i: 0, score: 0, list: draw(pool, 5, wordWeight), pool };
  blendNext();
}
function blendNext() {
  if (R.i >= 5) return done(R.score);
  const w = R.list[R.i], c = cluster(w); R.t = w; R.c = c; R.lock = false; R.miss = 0;
  const same = [...new Set(R.pool.map(cluster).filter(x => x.start === c.start).map(x => pj(x.part)))].filter(p => p !== pj(c.part));
  const len = pj(c.part).length, opts = shuffle([pj(c.part), ...shuffle(same).sort((x, y) => Math.abs(x.length - len) - Math.abs(y.length - len)).slice(0, 2)]);
  const slot = `<span class="rslot" id="rslot">?</span>`, rest = `<span class="rrest">${c.rest.map(blockSpan).join('')}</span>`;
  screen(`<section class="game">
   <div class="stage rocketstage" id="rstage">
     <div class="rocket" id="rocket"><span class="rnose"></span><div class="rbody">${c.start ? slot + rest : rest + slot}</div><span class="rfins"></span><span class="flame"></span></div>
     <button class="pic big rpic" data-act="sayw" aria-label="Hear the word">${w.e || '✨'}</button>
   </div>
   <p class="prompt">${c.start ? 'Which blend starts' : 'Which blend ends'} the word? Fix the rocket!</p>
   <div class="tray">${opts.map(p => `<button class="blk blendblk c${p.length % 5}${sizeCls(p)}" data-blend="${p}" aria-label="Blend ${p}">${p}</button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="sayw">${SPK} Hear word</button></div>
   ${dots(R.i)}</section>`);
  sayList(['W:' + w.w, c.start ? 'P:bstart' : 'P:bend'], 300);
}
async function blendPick(b) {
  if (R.lock || b.disabled) return; const g = gen, w = R.t, c = R.c;
  if (b.dataset.blend === pj(c.part)) {
    R.lock = true; b.classList.add('used');
    const s = $('#rslot'); s.textContent = pj(c.part); s.classList.add('fixed'); sfx.place();
    await sayList(c.part.map(SOUND), 0); if (g !== gen) return;
    await sayList([...w.g.map(SOUND), 'W:' + w.w], 70); if (g !== gen) return;
    R.score++; markDot(R.i); addStar($('#rocket'));
    $('#rocket').classList.add('launch'); sfx.whoosh(); burst($('.flame'), ['#ffcc33', '#e06f0a', '#e8463b', '#ffffff'], 16);
    await wait(1300); if (g !== gen) return; R.i++; blendNext();
  } else {
    kick(b, 'nope'); b.disabled = true; R.lock = true; R.miss++;
    await sayList(['P:try', ...c.part.map(SOUND)], 150); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'blend', name: 'Blend Rocket', sub: 'fix the blend', tint: 'red', art: () => '<span class="rockettile">🚀<b>fr</b></span>', start: blendStart,
  click(b, d) {
    if (d.blend) { blendPick(b); return true; }
    if (d.act === 'sayw') { if (R.t) sayList(['W:' + R.t.w], 0); return true; }
    if (d.tile !== undefined) return true;
    return false;
  },
});

/* ---------- Magic E ---------- */
function magicStart() { R = { i: 0, score: 0, list: shuffle([...MAGIC]).slice(0, 5) }; magicNext(); }
function magicNext() {
  if (R.i >= 5) return done(R.score);
  const [a, b] = R.list[R.i], A = word(a), B = word(b);
  R.a = A; R.b = B; R.lock = false; R.stage = 0;
  screen(`<section class="game">
   <div class="stage magicstage" id="mstage">
     <div class="mpics"><span class="mpic" id="mpa">${A.e || '✨'}</span><span class="mpic later" id="mpb">${B.e || '✨'}</span></div>
     <div class="trow mword" id="mword">${tiles(A.g)}<span class="eslot" id="eslot"></span></div>
   </div>
   <p class="prompt" id="mp">Read <b class="abc">${a}</b>. Then tap the magic e!</p>
   <div class="row"><button class="wand" id="wand" data-act="wand" aria-label="Magic e"><span class="blk c3">e</span><i>✨</i></button></div>
   <div class="row" id="mq" hidden></div>
   ${dots(R.i)}</section>`);
  sayList([...A.g.map(SOUND), 'W:' + a, ...(R.i === 0 ? ['P:magic'] : [])], 120);
}
async function wandTap() {
  if (R.lock || R.stage) return; const g = gen, A = R.a, B = R.b; R.lock = true; R.stage = 1;
  const wand = $('#wand'); wand.classList.add('used'); sfx.craft();
  $('#mword').innerHTML = tiles(B.g); $('#mword').classList.add('zapped');
  burst($('#mword'), ['#ffcc33', '#ff6fb5', '#7d4ff0', '#ffffff'], 18);
  $('#mpa').classList.add('gone'); $('#mpb').classList.remove('later');
  await sayList([...B.g.map(SOUND), 'W:' + B.w], 140); if (g !== gen) return;
  // quick reading check: hear one of the two words, tap it
  R.ask = Math.random() < 0.5 ? A : B;
  $('#mp').textContent = 'Which word did you hear?';
  const q = $('#mq'); q.hidden = false;
  q.innerHTML = shuffle([A, B]).map(w => `<button class="btn ghost wordbtn" data-mq="${w.w}">${w.w}</button>`).join('');
  await sayList(['W:' + R.ask.w], 0); R.lock = false;
}
async function magicPick(b) {
  if (R.lock || b.disabled) return; const g = gen;
  if (b.dataset.mq === R.ask.w) {
    R.lock = true; b.classList.add('right'); R.score++; addStar(b); markDot(R.i);
    await sayList(['P:yes', 'W:' + R.ask.w], 150); if (g !== gen) return;
    await wait(400); if (g !== gen) return; R.i++; magicNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true;
    await sayList(['P:try', 'W:' + R.ask.w], 150); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'magic', name: 'Magic E', sub: 'cap ➜ cape', tint: 'grape', art: () => '<span class="magictile"><b>cap</b><i>✨</i><b>e</b></span>', start: magicStart,
  click(b, d) {
    if (d.act === 'wand') { wandTap(); return true; }
    if (d.mq) { magicPick(b); return true; }
    if (d.tile !== undefined) { const w = R.stage ? R.b : R.a; if (w) sayList([SOUND(w.g[+d.tile])], 0); return true; }
    return false;
  },
});
