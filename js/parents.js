// The Parents area (behind a grown-ups check): record your own voice, see progress, tips.
import { ORDER, SOUND_SLOTS, WORDS, WORLDS, LAST_WORLD, UNLOCK_GEMS, show } from './data.js';
import { MIC, STOP, PLAY, SPK } from './art.js';
import { sfxOn, setSfx } from './sfx.js';
import { sayList, stopAll, playBuiltin, hasOwn, setOwn, ownCount } from './audio.js';
import { putVoice, delVoice, getStats, resetStats } from './storage.js';
import { canRecord, startRecording } from './recorder.js';

const $ = s => document.querySelector(s);
let ctx = null, tab = 'voice', rec = null, recKey = null, resetArmed = false;
export const VERSION = '4.2';

export function openParents(c, t) {
  ctx = c || ctx; tab = t || tab; resetArmed = false;
  const tabs = [['voice', 'My voice'], ['progress', 'Progress'], ['tips', 'Tips']];
  ctx.screen(`<section class="parents">
    <h2 class="ph">For parents</h2>
    <div class="tabs" role="tablist">${tabs.map(([id, name]) => `<button role="tab" aria-selected="${tab === id}" class="tab${tab === id ? ' on' : ''}" data-ptab="${id}">${name}</button>`).join('')}</div>
    <div id="pbody">${tab === 'voice' ? voiceHTML() : tab === 'progress' ? progressHTML() : tipsHTML()}</div>
  </section>`);
}

/** Called before any screen change: never leave the microphone on. */
export function leaveParents() { if (rec) { const r = rec; rec = null; recKey = null; try { r.stop(); } catch (e) { /* ignore */ } } }

/* ---------- My voice ---------- */
function voiceHTML() {
  const ok = canRecord();
  return `<div class="pcard">
    <p class="lead">Record each sound in your own voice. He will hear you in every game instead of the built-in voice. Start with the world he is playing now.</p>
    <p class="small">Use a quiet room and hold the phone close. Say only the sound, short and clean: "mmm", not "muh". Each recording stops by itself after 2 seconds, or tap stop.</p>
    ${ok ? '' : `<p class="warn">Recording is not available here. It works when Sound Play is opened from its own web address (starting with https), for example after putting it online as the README explains. You can still listen to the built-in sounds below.</p>`}
    <p class="count" id="vcount">${ownCount()} of ${SOUND_SLOTS.length} sounds in your voice</p>
  </div>
  ${WORLDS.slice(2).map(w => { const ss = SOUND_SLOTS.filter(s => s.info.world === w.n); return ss.length ? `<h3 class="vhead">${w.icon} World ${w.n}: ${w.name}</h3><div class="vlist">${ss.map(s => rowHTML(s, ok)).join('')}</div>` : ''; }).join('')}`;
}
function rowHTML({ key, letter, info }, ok) {
  const own = hasOwn(key);
  return `<div class="vrow" id="row-${key.slice(2)}">
    <b class="blk vblk c${info.i % 5}${letter.length > 2 ? ' two' : ''}">${letter}</b>
    <div class="vtxt"><span class="vsay">${info.e} ${info.tip}</span>
      <span class="badge ${own ? 'own' : ''}">${own ? 'Your voice' : 'Built-in voice'}</span>
      <span class="meter" hidden><i></i></span></div>
    <div class="vbtns">
      <button class="vb rec" data-rec="${key}" aria-label="Record ${letter}" ${ok ? '' : 'disabled'}>${MIC}</button>
      <button class="vb" data-playk="${key}" aria-label="Play ${letter}">${PLAY}</button>
      ${own ? `<button class="vb small" data-del="${key}" aria-label="Use the built-in voice for ${letter}">Reset</button>` : ''}
    </div>
  </div>`;
}
function refreshRow(key) {
  const slot = SOUND_SLOTS.find(s => s.key === key); const el = document.getElementById('row-' + key.slice(2));
  if (slot && el) el.outerHTML = rowHTML(slot, canRecord());
  const c = $('#vcount'); if (c) c.textContent = `${ownCount()} of ${SOUND_SLOTS.length} sounds in your voice`;
}
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 4200);
}

