import sys;sys.path.insert(0,'/tmp/rec')
from ch import *
import json,re
exec(re.search(r"S=\{.*?\n\}\n",open('/tmp/rec/mk.py').read(),re.S).group(0))
id=sys.argv[1];f,PT=S[id];wv='/tmp/rec/dl/'+f.rsplit('.',1)[0]+'.wav';C,fl,dt=feats(wv)
Q=[(p,*q) for p,P in enumerate(PT) for q in P];runs=[[Q[0]]]
for a,b in zip(Q,Q[1:]):
    L=al.P[a[1]]['len']*a[4];(runs[-1].append(b) if abs(a[3]+L-b[3])<1.2 and b[3]>a[3] else runs.append([b]))
res=[[] for _ in PT]
for run in runs:
    o=[];at=0;ix=[]
    for p,k,tr,s,e in run:
        for x in al.P[k]['o']:o.append({'i':x['i']+at,'d':x['d'],'n':x['n']+tr})
        ix.append((at,at+al.P[k]['len']));at+=al.P[k]['len']
    es=[r[4] for r in run];s=run[0][3];w0=max(0,s-1);end=run[-1][3]+al.P[run[-1][1]]['len']*run[-1][4]*1.12+1;a,b=int(w0/dt),min(C.shape[1],int(end/dt));w0=a*dt
    sc,ts=fine({'len':at,'o':o},0,C[:,a:b],fl[a:b],dt,s-w0-.12,s-w0+.12,min(es)*.8,max(es)*1.25,flex=.13);ts=ts+w0
    on=[int(x['i']) for x in o if x['i']%1==0];pk=sg.find_peaks(fl,height=.25)[0]*dt;d=[np.abs(pk-ts[i]).min() for i in on]
    j=[round(float(ts[x])-r[3],2) for (x,_),r in zip(ix,run)]
    print(f'{id} {len(run)}가락 {sc:.2f} {ts[0]:.2f}-{ts[-1]:.2f} 0.04초 안 {np.mean(np.array(d)<.04)*100:.0f}% 자리 차이 {j}')
    for (x,y),(p,k,tr,_,_) in zip(ix,run):res[p].append((k,tr,list(map(float,ts[x:y+1]))))
json.dump(res,open(f'/tmp/rec/ts_{id}.json','w'))
