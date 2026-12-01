// Checks the learning content in js/data.js and lists every sound clip the app needs.
//   node tools/check_content.mjs            -> report problems and missing clips
//   node tools/check_content.mjs --json     -> print {key: {text, ipa}} for every missing clip (used by make_clips.py)
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const d = await import(pathToFileURL(path.join(root, 'js/data.js')).href);
const problems = [], need = new Map();   // key -> {text, ipa}
const add = (key, text, ipa) => { if (!need.has(key)) need.set(key, { text, ipa }); };
const wkey = w => 'W:' + (w === 'I' ? 'I' : w.toLowerCase());

// graphemes and their keyword words
for (const g of d.ORDER) {
  const G = d.G[g];
  add(d.SOUND(g), d.textOf(d.SOUND(g)), d.G[Object.keys(d.G).find(x => d.G[x].k === G.k && d.SOUND(x) === d.SOUND(g))].ipa);
  add('W:' + G.w, G.w);
}
// words
for (const w of d.WORDS) {
  for (const g of w.g) {
    if (!d.G[g]) problems.push(`${w.w}: unknown grapheme "${g}"`);
    else if (d.G[g].world > w.world) problems.push(`${w.w} (world ${w.world}) uses "${g}", taught in world ${d.G[g].world}`);
  }
  if (d.spell(w.g) !== w.w) problems.push(`${w.w}: sounds spell "${d.spell(w.g)}"`);
  add(wkey(w.w), w.w);
}
for (const t of d.TRICKY) add(wkey(t.w), t.w);
for (const s of d.SENTENCES) {
  add('T:' + s.id, s.t);
  for (const w of s.words) add(wkey(w), w);
}
for (const a of d.ALIENS) {
  for (const g of a.g) if (!d.G[g] || d.G[g].world > a.world) problems.push(`alien ${a.w}: "${g}" not taught by world ${a.world}`);
  if (d.WORDS.some(w => w.w === a.w)) problems.push(`alien ${a.w} is a real word in the list`);
}
for (const [a, b] of d.MAGIC) for (const w of [a, b]) if (!d.word(w)) problems.push(`magic pair word missing: ${w}`);
for (const p of Object.keys(d.PHRASES)) add('P:' + p, d.PHRASES[p]);

const missing = [...need.keys()].filter(k => !fs.existsSync(path.join(root, 'sounds', k.replace(':', '_') + '.mp3')));
if (process.argv.includes('--json')) {
  console.log(JSON.stringify(Object.fromEntries(missing.map(k => [k, need.get(k)]))));
} else {
  const per = {}; d.WORDS.forEach(w => { per[w.world] = (per[w.world] || 0) + 1; });
  console.log(`words per world: ${JSON.stringify(per)}  tricky: ${d.TRICKY.length}  sentences: ${d.SENTENCES.length}  aliens: ${d.ALIENS.length}`);
  console.log(`clips needed: ${need.size}, missing: ${missing.length}`);
  console.log(problems.length ? 'PROBLEMS:\n  ' + problems.join('\n  ') : 'content OK');
  if (problems.length) process.exitCode = 1;
}
