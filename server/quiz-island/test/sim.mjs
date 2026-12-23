import WebSocket from 'ws';
const BASE=process.env.BASE||'http://127.0.0.1:8787';
const WSB=BASE.replace('http','ws');
const QS=[];for(let i=0;i<30;i++)QS.push({cat:i<15?'상식':'넌센스',q:'문제'+i,a:'정답'+i,wrong:['오답a'+i,'오답b'+i,'오답c'+i],why:'풀이'+i});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function player(code,name,ch,opts={}){
  return new Promise((res,rej)=>{
    const ws=new WebSocket(`${WSB}/ws/${code}${opts.pid?'?pid='+opts.pid:''}`);
    const P={ws,name,state:null,pid:opts.pid||null,errs:[],spq:null,log:[]};
    ws.on('message',d=>{const m=JSON.parse(d);P.log.push(m.t);
      if(m.t==='welcome'&&!opts.pid)ws.send(JSON.stringify({t:'hello',name,ch}));
      if(m.t==='you'){P.pid=m.pid;res(P)}
      if(m.t==='state'){P.state=m;if(opts.pid&&!P._r){P._r=1;res(P)}}
      if(m.t==='err'){P.errs.push(m.code);if(opts.expectErr)res(P)}
      if(m.t==='spq')P.spq=m;
      if(m.t==='spr')P.spr=m;
    });
    ws.on('close',(c)=>{P.closed=c;if(opts.expectErr)res(P)});
    ws.on('error',e=>rej(e));
    setTimeout(()=>rej(new Error('timeout '+name)),8000);
  });
}
async function newRoom(){const r=await fetch(BASE+'/api/new',{method:'POST'});return (await r.json()).code}
const send=(P,o)=>P.ws.send(JSON.stringify(o));
async function waitPhase(P,ph,ms=30000){const t=Date.now();while(Date.now()-t<ms){if(P.state&&P.state.phase===ph)return P.state;await sleep(50)}throw new Error(P.name+' wait '+ph+' got '+P.state?.phase)}
async function runRoom(mode,tag){
  const code=await newRoom();
  const ps=[];for(let i=0;i<6;i++)ps.push(await player(code,tag+i,i));
  const extra=await player(code,'x7',0,{expectErr:true});
  const rep={code,mode,full:extra.errs.includes('full')};
  const host=ps[0];
  await sleep(200);
  rep.hostOk=ps.every(p=>p.state.host===host.pid);
  send(host,{t:'cfg',mode,cat:'mix',count:5,time60:30});
  await sleep(200);
  send(host,{t:'start',qs:QS});
  if(mode==='speed'){
    await waitPhase(host,'speed',10000);
    // 각자 몇 문제 풀기
    for(let k=0;k<6;k++){for(const p of ps){ if(p.spq){ const q=p.spq.q; const ai=q.opts.findIndex(o=>o.startsWith('정답')); send(p,{t:'sp',i:p.spq.i,k: (p.name.endsWith('1')?(ai+1)%4:ai)}); } } await sleep(320);}
    // 재접속 테스트
    const p2=ps[2];const before=p2.state.players.find(x=>x.pid===p2.pid).ok; p2.ws.close(); await sleep(300);
    const p2b=await player(code,'',0,{pid:p2.pid}); await sleep(400); ps[2]=p2b;
    rep.reconnSpeedKeep=(p2b.spq&&p2b.spq.sp.ok)===before;
    const st=await waitPhase(host,'end',40000);
    rep.scores=st.players.map(p=>p.name+':'+p.score).join(' ');
  } else {
    for(let qn=0;qn<5;qn++){
      const st=await waitPhase(host,'q');
      for(const p of ps){ let v; if(mode==='ox'){v=Math.random()<.5?'O':'X'} else {const ai=st.q.opts.findIndex(o=>o.startsWith('정답')); v=(p===ps[0]||p===ps[3])?ai:(ai+1)%4} send(p,{t:'ans',v}); }
      const t0=Date.now(); const rv=await waitPhase(host,'reveal',20000); const early=Date.now()-t0;
      if(qn===0){rep.earlyRevealMs=early;rep.revealHas=!!(rv.reveal&&rv.reveal.a)}
      if(qn===1){ send(host,{t:'next'}); }
      if(rv.phase==='reveal' && qn<4){ await new Promise(async r=>{while(host.state.phase==='reveal')await sleep(50);r()}); }
      if(host.state.phase==='end')break;
    }
    const st=await waitPhase(host,'end',30000);
    rep.scores=st.players.map(p=>p.name+':'+(mode==='balloon'?p.lvl+'칸':p.score)+(p.out?'(물)':'')).join(' ');
  }
  // 대기실 복귀 + 강퇴
  send(host,{t:'lobby'}); await waitPhase(host,'lobby');
  send(host,{t:'kick',pid:ps[5].pid}); await sleep(300);
  rep.kicked=ps[5].errs.includes('kicked'); rep.after=host.state.players.length;
  // 방장 나가면 넘겨받기
  host.ws.close(); await sleep(500); rep.newHost=ps[1].state.host===ps[1].pid;
  // 도배
  for(let i=0;i<20;i++)send(ps[3],{t:'cfg'}); await sleep(300); rep.spamClosed=ps[3].errs.includes('spam')||!!ps[3].closed;
  for(const p of ps)try{p.ws.close()}catch{}
  return rep;
}
const t=Date.now();
const out=await Promise.all([runRoom('ox','A'),runRoom('balloon','B'),runRoom('speed','C'),runRoom('ox','D')]);
console.log(JSON.stringify(out,null,1),'\ntotal ms',Date.now()-t);
// 없는 방
const nf=await player('0000','z',0,{expectErr:true}).catch(e=>({e:e.message}));
console.log('nonexistent room ->',JSON.stringify({errs:nf.errs,closed:nf.closed,e:nf.e}));
process.exit(0);
