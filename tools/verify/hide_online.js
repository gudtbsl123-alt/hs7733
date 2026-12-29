// 세 기기(페이지)로 온라인 시험: 방 만들기→들어가기→숨기→찾기→결과. MODE=rtc|slow
const {chromium}=require('playwright');const MODE=process.argv[2]||'rtc',PORT=process.argv[3]||9911;
(async()=>{const srv=require('child_process').spawn('node',[require('path').join(__dirname,'hide_fakedb.js'),PORT,'60']);await new Promise(r=>setTimeout(r,500));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns','--disable-renderer-backgrounding','--disable-background-timer-throttling']});const pg=[];const err=[];
for(let i=0;i<3;i++){const c=await b.newContext({viewport:{width:640,height:360}});const p=await c.newPage();p.on('pageerror',e=>err.push(i+': '+e.message));await p.addInitScript(P=>{window.NET_DB='http://127.0.0.1:'+P+'/';window.NET_ICE=[];window.HOLD=true;localStorage.setItem('eduplay_hide_v1','{"help":1}')},PORT);await p.goto('file://'+encodeURI(require('path').resolve(__dirname,'../../창체 1년 마무리 놀이(등불 마을 숨바꼭질).html'))+'?low=1'+(MODE==='slow'?'&nortc=1':''));await p.waitForSelector('body.ready',{state:'attached'});await p.evaluate(()=>{let l=performance.now();setInterval(()=>{const n=performance.now();step(Math.min(.05,(n-l)/1000));l=n},16)});pg.push(p)}
const [H,A,B]=pg;const wait=(p,f,ms=15000,a)=>p.waitForFunction(f,a,{timeout:ms,polling:30});
await H.fill('#name','방장이');await H.click('#bFriend');await H.click('#bMake');await wait(H,()=>NET.code&&W.ph==='lobby'&&ME);const code=await H.evaluate(()=>NET.code);
for(const[p,n]of[[A,'하나'],[B,'두울']]){await p.fill('#name',n);await p.click('#bFriend');await p.fill('#code',code);await p.click('#bJoin');await wait(p,()=>ME&&W.ph==='lobby'&&P.length>=2)}
await wait(H,()=>P.length===3);await H.waitForTimeout(3500);
console.log(MODE,'연결',await Promise.all(pg.map(p=>p.evaluate(()=>({fast:!!NET.fast,ms:NET.ms,open:Object.values(NET.peers).map(p=>!!p.dcOpen),es:!!NET.es,n:P.length,rtcErr:NET.rtcErr})))));
// 지연: 손님 A가 움직인 뒤 다른 손님 B 화면의 목표 자리가 바뀔 때까지
const lat=[];const ida=await A.evaluate(()=>NET.id);for(let k=0;k<6;k++){const z=3+k*.5+.25;await A.evaluate(z=>{ME.z=z;window.T0=Date.now()},z);const t0=await A.evaluate(()=>T0);await wait(B,([i,z])=>{const p=byId(i);if(p&&Math.abs(p.tz-z)<.06){window.T1=window.T1z===z?window.T1:Date.now();window.T1z=z;return true}},5000,[ida,z]);lat.push(await B.evaluate(()=>T1)-t0);await A.waitForTimeout(150)}
console.log('움직임이 다른 친구 화면에 닿는 시간(ms)',lat.join(' '));
await H.click('#bGo');for(const p of pg)await wait(p,()=>W.ph==='hide'&&localRd===1&&PROPS.length>40);console.log('같은 마을',new Set(await Promise.all(pg.map(p=>p.evaluate(()=>PROPS.map(q=>[q.k,q.x.toFixed(2),q.z.toFixed(2)]).join()))) ).size===1,'술래',await A.evaluate(()=>byId(W.sk).name));
await A.evaluate(()=>{const q=PROPS.find(q=>q.k===0);ME.x=q.x+1.9;ME.z=q.z;collide(ME,.4);ME.a=-1.57});await A.waitForTimeout(200);await A.evaluate(()=>act());await wait(H,i=>byId(i).d>=0,8000,ida);console.log('A 변신이 술래에게 보임',await H.evaluate(i=>KINDS[byId(i).d].n,ida));
await H.evaluate(()=>{W.t=.5});for(const p of pg)await wait(p,()=>W.ph==='seek');
await H.evaluate(()=>{W.fd=W.fd;P.filter(p=>p.bot).forEach(p=>{})});
// 방장(술래)이 A를 찾는다 → A와 B 화면에 반영
const t=await H.evaluate(i=>{const q=byId(i);ME.x=q.x+2;ME.z=q.z;ME.a=-1.57;G.sel={t:q,r:.8,x:q.x,z:q.z};ME.cd=0;step=((o)=>o)(step);shineAt(ME,q);return Date.now()},ida);await wait(A,i=>W.fd.includes(i),6000,ida);await wait(B,i=>W.fd.includes(i),6000,ida);console.log('들킴 전달',true,'A는 이제 도우미',await A.evaluate(()=>canSeek(ME)));
// 손님(도우미 A)이 B를 찾는다
const idb=await B.evaluate(()=>NET.id);await A.evaluate(i=>{const q=byId(i);ME.x=q.tx+1.5;ME.z=q.tz;shineAt(ME,q)},idb);await wait(B,i=>W.fd.includes(i),8000,idb);console.log('손님이 손님을 찾음 전달 true');
if(MODE==='slow'){}await H.evaluate(()=>{W.t=.2});for(const p of pg)await wait(p,()=>W.ph==='end');console.log('결과 점수 같음',new Set(await Promise.all(pg.map(p=>p.evaluate(()=>JSON.stringify(W.sc))))).size===1);
await H.click('#bNext');for(const p of pg)await wait(p,()=>W.ph==='hide'&&localRd===2);console.log('다음 밤 술래',await A.evaluate(()=>byId(W.sk).name));
await H.evaluate(()=>{W.rd=3;W.ph='end';startDef()});for(const p of pg)await wait(p,()=>W.ph==='ready');await H.evaluate(()=>{W.t=.2});for(const p of pg)await wait(p,()=>W.ph==='def'&&W.mobs.length>1,20000);
await A.evaluate(()=>{const g=GATES[W.gate[0]],L=Math.hypot(g.x,g.z);const q=[...PROPS].sort((a,b)=>Math.hypot(a.x-g.x/L*9,a.z-g.z/L*9)-Math.hypot(b.x-g.x/L*9,b.z-g.z/L*9))[0];ME.x=q.x+KINDS[q.k].r+1;ME.z=q.z;collide(ME,.42);G.sel=pickTarget();act()});await wait(H,i=>byId(i).d>=0,8000,ida);
for(const p of [B]){await p.evaluate(()=>{openQuiz();Qz.lock=0;[...$('qA').children].find(b=>b.dataset.ok==='1').click()})}await wait(H,i=>(byId(i).lv||1)>1||(byId(i).heal||0)>0,8000,idb);await A.waitForTimeout(5000);
console.log('지키기 어둑이',await Promise.all(pg.map(p=>p.evaluate(()=>[W.wave,W.mobs.length,Math.round(W.light),W.gate.join()].join('/')))),'손님이 변신·단서로 힘 키움 true');
await H.evaluate(()=>{W.light=57;W.t=.3});for(const p of pg)await wait(p,()=>W.ph==='end'&&W.fin);await A.waitForTimeout(800);console.log('마지막 결과 같음',new Set(await Promise.all(pg.map(p=>p.evaluate(()=>JSON.stringify([W.sc,W.gain,Math.round(W.light)]))))).size===1);
const st0=await(await fetch('http://127.0.0.1:'+PORT+'/_stat')).json();await H.waitForTimeout(4000);const st=await(await fetch('http://127.0.0.1:'+PORT+'/_stat')).json();console.log('서버: 붙잡은 연결',st.subs,'초당 내려받기 KB',((st.bytes.out-st0.bytes.out)/4/1024).toFixed(2));
await B.click('#bRHome');await wait(H,()=>P.filter(p=>!p.bot).length===2);console.log('나가기 반영 true');await H.click('#bRHome');await wait(A,()=>W.ph==='title',16000);await A.waitForTimeout(3300);console.log(JSON.stringify((await(await fetch('http://127.0.0.1:'+PORT+'/_stat')).json()).db));console.log('방장이 나가면 처음으로 true / 남은 방',Object.keys((await(await fetch('http://127.0.0.1:'+PORT+'/_stat')).json()).db.rooms||{}).length);
console.log('오류',err);await b.close();srv.kill()})().catch(e=>{console.log('FAIL',e.message.slice(0,500));process.exit(1)});
