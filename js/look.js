// My Look: the child dresses up a blocky avatar. It rides the mine cart and cheers at the end of each round.
// Hats unlock with gems earned (all time).
import { SKINS, HAIRS, SHIRTS, PANTS, HATS, AVATAR_DEFAULT } from './data.js';
import { avatarSVG, GEM } from './art.js';
import { store } from './storage.js';
import { sfx } from './sfx.js';
import { kick } from './fx.js';

let ctx = null;
export function getAvatar() { return Object.assign({}, AVATAR_DEFAULT, store.get('avatar', {})); }

export function openLook(c) {
  ctx = c || ctx;
  const a = getAvatar(), g = ctx.stars();
  const sw = (part, vals, name) => vals.map(v => `<button class="sw${a[part] === v ? ' on' : ''}" data-ava="${part}" data-v="${v}" style="--v:${v}" aria-label="${name}" aria-pressed="${a[part] === v}"></button>`).join('');
  const hats = HATS.map(h => {
    const lock = g < h.need;
    return `<button class="sw hat${a.hat === h.id ? ' on' : ''}${lock ? ' locked' : ''}" data-ava="hat" data-v="${h.id}" aria-label="${h.name}${lock ? `, unlocks at ${h.need} gems` : ''}" aria-pressed="${a.hat === h.id}">${avatarSVG({ ...a, hat: h.id }, 'hico', 16)}${lock ? `<span class="lk">${GEM}${h.need}</span>` : ''}</button>`;
  }).join('');
  ctx.screen(`<section class="look">
    <div class="lookstage"><div class="bigava" id="bigava">${avatarSVG(a)}</div></div>
    <div class="opts">
      <div class="opt"><h3>Hat</h3><div class="sws">${hats}</div></div>
      <div class="opt"><h3>Shirt</h3><div class="sws">${sw('shirt', SHIRTS, 'Shirt colour')}</div></div>
      <div class="opt"><h3>Pants</h3><div class="sws">${sw('pants', PANTS, 'Pants colour')}</div></div>
      <div class="opt"><h3>Hair</h3><div class="sws">${sw('hair', HAIRS, 'Hair colour')}</div></div>
      <div class="opt"><h3>Skin</h3><div class="sws">${sw('skin', SKINS, 'Skin colour')}</div></div>
    </div>
    <div class="row"><button class="btn" style="--c:var(--green)" data-act="home">Done!</button></div>
  </section>`);
}

/** Returns true when the tap belonged to My Look. */
export function handleLookClick(b) {
  const d = b.dataset; if (!d.ava) return false;
  const h = d.ava === 'hat' && HATS.find(x => x.id === d.v);
  if (h && ctx.stars() < h.need) { sfx.boop(); kick(b, 'nope'); return true; }
  const a = getAvatar(); a[d.ava] = d.v; store.set('avatar', a);
  document.querySelectorAll(`[data-ava="${d.ava}"]`).forEach(x => { const on = x.dataset.v === d.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  if (d.ava !== 'hat') document.querySelectorAll('.sw.hat').forEach(x => { const id = x.dataset.v, lk = x.querySelector('.lk'); x.innerHTML = avatarSVG({ ...a, hat: id }, 'hico', 16) + (lk ? lk.outerHTML : ''); });
  const big = document.getElementById('bigava'); big.innerHTML = avatarSVG(a); kick(big, 'jump');
  sfx.pop(); return true;
}
