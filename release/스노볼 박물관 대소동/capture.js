// 스노볼 박물관 대소동 스크린샷 11장. 사용: NODE_PATH=/opt/node22/lib/node_modules node capture.js "<게임.html>" <저장 폴더> [찍을 번호 하나, 없으면 전부]
// 3D를 소프트웨어로 그려 느리므로 ?step=1(손으로 한 장씩 진행)로 열고, 게임 자신의 점검 창구(GAME)로 장면을 연다. 화면 내용은 실제 게임 그대로다.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const gameFile = path.resolve(process.argv[2]), outDir = path.resolve(process.argv[3]), NICKNAME = '장도초 상식천재';
(async () => {
  fs.mkdirSync(outDir, { recursive: true }); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = []; let count = 0;
  const open = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(pathToFileURL(gameFile).href + '?step=1'); await p.waitForFunction('window.READY', null, { timeout: 60000 }); await p.addStyleTag({ content: '#iris{display:none}' });
    await p.evaluate((nick) => { const { G } = GAME; G.name = nick; G.hero = 1; G.level = 'e'; G.set = GAME.drawSet('e');
      window.adv = (s) => { window.SKIPGPU = 1; for (let t = 0; t < s; t += 1 / 30) { GAME.advance(1 / 30); GAME.draw(1 / 30); } window.SKIPGPU = 0; GAME.draw(0.001); };
      /* 문항 no를 전시관의 k번째(0부터) 문제로 연다. halls = 이미 되찾은 전시관, 앞 문제는 맞힌 상태 */
      window.openAt = (no, k, halls, score) => { const id = no - 1, h = GAME.Q[id].h; G.done = {}; for (const i of halls) G.set[i].forEach((q) => { G.done[q] = { first: true }; }); G.set[h] = G.set[h].filter((q) => q !== id); G.set[h].splice(k, 0, id); G.set[h].length = 4; G.set[h].slice(0, k).forEach((q) => { G.done[q] = { first: true }; }); G.score = score; G.hearts = {}; localStorage.setItem('hs7733_snowglobe_v1_seen', '1'); GAME.toLobby(true); go(h); GAME.start(); GAME.P.inv = 9; }; }, NICKNAME); return p; };
  const shot = async (p, no, label) => { await p.waitForTimeout(500); await p.evaluate(() => { const h = document.getElementById('hint'); if (h) h.getAnimations().forEach((a) => a.finish()); }); await p.screenshot({ path: path.join(outDir, `${String(no).padStart(2, '0')}_${label}.png`), timeout: 60000 }); count++; console.log('저장:', no, label); await p.close(); };
  const wrong = (label) => `(() => { adv(0.8); GAME.testRoll([${JSON.stringify(label)}]); adv(0.55); })()`;
  const S = [
    async () => { const p = await open(); await p.evaluate(() => { GAME.toPick(); GAME.G.hero = 1; }); await p.waitForTimeout(450); await p.click('#heroes button:nth-child(2)'); await p.fill('#nick', NICKNAME); await p.evaluate(() => { document.activeElement.blur(); adv(1.6); }); await shot(p, 1, '시작화면_이름쓰기'); },
    async () => { const p = await open(); await p.evaluate(() => { localStorage.setItem('hs7733_snowglobe_v1_seen', '1'); GAME.toLobby(true); adv(2.5); }); await shot(p, 2, '전시관_문_고르기'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(6, 0, [], 0); adv(1.2); }); await shot(p, 3, '초반_문제'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(6, 0, [], 0); }); await p.evaluate(wrong('오이')); await shot(p, 4, '초반_오답힌트'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(27, 1, [0, 1], 1260); adv(1.2); }); await shot(p, 5, '중반_문제'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(27, 1, [0, 1], 1260); }); await p.evaluate(wrong('떡 만들 때')); await shot(p, 6, '중반_오답힌트'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(47, 1, [0, 1, 2, 3], 2440); adv(1.2); }); await shot(p, 7, '후반_문제'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(35, 1, [0, 1, 2], 1900); }); await p.evaluate(wrong('봉황')); await shot(p, 8, '후반_오답힌트'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(56, 2, [0, 1, 2, 3, 4], 3120); adv(1.45); }); await shot(p, 9, '보스전_먼지대왕_등장'); },
    async () => { const p = await open(); await p.evaluate(() => { openAt(54, 3, [0, 1, 2, 3, 4], 3290); GAME.advance(1.6); const { G, P } = GAME; G.boss.atk = 9; const pl = G.map.p[0], y = pl[2]; const ok = G.enemies.filter((e) => e.ok), no = G.enemies.filter((e) => !e.ok), S = G.map.s; ok.forEach((e, i) => { const s = [S[3], S[4], S[5]][i]; e.slot = s; e.x = (s[0] + s[1]) / 2; e.y = s[2]; }); no.forEach((e, i) => { const s = [S[0], S[1], S[2]][i]; e.slot = s; e.x = (s[0] + s[1]) / 2; e.y = s[2]; }); ok.forEach((e) => { e.st = 'ball'; e.melt = 14; }); P.x = ok[0].x - 1.6; P.y = ok[0].y; P.dir = 1; P.vx = 0; adv(0.7); }); await shot(p, 10, '보스전_눈덩이_굴리기'); },
    async () => { const p = await open(); await p.evaluate(() => { const { G } = GAME; G.set.flat().forEach((id, i) => { G.done[id] = { first: i % 6 > 0 }; }); G.score = 3480; G.time = 1130; G.sweepBest = 3; G.falls = 1; GAME.toEnd(); adv(5); }); await shot(p, 11, '결과창'); }];
  if (process.argv[4]) S.splice(0, S.length, S[+process.argv[4] - 1]); let i = 0; await Promise.all([0, 1, 2].map(async () => { while (i < S.length) await S[i++](); })); await browser.close(); if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- ')); console.log(`총 ${count}장`);
})();
