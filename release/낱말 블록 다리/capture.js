// 낱말 블록 다리 캡처: node capture.js <game.html> <outdir>   (바깥 서버에는 연결하지 않음)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const NICK = '국어천재';
(async () => {
  const html = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 }); await ctx.route(/^https?:/, (r) => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const w = (ms) => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a), shot = async (n) => { await p.screenshot({ path: path.join(out, n + '.png'), timeout: 120000 }); console.log('shot', n); };
  p.setDefaultTimeout(120000);
  await p.goto('file://' + html); await p.waitForFunction(() => __test.isReady()); await p.fill('#nick', NICK); await ev(() => document.activeElement.blur()); await w(5000); await shot('01_시작화면');
  await p.click('#bSolo'); await w(2500); await p.mouse.click(640, 400);
  await p.waitForFunction(() => __test.state().scene === 'menu'); await w(5000); await shot('02_단계고르기');
  const ready = async () => { await p.waitForFunction(() => __test.targets().length > 0 && __test.state().phase === 'ask'); await w(4000); };
  const pick = async (ok) => { const t = await ev(() => __test.targets()); const c = t.find((x) => x.correct === ok); await p.mouse.click(c.x, c.y); };
  // 초반
  await ev((n) => __test.goto(n), 4); await ready(); await shot('03_초반_문제');
  await pick(false); await p.waitForFunction(() => __test.state().phase === 'hint'); await w(4000); await shot('04_초반_오답힌트');
  // 중반: 보통 다리 23번째 섬(별밤)
  const mid = 510, hard = 1001;
  await ev((n) => { __test.goto(n); __test.warp(23); __test.goto(n); }, mid); await ready(); await shot('05_중반_문제');
  await pick(false); await p.waitForFunction(() => __test.state().phase === 'hint'); await w(4000); await shot('06_중반_오답힌트');
  // 후반: 어려운 다리 33번째 섬(오로라)
  await ev((n) => { __test.goto(n); __test.warp(33); __test.goto(n); }, hard); await ready(); await shot('07_후반_문제');
  await pick(false); await p.waitForFunction(() => __test.state().phase === 'hint'); await w(4000); await shot('08_후반_오답힌트');
  // 결과: 새로 열어 실제로 한 판을 끝까지(블록 힘을 다 써서 끝남)
  await p.reload(); await p.waitForFunction(() => __test.isReady()); await p.fill('#nick', NICK); await ev(() => document.activeElement.blur());
  await p.click('#bSolo'); await w(2500); await p.mouse.click(640, 400); await p.waitForFunction(() => __test.state().scene === 'menu'); await w(1500); await p.click('#lv0'); await w(1500);
  if (await p.isVisible('#bHelpOk')) await p.click('#bHelpOk');
  const seen = new Set(); const t0 = Date.now();
  while (Date.now() - t0 < 420000) { const s = await ev(() => __test.state()); if (s.scene === 'result') break;
    if (s.phase === 'ask' || (s.phase === 'hint' && !s.cool)) { const wrong = (s.island === 4 || s.island === 7) ? s.tries === 0 : s.island >= 9; await w(400); const t = await ev(() => __test.targets()); if (t.length) { let c = t.find((x) => x.correct === !wrong && !seen.has(s.island + x.label)); if (!c) c = t.find((x) => x.correct); if (wrong) seen.add(s.island + c.label); await p.mouse.click(c.x, c.y); } }
    await w(500); }
  await w(9000); console.log(JSON.stringify(await ev(() => __test.result()))); await shot('09_결과창');
  await p.click('#bWrong'); await w(2500); await shot('10_오답노트');
  console.log('errors', errs.length, errs.join(' | ')); await b.close();
})();
