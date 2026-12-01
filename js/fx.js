// Visual treats: a gem that flies to the gem counter, block-break bits, square confetti.
// All of them skip themselves when the phone asks for reduced motion.
import { GEM } from './art.js';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = () => document.getElementById('fx');
const mid = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

/** A gem flies from one element to another; onArrive runs when it lands (straight away with reduced motion). */
export function flyGem(from, to, onArrive) {
  const done = () => { if (onArrive) onArrive(); };
  if (!from || !to || reduced() || !from.isConnected) return done();
  const a = mid(from), b = mid(to), el = document.createElement('div');
  el.className = 'flygem'; el.innerHTML = GEM;
  el.style.left = (a.x - 20) + 'px'; el.style.top = (a.y - 20) + 'px';
  layer().appendChild(el);
  const dx = b.x - a.x - 14, dy = b.y - a.y;
  const anim = el.animate([
    { transform: 'translate(0,0) scale(.5)', opacity: 0 },
    { transform: `translate(${dx * 0.15}px,-70px) scale(1.5)`, opacity: 1, offset: 0.35 },
    { transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 1 },
  ], { duration: 850, easing: 'cubic-bezier(.45,0,.55,1)' });
  anim.onfinish = () => { el.remove(); done(); };
  anim.oncancel = anim.onfinish;
}

/** Little square bits fly out of an element, like a block breaking. */
export function burst(el, colors, n = 14) {
  if (!el || reduced() || !el.isConnected) return;
  const c = mid(el), L = layer();
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'), s = 7 + Math.round(Math.random() * 8);
    b.className = 'bit';
    b.style.cssText = `left:${c.x - s / 2}px;top:${c.y - s / 2}px;width:${s}px;height:${s}px;background:${colors[i % colors.length]}`;
    L.appendChild(b);
    const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 80;
    const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 40;
    b.animate([
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${Math.round(Math.random() * 200)}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx * 1.25}px,${dy + 160}px) rotate(260deg)`, opacity: 0 },
    ], { duration: 750 + Math.random() * 350, easing: 'ease-out' }).onfinish = () => b.remove();
  }
}

/** Square confetti rains down from the top. */
export function confetti(colors) {
  if (reduced()) return;
  const box = document.createElement('div'); box.className = 'conf';
  box.innerHTML = Array.from({ length: 46 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;animation-duration:${(1.8 + Math.random()).toFixed(2)}s"></i>`).join('');
  layer().appendChild(box);
  setTimeout(() => box.remove(), 3400);
}

/** Restart a one-shot CSS animation class on an element. */
export function kick(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
