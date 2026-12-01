// Plays sound clips by key, one after another, through ONE audio element.
// One shared element matters on phones: once a tap has started it, later clips may play without a tap.
// A parent's own recording for a key (stored in IndexedDB) always wins over the built-in clip.
import { textOf } from './data.js';
import { allVoices } from './storage.js';
import { sfxQuietIn } from './sfx.js';

const A = new Audio();
A.preload = 'auto';
const overrides = new Map();   // key -> object URL of the parent's recording
let tok = 0, curFin = null, unlocked = false;
let onBlocked = () => {};

export const builtinSrc = key => `sounds/${key.replace(':', '_')}.mp3`;
const srcOf = key => overrides.get(key) || builtinSrc(key);
export const hasOwn = key => overrides.has(key);
export const ownCount = () => overrides.size;

export async function loadOwnVoices() {
  try { const all = await allVoices(); for (const [k, b] of all) overrides.set(k, URL.createObjectURL(b)); } catch (e) { /* private mode etc. */ }
}
export function setOwn(key, blob) {
  if (overrides.has(key)) URL.revokeObjectURL(overrides.get(key));
  if (blob) overrides.set(key, URL.createObjectURL(blob)); else overrides.delete(key);
}

/* Fallback when a clip can't load: the phone's own voice, if it has one. */
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
function sayTTS(text) {
  return new Promise(res => {
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    if (!synth) return setTimeout(fin, 300);
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'en-IN'; u.rate = 0.82;
      u.onend = fin; u.onerror = fin; setTimeout(fin, 900 + text.length * 170); synth.speak(u);
    } catch (e) { fin(); }
  });
}

function playSrc(src, key) {
  return new Promise(res => {
    let done = false, to = 0, failed = false;
    const fin = () => { if (done) return; done = true; clearTimeout(to); A.onended = A.onerror = null; if (curFin === fin) curFin = null; res(failed); };
    curFin = fin;
    A.onended = fin;
    A.onerror = () => { failed = true; fin(); };
    to = setTimeout(fin, 6000);
    try {
      A.src = src;
      const p = A.play();
      if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') onBlocked(); else failed = true; fin(); });
    } catch (e) { failed = true; fin(); }
  }).then(failed => (failed && key ? sayTTS(textOf(key)) : undefined));
}

export function stopSound() {
  try { A.pause(); } catch (e) { /* ignore */ }
  if (curFin) curFin();
  if (synth && (synth.speaking || synth.pending)) synth.cancel();
}

const wait = ms => new Promise(r => setTimeout(r, ms));

/** Play keys in order with a gap between them. Starting a new list stops the old one.
 *  Resolves true if the whole list played, false if it was interrupted. */
export async function sayList(keys, gap = 0, onEach) {
  const my = ++tok; stopSound();
  for (let i = 0; i < keys.length; i++) {
    if (my !== tok) return false;
    const q = sfxQuietIn(); if (q) { await wait(q); if (my !== tok) return false; }   // let a game sound finish first
    if (onEach) onEach(i);
    await playSrc(srcOf(keys[i]), keys[i]);
    if (gap && i < keys.length - 1) await wait(gap);
  }
  return my === tok;
}
export function stopAll() { tok++; stopSound(); }

/** Play the built-in clip (ignoring the parent's recording). Used in the My voice screen. */
export function playBuiltin(key) { const my = ++tok; stopSound(); return playSrc(builtinSrc(key), key).then(() => my === tok); }

/** Call once at start-up. The first touch anywhere starts a silent clip, which unlocks audio on iPhone and Android. */
export function initAudio(blockedHandler) {
  onBlocked = blockedHandler || onBlocked;
  document.addEventListener('pointerdown', () => {
    if (unlocked) return; unlocked = true;
    try { A.src = 'sounds/silent.mp3'; const p = A.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
  }, true);
}
