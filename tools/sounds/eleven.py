"""Replace placeholder clips with a better voice made in ElevenLabs, a batch at a time.

    python tools/sounds/eleven.py plan  OUTDIR      # write OUTDIR/batches.json: groups of keys and the text to speak
    python tools/sounds/eleven.py split BATCH.mp3 OUTDIR BATCH_ID   # cut one spoken batch into sounds/<key>.mp3

Each batch is spoken in one ElevenLabs call (Claude Code does this through the ElevenLabs connector), with a
pause between items. split cuts the audio at the pauses, trims, evens out loudness and saves each clip.
It only writes when the number of pieces matches the number of keys, so a clip can never get the wrong word.
Keys it replaced are removed from tools/sounds/placeholders.json and listed in tools/sounds/voice.json.
"""
import json, pathlib, subprocess, sys
import numpy as np

root = pathlib.Path(__file__).resolve().parents[2]
sounds = root / 'sounds'
ph_file = root / 'tools' / 'sounds' / 'placeholders.json'
voice_file = root / 'tools' / 'sounds' / 'voice.json'
SR = 24000
# how each new sound is written for the voice (letter names would be wrong); oo2 (short oo) keeps its placeholder
SOUND_TEXT = {'j': 'juh', 'v': 'vvvv', 'w': 'wuh', 'x': 'ks', 'y': 'yuh', 'z': 'zzzz', 'qu': 'kwuh', 'ch': 'chuh', 'sh': 'shhhh',
              'th': 'thhhh', 'ng': 'nnnng', 'ai': 'ay', 'ee': 'eee', 'igh': 'eye', 'oa': 'oh', 'oo': 'ooo', 'ar': 'ar', 'or': 'or',
              'ur': 'er', 'ow': 'ow', 'oi': 'oy', 'ear': 'ear', 'air': 'air', 'er': 'uh', 'ue': 'you'}

