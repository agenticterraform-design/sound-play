// Listening games (no letters needed): Robot Talk (blend sounds into a word), Rhyme Time, I Spy (first sound).
import { SOUND, wordsUpTo, isVowel } from '../data.js';
import { ROBOT, SPK } from '../art.js';
import { sayList } from '../audio.js';
import { logHeard } from '../storage.js';
import { $, $$, wait, shuffle, pick, st, cw, gen, screen, addStar, dots, markDot, draw, wordWeight, register, done } from '../core.js';
import { kick } from '../fx.js';

let R = {};
const pictured = () => wordsUpTo(cw()).filter(w => w.r);
const choicesHTML = (opts, attr) => `<div class="choices">${opts.map(w => `<button class="pic" ${attr}="${w.w}" aria-label="${w.w}">${w.e}</button>`).join('')}</div>`;

/** Say each option's name in turn and light it up, so a child who can't read knows what each picture is. */
async function nameOptions(g) {
  const bs = $$('.choices .pic');
  for (const b of bs) {
    if (g !== gen) return;
    b.classList.add('lit'); const ok = await sayList(['W:' + b.dataset.opt], 0); b.classList.remove('lit');
    if (!ok) return; await wait(250);
  }
}

/* ---------- Robot Talk: the robot says a word in sounds, he finds the picture ---------- */
function robotStart() { R = { i: 0, score: 0 }; robotNext(); }
function robotNext() {
  if (R.i >= 5) return done(R.score);
  const pool = pictured(), [t] = draw(pool, 1, wordWeight);
  const others = shuffle(pool.filter(w => w.e !== t.e && w.w !== t.w)).slice(0, 2);
  R.t = t; R.lock = false; R.missed = false;
  screen(`<section class="game">
   <div class="stage robotstage">${ROBOT}<div class="beads" id="beads">${t.g.map(() => '<i></i>').join('')}</div></div>
   <p class="prompt">Robot says a word in little sounds. Which picture is it?</p>
   ${choicesHTML(shuffle([t, ...others]), 'data-opt')}
   <div class="row"><button class="btn" data-act="again">${SPK} Hear again</button></div>
   ${dots(R.i)}</section>`);
  robotSay();
}
async function robotSay() {
  const rb = $('.stage .robot'), bs = $$('#beads i');
  bs.forEach(b => b.classList.remove('on')); if (rb) rb.classList.add('talk');
  const ok = await sayList(R.t.g.map(SOUND), 420, i => bs.forEach((b, k) => b.classList.toggle('on', k <= i)));
  if (ok && rb) rb.classList.remove('talk');
}
async function robotPick(b) {
  if (R.lock || b.disabled) return; const g = gen, t = R.t;
  if (b.dataset.opt === t.w) {
    R.lock = true; b.classList.add('right'); R.score++; addStar(b); markDot(R.i); logHeard(t.w, !R.missed);
    const rb = $('.stage .robot'); if (rb) rb.classList.add('talk', 'happy');
    await sayList(['P:yes', 'W:' + t.w], 80); if (g !== gen) return; if (rb) rb.classList.remove('talk');
    await wait(500); if (g !== gen) return; R.i++; robotNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true; R.missed = true;
    await sayList(['P:oops'], 0); if (g !== gen) return; R.lock = false; robotSay();
  }
}
register({
  id: 'robot', name: 'Robot Talk', sub: 'listen &amp; guess', tint: 'blue', art: () => ROBOT, start: robotStart,
  click(b, d) { if (d.opt) { robotPick(b); return true; } if (d.act === 'again') { robotSay(); return true; } return false; },
});

