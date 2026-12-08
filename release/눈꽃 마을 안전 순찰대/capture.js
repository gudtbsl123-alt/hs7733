// 눈꽃 마을 안전 순찰대 캡처: node capture.js <game.html> <outdir>
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const NICK='안전천재';
(async()=>{const html=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await (await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:2})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const w=ms=>p.waitForTimeout(ms);const ev=(f,a)=>p.evaluate(f,a);const shot=async(n,ms=0)=>{if(ms)await w(ms);await p.screenshot({path:path.join(out,n+'.png')});console.log('shot',n);};
await p.goto('file://'+html);await w(6000);
await ev(n=>{endOpening();},NICK);await w(2500);await p.fill('#nick',NICK);await shot('01_시작화면',600);
if(process.env.FROM!=='8'){
const items=await ev(()=>__test.items());const noOf=id=>items.find(i=>i.id===id).no;
const ask=async(id,li)=>{await ev(([no,li,nick])=>{save.name=nick;save.seenHow=true;G.mode='solo';startLevel(li,{skipPractice:true,noHow:true});G.practiceDone=true;G.mons&&G.mons.forEach(m=>{m.mode='melt'});__test.goto(no,0);G.cam.snap=true},[noOf(id),li,NICK]);
 await p.waitForFunction(()=>G.phase==='ask',null,{timeout:20000}).catch(()=>{});await w(2500);};
const wrong=async()=>{await ev(()=>{G.lock=0;const q=G.cur.q;if(q.kind==='order'){G.cur.seq=[];let s=G.poles.slice().sort((a,b)=>a.ord-b.ord);s=[s[1],s[0]].concat(s.slice(2));s.forEach(x=>orderAdd(x));orderGo();}else pickPole(G.poles.find(x=>!x.ok&&!x.down),null);});
 await p.waitForFunction(()=>G.phase==='hint'&&!G.route,null,{timeout:30000}).catch(()=>{});await w(2200);};
await ask('l4',0);await shot('02_초반_문제');await wrong();await shot('03_초반_오답힌트');
await ask('m16',1);await shot('04_중반_문제');await wrong();await shot('05_중반_오답힌트');
await ask('h14',2);await shot('06_후반_문제');
await ask('h11',2);await wrong();await shot('07_후반_오답힌트');
}
// 눈사람 괴물 겨루기 (실제로 쫓아와 잡히게)
await p.goto('file://'+html);await w(6000);
await ev(nick=>{endOpening();save.name=nick;save.seenHow=true;G.mode='solo';startLevel(1,{skipPractice:true,noHow:true});G.practiceDone=true;G.cam.snap=true},NICK);await w(1500);
await ev(()=>{const t=G.mons.find(m=>!m.dis);let best=null;for(let a=0;a<24;a++){const x=t.x+Math.cos(a/24*6.28)*6,z=t.z+Math.sin(a/24*6.28)*6;if(walkable(L,x,z)&&(!best||Math.abs(z-t.z)<Math.abs(best.z-t.z)))best={x,z};}G.hero.x=best.x;G.hero.z=best.z;G.target=null;G.cam.snap=true;});
await p.waitForFunction(()=>G.phase==='duel',null,{timeout:40000}).catch(()=>{});await p.waitForFunction(()=>{const e=document.querySelector('#duelO .dO');return e&&e.getBoundingClientRect().width>0&&getComputedStyle(document.querySelector('#duel')).opacity==='1'},null,{timeout:20000}).catch(()=>{});await w(1200);await shot('08_눈사람괴물_겨루기');
// 결과
await p.goto('file://'+html);await w(6000);
await ev(()=>{endOpening();save.name='안전천재';save.seenHow=true;__test.goto(40,0)});await w(1500);
await ev(()=>{G.storm.ph='off';G.storm.k=0;G.storm.t=0;G.storm.next=1e9;WR.setStorm&&WR.setStorm(0)});
await ev(()=>{G.zdone=G.zdone.map(()=>true);G.zdone.forEach((_,zi)=>WR.restore(zi));L.zones.forEach((Z,zi)=>Z.qs.forEach((id,k)=>G.rec[id]={tries:1,first:!(zi===1&&k===0)&&!(zi===8&&k===1),wrongs:zi===1&&k===0?['냄새가 너무 독해 코가 마비돼서']:zi===8&&k===1?['얼음 위로 뛰어가 손을 잡아요']:[]}));G.maxCombo=9;G.flakes=58;G.meFin=868;Object.values(G.rec).forEach(r=>{if(!r.first)r.tries=2});closeQ();levelDone()});await w(7000);
await ev(()=>openResult());await w(7000);await shot('09_결과창');
console.log('errors',errs.length,errs.join(' | '));await b.close();})();
