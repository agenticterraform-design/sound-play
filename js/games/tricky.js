// Tricky Slime: tricky words (the, was, said ...) can't be sounded out yet, so he learns them by sight.
// The word shows on a sign and is said; then it hides among slimes and he finds the matching one.
import { trickyUpTo } from '../data.js';
import { SPK } from '../art.js';
import { sayList } from '../audio.js';
import { logTricky } from '../storage.js';
import { $, wait, shuffle, cw, gen, screen, addStar, dots, markDot, drawN, wkey, register, done } from '../core.js';
import { kick, burst } from '../fx.js';
import { sfx } from '../sfx.js';

let R = {};
const SLIMES = ['#5dd35d', '#4ec7f0', '#ff8ad8', '#ffcc33'];
function start() { const pool = trickyUpTo(cw()); R = { i: 0, score: 0, pool, list: drawN(pool, 5, t => (t.world === cw() ? 3 : 1)) }; next(); }
function next() {
  if (R.i >= 5 || !R.list[R.i]) return done(R.score);
  const t = R.list[R.i]; R.t = t; R.lock = true; R.miss = false;
  const others = shuffle(R.pool.filter(x => x.w !== t.w && x.w.length > 0)).slice(0, 2);
  screen(`<section class="game">
   <div class="stage trickystage"><div class="tsign" id="tsign"><span class="tw abc">${t.w}</span></div></div>
   <p class="prompt" id="tp">Look and listen: this is a tricky word.</p>
   <div class="slimes" id="slimes" hidden>${shuffle([t, ...others]).map((x, k) => `<button class="slime" style="--sl:${SLIMES[k % 4]}" data-tw="${x.w}" aria-label="${x.w}"><i class="eyes" aria-hidden="true"></i><b class="abc">${x.w}</b></button>`).join('')}</div>
   <div class="row"><button class="btn" data-act="again">${SPK} Hear it</button></div>
   ${dots(R.i)}</section>`);
  show();
}
async function show() {
  const g = gen;
  const ok = await sayList([wkey(R.t.w), wkey(R.t.w)], 500); if (!ok || g !== gen) return;
  await wait(400); if (g !== gen) return;
  $('#tsign').classList.add('hide'); $('#slimes').hidden = false; $('#tp').textContent = 'Find it! Tap the slime with that word.';
  sayList(['P:find', wkey(R.t.w)], 200); R.lock = false;
}
async function pickSlime(b) {
  if (R.lock || b.disabled) return; const g = gen;
  if (b.dataset.tw === R.t.w) {
    R.lock = true; b.classList.add('splat'); burst(b, [getComputedStyle(b).getPropertyValue('--sl').trim(), '#ffffff'], 16); sfx.pop();
    R.score++; addStar(b); markDot(R.i); logTricky(R.t.w, !R.miss);
    await sayList(['P:yes', wkey(R.t.w)], 150); if (g !== gen) return;
    await wait(400); if (g !== gen) return; R.i++; next();
  } else {
    kick(b, 'nope'); b.disabled = true; b.classList.add('wrong'); R.miss = true; R.lock = true;
    await sayList([wkey(b.dataset.tw), 'P:try', wkey(R.t.w)], 200); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'tricky', name: 'Tricky Slime', sub: 'tricky words', tint: 'green', art: () => '<span class="slimetile"><b class="abc">the</b></span>', start,
  click(b, d) {
    if (d.tw) { pickSlime(b); return true; }
    if (d.act === 'again') { if (R.t) { sayList([wkey(R.t.w)], 0); kick($('#tsign:not(.hide)') || $('#slimes'), 'bump'); } return true; }
    return false;
  },
});
