// Records one short clip from the microphone, then cleans it up:
// trims the silence before and after, evens out the loudness, and saves it as a small WAV file.
// Trimming matters: the games play sounds back to back, so a slow start would break blending.

export function canRecord() {
  return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
}

const MIMES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'];

/**
 * Start recording. Returns { stop(), result } where result resolves to { blob, seconds, quiet }.
 * Stops by itself after maxMs. onLevel(0..1) is called while recording, for a level meter.
 */
export async function startRecording({ maxMs = 2500, onLevel } = {}) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = MIMES.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };

  // live level meter
  let ac = null, raf = 0;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const an = ac.createAnalyser(); an.fftSize = 512;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Float32Array(an.fftSize);
    const tick = () => { an.getFloatTimeDomainData(buf); let p = 0; for (const v of buf) p = Math.max(p, Math.abs(v)); if (onLevel) onLevel(Math.min(1, p * 1.6)); raf = requestAnimationFrame(tick); };
    tick();
  } catch (e) { /* meter is optional */ }

  let timer = 0;
  const result = new Promise((res, rej) => {
    rec.onstop = async () => {
      cancelAnimationFrame(raf); clearTimeout(timer);
      stream.getTracks().forEach(t => t.stop());
      if (ac) ac.close().catch(() => {});
      try { res(await clean(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }))); } catch (e) { rej(e); }
    };
    rec.onerror = e => rej(e.error || e);
  });
  rec.start();
  timer = setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, maxMs);
  return { stop: () => { if (rec.state === 'recording') rec.stop(); }, result };
}

async function clean(raw) {
  let ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const audio = await ctx.decodeAudioData(await raw.arrayBuffer());
    const sr = audio.sampleRate;
    let x = audio.getChannelData(0);
    // find speech by 10 ms loudness windows
    const win = Math.round(sr * 0.01), n = Math.floor(x.length / win), rms = new Float32Array(n);
    let peak = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * win; j < (i + 1) * win; j++) s += x[j] * x[j]; rms[i] = Math.sqrt(s / win); peak = Math.max(peak, rms[i]); }
    if (peak < 0.004) return { blob: raw, seconds: audio.duration, quiet: true };
    const thr = Math.max(0.003, peak * 0.1);
    let a = 0, b = n - 1;
    while (a < n && rms[a] < thr) a++;
    while (b > a && rms[b] < thr) b--;
    const start = Math.max(0, (a - 3) * win), end = Math.min(x.length, (b + 7) * win);
    x = x.slice(start, end);
    // even out loudness and soften the edges
    let mx = 0; for (const v of x) mx = Math.max(mx, Math.abs(v));
    const gain = mx > 0 ? 0.9 / mx : 1;
    const fi = Math.round(sr * 0.006), fo = Math.round(sr * 0.025);
    for (let i = 0; i < x.length; i++) {
      let g = gain; if (i < fi) g *= i / fi; if (i > x.length - fo) g *= (x.length - i) / fo; x[i] *= g;
    }
    // halve the sample rate when it is high, to keep files small
    let out = x, rate = sr;
    if (sr >= 44100) { out = new Float32Array(Math.floor(x.length / 2)); for (let i = 0; i < out.length; i++) out[i] = (x[2 * i] + x[2 * i + 1]) / 2; rate = sr / 2; }
    return { blob: wav(out, rate), seconds: out.length / rate, quiet: false };
  } catch (e) {
    return { blob: raw, seconds: 0, quiet: false };   // could not decode: keep the raw recording
  } finally { if (ctx) ctx.close().catch(() => {}); }
}

function wav(samples, rate) {
  const buf = new ArrayBuffer(44 + samples.length * 2), v = new DataView(buf);
  const s = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); s(8, 'WAVE'); s(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) { const c = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, c < 0 ? c * 0x8000 : c * 0x7fff, true); }
  return new Blob([buf], { type: 'audio/wav' });
}
