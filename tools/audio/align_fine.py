import sys;sys.path.insert(0,'/tmp/rec')
import al,numpy as np,scipy.io.wavfile as w,scipy.signal as sg
HOP=220.5/22050
def feats(f):
    C,_=al.chroma(f,hop=220,N=4096); r,x=w.read(f);x=x/32768
    _,_,S=sg.stft(x,r,nperseg=1024,noverlap=1024-220,boundary='zeros');M=np.log1p(1000*np.abs(S));fl=np.maximum(0,M[:,1:]-M[:,:-1]).sum(0);fl=np.r_[0,fl]
    fl=fl-sg.medfilt(fl,51);fl=np.maximum(0,fl);fl/=np.percentile(fl,97)+1e-9;fl=np.minimum(fl,1.5)
    n=min(C.shape[1],len(fl));return C[:,:n],fl[:n],220/r
def fine(p,tr,C,fl,dt,s0,s1,e0,e1,flex=.12,wo=.35,melw=1.0):
    n=p['len'];T=np.zeros((n,12));on=np.zeros(n)
    for x in p['o']:
        a=int(np.floor(x['i']));b=max(a+1,int(np.ceil(x['i']+x['d'])))
        for i in range(a,min(b,n)):T[i,(x['n']+tr)%12]=1
        if x['i']%1==0:on[a]=1
    T/=np.maximum(1,np.sqrt(T.sum(1)))[:,None];S=T@C;mean=C.mean();S[T.sum(1)==0]=S[T.sum(1)>0].mean()
    cs=np.concatenate([np.zeros((n,1)),np.cumsum(S,1)],1);F=C.shape[1]
    Ls=np.arange(max(2,int(e0/dt)),int(np.ceil(e1/dt))+1);nl=len(Ls)
    a0,a1=int(max(0,s0)/dt),min(F-1,int(s1/dt)+1)
    D=np.full((nl,F+1),-1e9);D[:,a0:a1+1]=0;BP=[]
    pen=np.abs(np.log(Ls[:,None]/Ls[None,:]));pen=np.where(pen>flex,1e6,pen*1.2)
    for i in range(n):
        o=fl*wo*on[i]
        N=np.full_like(D,-1e9);
        Q=D[:,None,:]-pen[:,:,None] # prev L -> new L
        arg=Q.argmax(0);best=Q.max(0)
        for j,L in enumerate(Ls):
            v=best[j,:F+1-L]+(cs[i,L:]-cs[i,:F+1-L])/L*melw; v=v.copy();v[:F-L]+=o[:F-L]
            N[j,L:]=v
        BP.append(arg);D=N
    j,t=np.unravel_index(D.argmax(),D.shape);sc=D[j,t]/n;ts=[t]
    for i in range(n-1,-1,-1):
        t=t-Ls[j];ts.append(t);j=BP[i][j,t]
    return sc,np.array(ts[::-1])*dt
if __name__=='__main__':
    f=sys.argv[1];C,fl,dt=feats('/tmp/rec/dl/'+f+'.wav');t=float(sys.argv[2]);e=float(sys.argv[3]);N=int(sys.argv[4])
    for _ in range(N):
        R=[]
        for k in sys.argv[5:]:
            for tr in range(12):
                try:s,ts=fine(al.P[k],tr,C,fl,dt,t-.15,t+.15,e*.8,e*1.12)
                except Exception as x:continue
                R.append((s,k,tr,ts))
        if not R:break
        R.sort(key=lambda r:-r[0]);s,k,tr,ts=R[0];d=np.diff(ts)
        print(f'{k}+{tr} {ts[0]:.2f}-{ts[-1]:.2f} s{s:.2f} e{(ts[-1]-ts[0])/len(d)*1000:.0f}  alt',' '.join(f'{r[1]}+{r[2]}:{r[0]:.2f}' for r in R[1:4]),flush=True)
        t=ts[-1];e=np.mean(d[-8:])
