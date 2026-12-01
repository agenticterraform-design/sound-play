// Small, phone-local storage: settings and progress in localStorage, voice recordings in IndexedDB.
// Nothing leaves the phone.

const PREFIX = 'soundplay.';
export const store = {
  get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } },
};

/* ---------- progress ---------- */
// stats = { letters: {s:{ok,miss}}, heard: {cat:{ok,miss}}, read: {cat:n}, built: {cat:{ok,miss}}, days: ['2026-12-01', ...] }
const blank = () => ({ letters: {}, heard: {}, read: {}, built: {}, tricky: {}, days: [] });
export function getStats() { return Object.assign(blank(), store.get('stats', {})); }
function update(fn) { const s = getStats(); fn(s); store.set('stats', s); }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function markPlayed() { update(s => { const t = today(); if (!s.days.includes(t)) s.days = [...s.days, t].slice(-60); }); }
export function logLetter(l, ok) { update(s => { const r = s.letters[l] || (s.letters[l] = { ok: 0, miss: 0 }); ok ? r.ok++ : r.miss++; }); }
export function logHeard(w, ok) { update(s => { const r = s.heard[w] || (s.heard[w] = { ok: 0, miss: 0 }); ok ? r.ok++ : r.miss++; }); }
export function logRead(w) { update(s => { s.read[w] = (s.read[w] || 0) + 1; }); }
export function logTricky(w, ok) { update(s => { const t = s.tricky || (s.tricky = {}); const r = t[w] || (t[w] = { ok: 0, miss: 0 }); ok ? r.ok++ : r.miss++; }); }
export function logBuilt(w, ok) { update(s => { const r = s.built[w] || (s.built[w] = { ok: 0, miss: 0 }); ok ? r.ok++ : r.miss++; }); }
export function resetStats() { store.set('stats', blank()); }

/* ---------- voice recordings (IndexedDB) ---------- */
const DB = 'soundplay', OS = 'voice';
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) return rej(new Error('no indexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const t = d.transaction(OS, mode); const out = fn(t.objectStore(OS));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  }));
}
export const putVoice = (key, blob) => tx('readwrite', s => s.put({ blob, at: Date.now() }, key));
export const delVoice = key => tx('readwrite', s => s.delete(key));
export async function allVoices() {
  const d = await db();
  return new Promise((res, rej) => {
    const out = new Map(); const r = d.transaction(OS).objectStore(OS).openCursor();
    r.onsuccess = () => { const c = r.result; if (c) { out.set(c.key, c.value.blob); c.continue(); } else res(out); };
    r.onerror = () => rej(r.error);
  });
}
