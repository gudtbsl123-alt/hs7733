// 역사 수호대 RPG: 답 카드 '내기'(카드 누르기 → 적 진영 누르기, 또는 끌어 놓기) 실제 터치·마우스 시험, 기기 13종
// game-verify의 한 번 누르기 시험을 대신한다(문항 종류가 'drop').
// 사용: NODE_PATH=<playwright 있는 곳> node tools/verify/rpg_touch13.js "<게임.html 절대 경로>" <결과 폴더>
const { chromium } = require('playwright'); const fs = require('fs'); const { pathToFileURL } = require('url');
const DEVICES = [
  ['노트북 1366x768', 1366, 768, 1, false], ['노트북 1536x864', 1536, 864, 1.25, false], ['PC 1920x1080', 1920, 1080, 1, false],
  ['PC 2560x1440', 2560, 1440, 1, false], ['구형 4:3 1024x768', 1024, 768, 1, false],
  ['아이패드 가로 1180x820', 1180, 820, 2, true], ['아이패드 세로 820x1180', 820, 1180, 2, true], ['갤럭시탭 가로 1280x800', 1280, 800, 2, true],
  ['아이패드 미니 가로 1024x768', 1024, 768, 2, true], ['아이폰 가로 844x390', 844, 390, 3, true], ['갤럭시 가로 915x412', 915, 412, 2.6, true],
  ['아이폰SE 가로 667x375', 667, 375, 2, true], ['휴대폰 세로 390x844', 390, 844, 3, true]];
