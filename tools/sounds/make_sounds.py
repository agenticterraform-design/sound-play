"""How the built-in clips in sounds/ were made (reference script, not needed to run the app).

Uses the free Kokoro voice model (kokoro-onnx, voice "af_heart"):
  pip install kokoro-onnx soundfile scipy
  download kokoro-v1.0.onnx and voices-v1.0.bin from
  https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0) into this folder.
Run it here; WAVs land in out/. Then convert each to MP3, e.g.
  ffmpeg -i out/S_s.wav -af "adelay=40,apad=pad_dur=0.06" -ac 1 -ar 24000 -b:a 48k ../../sounds/S_s.mp3

Notes:
- Kokoro cannot say a letter sound on its own (it adds "uh"), so letter sounds are cut out of
  whole words (e.g. "m" from the end of "hum", "a" from the start of "at").
- "s" and "f" are made from filtered noise, which is what those sounds are.
- Kokoro adds a stray sound before words that start with p/t/k/b/d/g/s/f; word_cut() trims it.
- These letter sounds are still not as clear as a person. A parent's recording (My voice) is better.
"""
import numpy as np, soundfile as sf, subprocess, json, os
from kokoro_onnx import Kokoro
from feat import frames
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin'); V='af_heart'; SR=24000
def tts(t,sp=0.85): a,sr=k.create(t,voice=V,speed=sp,lang='en-us'); return a.astype(np.float32)
def seg(a,t0,t1): return a[int(t0*SR):int(t1*SR)].copy()
def fade(a,fi=0.008,fo=0.03):
    a=a.copy(); n=min(len(a)//2,int(fi*SR)); a[:n]*=np.linspace(0,1,n); n=min(len(a)//2,int(fo*SR)); a[-n:]*=np.linspace(1,0,n); return a
def stretch(a,f):
    assert 0.3<f<20, f
    sf.write('/tmp/i.wav',a,SR); tempos=[]; x=1/f
    while x<0.5: tempos.append('atempo=0.5'); x/=0.5
    tempos.append(f'atempo={x:.4f}')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/i.wav','-af',','.join(tempos),'/tmp/o.wav'],check=True)
    return sf.read('/tmp/o.wav')[0].astype(np.float32)
def norm(a,rms_db=-17,peak=0.89):
    r=np.sqrt(np.mean(a**2))+1e-9; a=a*(10**(rms_db/20)/r); p=np.abs(a).max()
    return a*(peak/p) if p>peak else a
def stop_cut(a):
    """drop the stray sound Kokoro puts before a word-initial stop: cut at the closure dip"""
    F=frames(a,SR); best=None; mx=-99
    for i,f in enumerate(F):
        if f['t']>0.28: break
        mx=max(mx,f['e'])
        if mx>-30 and f['e']<mx-14 and (best is None or f['e']<F[best]['e']): best=i
    return (a[int(F[best]['t']*SR):],F[best]['t']) if best is not None else (a,0)
def hf_cut(a,thr=0.35):
    F=frames(a,SR)
    for f in F:
        if f['hf']>=thr and f['e']>-32: return a[max(0,int((f['t']-0.005)*SR)):],f['t']
        if f['t']>0.35: break
    return a,0
def dip_cut(a,depth=18,limit=0.3):
    F=frames(a,SR,5); E=[f['e'] for f in F]; best=None
    for i,f in enumerate(F):
        if f['t']>limit: break
        if i<2: continue
        m=max(E[:i])
        if m>-30 and E[i]<m-depth and max(E[i:i+12]+[-99])>E[i]+15: best=i
    return (a[int(F[best]['t']*SR):],F[best]['t']) if best is not None else None
def word_cut(a,w):
    if w[0] in 'ptkc':
        d=dip_cut(a)
        return d[0] if d else hf_cut(a)[0]
    if w[0] in 'sf': return hf_cut(a)[0]
    if w[0] in 'bdg': return stop_cut(a)[0]
    return a
def burst_after(a):
    F=frames(a,SR); base=F[0]['e']
    for i,f in enumerate(F[1:],1):
        if f['e']>base+12: return f['t']
    return 0
def voicing_onset(a,start):
    F=frames(a,SR)
    for f in F:
        if f['t']>=start+0.01 and f['lo']+f['mid']>0.75 and f['e']>-30: return f['t']
    return start+0.06
def run_where(F,cond,from_end=False):
    idx=range(len(F)-1,-1,-1) if from_end else range(len(F)); run=[]
    for i in idx:
        if cond(F[i]): run.append(i)
        elif run and len(run)>=3: break
        else: run=[]
    run=sorted(run); return (F[run[0]]['t'],F[run[-1]]['t']+0.01) if run else None
out={}; info={}
# fricatives from word tails / heads
from scipy.signal import butter, sosfilt
def hiss(lo,hi,dur,shape=None):
    rng=np.random.default_rng(7); n=int(dur*SR); x=rng.standard_normal(n+2000)
    x=sosfilt(butter(6,[lo,hi],btype='band',fs=SR,output='sos'),x)[2000:]
    env=np.minimum(1,np.minimum(np.arange(n)/(0.05*SR),(n-np.arange(n))/(0.12*SR)))
    return (x*env).astype(np.float32)
out['S:s']=hiss(4200,10500,0.5); info['s']=('noise',4200,10500)
out['S:f']=hiss(1500,8000,0.45); info['f']=('noise',1500,8000)
# nasals and liquids
a=tts('hum.',0.8); F=frames(a,SR); r=run_where(F,lambda f:f['lo']>0.82 and f['e']>-32,True); out['S:m']=stretch(seg(a,*r),0.5/(r[1]-r[0])); info['m']=r
a=tts('fun.',0.8); F=frames(a,SR); r=run_where(F,lambda f:f['lo']>0.82 and f['e']>-32,True); out['S:n']=stretch(seg(a,*r),0.5/(r[1]-r[0])); info['n']=r
for l,w in [('l','lip.'),('r','rip.')]:
    a=tts(w,0.8); F=frames(a,SR); i=0
    while i<len(F) and F[i]['e']<-30: i+=1
    j=i+4
    while j<len(F) and F[j]['lo']>0.65: j+=1
    r=(F[i]['t'],F[j]['t']-0.01); out['S:'+l]=stretch(seg(a,*r),0.45/(r[1]-r[0])); info[l]=r
# vowels from vowel-initial words: onset to closure
for l,w in [('a','at.'),('e','egg.'),('i','it.'),('o','odd.'),('u','up.')]:
    a=tts(w,0.8); F=frames(a,SR); i=0
    while F[i]['e']<-30: i+=1
    mx=-99; j=i
    while j<len(F):
        mx=max(mx,F[j]['e'])
        if F[j]['e']<mx-12: break
        j+=1
    r=(F[i]['t']+(0.035 if l in 'eo' else 0),F[j]['t']-0.02); out['S:'+l]=stretch(seg(a,*r),max(1,0.32/(r[1]-r[0]))); info[l]=r
# stops: burst after the closure, to voicing (+ a little vowel)
for l,w in [('t','tug.'),('p','pup.'),('k','cup.')]:
    a=tts(w,0.8); c,ct=hf_cut(a); out['S:'+l]=seg(c,0,0.11); info[l]=(ct,ct+0.11)
for l,w in [('b','bud.'),('d','dud.'),('g','gut.')]:
    a=tts(w,0.8); c,ct=stop_cut(a); b=burst_after(c); out['S:'+l]=seg(c,b,b+0.1); info[l]=(ct+b,ct+b+0.1)
# h: a light short "huh"
a=tts('huh.',0.9); F=frames(a,SR); i=0
while F[i]['e']<-35: i+=1
out['S:h']=seg(a,F[i]['t'],F[i]['t']+0.17); info['h']=(F[i]['t'],F[i]['t']+0.17)
for kk in list(out):
    out[kk]=norm(fade(out[kk]),-19 if kk in('S:s','S:f') else -18)
# words and phrases
WORDS='pin tap nap pan tin sit ant sip cat dog map pig cap pot kid dig man dot sock tag bed hen sun bus cup pen bat hat nut rat bug duck leg hot net ten red log frog crab drum snake apple tiger insect parrot nose mango goat octopus kite egg umbrella rocket horse ball fish lion'.split()
PH={'yes':'Yes!','oops':'Oops! Listen again.','try':'Try again.','like':'like','read':'You read it!','hooray':'Hooray! Great job!','sticker':'Hooray! You got a new sticker!'}
for w in WORDS:
    a=tts(w+'.',0.8)
    a=word_cut(a,w)
    out['W:'+w]=norm(fade(a,0.005,0.04))
for key,t in PH.items():
    a=tts(t,0.9)
    a=word_cut(a,t.lower())
    out['P:'+key]=norm(fade(a,0.005,0.04))
for kk,a in out.items(): sf.write(f'out/{kk.replace(":","_")}.wav',a,SR)
print(info)
print(len(out),'clips')
