"""Make the last sound of a word clear: cat, map, bed, dog ... said with a crisp final t, p, d, g.

    python tools/sounds/final_release.py           # report which word clips have a faint ending
    python tools/sounds/final_release.py --write   # fix them (originals are kept in tools/sounds/src/words/)

Why: the voice often doesn't "let go" of a final t, p, k, b, d or g (the mouth closes and stays closed), so on a phone
speaker "cat" sounds like "ca". A child learning to read needs to hear that last sound.

How: find where the word's last loud part (the vowel, or n in "ant") ends. If no clear release follows, keep the word up
to there, add a short silent closure (the mouth closing), then the clean letter sound from sounds/S_<x>.mp3 (same
voice, made by clear_sounds.py), quieter than the vowel the way a real final release is. That is how a final stop
works anyway: vowel, closure, release.
Run clear_sounds.py first; run this again after re-making any word clip.
"""
import json, pathlib, subprocess, sys
import numpy as np

root = pathlib.Path(__file__).resolve().parents[2]
sounds = root / 'sounds'; SRC = root / 'tools' / 'sounds' / 'src' / 'words'; SR = 24000; F = 0.005
STOP = {'t': 't', 'p': 'p', 'k': 'k', 'c': 'k', 'ck': 'k', 'b': 'b', 'd': 'd', 'g': 'g', 'tt': 't', 'pp': 'p', 'dd': 'd', 'gg': 'g', 'bb': 'b'}
VOICED = {'b', 'd', 'g'}


def decode(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def frames(x):
    w = int(SR * F); n = len(x) // w; fr = x[:n * w].reshape(n, w)
    return 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9), (np.abs(np.diff(np.sign(fr), axis=1)) > 0).sum(1) / w, w


def words():
    """(clip key, final letter sound) for every word clip that ends in t p k b d g."""
    out = subprocess.run(['node', '-e', '''
import("file:///" + process.argv[1].replace(/\\\\/g, "/") + "/js/data.js").then(d => {
  const o = {}; const wk = w => "W:" + (w === "I" ? "I" : w.toLowerCase());
  d.WORDS.forEach(w => o[wk(w.w)] = w.g[w.g.length - 1]);
  [...d.KEYWORDS, ...d.TRICKY.map(t => t.w)].forEach(w => { if (!o[wk(w)]) o[wk(w)] = "?" + w.toLowerCase(); });
  console.log(JSON.stringify(o));
});''', str(root)], capture_output=True, text=True, encoding='utf-8', check=True)
    res = {}
    for key, g in json.loads(out.stdout).items():
        if g.startswith('?'):          # keyword or tricky word: go by spelling
            w = g[1:]; last = 'ck' if w.endswith('ck') else w[-1]
            if w.endswith(('ng', 'nk', 'gh', 'mb')) or last not in STOP: continue
            res[key] = STOP[last]
        elif g in STOP: res[key] = STOP[g]
    return res


def stop_sound(letter):
    """The clean letter sound without its silent padding, shortened for the end of a word:
    b d g keep only the click and a sliver of voice (60 ms), t p k the click and a short puff (100 ms)."""
    x = decode(sounds / f'S_{letter}.mp3'); db, _, w = frames(x); on = np.where(db > db.max() - 35)[0]
    seg = x[on[0] * w:(on[-1] + 1) * w].copy()
    n, f = (0.06, 0.025) if letter in VOICED else (0.10, 0.04)
    seg = seg[:min(len(seg), int(SR * n))]; f = int(SR * f); seg[-f:] *= np.linspace(1, 0, f)
    return seg


def analyse(x):
    """Where the last loud part ends, and how strong the release after it is: the biggest jump back up (in dB) after
    the sound has dipped (the closure), counting only jumps that are loud enough to hear (within 30 dB of the peak)."""
    db, zc, w = frames(x); top = db.max()
    loud = np.where(db > top - 20)[0]; end = int(loud[-1])           # end of the last loud part (vowel, n, or s in "nest")
    voiced = np.where((db > top - 20) & (zc < 0.15))[0]
    v = int(voiced[-1]) if len(voiced) else end                        # end of the last voiced part (a loud t burst is not voiced)
    best, low = 0.0, db[v]
    for j in range(v + 1, len(db)):
        low = min(low, db[j])
        if db[j] > top - 30: best = max(best, float(db[j] - low))
    return end, best, w, top


def fix(x, letter):
    end, rel, w, top = analyse(x)
    keep = x[:(end + 4) * w].copy(); f = int(SR * 0.03); keep[-f:] *= np.linspace(1, 0, f)   # the vowel fades into the closure
    closure = np.zeros(int(SR * (0.035 if letter in VOICED else 0.06)), np.float32)
    s = stop_sound(letter)
    # vowel RMS vs release RMS: a real final release is softer than the vowel, but must still be easy to hear
    db, _, _ = frames(x); vw = x[:len(db) * w].reshape(len(db), w)[db > top - 10]
    v_rms = np.sqrt(np.mean(vw ** 2)); s_rms = np.sqrt(np.mean(s ** 2)) + 1e-9
    s = s * (v_rms * 10 ** (-9 / 20) / s_rms)
    y = np.concatenate([keep, closure, s]); pk = np.abs(y).max()
    return y * (0.89 / pk) if pk > 0.89 else y


def save(y, path):
    pad = np.zeros(int(SR * 0.06), np.float32)
    tmp = sounds / '_f.f32'; tmp.write_bytes(np.concatenate([y, pad]).astype(np.float32).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-ac', '1', '-ar', '24000', '-b:a', '48k', str(path)], check=True)
    tmp.unlink()


if __name__ == '__main__':
    write = '--write' in sys.argv; n_fix = n_ok = 0
    vf = root / 'tools' / 'sounds' / 'voice.json'; v = json.loads(vf.read_text(encoding='utf-8'))
    for key, letter in sorted(words().items()):
        f = sounds / (key.replace(':', '_') + '.mp3')
        if not f.exists(): continue
        src = SRC / f.name
        x = decode(src if src.exists() else f)
        end, rel, w, top = analyse(x)
        if rel >= 8: n_ok += 1; continue         # already a clear release: the sound dips, then jumps back up
        n_fix += 1
        print(f'{key:14s} ends in {letter}: release only {rel:4.1f} dB above the closure -> clear {letter} added')
        if write:
            if not src.exists(): SRC.mkdir(parents=True, exist_ok=True); src.write_bytes(f.read_bytes())   # keep the original
            save(fix(x, letter), f); v[key] = (v.get(key, 'elevenlabs').split(' + ')[0]) + ' + clear final ' + letter
    if write: vf.write_text(json.dumps(v, indent=0, sort_keys=True), encoding='utf-8')
    print(f'{n_fix} words {"fixed" if write else "to fix"}, {n_ok} already had a clear ending')
