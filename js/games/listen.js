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
// Stretchy first sounds (sss, mmm) are the easiest to blend, so the first worlds pick those short words more often.
const STRETCHY = new Set(['S:s', 'S:m', 'S:n', 'S:f', 'S:l', 'S:r', 'S:v', 'S:z', 'S:sh']);
const robotWeight = w => wordWeight(w) * (st.world <= 2 ? (STRETCHY.has(SOUND(w.g[0])) ? 3 : 1) * (w.g.length <= 3 ? 2 : 0.5) : 1);
function robotStart() { R = { i: 0, score: 0, say: 0 }; robotNext(); }
function robotNext() {
  if (R.i >= 5) return done(R.score);
  const pool = pictured(), [t] = draw(pool, 1, robotWeight), s0 = SOUND(t.g[0]);
  // early on, the other pictures start with a different sound, so the first sound alone is already a good clue
  const near = pool.filter(w => w.e !== t.e && w.w !== t.w), easy = near.filter(w => SOUND(w.g[0]) !== s0);
  const others = shuffle(st.world <= 2 && easy.length >= 2 ? easy : near).slice(0, 2);
  R.t = t; R.lock = false; R.missed = false;
  screen(`<section class="game">
   <div class="stage robotstage">${ROBOT}<div class="beads" id="beads">${t.g.map(() => '<i></i>').join('')}</div></div>
   <p class="prompt">Robot says a word in little sounds: slowly, then fast. Which picture is it?</p>
   ${choicesHTML(shuffle([t, ...others]), 'data-opt')}
   <div class="row"><button class="btn" data-act="again">${SPK} Hear again</button></div>
   ${dots(R.i)}</section>`);
  robotSay();
}
/** Light the bead of the sound being said. When the sounds are said fast, the beads squeeze together like a word. */
function beads(fast) {
  const box = $('#beads'), bs = $$('#beads i'); if (!box) return () => {};
  box.classList.toggle('zip', !!fast); bs.forEach(b => { b.classList.toggle('on', false); b.classList.toggle('now', false); });
  return i => bs.forEach((b, k) => { b.classList.toggle('on', k <= i); b.classList.toggle('now', k === i); });
}
/** Say the sounds slowly (one bead at a time), then fast, so they run together into the word. */
async function robotSay() {
  const g = gen, my = ++R.say, rb = $('.stage .robot'), sounds = R.t.g.map(SOUND);
  if (rb) rb.classList.add('talk');
  const ok = await sayList(sounds, 650, beads(false));
  if (ok && g === gen && my === R.say) { await wait(500); if (g !== gen || my !== R.say) return; await sayList(sounds, 0, beads(true)); }
  if (g !== gen || my !== R.say) return;
  $$('#beads i').forEach(b => b.classList.toggle('now', false)); if (rb) rb.classList.toggle('talk', false);
}
async function robotPick(b) {
  if (R.lock || b.disabled) return; const g = gen, t = R.t;
  if (b.dataset.opt === t.w) {
    R.lock = true; R.say++; b.classList.add('right'); R.score++; addStar(b); markDot(R.i); logHeard(t.w, !R.missed);
    const rb = $('.stage .robot'); if (rb) rb.classList.add('talk', 'happy');
    await sayList(['P:yes'], 0); if (g !== gen) return;
    await sayList(t.g.map(SOUND), 0, beads(true)); if (g !== gen) return;   // the sounds once more, fast, then the word
    await wait(150); if (g !== gen) return;
    await sayList(['W:' + t.w], 0); if (g !== gen) return; if (rb) rb.classList.toggle('talk', false);
    await wait(500); if (g !== gen) return; R.i++; robotNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.lock = true; R.missed = true; R.say++;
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
