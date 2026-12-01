// Letter Sounds (meet each sound with a picture and an action) and Sound Mine (hear a sound, mine its block).
import { G, SOUND, show, graphemesUpTo, graphemesOf, WORLDS } from '../data.js';
import { SPK, PICK, ORE } from '../art.js';
import { sayList } from '../audio.js';
import { logLetter } from '../storage.js';
import { $, $$, wait, shuffle, st, cw, gen, screen, addStar, dots, markDot, weighted, missRate, tint, sizeCls, register, done } from '../core.js';
import { burst, kick } from '../fx.js';
import { sfx } from '../sfx.js';

let R = {}, cur = null;
const visible = gs => gs.filter(g => !G[g].hidden);
/** Another grapheme is written the same way (oo in moon, oo in book): show its picture on the block. */
const twinLook = g => Object.values(G).some(x => !x.hidden && x.g !== g && show(x.g) === show(g));

/* ---------- Letter Sounds ---------- */
function lettersStart() {
  const now = visible(graphemesOf(st.world)), before = visible(graphemesUpTo(st.world - 1));
  if (!now.includes(cur) && !before.includes(cur)) cur = now[0] || before[0];
  const blocks = gs => `<div class="blocks">${gs.map(g => `<button class="blk ${tint(g)}${sizeCls(show(g))}" data-l="${g}" aria-label="Sound ${show(g)}">${show(g)}${twinLook(g) ? `<i class="kw">${G[g].e}</i>` : ''}</button>`).join('')}</div>`;
  screen(`<section class="game">
   <div class="spot" id="spot"></div>
   ${now.length ? `<p class="lbl2">${WORLDS[st.world].icon} New in ${WORLDS[st.world].name}</p>${blocks(now)}` : ''}
   ${before.length ? `<details class="before"${now.length ? '' : ' open'}><summary>Sounds from earlier worlds</summary>${blocks(before)}</details>` : ''}
  </section>`);
  showLetter(cur, true);
}
function showLetter(g, quiet) {
  cur = g; const d = G[g], twin = Object.values(G).filter(x => !x.hidden && x.k === d.k && x.g !== g && x.world <= st.world).map(x => show(x.g));
  $('#spot').innerHTML = `<div class="blk bigblk ${tint(g)}${sizeCls(show(g))}">${show(g)}</div><div><div class="emo">${d.e}</div><p class="key">Says <b>${d.say}</b>, like ${d.w}</p><p class="act">Do it together: ${d.a}</p>${twin.length ? `<p class="twin">Same sound: <b class="abc">${twin.join(', ')}</b></p>` : ''}<div class="row"><button class="btn" style="--c:var(--green)" data-act="hear">${SPK} Hear it</button><button class="btn ghost" data-act="nextL">Next &rarr;</button></div></div>`;
  $$('.blocks .blk').forEach(b => b.classList.toggle('sel', b.dataset.l === g));
  if (!quiet) { kick($('#spot .bigblk'), 'bump'); sayLetter(); }
}
function sayLetter() { const k = SOUND(cur); sayList([k, k, 'W:' + G[cur].w], 300); }
register({
  id: 'letters', name: 'Letter Sounds', sub: 'tap, hear, move', tint: 'green',
  art: () => { const gs = visible(graphemesOf(st.world)).slice(0, 3); const ls = gs.length ? gs : ['s', 'a', 't']; return `<span class="mini">${ls.map(g => `<b class="blk ${tint(g)}${sizeCls(show(g))}">${show(g)}</b>`).join('')}</span>`; },
  start: lettersStart,
  click(b, d) {
    if (d.l) { showLetter(d.l); return true; }
    if (d.act === 'hear') { sayLetter(); return true; }
    if (d.act === 'nextL') { const all = $$('.blocks .blk').map(x => x.dataset.l); showLetter(all[(all.indexOf(cur) + 1) % all.length]); return true; }
    return false;
  },
});

/* ---------- Sound Mine ---------- */
function huntStart() { R = { i: 0, score: 0, last: '' }; huntNext(); }
function huntNext() {
  if (R.i >= 5) return done(R.score);
  const ls = visible(graphemesUpTo(cw()));
  const t = weighted(ls.filter(g => SOUND(g) !== R.last), g => (G[g].world === cw() ? 3 : 1) + missRate(g) * 3);
  const others = [];
  shuffle(ls.filter(g => SOUND(g) !== SOUND(t) && show(g) !== show(t))).sort((a, b) => (G[b].world === G[t].world) - (G[a].world === G[t].world))
    .forEach(g => { if (others.length < 2 && !others.some(o => SOUND(o) === SOUND(g) || show(o) === show(g))) others.push(g); });
  R.t = t; R.last = SOUND(t); R.miss = 0; R.lock = false;
  screen(`<section class="game">
   <div class="stage minestage"><div class="mrow">${PICK}<button class="ear" data-act="again" aria-label="Hear the sound again">${SPK}</button></div><p class="hint" id="hint"></p></div>
   <p class="prompt">Listen. Mine the block that makes that sound!</p>
   <div class="choices">${shuffle([t, ...others]).map(g => `<button class="ore ${tint(g)}" data-hunt="${g}" aria-label="Sound ${show(g)}">${ORE}<b class="${sizeCls(show(g)).trim()}">${show(g)}</b></button>`).join('')}</div>
   ${dots(R.i)}</section>`);
  huntSay();
}
const huntSay = () => { const k = SOUND(R.t); sayList([k, k], 350); };
async function huntPick(b) {
  if (R.lock || b.disabled) return; const g = gen, d = G[R.t];
  if (b.dataset.hunt === R.t) {
    R.lock = true; R.score++; markDot(R.i); logLetter(R.t, R.miss === 0);
    kick($('.minestage .pick'), 'swing');
    burst(b, ['#8e939c', '#6d717a', getComputedStyle(b).getPropertyValue('--c').trim() || '#fff']); sfx.crack(); addStar(b);
    b.classList.add('broken');
    $('#hint').textContent = d.e + ' ' + d.w;
    await sayList(['P:yes', SOUND(R.t), 'W:' + d.w], 200); if (g !== gen) return;
    await wait(500); if (g !== gen) return; R.i++; huntNext();
  } else {
    b.classList.add('wrong'); b.disabled = true; R.miss++; R.lock = true;
    $('#hint').textContent = d.e + ' ' + d.w;
    await sayList(['P:try', SOUND(R.t), 'P:like', 'W:' + d.w], 150); if (g !== gen) return; R.lock = false;
  }
}
register({
  id: 'hunt', name: 'Sound Mine', sub: 'find the sound', tint: 'grape',
  art: () => { const g = visible(graphemesOf(st.world))[0] || 'a'; return `<span class="minetile"><span class="ore ${tint(g)}">${ORE}<b class="${sizeCls(show(g)).trim()}">${show(g)}</b></span>${PICK}</span>`; },
  start: huntStart,
  click(b, d) { if (d.hunt) { huntPick(b); return true; } if (d.act === 'again') { huntSay(); return true; } return false; },
});
