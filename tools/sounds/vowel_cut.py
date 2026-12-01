"""REPLACED by clear_sounds.py (which also stretches the vowel and evens the loudness). Kept only for reference.

Cut a short vowel out of a spoken word, so the vowel matches the rest of the voice.
    python tools/sounds/vowel_cut.py            # a<-at, e<-egg, i<-it, o<-octopus, u<-up
The word starts with the vowel and the next sound is a stop (t, g, k, p), so there is a clear dip in loudness
(the closure) where the vowel ends. The vowel is slowed a little so it is easier to hear on its own.
"""
import json, pathlib, subprocess
import numpy as np

root = pathlib.Path(__file__).resolve().parents[2]
sounds = root / 'sounds'; SR = 24000
CUTS = {'a': 'at', 'e': 'egg', 'i': 'it', 'o': 'octopus', 'u': 'up'}

def decode(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def cut(word):
    x = decode(sounds / f'W_{word}.mp3'); win = 240; n = len(x) // win
    db = 20 * np.log10(np.sqrt(np.mean(x[:n * win].reshape(n, win) ** 2, axis=1)) + 1e-9)
    on = int(np.argmax(db > db.max() - 25)); peak = on + int(np.argmax(db[on:on + 30]))
    end = next((i for i in range(peak, n) if db[i] < db[peak] - 16), None)
    if end is None: return None, 'no dip found'
    ms = (end - on) * 10
    if not 60 <= ms <= 320: return None, f'vowel {ms} ms looks wrong'
    return x[on * win:end * win], f'{ms} ms'

if __name__ == '__main__':
    vf = root / 'tools' / 'sounds' / 'voice.json'; v = json.loads(vf.read_text(encoding='utf-8'))
    for letter, word in CUTS.items():
        seg, note = cut(word)
        if seg is None: print(f'{letter}: kept the old clip ({note})'); continue
        f = int(SR * 0.006); seg[:f] *= np.linspace(0, 1, f); f = int(SR * 0.04); seg[-f:] *= np.linspace(1, 0, f)
        tmp = sounds / '_v.f32'; tmp.write_bytes(seg.astype(np.float32).tobytes())
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-af',
                        'atempo=0.7,loudnorm=I=-17:TP=-1.5:LRA=11,adelay=40,apad=pad_dur=0.06', '-ac', '1', '-ar', '24000', '-b:a', '48k',
                        str(sounds / f'S_{letter}.mp3')], check=True)
        tmp.unlink(); v[f'S:{letter}'] = 'elevenlabs (cut from ' + word + ')'
        print(f'{letter}: from "{word}", vowel {note}')
    vf.write_text(json.dumps(v, indent=0, sort_keys=True), encoding='utf-8')
