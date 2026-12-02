"""Make letter sounds that are clear for a child: long enough to hear, the same loudness, and no long "uh".

    python tools/sounds/clear_sounds.py --from DIR   # take new "tuh", "buh" ... recordings from DIR (tts_tuh.*.mp3 ...)
    python tools/sounds/clear_sounds.py --write      # rebuild the letter sounds in sounds/ from tools/sounds/src/

The recordings it starts from are kept in tools/sounds/src/ (the first run copies the current clips there), so it can be
run again and again without trimming a sound twice.

How each kind of sound is made (all in the same ElevenLabs voice):
- Bouncy sounds (t p k b d g j ch qu): the voice says "tuh", "buh" ...; we keep the start (the click or puff) and drop
  the "uh". For b d g j qu a sliver of voice stays; for t p k ch it becomes a little puff of breath (the voice made
  breathy with LPC), which is how phonics teachers say them: "t" not "tuh". h is only that breath.
- Short vowels (a e i o u): cut from the start of a spoken word (at, egg, it, on, up), where the vowel comes first,
  then gently stretched (rubberband keeps the pitch) so a child can hear it.
- Stretchy sounds (s m n f l r v z sh th ng): already held for a long time; made the same loudness, and
  stretched if shorter than 0.6 s.
Every clip gets the same loudness (by RMS over the sounding part, not loudnorm, which is unreliable on clips this short).
"""
import json, pathlib, subprocess, sys
import numpy as np

root = pathlib.Path(__file__).resolve().parents[2]
sounds = root / 'sounds'; SRC = root / 'tools' / 'sounds' / 'src'; SR = 24000; F = 0.005   # 5 ms frames
# sound key -> (how it was spoken, kind)
BOUNCY = {'t': ('tuh', 'puff'), 'p': ('puh', 'puff'), 'k': ('kuh', 'puff'), 'b': ('buh', 'voiced'), 'd': ('duh', 'voiced'),
          'g': ('guh', 'voiced'), 'h': ('huh', 'breath')}
REUSE_BOUNCY = {'j': 'voiced', 'ch': 'puff', 'qu': 'voiced'}   # already in the voice as "juh", "chuh", "kwuh": trim their "uh" too
VOWELS = {'a': ('at', None), 'e': ('egg', 0.2), 'i': ('it', None), 'o': ('on', None), 'u': ('up', None)}
STRETCHY = ['s', 'm', 'n', 'f', 'l', 'r', 'v', 'z', 'sh', 'th', 'ng']
TARGET_RMS_DB = -16.0   # loudness of the sounding part


def decode(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def frames(x):
    w = int(SR * F); n = len(x) // w; fr = x[:n * w].reshape(n, w)
    db = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-9)
    zc = (np.abs(np.diff(np.sign(fr), axis=1)) > 0).sum(1) / w   # zero crossings per sample: noise is high, voicing low
    return db, zc, w


def lpc(frame, order):
    from scipy.linalg import solve_toeplitz
    r = np.correlate(frame, frame, 'full')[len(frame) - 1:len(frame) + order]
    if r[0] <= 0: return np.r_[1, np.zeros(order)], 0.0
    r = r.copy(); r[0] *= 1.0001
    a = solve_toeplitz(r[:order], -r[1:order + 1])
    return np.r_[1, a], float(np.sqrt(max(r[0] + np.dot(a, r[1:order + 1]), 1e-12)))


def whisper(seg, order=18):
    """The same mouth shape with breath instead of voice (how a whispered "uh" or the puff after t sounds)."""
    from scipy.signal import lfilter
    pre = np.append(seg[0], seg[1:] - 0.9 * seg[:-1]); n = int(SR * 0.02); hop = n // 2; win = np.hanning(n)
    out = np.zeros(len(seg) + n); rng = np.random.default_rng(7)
    for s0 in range(0, len(seg) - n, hop):
        a, g = lpc(pre[s0:s0 + n] * win, order)
        out[s0:s0 + n] += lfilter([g], a, rng.standard_normal(n) / np.sqrt(n)) * win
    out = out[:len(seg)]
    return (out * np.sqrt(np.mean(seg ** 2)) / (np.sqrt(np.mean(out ** 2)) + 1e-12)).astype(np.float32)