async function toggleRecord(key) {
  if (rec && recKey === key) { rec.stop(); return; }     // second tap = stop
  leaveParents(); stopAll();
  const row = document.getElementById('row-' + key.slice(2)); if (!row) return;
  const btn = row.querySelector('.rec'), meter = row.querySelector('.meter'), bar = meter.querySelector('i');
  let r;
  try {
    r = await startRecording({ maxMs: 2200, onLevel: v => { bar.style.width = Math.round(v * 100) + '%'; } });
  } catch (e) {
    toast(e && e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in your browser settings, then try again.' : 'Could not start the microphone on this phone.');
    return;
  }
  rec = r; recKey = key;
  btn.innerHTML = STOP; btn.classList.add('on'); btn.setAttribute('aria-label', 'Stop recording'); meter.hidden = false;
  let res;
  try { res = await r.result; } catch (e) { toast('Recording failed. Please try again.'); }
  if (rec === r) { rec = null; recKey = null; }
  if (!document.getElementById('row-' + key.slice(2))) return;   // left the screen
  if (!res) return refreshRow(key);
  if (res.quiet) { refreshRow(key); return toast("I couldn't hear anything. Hold the phone closer and try again."); }
  try { await putVoice(key, res.blob); } catch (e) { toast('Could not save on this phone (private browsing?).'); }
  setOwn(key, res.blob); refreshRow(key);
  sayList([key], 0);   // play it back straight away
}

/* ---------- Progress ---------- */
function progressHTML() {
  const s = getStats();
  const week = s.days.filter(d => (Date.now() - new Date(d + 'T12:00:00').getTime()) < 7 * 864e5).length;
  const readTotal = Object.values(s.read).reduce((a, b) => a + b, 0);
  const built = Object.values(s.built || {}).reduce((a, r) => a + r.ok + r.miss, 0);
  const heard = Object.values(s.heard).reduce((a, r) => ({ ok: a.ok + r.ok, miss: a.miss + r.miss }), { ok: 0, miss: 0 });
  const rows = ORDER.filter(l => s.letters[l]).map(l => {
    const r = s.letters[l], n = r.ok + r.miss, pct = Math.round(100 * r.ok / n);
    return { l, n, ok: r.ok, pct, weak: n >= 3 && pct < 70 };
  }).sort((a, b) => a.pct - b.pct || b.n - a.n);
  const weak = rows.filter(r => r.weak).map(r => r.l);
  const words = Object.entries(s.read).sort((a, b) => b[1] - a[1]).slice(0, 12);
  return `<div class="pstats">
    <div><b>${ctx.stars()}</b><span>gems won</span></div>
    <div><b>${ctx.open()} of ${LAST_WORLD}</b><span>worlds open</span></div>
    <div><b>${week}</b><span>days played this week</span></div>
    <div><b>${readTotal}</b><span>words read</span></div>
    <div><b>${built}</b><span>words built</span></div>
    <div><b>${heard.ok + heard.miss ? Math.round(100 * heard.ok / (heard.ok + heard.miss)) + '%' : '–'}</b><span>Robot Talk right first time</span></div>
  </div>
  <div class="pcard">
    <h3>Worlds</h3>
    <p class="small">A world opens when he wins ${UNLOCK_GEMS} gems in the one before. You can open worlds yourself to match his school.</p>
    <div class="wlist">${WORLDS.slice(1).map(w => `<div class="wrow${w.n <= ctx.open() ? '' : ' shut'}"><span class="wi">${w.n <= ctx.open() ? w.icon : '🔒'}</span><span><b>${w.n}. ${w.name}</b><span class="small">${w.teach}</span></span><span class="num">${ctx.worldGems(w.n)} gems</span></div>`).join('')}</div>
    <p class="small" style="margin-top:10px">Open worlds up to:</p>
    <div class="row" style="justify-content:flex-start;gap:6px">${WORLDS.slice(1).map(w => `<button class="chip${w.n === ctx.open() ? ' on' : ''}" data-popen="${w.n}" aria-pressed="${w.n === ctx.open()}">${w.n}</button>`).join('')}</div>
  </div>
  ${trickyHTML(s)}
  <div class="pcard">
    <h3>Letter sounds</h3>
    <p class="small">From Sound Mine and Word Craft: how often he found the sound on the first try.</p>
    ${weak.length ? `<p class="lead">Practise next: <b class="abc">${weak.map(show).join(' ')}</b>. Play those in Letter Sounds together and do the actions.</p>` : ''}
    ${rows.length ? `<div class="bars">${rows.map(r => `<div class="brow"><b class="abc">${show(r.l)}</b><span class="track2"><i class="${r.weak ? 'weak' : ''}" style="width:${Math.max(4, r.pct)}%"></i></span><span class="num">${r.ok} of ${r.n}</span></div>`).join('')}</div>`
      : '<p class="small">Nothing yet. Play Sound Mine a few times and his results for each letter will show here.</p>'}
  </div>
  <div class="pcard">
    <h3>Words he has read</h3>
    ${words.length ? `<p class="wordlist">${words.map(([w, n]) => `<span>${(WORDS.find(x => x.w === w) || {}).e || ''} ${w}${n > 1 ? ` ×${n}` : ''}</span>`).join('')}</p>` : '<p class="small">Nothing yet. Words he reads in Ride &amp; Read will show here.</p>'}
  </div>
  <div class="row" style="justify-content:flex-start"><button class="btn ghost" data-preset="1">${resetArmed ? 'Tap again to clear progress' : 'Clear progress'}</button></div>`;
}

function trickyHTML(s) {
  const t = Object.entries(s.tricky || {});
  if (!t.length) return '';
  const known = t.filter(([, r]) => r.ok >= 2).map(([w]) => w), practise = t.filter(([, r]) => r.ok < 2).map(([w]) => w);
  return `<div class="pcard"><h3>Tricky words</h3><p class="small">Words that can't be sounded out yet, from Tricky Slime.</p>
    ${known.length ? `<p>Knows: <span class="wordlist">${known.map(w => `<span>${w}</span>`).join('')}</span></p>` : ''}
    ${practise.length ? `<p>Practise: <span class="wordlist">${practise.map(w => `<span>${w}</span>`).join('')}</span></p>` : ''}</div>`;
}

/* ---------- Tips ---------- */
function tipsHTML() {
  return `<div class="pcard"><ol class="tips">
    <li><b>Follow the worlds.</b> The map goes the way his school teaches: listening, single letters with two- and three-letter words, consonant blends, then sh ch th ng and other letter teams, vowel teams (ai ee oa ...), and magic e. Each world opens after ${UNLOCK_GEMS} gems in the one before, or open it yourself in Progress.</li>
    <li><b>Inside a world, play the games left to right.</b> Meet the sounds (Letter Sounds), find them (Sound Mine), read (Ride &amp; Read, Real or Alien), build (Word Craft, Blend Rocket, Magic E), learn tricky words (Tricky Slime) and read sentences (Story Bridge).</li>
    <li><b>10 minutes a day is plenty.</b> Three games a day opens the daily chest (3 bonus gems), and the flame counts days in a row. Stop while he still wants more.</li>
    <li><b>Gems pay for building.</b> Every right answer wins a gem, and every gem is one block in My World (letter blocks are free). In My World, tap <b>📖 Words</b> and pick a word: glowing blocks show where each letter goes, and he hears the sound to put in. A finished word is said aloud and wins a bonus gem the first time. The book ticks off every word he has built.</li>
    <li><b>Sounds, not "tuh".</b> Stretchy sounds can be held: sssss, mmmmm, fffff. Bouncy sounds are short and crisp: t, p, b (not "tuh", "puh", "buh"), because "tuh-a-puh" doesn't blend into "tap". Robot Talk says a word slowly, sound by sound, then fast, so he hears the sounds join into the word. Try it the same way at home: "mmm... a... p", then "map!"</li>
    <li><b>Record your voice</b> in My voice. Children understand a familiar voice best, and you can say each sound exactly the way his school teaches it.</li>
    <li><b>Do the actions together</b> in Letter Sounds. Moving his body helps him remember.</li>
    <li><b>Real or Alien</b> shows made-up words on purpose. Sounding out a word he has never seen is the real test of reading, so cheer when he spots an alien word.</li>
    <li><b>No sound?</b> Turn the volume up. On an iPhone, also switch off silent mode with the small switch on the side.</li>
  </ol>
  <div class="row" style="justify-content:flex-start"><button class="btn" data-ptest="1">${SPK} Test sound</button><button class="btn ghost" data-psfx="1" aria-pressed="${sfxOn()}">Game sounds: ${sfxOn() ? 'On' : 'Off'}</button></div>
  <p class="small">Game sounds are the little dings and block noises. They never play over a letter sound. Sound Play ${VERSION}. Progress and recordings stay on this phone only.</p></div>`;
}

/** Returns true when the tap belonged to the Parents area. */
export function handleParentsClick(b) {
  const d = b.dataset;
  if (d.ptab) { openParents(null, d.ptab); return true; }
  if (d.rec) { toggleRecord(d.rec); return true; }
  if (d.playk) { leaveParents(); hasOwn(d.playk) ? sayList([d.playk], 0) : playBuiltin(d.playk); return true; }
  if (d.del) { const k = d.del; delVoice(k).catch(() => {}); setOwn(k, null); refreshRow(k); playBuiltin(k); return true; }
  if (d.ptest) { sayList(['P:hooray'], 0); return true; }
  if (d.popen) { ctx.setOpen(+d.popen); openParents(null, 'progress'); return true; }
  if (d.psfx) { setSfx(!sfxOn()); b.textContent = `Game sounds: ${sfxOn() ? 'On' : 'Off'}`; b.setAttribute('aria-pressed', sfxOn()); return true; }
  if (d.preset) {
    if (!resetArmed) { resetArmed = true; b.textContent = 'Tap again to clear progress'; return true; }
    resetStats(); resetArmed = false; openParents(null, 'progress'); return true;
  }
  return false;
}

