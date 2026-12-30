import numpy as np,json,sys,scipy.io.wavfile as w,scipy.signal as sg
P=json.load(open('/tmp/rec/ph.json'))
def chroma(f,hop=441,N=4096,lo=200,hi=2200):
    r,x=w.read(f);x=x/32768;_,_,S=sg.stft(x,r,nperseg=N,noverlap=N-hop,boundary='zeros');S=np.abs(S);fr=np.arange(S.shape[0])*r/N;m=(fr>lo)&(fr<hi);pc=np.round(12*np.log2(fr[m]/440)+69).astype(int)%12
    C=np.zeros((12,S.shape[1]))
    np.add.at(C,pc,S[m]**1);C=np.log1p(20*C/ (C.max()+1e-9)*5);C/=np.linalg.norm(C,axis=0)+1e-3
    return C,hop/r
def tmpl(p,step=.5):
    n=int(p['len']/step);T=np.zeros((12,n))
    for x in p['o']:
        a=int(round(x['i']/step));b=max(a+1,int(round((x['i']+x['d'])/step)));T[x['n']%12,a:b]=1
    return T
def dtw(T,C,dt,step=.5,emin=.07,emax=.5):
    # each template column takes a..b frames ; global tempo scan with local flex
    best=[]
    n=T.shape[1];S=T.T@C; # n x frames
    # empty cols neutral
    S[T.sum(0)==0]=S.mean()
    cs=np.concatenate([np.zeros((n,1)),np.cumsum(S,1)],1);F=S.shape[1]
    for e in np.geomspace(emin,emax,60):
        l=e*step/dt; Ls=sorted({max(1,int(np.floor(l*.9))),max(1,int(round(l))),max(1,int(np.ceil(l*1.1)))})
        D=np.zeros(F+1);B=[]
        st=np.arange(F+1)
        for i in range(n):
            nD=np.full(F+1,-1e9);ns=np.zeros(F+1,int)
            for L in Ls:
                v=np.full(F+1,-1e9);v[L:]=D[:-L]+(cs[i,L:]-cs[i,:-L])/L-abs(L-l)/l*.1
                g=v>nD;nD[g]=v[g];ss=np.zeros(F+1,int);ss[L:]=st[:-L];ns[g]=ss[g]
            D,st=nD,ns
        sc=D/n
        o=sc.copy()
        for _ in range(6):
            j=int(o.argmax());best.append((o[j],st[j]*dt,j*dt,e));o[max(0,j-150):j+150]=-1
    return best
if __name__=='__main__':
    C,dt=chroma(sys.argv[1])
    for k in sys.argv[2:]:
        T=tmpl(P[k]);R=[]
        for tr in range(12):
            for b in dtw(np.roll(T,tr,0),C,dt):R.append((b[0],tr)+b[1:])
        R.sort(reverse=True);out=[]
        for r in R:
            if all(abs(r[2]-q[2])>2 for q in out):out.append(r)
            if len(out)>=7:break
        print(k,'  '.join(f'{r[0]:.2f}/+{r[1]} {r[2]:.1f}-{r[3]:.1f}s e{r[4]*1000:.0f}' for r in out),flush=True)
