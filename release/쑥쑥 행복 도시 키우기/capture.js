// 쑥쑥 행복 도시 키우기 — 게시판용 스크린샷 캡처
// 사용법: NODE_PATH=/opt/node22/lib/node_modules node capture.js "<게임.html>" <저장 폴더>
// 전국 랭킹 화면은 서버 대신 예시 별명 기록을 넣어 찍는다(실제 학생 별명이 사진에 나오지 않게).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'); const { pathToFileURL } = require('url');
const gameFile = path.resolve(process.argv[2]); const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '사회천재'; // 게임 화면에 학교명을 넣지 않는다(진해 선생님 요청)
const SAMPLE = ['하늘마을', '바다별', '도토리', '행복이', '구름빵', '솔방울', '무지개', '별사탕', '푸른숲', '달님', '꽃게', '햇살'];
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route(/firebasedatabase\.app/, r => {
    const u = r.request().url();
    if (r.request().method() !== 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: '{"name":"mine"}' });
    if (u.includes('rank/happycity')) { const o = {}; SAMPLE.forEach((n, i) => o['k' + i] = { n, s: 950 - i * 37, g: i < 3 ? 5 : i < 6 ? 4 : i < 9 ? 3 : 2, p: 240 - i * 9 }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
  });
  const p = await ctx.newPage(); const errors = []; p.on('pageerror', e => errors.push(e.message));
  let n = 0; const shot = async (label, wait = 700) => { await p.waitForTimeout(wait); n++; const f = path.join(outDir, String(n).padStart(2, '0') + '_' + label + '.png'); await p.screenshot({ path: f }); console.log('저장:', path.basename(f)); };
  const E = (f, a) => p.evaluate(f, a);
  const skip = s => E(s => __test.skip(s), s);
  const tap = sel => E(sel => document.querySelector(sel).dispatchEvent(new PointerEvent('pointerup', { bubbles: true })), sel);
  const tile = (t, zone) => E(([t, z]) => { const T = [...__test.tiles.values()].filter(T => T.t === t && T.zone <= z && !__test.buildings.some(b => b.T === T)); return T.length ? [T[0].q, T[0].r] : null; }, [t, zone]);

  await p.goto(pathToFileURL(gameFile).href);
  await p.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 60000 });
  await E(() => __test.quiet());
  // 1. 첫 화면
  await p.fill('#nameIn', NICKNAME); await E(() => document.getElementById('nameIn').blur());
  await p.waitForTimeout(2500); await E(() => { document.getElementById('toast').style.display = 'none'; });
  await shot('시작화면_취임선서', 1500);
  // 2. 전국 랭킹(첫 화면)
  await tap('#bTRank'); await shot('첫화면_전국랭킹', 1500); await tap('#bTRankX');
  // 3. 게임 시작 → 땅 쓰임 고리
  await E(n => __test.start(n), NICKNAME); await skip(2);
  let f = await tile('field', 1); await E(([q, r]) => __test.ring(q, r), f); await shot('초반_땅쓰임고리', 900);
  await E(() => __test.closeRing());
  // 4. 주민 부탁 팻말(산마을 할머니: 풍력 발전기)
  await E(() => __test.money(400)); await skip(1);
  await tap('#pins .pin'); await shot('초반_주민부탁', 900);
  // 5. 틀린 땅(들)에 지으면 실마리
  f = await tile('grass', 1); await E(([q, r]) => __test.build('wind', q, r), f); await shot('초반_오답힌트', 900);
  // 맞는 땅(산)
  f = await tile('mount', 1); await E(([q, r]) => __test.build('wind', q, r), f); await skip(3);
  // 6. 도시 키우기(봇) → 2단계 시청 회의 직전까지
  const grow = async (until) => { for (let i = 0; i < 400; i++) { const st = await E(() => __test.state()); if (await E(until)) return true; await E(() => __test.botStep('mixed')); await skip(1); } return false; };
  await grow(() => __test.gs.stage >= 2 && !__test.state().meeting);
  await grow(() => __test.gs.stage >= 3 && !__test.state().meeting);
  // 7. 돌발 사건: 산불
  await skip(6);
  await E(() => { const e = __test.ev('fire'); const T = [...__test.tiles.values()].find(T => T.q === e.q && T.r === e.r); __test.cam.fx = T.x; __test.cam.fz = T.z + 2; __test.cam.distT = 34; });
  await skip(3); await E(() => __test.evTap()); await skip(3); await shot('중반_돌발사건_산불', 1000);
  await skip(40);
  // 8. 시청 회의(3단계) 문제 → 오답 실마리
  await grow(() => __test.state().meeting);
  await skip(1); await shot('중반_시청회의_문제', 1200);
  const tg = await E(() => __test.targets()); const w = tg.find(t => !t.correct);
  const box = await p.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(); return { x: s.left, y: s.top, k: s.width / 1280 }; });
  await E(() => { __test.meetState(); }); await p.waitForTimeout(500);
  await E(() => { const m = __test.meetState(); }); 
  await p.mouse.click(box.x + w.x * box.k + (w.w || 0) * box.k / 2, box.y + w.y * box.k + (w.h || 0) * box.k / 2);
  await shot('중반_시청회의_오답힌트', 900);
  // 9. 4단계 → 마을 축제
  await grow(() => __test.gs.stage >= 4 && !__test.state().meeting);
  await skip(8);
  await E(() => { const h = __test.buildings.find(b => b.type === 'hall').T; __test.cam.fx = h.x; __test.cam.fz = h.z + 1.5; __test.cam.distT = 40; }); await skip(3);
  await E(() => __test.skill('fest')); await skip(1); await shot('후반_시장님기술_마을축제', 1200);
  // 10. 시장 선거
  await grow(() => __test.gs.electing);
  await skip(1); await shot('후반_시장선거_공약', 1000);
  await grow(() => __test.state().scene === 'result');
  await shot('결과창_도시발전점수', 2500);
  // 11. 계속 키우기
  await tap('#bMore'); await skip(3); await E(() => { __test.cam.distT = 70; }); await skip(3); await shot('계속키우기', 1500);
  await b.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log('총 ' + n + '장 → ' + outDir);
})();