/* ---------- Rhyme Time: which picture rhymes with this one? ---------- */
const rime = w => { const k = w.g.findIndex(isVowel); return k < 0 ? '' : w.g.slice(k).map(SOUND).join(' '); };
function rhymeStart() { R = { i: 0, score: 0 }; rhymeNext(); }
function rhymeNext() {
  if (R.i >= 5) return done(R.score);
  const pool = pictured();
  const groups = {}; pool.forEach(w => { (groups[rime(w)] = groups[rime(w)] || []).push(w); });
  const fams = Object.values(groups).filter(f => new Set(f.map(w => w.e)).size >= 2);
  const fam = pick(fams), [t, m] = shuffle(fam.filter((w, i, a) => a.findIndex(x => x.e === w.e) === i)).slice(0, 2);
  const others = shuffle(pool.filter(w => rime(w) !== rime(t) && w.e !== t.e && w.e !== m.e)).slice(0, 2);
  R.t = t; R.m = m; R.lock = true; R.missed = false;
  screen(`<section class="game">
   <div class="stage rhymestage"><button class="pic big" data-act="again" aria-label="${t.w}">${t.e}</button><span class="notes" aria-hidden="true">♪ ♫</span></div>
   <p class="prompt">Which one rhymes with <b class="abc">${t.w}</b>?</p>
   ${choicesHTML(shuffle([m, ...others]), 'data-opt')}
   <div class="row"><button class="btn" data-act="again">${SPK} Hear again</button></div>
   ${dots(R.i)}</section>`);
  rhymeSay();
}
async function rhymeSay() {
  const g = gen; R.lock = true;
  kick($('.rhymestage .big'), 'bump');
  const ok = await sayList(['W:' + R.t.w, 'P:rhyme'], 250); if (!ok || g !== gen) return;
  await wait(200); await nameOptions(g); if (g === gen) R.lock = false;
}
async function rhymePick(b) {
  if (b.disabled) return; const g = gen;
  if (R.lock) { R.lock = false; }                // tapping while names are read is fine
  if (b.dataset.opt === R.m.w) {
    R.lock = true; b.classList.add('right'); R.score++; addStar(b); markDot(R.i);
    await sayList(['P:yes', 'W:' + R.t.w, 'W:' + R.m.w], 200); if (g !== gen) return;
    await wait(400); if (g !== gen) return; R.i++; rhymeNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true;
    await sayList(['W:' + b.dataset.opt, 'P:try', 'W:' + R.t.w], 200); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'rhyme', name: 'Rhyme Time', sub: 'find the rhyme', tint: 'grape', art: () => '<span class="rhymetile"><b>🐱</b><i>♪</i><b>🎩</b></span>', start: rhymeStart,
  click(b, d) { if (d.opt) { rhymePick(b); return true; } if (d.act === 'again') { rhymeSay(); return true; } return false; },
});

/* ---------- I Spy: which picture starts with this sound? ---------- */
function spyStart() { R = { i: 0, score: 0 }; spyNext(); }
function spyNext() {
  if (R.i >= 5) return done(R.score);
  const pool = pictured(), [t] = draw(pool, 1, wordWeight), s0 = SOUND(t.g[0]);
  const others = []; shuffle(pool.filter(w => w.e !== t.e)).forEach(w => { const s = SOUND(w.g[0]); if (others.length < 2 && s !== s0 && !others.some(o => SOUND(o.g[0]) === s)) others.push(w); });
  R.t = t; R.s = s0; R.lock = true;
  screen(`<section class="game">
   <div class="stage spystage"><span class="spyglass" aria-hidden="true">🔍</span><button class="ear" data-act="again" aria-label="Hear the sound again">${SPK}</button></div>
   <p class="prompt">I spy something that starts with this sound!</p>
   ${choicesHTML(shuffle([t, ...others]), 'data-opt')}
   ${dots(R.i)}</section>`);
  spySay();
}
async function spySay() {
  const g = gen; R.lock = true;
  const ok = await sayList(['P:starts', R.s, R.s], 350); if (!ok || g !== gen) return;
  await wait(250); await nameOptions(g); if (g === gen) R.lock = false;
}
async function spyPick(b) {
  if (b.disabled) return; const g = gen;
  R.lock = false;
  if (b.dataset.opt === R.t.w) {
    R.lock = true; b.classList.add('right'); R.score++; addStar(b); markDot(R.i);
    await sayList(['P:yes', R.s, 'W:' + R.t.w], 200); if (g !== gen) return;
    await wait(400); if (g !== gen) return; R.i++; spyNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true;
    await sayList(['W:' + b.dataset.opt, 'P:try', R.s, R.s], 250); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'ispy', name: 'I Spy', sub: 'first sounds', tint: 'orange', art: () => '<span class="spytile">🔍<b>☀️</b></span>', start: spyStart,
  click(b, d) { if (d.opt) { spyPick(b); return true; } if (d.act === 'again') { spySay(); return true; } return false; },
});
