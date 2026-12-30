// 두근두근 비트 레이스: 문제가 없는 음악 게임이라 음악 듣기·달리기·내 곡 만들기를 실제 터치·마우스로 시험, 기기 13종 (game-verify의 기기 시험을 대신함)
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
    await p.goto(pathToFileURL(html).href + '?test=1'); await p.waitForFunction('window.__test && __test.isReady() && Object.keys(BUF).length === Object.keys(SMP).length', null, { timeout: 60000 });
    const r = { name }, file = (k) => `${out}/${name.replace(/[ :]/g, '_')}_${k}.png`;
    const st = () => p.evaluate(() => __test.state());
    const run = (s) => p.evaluate((s) => { for (let i = 0; i < s * 60; i++) __test.vrun(1 / 60); }, s);
    const tapEl = async (sel) => { const q = await p.evaluate((s) => { const e = document.querySelector(s).getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }, sel); if (touch) await p.touchscreen.tap(...q); else await p.mouse.click(...q); };
    const tap = async (x, y) => { const g = await p.evaluate(() => { const g = document.getElementById('stage').getBoundingClientRect(); return [g.left, g.top, g.width / 1280]; }); const X = g[0] + x * g[2], Y = g[1] + y * g[2]; if (touch) await p.touchscreen.tap(X, Y); else await p.mouse.click(X, Y); };
    try {
      if (h > w) { r.rotate = await p.isVisible('#turn'); await p.screenshot({ path: file('turn') }); await tapEl('#bTurn'); await p.waitForTimeout(500); r.rotateGone = !(await p.isVisible('#turn')); }
      const fits = (q) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent).every((e) => { const b = e.getBoundingClientRect(); return b.left >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 && e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1; }), q);
      const pt = (sel, dx, dy) => p.evaluate(([s, dx, dy]) => { const e = document.querySelector(s).getBoundingClientRect(); return [e.left + e.width * dx, e.top + e.height * dy]; }, [sel, dx, dy]);
      r.titleFits = await fits('#sTitle button');
      // 음악 듣기: 곡 고르기 → 끝까지 듣기 → 이야기 판 → 처음 화면
      await tapEl('#bEar'); await p.waitForTimeout(450); await tapEl('.sg[data-s="arirang"]'); await tapEl('#sgOk'); await p.waitForTimeout(500);
      r.listen = (await st()).ear === 1; await p.waitForFunction(() => document.querySelector('#earC').getAnimations({ subtree: true }).every((a) => a.playState !== 'running')); /* 글이 튀어나오는 움직임이 끝난 뒤 잰다 */ r.earFits = await fits('#earGo,#earOt') && await p.evaluate(() => { const c = document.querySelector('#earC').getBoundingClientRect(), t = document.querySelector('#earC .tip').getBoundingClientRect(); return c.left >= 0 && c.bottom <= innerHeight && t.bottom <= c.bottom - 4 && t.right <= c.right; }); await p.screenshot({ path: file('ear') });
      await tapEl('#tHome'); await p.waitForTimeout(450); r.earHome = (await st()).mode === 'title';
      // 내 곡 만들기: 칸 눌러 음 놓기
      await tapEl('#bMake'); await p.waitForTimeout(450); { const q = await pt('#grid', .5, .5); if (touch) await p.touchscreen.tap(...q); else await p.mouse.click(...q); r.make = await p.evaluate(() => __test.my().g.filter((v) => v !== '.').length === 1); }
      // 열두 줄이 저마다 제 음을 내는지, 올림음과 미·시 바로 위 막기
      const cell = async (c, r) => { const q = await pt('#grid', (372 + c * 98 + 49) / 1960, (66 + (11 - r) * 74 + 37) / 976); if (touch) await p.touchscreen.tap(...q); else await p.mouse.click(...q); };
      await p.evaluate(() => __test.my().g.fill('.')); for (let i = 0; i < 12; i++) await cell(i, i);
      await tapEl('#bShp'); await cell(12, 0); await cell(13, 2); await cell(14, 5); await cell(15, 6); await cell(11, 11);
      r.notes = await p.evaluate(() => __test.my().g.slice(0, 16).join('')) === 'acefhjlmoqrub.k.'; r.makeFits = await fits('#sMake button,#mInfo');
      await tapEl('#bBeat'); await p.waitForTimeout(450); await tapEl('#bt3'); r.beat = await p.evaluate(() => __test.my().beat === 3); r.beatFits = await fits('#panel button'); await p.screenshot({ path: file('beat') }); await tapEl('#bkOk'); await p.waitForTimeout(450);
      // 화음 붙이기: 가락은 그대로, 화음 이름이 나오고, 되돌리기가 되는지
      const g0 = await p.evaluate(() => __test.my().g.join('')); await tapEl('#bMood'); await p.waitForTimeout(450); await tapEl('#mo2'); r.moodFits = await fits('#panel button'); await p.screenshot({ path: file('mood') }); await tapEl('#mkOk'); await p.waitForTimeout(450);
      r.mood = await p.evaluate((g) => __test.my().mood === 2 && __test.my().g.join('') === g && !!gridH()[0][0].nm, g0); r.moodBtnFits = await fits('#sMake button'); await p.screenshot({ path: file('mood2') });
      await tapEl('#bMood'); await p.waitForTimeout(450); await tapEl('#mo0'); await tapEl('#mkOk'); await p.waitForTimeout(450); r.moodUndo = await p.evaluate(() => __test.my().mood === 0);
      await p.screenshot({ path: file('make') }); await tapEl('#tHome'); await p.waitForTimeout(450);
      await tapEl('#bBase'); await p.waitForTimeout(500); r.nameBox = await p.isVisible('#nIn'); await tapEl('#nIn'); r.nameFocus = await p.evaluate(() => document.activeElement.id === 'nIn');
      await p.keyboard.type('하늘별'); await tapEl('#nGo'); await p.waitForTimeout(450); r.start = (await st()).scene === 'play';
      await p.evaluate(() => { __test.setVT(100); __test.startRun(__test.SONGS[0]); });
      for (let k = 0; k < 3; k++) { // 박자에 맞춰 세 번, 그다음은 일부러 다른 동작
        const a = await p.evaluate(() => { let g = 0; while (g++ < 900) { __test.vrun(1 / 60); const q = document.querySelector('#next'); if (q.style.display !== 'none' && q.style.transform.includes('1.25')) break; } return document.querySelector('#next').dataset.a; });
        await run(.24); await tapEl(`.act[data-a="${a}"]`); r['hit' + (k + 1)] = (await st()).hits === k + 1; await run(.1); }
      // 이름판과 다음에 누를 그림이 겹치지 않는지 (둘 다 보이게 해 놓고 잰다)
      r.nextFree = await p.evaluate(() => { const a = document.querySelector('#next'), b = document.querySelector('#songName'), d = [a.style.display, b.style.display]; a.style.display = b.style.display = ''; const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); [a.style.display, b.style.display] = d; return x.width > 0 && y.width > 0 && (x.top >= y.bottom || y.top >= x.bottom); });
      r.runFits = await fits('#sRun .act'); await p.waitForTimeout(150); await p.screenshot({ path: file('run') });
      // 스무 번 이어 맞혀 번개를 얻고 부스터 단추를 누른다
      await p.evaluate(() => { __test.TEST.auto = true; let g = 0; while (g++ < 6000 && !document.querySelector('#bBst.rdy')) __test.vrun(1 / 60); __test.vrun(1 / 60); __test.TEST.auto = false; });
      await p.screenshot({ path: file('bolt') }); await tapEl('#bBst'); r.dash = (await st()).st.d === 1; await run(.5); await p.screenshot({ path: file('dash') });
      await p.evaluate(() => __test.setVT(null)); await tapEl('#tPause'); r.pause = (await st()).paused; await tapEl('#bRes'); r.resume = !(await st()).paused;
      await tapEl('#tSnd'); r.mute = (await st()).muted; await tapEl('#tSnd'); r.unmute = !(await st()).muted;
      r.menu = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById('stage').dispatchEvent(e); return e.defaultPrevented; });
    } catch (e) { r.err = e.message.split('\n')[0]; }
    r.errors = errs.length; const bad = Object.entries(r).filter(([k, v]) => v === false || (k === 'errors' && v) || k === 'err').map(([k, v]) => k + (k === 'err' ? ':' + v : '')); if (bad.length) fails++;
    console.log((bad.length ? '✗ ' : '✓ ') + name, bad.join(', '), errs[0] || ''); await ctx.close();
  }
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'PASS'); process.exit(fails ? 1 : 0);
})();
