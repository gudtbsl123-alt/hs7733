// 두근두근 비트 레이스 친구 경주 시험: 규칙을 흉내 낸 가짜 서버에 세 명이 들어가 끝까지 달리고, 한 판 더, 나가기까지 본다.
// 실행: node tools/verify/staffrun_online.js "게임.html"  (사진은 지금 폴더의 sh/에 남는다)
const F=require('./staffrun_fakedb');
const fs=require('fs');fs.mkdirSync('sh',{recursive:true});
const {chromium}=require('playwright');const run=async f=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const mk=async(w,h,q='',o={})=>{const c=await b.newContext({viewport:{width:w,height:h},...o});const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(require('url').pathToFileURL(require('path').resolve(process.argv[2])).href+q);await p.waitForTimeout(1200);p.setDefaultTimeout(4000);return p};await f(mk);await b.close()}
run(async mk=>{const f=await F(8123);const P=[];for(let i=0;i<3;i++){const p=await mk(480,270,'?low=1');await p.addInitScript(()=>{window.OSJ_DB='http://localhost:8123/'});await p.reload();await p.waitForTimeout(1000);p.setDefaultTimeout(30000);P.push(p)}
const [a,b,c]=P,nm=['하늘별','바다','구름빵'];for(let i=0;i<3;i++){await P[i].click('#bNet');await P[i].fill('#nIn',nm[i]);await P[i].click('#nGo');await P[i].waitForTimeout(200)}
await a.click('#nMake');await a.waitForSelector('#nPl',{state:'attached'});const code=await a.evaluate(()=>__test.NET.code);console.log('code',code);
await b.fill('#nCode','1');await b.click('#nJoin');console.log(await b.textContent('#nMsg'));
for(const p of[b,c]){await p.fill('#nCode',code);await p.click('#nJoin');await p.waitForSelector('#nPl',{state:'attached'})}await a.waitForTimeout(2200);
// 방장이 만든 곡
await a.evaluate(()=>{const m=__test.my();[..."2.3.5...4.5.4...0.4.5...3.1.3..."].forEach((v,i)=>m.g[i]=v)});await a.click('#nSong');await a.click('[data-s=my0]');await a.screenshot({path:'sh/n_song.png'});await a.click('#sgOk');await a.click('#nd1');await a.waitForTimeout(2000);await a.screenshot({path:'sh/n_room.png'});await b.screenshot({path:'sh/n_guest.png'});
await a.click('#nGo2');await a.waitForTimeout(3500);for(const p of P)console.log(JSON.stringify(await p.evaluate(()=>{const s=__test.state();return[s.scene,s.notes,__test.riv(),__test.NET.rn]})));
await a.evaluate(()=>{__test.TEST.auto=true});await b.evaluate(()=>{__test.TEST.auto=true;__test.TEST.sk=.5});await c.evaluate(()=>{__test.TEST.auto=true;__test.TEST.sk=.2});
await a.click('#tPause');console.log('멈춤 안내',await a.textContent('#toast'));await a.waitForTimeout(20000);await a.screenshot({path:'sh/n_run.png'});for(const p of P)console.log(JSON.stringify(await p.evaluate(()=>{const s=__test.state();return[Math.floor(s.score),__test.riv()]})));
const t=Date.now();for(const p of P)await p.waitForFunction(()=>__test.state().scene=='result',null,{timeout:200000});console.log('끝',Date.now()-t);await a.waitForTimeout(5000);for(let i=0;i<3;i++){await P[i].screenshot({path:`sh/n_end${i}.png`});console.log((await P[i].textContent('#stand')))}
await a.evaluate(()=>{__test.TEST.auto=false});
await b.click('#bAgain');await b.waitForTimeout(500);console.log('b 먼저 돌아감',await b.textContent('#toast'));await a.click('#bAgain');await a.waitForTimeout(3500);console.log('c 자동 복귀',await c.evaluate(()=>[__test.state().mode,!!document.querySelector('#nPl')]));console.log('방 사람',await a.textContent('#nPl'));
await a.click('#nSong');await a.click('[data-s=jingle]');await a.click('#sgOk');await a.waitForTimeout(300);await a.click('#nGo2');await a.waitForTimeout(3500);for(const p of P)console.log(JSON.stringify(await p.evaluate(()=>[__test.state().mode,document.querySelector('#songName').textContent,__test.riv(),__test.NET.rn])));
await c.click('#tHome');await c.waitForTimeout(500);await a.waitForTimeout(2500);console.log('남은 사람',Object.keys(f.D.rooms[code].players).length);await a.close();await b.waitForTimeout(3500);console.log('방장 나감',await b.evaluate(()=>[document.querySelector('#toast').textContent,__test.state().mode]),Object.keys(f.D.rooms));
console.log('거절',f.log);for(const p of[b,c])console.log(await p.evaluate(()=>window.__err));f.s.close()});
