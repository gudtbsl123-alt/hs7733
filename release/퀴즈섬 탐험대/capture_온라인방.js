// 퀴즈섬 탐험대 스크린샷 11장. 온라인 방은 서버가 있어야 하므로 게임 폴더에서 먼저 `npx wrangler dev --port 8799`를 켠다.
// 사용: NODE_PATH=/opt/node22/lib/node_modules node capture.js http://127.0.0.1:8799/ <저장 폴더> [ox|balloon|speed|type|one]
// 방장 화면은 실제 브라우저, 친구 5명은 같은 방에 웹소켓으로 접속해 진짜로 답을 고른다.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const BASE = process.argv[2], OUT = path.resolve(process.argv[3]), ONLY = process.argv[4], NICKNAME = '장도초 상식천재';
const FRIENDS = [['별똥별', 1], ['해바라기', 2], ['꼬마곰', 3], ['번개', 4], ['초록잎', 5]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const errors = []; let bank = {};
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const open = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(BASE); await sleep(1500);
    bank = await p.evaluate(() => Object.fromEntries(document.getElementById('quiz-data').textContent.split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#').map((l) => { const c = l.split('|').map((x) => x.trim()); return [c[1], c[2]]; }))); return p; };
  const shot = async (p, no, label) => { await p.screenshot({ path: path.join(OUT, `${String(no).padStart(2, '0')}_${label}.png`) }); console.log('저장:', no, label); };
  const friend = (code, [name, ch], brain) => new Promise((res) => { const ws = new WebSocket(BASE.replace('http', 'ws') + 'ws/' + code); let last = '';
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'welcome') ws.send(JSON.stringify({ t: 'hello', name, ch })); if (m.t === 'you') res(ws);
      if (m.t === 'spq') setTimeout(() => ws.readyState === 1 && brain(m, ws), 900 + ch * 330);
      if (m.t === 'state' && m.phase === 'q' && last !== m.idx + m.phase) { last = m.idx + m.phase; setTimeout(() => brain(m, ws), 300 + ch * 160); } if (m.t === 'state' && m.phase !== 'q') last = ''; }; });
  const right = (m) => m.mode === 'ox' ? (bank[m.q.q] === m.q.cand ? 'O' : 'X') : m.q.opts.indexOf(bank[m.q.q]);
  /* 친구마다 가끔 틀린다: 번호와 문제 순서로 정해 늘 같은 비율 */
  const brainOf = (ch, late) => (m, ws) => { const miss = ((m.idx ?? m.i) + ch) % (ch === 4 || ch === 2 ? 2 : 4) === 0; const send = (o) => ws.send(JSON.stringify(o));
    if (m.t === 'spq') { const r = m.q.opts.indexOf(bank[m.q.q]); return send({ t: 'sp', i: m.i, k: miss ? (r + 1) % 4 : r }); }
    if (late && ch === 5) return;
    if (m.mode === 'type') return send({ t: 'ty', i: m.idx, v: miss ? m.q.q + '요' : m.q.q });
    const r = right(m); send({ t: 'ans', v: miss || (m.mode === 'ox' && ch === 2 && m.idx === 1) ? (m.mode === 'ox' ? (r === 'O' ? 'X' : 'O') : (r + 1) % 4) : r }); };
  const room = async (mode, prep) => { const p = await open(); if (prep) await shot(p, 1, '첫화면');
    await p.click('#mkBtn'); await p.fill('#myName', NICKNAME); await p.click('#chars button[data-c="0"]'); await p.evaluate(() => document.activeElement.blur()); await sleep(400); if (prep) await shot(p, 2, '이름쓰기_캐릭터');
    await p.click('#profGo'); await p.waitForFunction(() => /^\d{4}$/.test(document.getElementById('roomCode').textContent)); const code = await p.textContent('#roomCode');
    const ws = []; for (const f of FRIENDS) ws.push(await friend(code, f, brainOf(f[1], true)));
    await sleep(500); if (prep) await shot(p, 3, '대기실_놀이_고르기');
    await p.click(`#rModes .mode[data-m="${mode}"]`); await sleep(300); return { p, ws }; };
  const count = async (p, n) => { await p.click(`#rCnt button[data-v="${n}"]`); await sleep(250); };
  const phaseQ = (p, sel, old) => p.waitForFunction(([s, o]) => { const e = document.querySelector(s); return e && e.offsetParent && e.textContent && e.textContent !== o; }, [sel, old], { timeout: 40000 });
  const J = {
    async ox() { const { p } = await room('ox', true); await count(p, 5); await p.click('#roomStart'); let q = '';
      for (let k = 0; k < 2; k++) { await phaseQ(p, '#ooQ', q); q = await p.textContent('#ooQ'); const cand = await p.textContent('#ooCand'), v = bank[q] === cand ? 'O' : 'X'; await sleep(500); await p.click(`#ooMe button[data-v="${v}"]`); await sleep(1500);
        if (k === 1) await shot(p, 4, 'OX생존섬_문제'); await p.waitForSelector('#ooExplain.show', { timeout: 20000 }); await sleep(700); if (k === 1) await shot(p, 5, 'OX생존섬_정답풀이'); else await p.click('#ooExplain [data-next]'); } await p.close(); },
    async balloon() { const { p } = await room('balloon'); await count(p, 10); await p.click('#roomStart'); let q = '';
      for (let k = 0; k < 6; k++) { await phaseQ(p, '#obQ', q); q = await p.textContent('#obQ'); const i = await p.evaluate((a) => [...document.querySelectorAll('#obChoices button')].findIndex((b) => b.lastChild.textContent === a), bank[q]); await sleep(400); await p.click(`#obChoices button[data-k="${i}"]`); await sleep(1500); if (k === 2) await shot(p, 6, '열기구레이스_문제');
        await p.waitForSelector('#obExplain.show', { timeout: 25000 }); await sleep(600); if (k === 2) { await shot(p, 7, '열기구레이스_정답풀이'); } await p.click('#obExplain [data-next]'); await sleep(900); if (await p.isVisible('#result')) break; }
      await p.waitForSelector('#podium .pod', { timeout: 30000 }); await sleep(1600); await shot(p, 10, '결과창'); await p.close(); },
    async speed() { const { p } = await room('speed'); await count(p, 60); await p.click('#roomStart'); await p.waitForSelector('#osChoices button', { timeout: 15000 });
      for (let k = 0; k < 7; k++) { const q = await p.textContent('#osQ'), i = await p.evaluate((a) => [...document.querySelectorAll('#osChoices button')].findIndex((b) => b.lastChild.textContent === a), bank[q]); await p.click(`#osChoices button[data-k="${i}"]`); await sleep(1300); }
      await p.waitForSelector('#osChoices button'); await shot(p, 8, '60초스피드'); await p.close(); },
    async type() { const { p } = await room('type'); await count(p, 10); await p.click('#roomStart'); let q = '';
      for (let k = 0; k < 3; k++) { await p.waitForFunction((o) => { const e = document.querySelector('#otSent'), s = e && e.textContent.replace(/\u00a0/g, ' '); return s && s !== o && !document.querySelector('#otIn').disabled; }, q, { timeout: 60000 }); q = (await p.textContent('#otSent')).replace(/\u00a0/g, ' '); await sleep(600);
        if (k === 2) { await p.fill('#otIn', q.slice(0, Math.ceil(q.length * .6))); await sleep(900); await shot(p, 9, '타자서바이벌'); break; } await p.fill('#otIn', q); await p.press('#otIn', 'Enter'); await sleep(6000); } await p.close(); },
    async one() { const p = await open(); await p.click('#startBtn'); await sleep(300); await p.click('#modes .mode[data-m="ox"]'); await p.click('#goBtn'); await sleep(1200); const picks = ['O', 'O', 'X', 'O'];
      for (let i = 0; i < 4; i++) { await p.click(`#oxPad button[data-t="${i}"][data-v="${picks[i]}"]`); await sleep(200); } await sleep(900); await shot(p, 11, '한화면모드_모둠대항'); await p.close(); } };
  for (const r of await Promise.allSettled((ONLY ? [ONLY] : Object.keys(J)).map((k) => J[k]()))) if (r.reason) console.log('실패:', r.reason.message);
  await browser.close(); console.log(errors.length ? '게임 오류:\n' + errors.join('\n') : '게임 오류 없음'); process.exit(0);
})();