(async () => {
  const [html, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const rows = []; let fails = 0;
  for (const [name, w, h, dsf, touch] of DEVICES.filter(d => !process.env.DEV || d[0].includes(process.env.DEV))) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Math.min(dsf, 2), hasTouch: touch, isMobile: touch });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(pathToFileURL(html).href + '?test=1'); await p.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 30000 });
    await p.evaluate(() => __test.quiet());
    const stage = () => p.evaluate(() => { const g = document.getElementById('stage').getBoundingClientRect(); return [g.left, g.top, g.width / 1280, g.width, g.height]; });
    const tap = async (x, y) => { const r = await stage(); const X = r[0] + x * r[2], Y = r[1] + y * r[2]; if (touch) await p.touchscreen.tap(X, Y); else await p.mouse.click(X, Y); };
    const st = () => p.evaluate(() => __test.state());
    const wait = (ms) => p.waitForTimeout(ms);
    const until = async (fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn)) return true; await wait(80); } return false; };
    const r = { name };
    try {
      if (h > w) { r.rotate = await p.isVisible('#rot'); if (touch) await p.tap('#rotOk'); else await p.click('#rotOk'); await wait(200); r.rotateGone = !(await p.isVisible('#rot')); }
      const g = await stage(); r.fit = g[0] >= -1 && g[1] >= -1 && g[0] + g[3] <= w + 1 && g[1] + g[4] <= h + 1 && (Math.abs(g[3] - w) <= 2 || Math.abs(g[4] - h) <= 2);
      r.noMenu = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById('cv').dispatchEvent(e); return e.defaultPrevented; });
      // 혼자 카드 → 큰 초상 대화창에서 이름 쓰기 → 시작! 카드 → 인물 고르기 → 이 인물로 시작 → 연표
      await p.screenshot({ path: `${out}/${name.replace(/[ :]/g, '_')}_title.png` });
      await tap(884, 612); r.nameScene = await until(() => __test.state().sub === 'name' && !S.irisTo); await wait(150);
      if (touch) await p.tap('#name'); else await p.click('#name'); await p.keyboard.type('장도초 역사천재'); await wait(150);
      await p.screenshot({ path: `${out}/${name.replace(/[ :]/g, '_')}_name.png` });
      await tap(1034, 612); r.hero = await until(() => __test.state().sub === 'hero' && !S.irisTo); await wait(150);
      await tap(512 + 184 * 2 + 88, 80 + 204 + 98); await wait(150); r.pickHero = await p.evaluate(() => S.heroPick === 'sunsin');
      await tap(244, 638); r.map = await until(() => __test.state().sub === 'map' && !S.irisTo);
      r.name = await p.evaluate(() => SV && SV.name);
      // 1번 문항: 오답 카드 누르기 → 적 진영 누르기 → 힌트
      await p.evaluate(() => __test.goto(1)); await wait(900);
      let T = await p.evaluate(() => __test.targets()); const zone = T.find(t => t.confirm);
      const wrong = T.find(t => !t.correct && !t.confirm); await tap(wrong.x, wrong.y); await wait(120); await tap(zone.x, zone.y);
      r.hint = await until(() => __test.state().phase === 'hint', 2000);
      // 연타: 남은 오답 → 적 진영 → 정답 → 적 진영을 곧바로 → 통과되면 안 됨
      T = await p.evaluate(() => __test.targets()); const w2 = T.find(t => !t.correct && !t.confirm && !t.dim), right = T.find(t => t.correct);
      await tap(w2.x, w2.y); await tap(zone.x, zone.y); await tap(right.x, right.y); await tap(zone.x, zone.y);
      await wait(150); r.noMash = await p.evaluate(() => S.mode === 'quiz');
      await until(() => __test.state().cool === 0, 2000); await wait(100);
      T = await p.evaluate(() => __test.targets()); const right2 = T.find(t => t.correct);
      await tap(right2.x, right2.y); await wait(120); await tap(zone.x, zone.y);
      r.right = await until(() => __test.state().phase === 'ok', 2000);
      await p.screenshot({ path: `${out}/${name.replace(/[ :]/g, '_')}_play.png` });
      // 새 카드 보호: 문항이 뜨자마자 카드 → 적 진영
      await p.evaluate(() => __test.goto(9)); T = await p.evaluate(() => __test.targets()); const fast = T.find(t => t.correct);
      await tap(fast.x, fast.y); await tap(zone.x, zone.y); await wait(100); r.fresh = await p.evaluate(() => S.mode === 'quiz' && S.tries === 0);
      // 끌어 놓기(마우스 기기만)
      if (!touch) { await wait(700); T = await p.evaluate(() => __test.targets()); const c = T.find(t => t.correct), s = await stage(); await p.mouse.move(s[0] + c.x * s[2], s[1] + c.y * s[2]); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(s[0] + (c.x + (zone.x - c.x) * k / 8) * s[2], s[1] + (c.y + (zone.y - c.y) * k / 8) * s[2]); await p.mouse.up(); r.drag = await until(() => __test.state().phase === 'ok', 2000); if (process.env.DEBUG) console.log('drag', JSON.stringify(c), JSON.stringify(s), JSON.stringify(await st())); }
      // 멈춤·소리
      await p.evaluate(() => __test.goto(2)); await wait(500);
      await tap(1188, 44); await wait(200); r.pause = (await st()).paused; await tap(640, 362); await wait(200); r.resume = !(await st()).paused;
      await tap(1248, 44); await wait(150); r.mute = (await st()).muted; await tap(1248, 44);
    } catch (e) { r.err = e.message.split('\n')[0]; }
    r.errors = errs.length;
    const keys = ['fit', 'noMenu', 'nameScene', 'hero', 'pickHero', 'map', 'hint', 'noMash', 'right', 'fresh', 'pause', 'resume', 'mute'].concat(touch ? [] : ['drag']).concat(h > w ? ['rotate', 'rotateGone'] : []);
    const bad = keys.filter(k => !r[k]); if (r.err || r.errors || bad.length) fails++;
    rows.push(`${bad.length || r.err || r.errors ? '✗' : '✓'} ${name}  ${keys.map(k => k + (r[k] ? '✓' : '✗')).join(' ')}${r.err ? '  오류: ' + r.err : ''}${r.errors ? '  실행 오류 ' + r.errors : ''}`);
    await ctx.close();
  }
  await b.close();
  const txt = rows.join('\n') + '\n' + (fails ? `FAIL ${fails}건` : 'PASS'); fs.writeFileSync(`${out}/touch13.txt`, txt); console.log(txt);
})();
