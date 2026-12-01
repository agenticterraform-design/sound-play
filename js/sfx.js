// Little game sounds (gem ding, block place, block break, fanfare), made on the fly with Web Audio. No files.
// They are short and quiet and never play under a letter sound, so they don't cover the phonics.
// Parents can switch them off in Parents > Tips.
import { store } from './storage.js';

let ac = null, on = store.get('sfx', true);
export const sfxOn = () => on;
export function setSfx(v) { on = !!v; store.set('sfx', on); }

/** Call on every touch: phones only allow Web Audio after a tap. */
export function unlockSfx() {
  try {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  } catch (e) { ac = null; }
}

function tone(f, t, d, { type = 'square', vol = 0.045, to = 0 } = {}) {
  const s = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, s);
  if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + d + 0.03);
}
function noise(t, d, { vol = 0.08, freq = 1200, type = 'lowpass' } = {}) {
  const n = Math.max(1, Math.floor(ac.sampleRate * d)), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0);
  for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.currentTime + t, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(ac.destination); src.start(s);
}
let busyUntil = 0;
/** Milliseconds until the last game sound has finished. audio.js waits this long before each clip,
 *  so a thud or whoosh never covers a letter sound (a short "t" would be lost under it). */
export const sfxQuietIn = () => Math.max(0, busyUntil - performance.now());
const play = (fn, secs) => {
  if (!on || !ac || ac.state !== 'running') return;
  try { fn(); busyUntil = Math.max(busyUntil, performance.now() + secs * 1000 + 30); } catch (e) { /* ignore */ }
};

export const sfx = {
  coin: () => play(() => { tone(988, 0, 0.07); tone(1319, 0.07, 0.22); }, 0.29),
  place: () => play(() => { tone(190, 0, 0.09, { type: 'triangle', vol: 0.14, to: 90 }); noise(0, 0.05, { vol: 0.05, freq: 900 }); }, 0.09),
  crack: () => play(() => { noise(0, 0.2, { vol: 0.12, freq: 1800 }); tone(150, 0, 0.12, { vol: 0.04, to: 60 }); }, 0.2),
  pop: () => play(() => tone(620, 0, 0.09, { type: 'triangle', vol: 0.08, to: 1040 }), 0.09),
  tick: () => play(() => tone(1400, 0, 0.03, { vol: 0.02 }), 0.03),
  boop: () => play(() => tone(330, 0, 0.14, { type: 'triangle', vol: 0.07, to: 220 }), 0.14),
  whoosh: () => play(() => noise(0, 0.45, { vol: 0.07, freq: 700, type: 'bandpass' }), 0.45),
  craft: () => play(() => { [523, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.12, { vol: 0.04 })); }, 0.26),
  fanfare: () => play(() => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.11, 0.14, { vol: 0.045 })); tone(1047, 0.34, 0.45, { vol: 0.05 }); }, 0.79),
};