def bouncy(x, kind='voiced', tail_ms=70):
    """Keep the start of the sound and only a sliver of the "uh" after it.
    kind 'voiced' (b d g j): sliver of voice. 'puff' (t p k ch): breath instead of voice, like a teacher's crisp "t".
    'breath' (h): only breath, like fogging a mirror."""
    db, zc, w = frames(x); top = db.max()
    on = int(np.argmax(db > top - 38))
    # vowel = loud and voiced (few zero crossings), for at least 3 frames in a row
    v = next(i for i in range(on, len(db) - 3) if all(db[j] > top - 14 and zc[j] < 0.12 for j in range(i, i + 3)))
    # start: keep noise (the click or hiss) but at most 30 ms of humming before the vowel (some voices hum before b, d, g)
    st = v
    while st > on and (zc[st - 1] >= 0.12 or (v - st + 1) * F <= 0.03): st -= 1
    a = max(0, st - 1) * w; vs = v * w
    if kind == 'voiced':
        seg = x[a:vs + int(SR * tail_ms / 1000)].copy(); f = int(SR * 0.035); seg[-f:] *= np.linspace(1, 0, f) ** 1.5
    else:
        n = int(SR * (0.2 if kind == 'breath' else 0.11)); br = whisper(x[vs:vs + n].copy()) * (0.9 if kind == 'breath' else 0.45)
        f = int(SR * 0.01); br[:f] *= np.linspace(0, 1, f); f = int(SR * (0.08 if kind == 'breath' else 0.07)); br[-f:] *= np.linspace(1, 0, f) ** 1.5
        seg = br if kind == 'breath' else np.concatenate([x[a:vs].copy(), br])
    return seg, f'{(v - st) * F * 1000:.0f} ms before the vowel'


def vowel(x, fixed=None):
    """The vowel at the start of a word, up to the dip of the next consonant (or `fixed` seconds, for egg)."""
    db, zc, w = frames(x); top = db.max()
    on = int(np.argmax(db > top - 25)); peak = on + int(np.argmax(db[on:on + 40]))
    if fixed: return x[on * w:on * w + int(SR * fixed)].copy(), f'first {fixed * 1000:.0f} ms'
    end = next((i for i in range(peak, len(db)) if db[i] < db[peak] - 14), None)
    if end is None: raise ValueError('no dip after the vowel')
    end = max(on + 8, end - 3)           # stop a little before the dip: skip the slide into the next sound
    return x[on * w:end * w].copy(), f'{(end - on) * F * 1000:.0f} ms'


def stretch(seg, target):
    """Rubberband time stretch to `target` seconds (only ever slower, at most 2.2x)."""
    have = len(seg) / SR
    if have >= target: return seg
    tempo = max(have / target, 1 / 2.2)
    pad = np.zeros(int(SR * 0.3), np.float32)   # rubberband drops the last ~80 ms, so pad both ends and trim after
    tmp = sounds / '_s.f32'; tmp.write_bytes(np.concatenate([pad, seg, pad]).astype(np.float32).tobytes())
    out = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-af', f'rubberband=tempo={tempo:.3f}:transients=smooth:formant=preserved',
                          '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout
    tmp.unlink(); y = np.frombuffer(out, dtype=np.float32).copy()
    db, _, w = frames(y); on = np.where(db > db.max() - 30)[0]
    return y[on[0] * w:(on[-1] + 1) * w]


