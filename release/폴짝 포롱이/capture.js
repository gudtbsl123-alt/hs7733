// 「폴짝 포롱이」 게시판 스크린샷 10장
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const gameFile = path.resolve(process.argv[2]), outDir = path.resolve(process.argv[3]);
const NICKNAME = '장도초 수학천재';
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const pre = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(fs.existsSync(pre) ? { executablePath: pre } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(pathToFileURL(gameFile).href + '?test=1');
  await page.waitForFunction(() => window.__test && __test.isReady()); await page.evaluate(() => __test.quiet());
  let count = 0;
  const shot = async (label, wait = 700) => { await page.waitForTimeout(wait); const f = path.join(outDir, `${String(++count).padStart(2, '0')}_${label}.png`); await page.screenshot({ path: f }); console.log('저장:', path.basename(f)); };
  const tap = async f => { const t = await page.evaluate(() => __test.targets()); const b = t.find(f); await page.mouse.click(b.x, b.y); };
  const wrongTap = async () => { await tap(t => !t.correct); await page.waitForFunction(() => __test.state().phase === 'hint'); };
  // 시작: 캐릭터 고르기 + 닉네임
  await page.mouse.click(940, 424); await page.waitForFunction(() => scene === 'pick' && !trans); await page.waitForTimeout(400);
  await page.mouse.click((24 + 75 + 36) * 2, (62 + 65 + 30) * 2);   // 여우
  await page.fill('#nick', NICKNAME); await shot('시작화면_캐릭터와_닉네임', 900);
  await page.click('#bGo'); await page.waitForFunction(() => scene === 'map' && !trans);
  // 초반: 목장
  await page.evaluate(() => __test.goto(3, 0)); await shot('초반_문제', 1000);
  await wrongTap(); await shot('초반_오답힌트', 500);
  // 중반: 밤거리 달리기 → 문제 → 그림 모으기 오답
  await page.evaluate(() => { loadMap(1); W.intro = 9; W.acorn = 23; Object.assign(W.hero, { x: 220, y: 320, vx: 205 }); inp.r = 1; inp.jp = 1; inp.j = 1; let n = 0; while (n++ < 200 && !(W.hero.glide && W.hero.y > 215 && W.hero.inv <= 0)) tick(1 / 60); W.cam = 10; paused = true; }); await shot('중반_달리기', 200); await page.evaluate(() => { paused = false; inp.r = inp.j = 0; });
  await page.evaluate(() => __test.goto(9, 0)); await shot('중반_문제', 1000);
  await wrongTap(); await shot('중반_오답힌트', 500);
  // 후반: 공장에서 그림그래프 그리기
  await page.evaluate(() => __test.goto(15, 0)); await page.waitForTimeout(700);
  const T = await page.evaluate(() => __test.targets()); for (const i of [0, 1, 1, 1]) await page.mouse.click(T[i].x, T[i].y);
  await page.waitForFunction(() => W.cur.cnt[1] === 3, null, { timeout: 9000 }); await shot('후반_문제_그림그래프_그리기', 500);
  await page.mouse.click(T[4].x, T[4].y); await page.waitForFunction(() => __test.state().phase === 'hint', null, { timeout: 9000 }); await shot('후반_오답힌트', 500);
  // 보스전
  await page.evaluate(() => __test.goto(19, 0)); await shot('보스전_냄비대왕', 1500);
  // 결과: 자동 달리기로 네 맵을 실제 규칙대로 끝까지 달리고 푼 기록
  await page.evaluate(n => { const a = S.animal; __test.start(n); S.animal = a; bakeHero(0, a);
    for (let m = 0; m < 4; m++) { startMap(m); const w = W, h = w.hero, has = w.has; let hold = 0, stuck = 0, best = 0, md = 0, mt = 0, g = 0;
      const under = (x, y) => { let r = 999; for (let q = Math.ceil((y - 4) / 32); q < 12; q++) if (has(Math.floor(x / 32), q)) { r = q * 32; break; } for (const p of w.plats) if (p.on && x > p.x && x < p.x + p.w && p.y >= y - 6) r = Math.min(r, p.y); return r > 400 ? null : r; };
      while (scene === 'play' && w.state !== 'end' && g++ < 60000) { const s = w.cur; if (s && !s.done) { if (s.phase !== 'ok' && s.cool <= 0 && s.fresh <= 0) __test.botStep('mixed'); else { inp.r = inp.j = 0; tick(1 / 60); } if (s.done) best = h.x; else for (let k = 0; k < 6; k++) tick(1 / 60); continue; }
        mt -= 1 / 60; let L = 0, R = 1, J = 0, JP = 0; const wall = [1, 2].some(k => has(Math.floor((h.x + 20 * k) / 32), Math.floor((h.y - 6) / 32))), gap = under(h.x + 34, h.y) === null, foe = w.foes.some(e => !e.dead && e.x - h.x > 0 && e.x - h.x < 80 && Math.abs(e.y - h.y) < 50);
        if (mt > 0) { L = md & 1; R = md & 2 ? 1 : 0; J = md & 4 ? 1 : 0; if (h.g && J) JP = 1; } else if (h.g) { if (gap || wall || foe) { JP = J = hold = 1; } else hold = 0; } else { const u = under(h.x + 10, h.y); J = hold && (h.vy < 0 || u === null || wall) ? 1 : u === null ? 1 : 0; }
        inp.l = L; inp.r = R; if (JP) inp.jp = 1; inp.j = J; tick(1 / 60); if (h.x > best + 6) { best = h.x; stuck = 0; } else stuck += 1 / 60; if (stuck > 3) { md = [2, 6, 1, 5, 4, 6][Math.random() * 6 | 0]; mt = .3 + Math.random(); stuck = 2.6; } }
      inp.l = inp.r = inp.j = 0; } }, NICKNAME);
  console.log('결과', await page.evaluate(() => JSON.stringify([scene, S.acorns, Object.keys(S.first).length, S.score, Math.round(S.secs), Object.keys(S.feathers).length])));
  await shot('결과창', 3200);
  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- ')); console.log(`총 ${count}장, 오류 ${errors.length}건`);
})();