def texts():
    out = subprocess.run(['node', '-e', '''
import("file:///" + process.argv[1].replace(/\\\\/g, "/") + "/js/data.js").then(d => {
  const t = {}; const wk = w => "W:" + (w === "I" ? "I" : w.toLowerCase());
  d.WORDS.forEach(w => t[wk(w.w)] = w.w); d.KEYWORDS.forEach(w => t["W:" + w] = w);
  d.TRICKY.forEach(x => t[wk(x.w)] = x.w); d.SENTENCES.forEach(s => { t["T:" + s.id] = s.t; s.words.forEach(w => t[wk(w)] = w); });
  Object.entries(d.PHRASES).forEach(([k, v]) => t["P:" + k] = v);
  console.log(JSON.stringify(t));
});''', str(root)], capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(out.stdout)

def say(key, t):
    if key.startswith('S:'): return SOUND_TEXT.get(key[2:])
    if key.startswith('W:'): return (t[0].upper() + t[1:]) + '.'
    return t

def old_keys():
    """Clips not yet made by the ElevenLabs voice (the older Kokoro set), except silent.mp3."""
    done = json.loads(voice_file.read_text(encoding='utf-8')) if voice_file.exists() else {}
    ph = set(json.loads(ph_file.read_text(encoding='utf-8')))
    keys = [p.stem.replace('_', ':', 1) for p in sorted(sounds.glob('*.mp3')) if p.stem != 'silent']
    return [k for k in keys if k not in done and k not in ph]

def plan(outdir, which='placeholders'):
    ph = old_keys() if which == 'old' else json.loads(ph_file.read_text(encoding='utf-8'))
    tx = texts(); out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    items = [(k, say(k, tx.get(k, ''))) for k in ph]
    items = [(k, s) for k, s in items if s]
    groups = {'S': [], 'W': [], 'T': [], 'P': []}
    for k, s in items: groups[k[0]].append((k, s))
    batches, size = [], {'S': 14, 'W': 36, 'T': 12, 'P': 14}
    for g, lst in groups.items():
        for i in range(0, len(lst), size[g]):
            chunk = lst[i:i + size[g]]
            # the connector names its file after the first 5 characters, so start with an item that makes a safe name
            safe = next((c for c in chunk if len(c[1]) >= 5 and all(ch.isalpha() or ch in " .,'" for ch in c[1][:5])), None)
            if safe is None: raise SystemExit(f'no safe first item in batch {g}{i // size[g]}')
            chunk = [safe] + [c for c in chunk if c is not safe]
            batches.append({'id': f'{g}{i // size[g]}', 'keys': [k for k, _ in chunk], 'text': ' ...\n'.join(s for _, s in chunk), 'gap': 0.2 if g in 'SW' else 0.45})
    (out / 'batches.json').write_text(json.dumps(batches, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f'{len(batches)} batches, {sum(len(b["keys"]) for b in batches)} clips, {sum(len(b["text"]) for b in batches)} characters')

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def segments(x, gap):
    win = int(SR * 0.01); n = len(x) // win
    rms = np.sqrt(np.mean(x[:n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    db = 20 * np.log10(rms); thr = max(-45, db.max() - 38)
    loud = db > thr; segs, i, min_gap = [], 0, int(gap / 0.01)
    while i < n:
        if not loud[i]: i += 1; continue
        j = i; quiet = 0
        while j < n and quiet < min_gap:
            quiet = quiet + 1 if not loud[j] else 0; j += 1
        end = j - quiet
        if end - i >= 4: segs.append((max(0, i - 2) * win, min(n, end + 4) * win))
        i = j
    # a tiny piece right before a word is the "s" of st-, sp-, sk- cut off at the little stop: glue it back on
    out = []
    for k, (a, e) in enumerate(segs):
        if out and out[-1][2] and a - out[-1][1] < SR * 0.35:
            out[-1] = (out[-1][0], e, False); continue
        out.append((a, e, (e - a) < SR * 0.2 and k + 1 < len(segs)))
    return [(a, e) for a, e, _ in out]

def split(mp3, outdir, bid):
    batches = {b['id']: b for b in json.loads((pathlib.Path(outdir) / 'batches.json').read_text(encoding='utf-8'))}
    b = batches[bid]; x = decode(mp3)
    # try the planned pause length first, then nearby ones; keep the first that gives exactly one piece per key
    for gap in sorted({b['gap'], 0.12, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55}, key=lambda v: abs(v - b['gap'])):
        segs = segments(x, gap)
        if len(segs) == len(b['keys']): break
    if len(segs) != len(b['keys']):
        print(f'MISMATCH {bid}: {len(segs)} pieces for {len(b["keys"])} keys; nothing written'); sys.exit(2)
    tmp = pathlib.Path(outdir) / 'piece.f32'
    for key, (a, e) in zip(b['keys'], segs):
        seg = x[a:e].copy(); f = min(len(seg) // 4, int(SR * 0.008)); seg[:f] *= np.linspace(0, 1, f); f = min(len(seg) // 4, int(SR * 0.03)); seg[-f:] *= np.linspace(1, 0, f)
        tmp.write_bytes(seg.astype(np.float32).tobytes())
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-af', 'loudnorm=I=-17:TP=-1.5:LRA=11,adelay=40,apad=pad_dur=0.06',
                        '-ac', '1', '-ar', '24000', '-b:a', '48k', str(sounds / (key.replace(':', '_') + '.mp3'))], check=True)
        print(f'  {key:12s} {(e - a) / SR:.2f}s')
    ph = [k for k in json.loads(ph_file.read_text(encoding='utf-8')) if k not in b['keys']]
    ph_file.write_text(json.dumps(ph, indent=0), encoding='utf-8')
    v = json.loads(voice_file.read_text(encoding='utf-8')) if voice_file.exists() else {}
    v.update({k: 'elevenlabs' for k in b['keys']}); voice_file.write_text(json.dumps(v, indent=0, sort_keys=True), encoding='utf-8')
    print(f'{bid}: wrote {len(b["keys"])} clips')

def one(mp3, key):
    """A clip spoken on its own: trim the silence at both ends, even out loudness, save it."""
    x = decode(mp3); segs = segments(x, 0.12)
    a, e = segs[0][0], segs[-1][1]
    tmp = sounds / '_piece.f32'; tmp.write_bytes(x[a:e].astype(np.float32).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', str(tmp), '-af', 'afade=t=in:d=0.008,loudnorm=I=-17:TP=-1.5:LRA=11,adelay=40,apad=pad_dur=0.06',
                    '-ac', '1', '-ar', '24000', '-b:a', '48k', str(sounds / (key.replace(':', '_') + '.mp3'))], check=True)
    tmp.unlink()
    v = json.loads(voice_file.read_text(encoding='utf-8')) if voice_file.exists() else {}
    v[key] = 'elevenlabs'; voice_file.write_text(json.dumps(v, indent=0, sort_keys=True), encoding='utf-8')
    print(f'{key}: {(e - a) / SR:.2f}s')

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'one': one(sys.argv[2], sys.argv[3])
    if cmd == 'plan': plan(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'placeholders')
    elif cmd == 'split': split(sys.argv[2], sys.argv[3], sys.argv[4])