def level(seg, boost=0.0):
    """Same loudness for every sound: scale the sounding part to TARGET_RMS_DB (+ boost), then keep peaks under -1 dBFS.
    Very short sounds (t, b, d ...) get +3 dB, because the ear hears a short sound as quieter than a long one."""
    db, _, w = frames(seg); loud = db > db.max() - 20
    rms = np.sqrt(np.mean(seg[:len(db) * w].reshape(len(db), w)[loud] ** 2))
    seg = seg * (10 ** ((TARGET_RMS_DB + boost) / 20) / (rms + 1e-9))
    pk = np.abs(seg).max(); lim = 10 ** (-1 / 20)
    return seg * (lim / pk) if pk > lim else seg


def fade_in(seg, ms=6):
    f = int(SR * ms / 1000); seg[:f] *= np.linspace(0, 1, f); return seg


def fade_out(seg, ms=40):
    f = min(len(seg) // 3, int(SR * ms / 1000)); seg[-f:] *= np.linspace(1, 0, f); return seg


def save(seg, path):
    pad = np.zeros(int(SR * 0.04), np.float32); end = np.zeros(int(SR * 0.08), np.float32)
    tmp = sounds / '_w.f32'; tmp.write_bytes(np.concatenate([pad, seg, end]).astype(np.float32).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-ac', '1', '-ar', '24000', '-b:a', '64k', str(path)], check=True)
    tmp.unlink()


def source(name, fallback):
    """The recording a sound is made from, kept in tools/sounds/src/ (copied there the first time)."""
    p = SRC / name
    if not p.exists():
        SRC.mkdir(parents=True, exist_ok=True); p.write_bytes(pathlib.Path(fallback).read_bytes())
    return p


def make():
    out = {}
    for k, (said, kind) in BOUNCY.items():
        seg, note = bouncy(decode(SRC / f'say_{said}.mp3'), kind); out[k] = (level(fade_in(seg, 2), 3), f'elevenlabs ("{said}", {kind}, {note})')
    for k, kind in REUSE_BOUNCY.items():
        seg, note = bouncy(decode(source(f'S_{k}.mp3', sounds / f'S_{k}.mp3')), kind); out[k] = (level(fade_in(seg, 2), 3), f'elevenlabs (trimmed the "uh", {kind}, {note})')
    for k, (word, fixed) in VOWELS.items():
        seg, note = vowel(decode(sounds / f'W_{word}.mp3'), fixed); seg = fade_out(fade_in(stretch(seg, 0.36), 8), 60)
        out[k] = (level(seg), f'elevenlabs (cut from "{word}", {note}, stretched)')
    for k in STRETCHY:
        x = decode(source(f'S_{k}.mp3', sounds / f'S_{k}.mp3')); db, _, w = frames(x); on = np.where(db > db.max() - 35)[0]
        seg = x[on[0] * w:(on[-1] + 1) * w].copy(); seg = fade_out(fade_in(stretch(seg, 0.6), 8), 50)
        out[k] = (level(seg), None)
    return out


if __name__ == '__main__':
    a = sys.argv[1:]
    if '--from' in a:
        d = pathlib.Path(a[a.index('--from') + 1]); SRC.mkdir(parents=True, exist_ok=True)
        for said, _ in BOUNCY.values():
            f = sorted(d.glob(f'tts_{said}.*.mp3'))[-1]; (SRC / f'say_{said}.mp3').write_bytes(f.read_bytes())
    out = make()
    if '--write' in a:
        vf = root / 'tools' / 'sounds' / 'voice.json'; v = json.loads(vf.read_text(encoding='utf-8'))
        for k, (seg, note) in out.items():
            save(seg, sounds / f'S_{k}.mp3')
            if note: v[f'S:{k}'] = note
        vf.write_text(json.dumps(v, indent=0, sort_keys=True), encoding='utf-8')
    for k, (seg, note) in out.items(): print(f'{k:3s} {len(seg) / SR:.2f}s  {note or "same clip, levelled"}')
