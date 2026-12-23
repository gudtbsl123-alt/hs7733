// 타자 서바이벌 서버 시험: A는 항상 정답, B는 항상 오답, C는 아무것도 안 침
import WebSocket from 'ws';
const BASE=process.env.BASE||'http://127.0.0.1:8787', WSB=BASE.replace('http','ws');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function player(code,name,ch){return new Promise((res,rej)=>{const ws=new WebSocket(`${WSB}/ws/${code}`);const P={ws,name,state:null,tyr:[]};
  ws.on('message',d=>{const m=JSON.parse(d);if(m.t==='welcome')ws.send(JSON.stringify({t:'hello',name,ch}));if(m.t==='you'){P.pid=m.pid;res(P)}if(m.t==='state')P.state=m;if(m.t==='tyr')P.tyr.push(m)});
  ws.on('error',rej);setTimeout(()=>rej(new Error('timeout')),8000)})}
const send=(P,o)=>P.ws.send(JSON.stringify(o));
async function until(f,ms=60000){const t=Date.now();while(Date.now()-t<ms){const v=f();if(v)return v;await sleep(40)}throw new Error('wait timeout')}
const code=(await (await fetch(BASE+'/api/new',{method:'POST'})).json()).code;
const A=await player(code,'에이',0),B=await player(code,'비',1),C=await player(code,'씨',2);
await sleep(200);send(A,{t:'cfg',mode:'type',count:10});await sleep(200);
const out={cfgOk:A.state.cfg.mode==='type'};
send(A,{t:'start'});
const log=[];let lastIdx=-1,checks={dup:null,wrongIdx:null,earlyReveal:null};
while(true){
  const st=await until(()=>A.state&&((A.state.phase==='q'&&A.state.idx!==lastIdx)||A.state.phase==='end')&&A.state,90000);
  if(st.phase==='end'){out.end=st.players.map(p=>({n:p.name,out:p.out,lvl:p.lvl,ok:p.ok,ng:p.ng}));break}
  lastIdx=st.idx;const sent=st.q.q;
  if(lastIdx===0)out.firstQ={q:sent,qsecs:st.qsecs,startLvl:st.players.map(p=>p.lvl)};
  const t0=Date.now();
  send(B,{t:'ty',i:st.idx,v:sent+'x'});
  await sleep(150);
  send(A,{t:'ty',i:st.idx,v:'  '+sent.replace(/ /g,'  ')+' '}); // 공백이 많아도 정답
  if(checks.dup===null){await sleep(100);send(A,{t:'ty',i:st.idx,v:'다른 말'});send(B,{t:'ty',i:st.idx+5,v:sent})}
  const rv=await until(()=>A.state.phase==='reveal'&&A.state.idx===st.idx&&A.state,90000).catch(e=>{console.error('STUCK',JSON.stringify({ph:A.state.phase,idx:A.state.idx,dl:A.state.deadline-A.state.now,pl:A.state.players.map(p=>[p.name,p.picked,p.out,p.on])}));throw e});
  const el=Date.now()-t0;
  if(checks.earlyReveal===null)checks.earlyReveal=el;
  console.error('round',st.idx,rv.phase,Math.round(el/1000)+'s');log.push({i:st.idx,res:Object.fromEntries(rv.players.map(p=>[p.name,rv.reveal.res[p.pid]])),lv:rv.players.map(p=>p.lvl).join('/'),ms:Math.round(el/100)/10});
  if(checks.dup===null){checks.dup=A.tyr.length===1&&A.tyr[0].ok===true;checks.wrongIdx=B.tyr.length===1&&B.tyr[0].ok===false}
  if(lastIdx===0){await sleep(300);send(A,{t:'next'})}
}
out.checks=checks;out.log=log;
console.log(JSON.stringify(out,null,1));process.exit(0);
