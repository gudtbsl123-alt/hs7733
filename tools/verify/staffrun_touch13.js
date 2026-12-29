// 오선지 달리기: 박자에 맞춰 악기를 세 번 치는 답하기를 실제 터치·마우스로 시험, 기기 13종 (game-verify의 한 번 누르기 시험을 대신함)
// 사용: NODE_PATH=/opt/node22/lib/node_modules node tools/verify/staffrun_touch13.js "<게임.html 절대 경로>" <결과 폴더> [처음 끝]
const { chromium } = require('playwright'); const fs = require('fs'); const { pathToFileURL } = require('url');
const DEVICES = [
  ['노트북 1366x768', 1366, 768, 1, false], ['노트북 1536x864', 1536, 864, 1.25, false], ['PC 1920x1080', 1920, 1080, 1, false],
  ['PC 2560x1440', 2560, 1440, 1, false], ['구형 4:3 1024x768', 1024, 768, 1, false],
  ['아이패드 가로 1180x820', 1180, 820, 2, true], ['아이패드 세로 820x1180', 820, 1180, 2, true], ['갤럭시탭 가로 1280x800', 1280, 800, 2, true],
  ['아이패드 미니 가로 1024x768', 1024, 768, 2, true], ['아이폰 가로 844x390', 844, 390, 3, true], ['갤럭시 가로 915x412', 915, 412, 2.6, true],
  ['아이폰SE 가로 667x375', 667, 375, 2, true], ['휴대폰 세로 390x844', 390, 844, 3, true]];
(async () => {
  const [html, out, A = 0, B = 13] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let fails = 0;
  for (const [name, w, h, dsf, touch] of DEVICES.slice(+A, +B)) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Math.min(dsf, 2), hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); p.setDefaultTimeout(30000); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(pathToFileURL(html).href + '?test=1'); await p.waitForFunction('window.__test && __test.isReady()', null, { timeout: 60000 });
    const r = { name }, file = (k) => `${out}/${name.replace(/[ :]/g, '_')}_${k}.png`;
    const st = () => p.evaluate(() => __test.state());
    const run = (s) => p.evaluate((s) => { for (let i = 0; i < s * 60; i++) __test.vrun(1 / 60); }, s);
    const tapEl = async (sel) => { const q = await p.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }, sel); if (touch) await p.touchscreen.tap(...q); else await p.mouse.click(...q); };
    const tap = async (x, y) => { const g = await p.evaluate(() => { const g = document.getElementById('stage').getBoundingClientRect(); return [g.left, g.top, g.width / 1280]; }); const X = g[0] + x * g[2], Y = g[1] + y * g[2]; if (touch) await p.touchscreen.tap(X, Y); else await p.mouse.click(X, Y); };
    const toBeat = () => p.evaluate(() => { let g = 0; do __test.vrun(1 / 60); while (Math.abs(__test.beat() - Math.round(__test.beat())) > .04 && g++ < 400); });
    const hit3 = async (pick) => { for (let k = 0; k < 3; k++) { await toBeat(); const t = (await p.evaluate(() => __test.targets())).find(pick); if (!t) return; await tap(t.x, t.y); await run(.15); } };
    const cool = async () => { for (let i = 0; i < 40 && (await st()).cool > 0; i++) await run(.1); };
    try {
      if (h > w) { r.rotate = await p.isVisible('#turn'); await p.screenshot({ path: file('turn') }); await tapEl('#bTurn'); await p.waitForTimeout(500); r.rotateGone = !(await p.isVisible('#turn')); }
      await tapEl('#bBase'); await p.waitForTimeout(500); r.nameBox = await p.isVisible('#nIn'); await tapEl('#nIn'); r.nameFocus = await p.evaluate(() => document.activeElement.id === 'nIn');
      await p.keyboard.type('하늘별'); await tapEl('#nGo'); await p.waitForTimeout(400); r.start = (await st()).scene === 'play';
      await p.evaluate(() => __test.setVT(100)); await p.evaluate(() => __test.startRun(__test.SONGS[0]));
      await p.evaluate(() => { __test.TEST.auto = true; __test.TEST.wrong = 0; let g = 0; while (__test.PH() !== 1 && g++ < 6000) __test.vrun(1 / 60); __test.TEST.auto = false; }); // 출발 전 부스터 문제 세 개를 풀고 곡이 시작될 때까지
      await run(3); const s0 = await p.evaluate(() => { let g = 0; while (__test.state().notes && g++ < 900) { __test.vrun(1 / 60); const q = document.querySelector('#next'); if (q.style.display !== 'none' && q.style.transform.includes('1.25')) break; } return document.querySelector('#next').dataset.a; });
      await run(.24); await tapEl(`.act[data-a="${s0}"]`); r.action = (await st()).hits === 1;
      await p.evaluate(() => __test.goto(8)); await cool(); await run(.3); await p.waitForTimeout(150); await p.screenshot({ path: file('quiz') });
      const inside = await p.evaluate(() => [...document.querySelectorAll('.ins .bar')].every((e) => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.height >= 16 && e.scrollWidth <= e.clientWidth + 1; })); r.fits = inside;
      const wl = (await p.evaluate(() => __test.targets())).find((t) => !t.correct).label; await hit3((t) => t.label === wl); r.hint = (await st()).phase === 'hint'; await p.waitForTimeout(150); await p.screenshot({ path: file('hint') });
      await hit3((t) => t.correct).catch(() => {}); r.lockAfterWrong = (await st()).phase === 'hint'; await cool();
      await hit3((t) => t.correct); r.ok = (await st()).phase === 'ok';
      await p.evaluate(() => __test.goto(9)); { const t = (await p.evaluate(() => __test.targets()))[0]; await p.evaluate(() => { __test.quiz.ready = 1e9; }); await tap(t.x, t.y); r.freshGuard = await p.evaluate(() => __test.quiz.n === 0); }
      await p.evaluate(() => __test.goto(10)); await cool(); await toBeat(); { const T = await p.evaluate(() => __test.targets()); for (let k = 0; k < 4; k++) for (const t of T) await tap(t.x, t.y); r.noMash = (await st()).phase !== 'ok'; }
      await p.evaluate(() => __test.setVT(null)); await tapEl('#tPause'); r.pause = (await st()).paused; await tapEl('#bRes'); r.resume = !(await st()).paused;
      await tapEl('#tSnd'); r.mute = (await st()).muted; await tapEl('#tSnd'); r.unmute = !(await st()).muted;
      r.menu = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById('stage').dispatchEvent(e); return e.defaultPrevented; });
    } catch (e) { r.err = e.message.split('\n')[0]; }
    r.errors = errs.length; const bad = Object.entries(r).filter(([k, v]) => v === false || (k === 'errors' && v) || k === 'err').map(([k, v]) => k + (k === 'err' ? ':' + v : '')); if (bad.length) fails++;
    console.log((bad.length ? '✗ ' : '✓ ') + name, bad.join(', '), errs[0] || ''); await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'PASS'); process.exit(fails ? 1 : 0);
})();
