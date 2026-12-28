// 사계절 그랜드 투어 3학년판 스크린샷 13장 (기본 8장 + 달리는 장면 5장)
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더> [묶음 a|b|c|d]   (묶음을 안 쓰면 차례로 모두 찍는다. 둘씩 동시에 돌리면 빠르다)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 수학천재';
const GROUPS = process.argv[4] ? process.argv[4].split('') : ['a', 'b', 'c', 'd'];
// [문제 번호, 단계]: 초반·중반·후반 문제와 오답 힌트, 갈림길
const Q = { a: [2], b: [5], c: [8], d: [14], k: [7], e: [19, 1, '48392'], f: [16] };

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const pre = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch({ ...(fs.existsSync(pre) ? { executablePath: pre } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  for (const g of GROUPS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(pathToFileURL(gameFile).href + '?q=2');
    await page.waitForFunction('window.READY', null, { timeout: 60000 });
    // 화면을 멈춰 두고 게임 시간을 원하는 만큼 흘려보낸다(그리는 데 오래 걸리는 컴퓨터에서도 같은 장면이 나오게)
    await page.evaluate(() => { __test.quiet(); HOLD = true; window.adv = (s, d = 0.033) => { for (let r = 0; r < s; r += d) { SKIPGPU = s - r > 1.6 ? 1 : 0; NODRAW = 1; logic(d); render(d); } SKIPGPU = 0; NODRAW = 0; render(0.001); if (G.scene === 'drive') hudTick(); }; window.blue = () => { G.P.col = G.col = 1; putCars(); }; window.toCar = (n) => { __test.start(n); blue(); }; });
    const adv = (s) => page.evaluate((s) => adv(s), s);
    // 표지판·힌트가 내려오는 움직임을 끝까지 마친 모습으로 찍는다. pop: 큰 글자가 뜬 지 몇 ms 지난 모습으로 할지
    const settle = (pop) => page.evaluate((pop) => { document.querySelectorAll('.fly').forEach((e) => e.remove()); for (const a of document.getAnimations()) { if (a.animationName === 'pp') { if (pop) { a.pause(); a.currentTime = pop; } continue; } try { a.finish(); } catch (e) { /* 끝없이 도는 움직임은 그대로 둔다 */ } } }, pop || 0);
    const shot = async (label, wait = 500, pop = 0) => { await page.waitForTimeout(wait); await settle(pop); await page.waitForTimeout(150); await settle(pop); await page.screenshot({ path: path.join(outDir, label + '.png'), timeout: 90000 }); console.log('저장:', label); };
    // 1코스부터 실제로 달리고 풀면서 원하는 코스의 원하는 곳까지 간다
    const driveTo = (ci, s) => page.evaluate(([n, ci, s]) => { toCar(n); let c = 0; while (!(G.ci === ci && G.scene === 'drive' && G.s > s) && c++ < 60000) __test.botStep('mixed'); adv(0.4); return { ci: G.ci, s: Math.round(G.s), v: Math.round(G.v), place: G.place, car: G.car, scene: G.scene }; }, [NICKNAME, ci, s]);
    // 가장 가까운 굽은 길까지 간다(다음 표지판이 멀 때만)
    const toCurve = () => page.evaluate(() => { const T = W3.T; let c = 0; while (c++ < 4000) { const ok = G.scene === 'drive' && !G.brk && G.v > 45 && Math.abs(ev(T.k, G.s + 25)) > 1 / 330 && Math.abs(ev(T.k, G.s + 70)) > 1 / 330 && (GATES[G.qi] === undefined || GATES[G.qi] - G.s > 260); if (ok) break; if (G.scene === 'drive') { G.auto = 0.9; logic(0.05); G.auto = 0; } else __test.botStep('perfect'); } adv(0.2); return Math.round(G.s); });
    const quest = ([no, st = 0, typed = '']) => page.evaluate(([no, st, typed]) => { __test.goto(no, st); adv(1.8); if (typed) { M.ft = 1; for (const k of typed) key(k); } }, [no, st, typed]);
    const wrong = () => page.evaluate(() => { solve(false); adv(2.6); });
    if (g === 'a') {
      await page.evaluate(() => { HOLD = false; }); await page.evaluate(() => $('ig').click()); await page.waitForSelector('#nick', { state: 'visible', timeout: 90000 }); await page.waitForTimeout(1500);
      await page.fill('#nick', NICKNAME); await page.evaluate(() => $('ps').children[1].click()); await page.mouse.move(3, 3); await page.waitForTimeout(4500); await page.evaluate(() => { HOLD = true; $('nick').blur(); camGo('plate', 1); adv(0.6); }); await shot('01_시작화면_이름쓰기', 800);
      await page.evaluate((n) => { closeAll(); toCar(n); adv(0.4); }, NICKNAME);
      await quest(Q.a); await shot('02_초반_문제'); await quest(Q.b); await wrong(); await shot('03_초반_오답힌트');
      console.log(JSON.stringify(await driveTo(0, 2330)));
      console.log(JSON.stringify(await page.evaluate(() => { let c = 0; while (!(G.air && G.h > 2.6) && c++ < 400) { G.auto = 'perfect'; logic(0.02); } for (let k = 0; k < 10; k++) { G.auto = 'perfect'; logic(0.02); NODRAW = k < 9 ? 1 : 0; render(0.02); } hudTick(); return { s: G.s, h: G.h, v: Math.round(G.v * 3.6) }; }))); await shot('04_초반_끊어진_다리_점프', 300);
    }
    if (g === 'b') {
      console.log(JSON.stringify(await driveTo(1, 2630))); await shot('05_중반_해저_유리_터널', 300);
      await quest(Q.c); await shot('07_중반_문제'); await quest(Q.d); await wrong(); await shot('08_중반_오답힌트');
    }
    if (g === 'c') {
      console.log(JSON.stringify(await driveTo(2, 330)), await toCurve());
      console.log(JSON.stringify(await page.evaluate(() => { const k = ev(W3.T.k, G.s + 25) > 0 ? 'r' : 'l'; G.d = k === 'r' ? -5 : 5; G.riv.forEach((r) => { if (r.s > G.s - 30 && r.s < G.s + 60) r.s += 45; }); IN[k] = 1; adv(0.25); IN.dr = 1; adv(0.4); return { k, dr: G.dr, drT: G.drT, d: G.d, slip: G.slip, v: G.v, s: G.s }; }))); await shot('06_중반_드리프트');
      // 갈림길: 물막 세 개가 보이는 곳까지 답 길로 달린다
      await page.evaluate(([no, st]) => { IN.l = IN.r = IN.dr = 0; toCar('장도초 수학천재'); __test.goto(no, st || 0, 1); adv(1); M.t = 1; M.ft = 1; forkGo(); G.auto = 1; G.autoL = M.fo.indexOf(stepOf().fk[0]); adv(3.8); }, Q.k); await shot('09_후반_갈림길', 200);
      await page.evaluate(() => { G.auto = 0; }); await quest(Q.e); await shot('11_후반_문제'); await quest(Q.f); await wrong(); await shot('12_후반_오답힌트');
    }
    if (g === 'd') {
      console.log(JSON.stringify(await driveTo(3, 2700))); console.log(JSON.stringify(await page.evaluate(() => { let c = 0; while (!(G.scene === 'drive' && !G.brk && G.bz > 0.999 && G.bt <= 0 && (GATES[G.qi] === undefined || GATES[G.qi] - G.s > 300)) && c++ < 4000) { if (G.scene === 'drive') { G.auto = 1; logic(0.05); G.auto = 0; } else __test.botStep('perfect'); } G.auto = 1; boost(); adv(0.75); return { s: G.s, sup: G.sup, v: G.v, qi: G.qi, place: G.place }; }))); await shot('10_후반_슈퍼_부스터', 300, 600);
      await page.evaluate((n) => { toCar(n); let c = 0; while (G.scene !== 'end' && c++ < 60000) __test.botStep('mixed'); adv(4.5); }, NICKNAME); await shot('13_결과창', 1200);
    }
    await page.close();
  }
  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
})();
