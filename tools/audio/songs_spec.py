import sys;sys.path.insert(0,'/tmp/rec')
from ch import *
import json,subprocess,os
# 곡: [부분 → [(가락, 옮김, 시작 어림, 칸 길이)]]
S={
'grieg':('grieg.flac',[[('griA',0,58.05,.263),('griA',0,66.44,.25),('griB',0,74.44,.236),('griB',0,82.09,.224)],[('griA',0,89.26,.208),('griA',0,95.96,.186),('griA',0,102,.184),('griA',0,107.96,.168)],[('griB',0,113.33,.17),('griB',0,118.77,.166),('griA',0,124.09,.158),('griA',0,129.26,.159)]]),
'vivaldi':('vivaldi.ogg',[[('viv2',0,.61,.157),('viv2',0,8.15,.156)],[('vivB',0,15.7,.161),('vivB',0,24.42,.155)],[('viv2',0,.61,.157),('viv2',0,8.15,.156)],[('vivB',0,15.7,.161),('vivB',0,24.42,.155)],[('viv2',0,8.15,.156),('vivB',0,15.7,.161)]]),
'cancan':('cancan.ogg',[[('can',7,32.69,.16),('can',7,43.1,.16)],[('can',2,72.45,.157),('can',2,72.45,.157)],[('can',7,32.69,.16),('can',7,43.1,.16)],[('can',2,72.45,.157),('can',2,72.45,.157)]]),
'jingle':('jingle_mb.mp3',[[('jinV',10,8.85,.126),('jinC',10,25.03,.124)],[('jinV',10,41.32,.123),('jinC',10,57.25,.126)],[('jinC',0,73.8,.12)]]),
'auldlang':('auld_nv.mp3',[[('aulV',0,.06,.413)],[('aulC',0,29.15,.478)],[('aulC',0,29.15,.478)]]),
'wish':('wish.mp3',[[('wis',0,15.19,.177)],[('wis',0,15.19,.177)],[('wis',0,15.19,.177)],[('wis',0,15.19,.177)]]),
'yankee':('yankee.mp3',[[('yan',10,.76,.158)],[('yan',10,.76,.158)],[('yan',10,.76,.158)]]),
'arirang':('arirang.mp3',[[('ari',5,.95,.499)],[('ari',5,50.32,.503)]]),
'toreador':('carmen.mp3',[[('tor',0,64.6,.12)],[('tor',0,86.99,.116)],[('tor',0,64.6,.12)],[('tor',0,86.99,.116)],[('tor',0,86.99,.116)]]),
'elise':('elise.mp3',[[('eliR',0,1.36,.209),('eliR',0,11.52,.215)],[('eliM',0,21.98,.22),('eliT',0,31.21,.219)],[('eliM',0,40.51,.219),('eliT',0,49.73,.224)],[('eliR',0,142.95,.216),('eliM',0,153.3,.222),('eliT',0,162.66,.229)]]),
'saints':('saints.ogg',[[('sai',5,35.67,.143)],[('sai',5,53.97,.142)],[('sai',5,72.3,.146)],[('sai',6,128.85,.15)],[('sai',6,148.3,.15)]]),
'rag':('rag.mp3',[[('ragA_',0,9.4,.193)],[('ragA_',0,34.13,.193)],[('ragB_',0,59.02,.189)],[('ragB',0,83.4,.183)]]),
'tell':('tellx.wav',[[('tel2',4,25.74,.101),('tel2',4,31.99,.099)],[('tel2',4,59.07,.099),('tel2',4,65.4,.094)],[('tel2',4,144.57,.101)],[('tel2',4,25.74,.101),('tel2',4,31.99,.099)],[('tel2',4,59.07,.099),('tel2',4,65.4,.094)],[('tel2',4,144.57,.101)]]),
}
ids=sys.argv[1:] or S
for id in ids:
    f,PT=S[id];wv='/tmp/rec/dl/'+f.rsplit('.',1)[0]+'.wav';C,fl,dt=feats(wv);cache={};out=[]
    for P in PT:
        for k,tr,s,e in P:
            if (k,s) not in cache:
                sc,ts=fine(al.P[k],tr,C,fl,dt,s-.12,s+.12,e*.78,e*1.28,flex=.15);ts=ts.copy()
                on=np.zeros(len(ts)-1)
                for x in al.P[k]['o']:
                    if x['i']%1==0:on[int(x['i'])]=1
                g=np.array([fl[max(0,int(round(t/dt))-3):int(round(t/dt))+4].max() for t in ts[:-1]])
                r=np.corrcoef(on,g)[0,1];sh=[np.corrcoef(np.roll(on,q),g)[0,1] for q in range(1,len(on))]
                cache[k,s]=(sc,ts);d=np.diff(ts)
                print(f'{id:9s}{k}+{tr} {ts[0]:7.2f}-{ts[-1]:7.2f} 가락{sc:.2f} e{d.mean()*1000:.0f} ({d.min()*1000:.0f}~{d.max()*1000:.0f}) 리듬상관 {r:.2f} 어긋난자리 최대 {max(sh):.2f} 순위 {sum(q>r for q in sh)+1}/{len(on)}',flush=True)
    json.dump([[(k,tr,list(map(float,cache[k,s][1]))) for k,tr,s,e in P] for P in PT],open(f'/tmp/rec/ts_{id}.json','w'))
