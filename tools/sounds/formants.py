"""Rough vowel check without listening: estimate the first two formants (F1, F2) of a clip with LPC.
    python tools/sounds/formants.py FILE.mp3 [FILE2.mp3 ...]
Short a (apple) has a high F1 and a mid F2; short o (octopus) a high F1 and a low F2; e and i a high F2.
"""
import sys, subprocess
import numpy as np

SR = 10000

def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)

def lpc(x, order):
    r = np.correlate(x, x, 'full')[len(x) - 1:len(x) + order]
    a = np.zeros(order + 1); a[0] = 1; e = r[0]
    for i in range(1, order + 1):
        k = -(r[i] + np.dot(a[1:i], r[i - 1:0:-1])) / e
        a[1:i] = a[1:i] + k * a[i - 1:0:-1]; a[i] = k; e *= 1 - k * k
    return a

def formants(x):
    win = int(SR * 0.025); hop = win // 2; out = []
    for s in range(0, len(x) - win, hop):
        f = x[s:s + win] * np.hamming(win); f = np.append(f[0], f[1:] - 0.63 * f[:-1])
        if np.sqrt(np.mean(f ** 2)) < 1e-3: continue
        rts = [r for r in np.roots(lpc(f, 12)) if np.imag(r) > 0]
        fr = sorted((np.angle(r) * SR / (2 * np.pi), -np.log(abs(r)) * SR / np.pi) for r in rts)
        fr = [f0 for f0, bw in fr if f0 > 200 and bw < 400]
        if len(fr) >= 2: out.append(fr[:2])
    return np.median(np.array(out), axis=0) if out else (0, 0)

def voiced_middle(x):
    win = int(SR * 0.01); n = len(x) // win
    db = 20 * np.log10(np.sqrt(np.mean(x[:n * win].reshape(n, win) ** 2, axis=1)) + 1e-9)
    on = np.where(db > db.max() - 15)[0]
    a, b = on[0], on[-1]; m = (b - a) // 5
    return x[(a + m) * win:(b - m + 1) * win]

if __name__ == '__main__':
    for p in sys.argv[1:]:
        f1, f2 = formants(voiced_middle(decode(p)))
        print(f'{p.split("/")[-1].split(chr(92))[-1]:28s} F1 {f1:5.0f}  F2 {f2:5.0f}')
