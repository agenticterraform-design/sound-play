// Lava Jump: the floor is lava! Hear a word, see its picture, and jump onto the block with that word written on it.
// The other blocks differ by one sound, most often the LAST one (cat / cap / can), so he has to read to the end.
import { wordsUpTo, isVowel, SOUND } from '../data.js';
import { SPK, avatarSVG } from '../art.js';
import { sayList } from '../audio.js';
import { logRead } from '../storage.js';
import { $, $$, wait, shuffle, cw, gen, screen, addStar, dots, markDot, draw, wordWeight, register, done } from '../core.js';
import { getAvatar } from '../look.js';
import { burst, kick } from '../fx.js';
import { sfx } from '../sfx.js';

let R = {};
const same = (a, b) => a.length === b.length && a.every((g, i) => g === b[i]);
/** Graphemes that differ, position by position (only for words with the same number of sounds). */
const diffs = (a, b) => (a.length === b.length ? a.map((g, i) => (g === b[i] ? -1 : i)).filter(i => i >= 0) : null);

/** Two other real words, as close to the target as possible: first the ones that differ only in the last sound. */
function decoys(t, pool) {
  const rank = w => {
    if (w.w === t.w || same(w.g, t.g)) return 99;
    const d = diffs(w.g, t.g), last = t.g.length - 1;
    if (d && d.length === 1 && d[0] === last) return 0;                       // cat / cap
    if (d && d.length === 1 && !isVowel(t.g[d[0]])) return 1;                  // cat / bat
    if (d && d.length === 1) return 2;                                          // cat / cot
    if (w.g[0] === t.g[0] && Math.abs(w.g.length - t.g.length) <= 1) return 3; // same start
    return 4;
  };
  const by = {}; pool.forEach(w => { const r = rank(w); if (r < 99) (by[r] = by[r] || []).push(w); });
  const out = [];
  for (const r of [0, 1, 2, 3, 4]) for (const w of shuffle(by[r] || [])) if (out.length < 2 && !out.some(o => o.w === w.w)) out.push(w);
  return out;
}

function jumpStart() {
  const pool = wordsUpTo(cw()).filter(w => w.r && w.w.length <= 7);
  R = { i: 0, score: 0, list: draw(pool, 5, wordWeight), first: true };
  jumpNext();
}
function jumpNext() {
  if (R.i >= 5) return done(R.score);
  const t = R.list[R.i], opts = shuffle([t, ...decoys(t, wordsUpTo(cw()).filter(w => !w.w.includes(' ')))]);
  R.t = t; R.lock = true; R.miss = 0;
  screen(`<section class="game">
   <div class="lavastage" id="lava">
     <div class="ledge l"><span class="jumper" id="jumper">${avatarSVG(getAvatar())}</span></div>
     <div class="ledge r"><span class="goal" aria-hidden="true">🚩</span></div>
     <button class="sign" data-act="again" aria-label="Hear the word again"><span class="e">${t.e}</span>${SPK}</button>
     <div class="jblocks">${opts.map((w, k) => `<button class="jb" data-jw="${w.w}" style="--d:${k * 0.35}s">${w.w}</button>`).join('')}</div>
     <div class="lavaflow" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
   </div>
   <p class="prompt">The floor is lava! Jump on the word for ${t.e}</p>
   ${dots(R.i)}</section>`);
  jumpSay();
}
async function jumpSay() {
  const g = gen; R.lock = true;
  kick($('#lava .sign'), 'bump');
  await sayList([...(R.first ? ['P:jump'] : []), 'W:' + R.t.w], 250); R.first = false;
  if (g === gen) R.lock = false;
}

/** Move the avatar in an arc from where it is now to the top of `el` (all in stage coordinates). */
function hop(el, ms = 650) {
  const me = $('#jumper'), stage = $('#lava'); if (!me || !stage || !el) return Promise.resolve();
  const a = me.getBoundingClientRect(), b = el.getBoundingClientRect();
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top - a.bottom + 2;
  const from = me.dataset.at ? JSON.parse(me.dataset.at) : [0, 0], to = [from[0] + dx, from[1] + dy];
  me.dataset.at = JSON.stringify(to);
  const peak = Math.min(from[1], to[1]) - 34;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1;
  const anim = me.animate([
    { transform: `translate(${from[0]}px,${from[1]}px)` },
    { transform: `translate(${(from[0] + to[0]) / 2}px,${peak}px)`, offset: 0.45 },
    { transform: `translate(${to[0]}px,${to[1]}px)` },
  ], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
  // the timer is a backup: some phones pause animations (battery saver), and the game must never get stuck
  return new Promise(r => { anim.onfinish = r; anim.oncancel = r; setTimeout(r, ms + 150); });
}

async function jumpPick(b) {
  if (R.lock || b.disabled) return; const g = gen, t = R.t;
  if (b.dataset.jw === t.w) {
    R.lock = true; R.score++; markDot(R.i); if (!R.miss) logRead(t.w);
    $$('.jb').forEach(x => { if (x !== b) x.classList.add('away'); });
    await hop(b); if (g !== gen) return;
    b.classList.add('safe'); sfx.place(); addStar(b);
    await sayList(['P:yes'], 0); if (g !== gen) return;
    await sayList(t.g.map(SOUND), 0); if (g !== gen) return;      // the sounds fast, then the word: c-a-t, cat
    await wait(120); if (g !== gen) return;
    await sayList(['W:' + t.w], 0); if (g !== gen) return;
    await hop($('#lava .ledge.r'), 700); if (g !== gen) return;
    burst($('#lava .goal'), ['#ffcc33', '#e8463b', '#ffffff'], 14);
    await wait(450); if (g !== gen) return; R.i++; jumpNext();
  } else {
    R.lock = true; R.miss++; b.disabled = true; b.classList.add('sink'); sfx.boop();
    burst(b, ['#ff7a1a', '#ffcc33', '#e8463b'], 10);
    kick($('#jumper'), 'wobble');
    await sayList(['W:' + b.dataset.jw, 'P:try', 'W:' + t.w], 220); if (g !== gen) return;
    R.lock = false;
  }
}

register({
  id: 'jump', name: 'Lava Jump', sub: 'read &amp; jump', tint: 'red',
  art: () => `<span class="lavatile"><b>cat</b><i></i></span>`,
  start: jumpStart,
  click(b, d) {
    if (d.jw) { jumpPick(b); return true; }
    if (d.act === 'again') { if (!R.lock) jumpSay(); return true; }
    return false;
  },
});
