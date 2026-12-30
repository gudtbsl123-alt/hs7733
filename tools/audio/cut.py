import json,numpy as np,subprocess,sys,scipy.signal as sg,re
sys.path.insert(0,'/tmp/rec')
exec(re.search(r"S=\{.*?\n\}\n",open('/tmp/rec/mk.py').read(),re.S).group(0))
P=json.load(open('/tmp/rec/ph.json'));R=24000;PK={'viv2':0,'aulV':6,'aulE':6,'aulC':2,'tel2':2,'tel':0};import collections;PK=collections.defaultdict(int,PK);PK['aulV']=0;OFF={'tell':0};out={};tot=0
W={'elise':5,'arirang':5,'auldlang':5}
for id,(f,_) in S.items():
    T=json.load(open(f'/tmp/rec/ts_{id}.json'))
    raw=subprocess.run(['ffmpeg','-v','error','-i','/tmp/rec/dl/'+f]+(['-ac','2'])+['-ar',str(R),'-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.float32).reshape(-1,2).mean(1).astype(float) if f!='tellx.wav' else None
    if x is None:
        raw=subprocess.run(['ffmpeg','-v','error','-ss','440','-i','/tmp/rec/dl/tell.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout;x=np.frombuffer(raw,np.float32).astype(float)
    # 모든 가락을 이어진 덩어리(run)로
    seq=[(p,k,tr,np.array(ts)+.014) for p,L in enumerate(T) for k,tr,ts in L]
    runs=[[seq[0]]]
    for a,b in zip(seq,seq[1:]):
        (runs[-1].append(b) if abs(b[3][0]-a[3][-1])<.4 else runs.append([b]))
    parts=[[] for _ in T];bars=[[] for _ in T];notes=[[] for _ in T];aud=np.zeros(0);lead=.12;cf=int(.02*R)
    for ri,run in enumerate(runs):
        t=[]
        for q,(p,k,tr,ts) in enumerate(run):t+=list(ts[:-1])
        t=np.array(t+[run[-1][3][-1]])
        w=W.get(id,9)
        d=np.diff(t);dm=np.convolve(np.pad(d,w//2,mode='edge'),np.ones(w)/w,'valid');s=t[0]+np.r_[0,np.cumsum(dm)];s+= np.convolve(np.pad(t-s,w,mode='edge'),np.ones(2*w+1)/(2*w+1),'valid') # 매끈하게 하되 전체 흐름은 그대로
        t=s;last=ri==len(runs)-1
        a=max(0,t[0]-lead);b=t[-1]-(0 if last else lead)+(1.6 if last else 0)
        seg=x[int(a*R):int(b*R)+cf].copy();base=len(aud)/R-a
        if ri:
            base-=cf/R;fi=np.sin(np.linspace(0,np.pi/2,cf));seg[:cf]*=fi;aud[-cf:]*=fi[::-1];aud[-cf:]+=seg[:cf];aud=np.r_[aud,seg[cf:]]
        else:
            seg[:int(.05*R)]*=np.linspace(0,1,int(.05*R));aud=seg
        if last:
            n=int(1.5*R);aud[-n:]*=np.linspace(1,0,n)**1.5
        i=0
        for p,k,tr,ts in run:
            n=len(ts)-1;u0=len(parts[p]);parts[p]+=[round(float(v+base),3) for v in t[i:i+n]]
            pick=PK[k];M=6 if id in('wish','arirang','elise') else 8;bars[p]+=[(j-pick)%M for j in range(n)];shift=tr if tr<=6 else tr-12
            for o in P[k]['o']:notes[p].append([round(o['i']+u0,2),round(o['d'],2),o['n']+shift])
            i+=n
        end=round(float(t[-1]+base),3)
        lastp=run[-1][0]
        # 이어지는 부분의 첫 때가 곧 앞 부분의 끝
    rms=np.sqrt(np.mean(aud**2));aud*=.13/rms
    pk=np.abs(aud).max();aud=np.where(np.abs(aud)>.7,np.sign(aud)*(.7+.28*np.tanh((np.abs(aud)-.7)/.28)),aud)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','48k','-compression_level','0',f'/tmp/rec/o_{id}.mp3'],input=aud.astype(np.float32).tobytes())
    import os;sz=os.path.getsize(f'/tmp/rec/o_{id}.mp3');tot+=sz
    out[id]={'len':round(len(aud)/R,3),'t':parts,'end':end,'n':notes,'b':bars};flat=[v for p in parts for v in p]+[end];d=np.diff(flat)
    print(id,round(len(aud)/R,1),'s',sz//1024,'K 봉우리',round(pk,2),'칸',len(flat)-1,'칸길이',round(d.min(),3),round(d.max(),3))
json.dump(out,open('/tmp/rec/rec.json','w'));print('합계 K',tot//1024)
