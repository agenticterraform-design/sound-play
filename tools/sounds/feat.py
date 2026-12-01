import numpy as np
def frames(a,sr,ms=10):
    n=int(sr*ms/1000); F=[]
    for i in range(0,len(a)-n,n):
        seg=a[i:i+n]*np.hanning(n); P=np.abs(np.fft.rfft(seg,1024))**2; fr=np.fft.rfftfreq(1024,1/sr)
        tot=P.sum()+1e-12
        F.append(dict(t=i/sr,e=10*np.log10(np.mean(a[i:i+n]**2)+1e-12),hf=P[fr>3000].sum()/tot,lo=P[fr<400].sum()/tot,mid=P[(fr>=400)&(fr<3000)].sum()/tot))
    return F
