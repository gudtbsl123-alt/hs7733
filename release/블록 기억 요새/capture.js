// 블록 기억 요새 스크린샷 12장
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더> [묶음 a|b|c|d|e|f]   (묶음을 안 쓰면 차례로 모두 찍는다. 여섯을 동시에 돌리면 빠르다)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');
const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 사회천재';
const GROUPS = process.argv[4] ? [process.argv[4]] : ['a', 'b', 'c', 'd', 'e', 'f'];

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
    await page.waitForFunction('window.READY', null, { timeout: 20000 });
    await page.evaluate(() => { __test.quiet(); });
    const shot = async (label, wait = 400) => { await page.waitForTimeout(wait); await page.screenshot({ path: path.join(outDir, label + '.png'), timeout: 60000 }); console.log('저장:', label); };
    // 화면을 멈춰 두고 게임 시간을 원하는 만큼 흘려보낸다(그리는 데 오래 걸리는 컴퓨터에서도 같은 장면이 나오게)
    const hold = () => page.evaluate(() => { HOLD = true; $('iris').style.animation = 'none'; window.adv = (s, d = 0.04) => { for (let r = 0; r < s; r += d) { logic(d); SKIPGPU = r + d < s ? 1 : 0; render(d); } SKIPGPU = 0; render(0.001); }; });
    const adv = (s) => page.evaluate((s) => adv(s), s);
    // 자동으로 풀고 지으며 원하는 웨이브의 전투까지 간다
    const toFight = (w, boss, few = 6) => page.evaluate(([n, w, boss, few]) => { __test.start(n); let c = 0; const ok = () => G.wave === w && G.scene === 'fight' && (boss ? G.mobs.some((m) => m.M.boss) : G.mobs.length > few); while (!ok() && c++ < 200000) __test.botStep('mixed'); pops.length = fly.length = parts.length = 0; shownG = -1; POST.flash = 0; adv(0.05); }, [NICKNAME, w, boss, few]);
    const wrong = () => page.evaluate(() => { const t = __test.targets().find((x) => !x.correct); tapOpt(M.opts.indexOf(t.label)); adv(3); });
    if (g === 'a') {
      await hold(); await page.evaluate(() => { $('bKey').click(); adv(9); });
      await page.fill('#nick', NICKNAME); await shot('01_시작화면_이름쓰기', 800);
      await page.evaluate((n) => { closeAll(); show('nm', false); __test.start(n); adv(1.2); }, NICKNAME); await shot('02_초반_문제');
      await wrong(); await shot('03_초반_오답힌트');
    }
    if (g === 'b') { await hold(); await toFight(7); await adv(5); await shot('04_중반_탑으로_막기'); await page.evaluate(() => { __test.goto(17); adv(1.2); }); await shot('05_중반_문제'); }
    if (g === 'c') { await hold(); await toFight(12); await adv(5); await shot('06_후반_탑으로_막기'); await page.evaluate(() => { __test.goto(21); adv(1.2); }); await wrong(); await shot('07_후반_오답힌트'); }
    if (g === 'd') {
      await hold(); await toFight(14, true); await adv(0.9); await shot('08_보스전_지우개용_등장'); await adv(9); await shot('09_보스전_막기');
      await page.evaluate(() => { let c = 0; while (!G.done && c++ < 60000) __test.botStep('mixed'); POST.flash = 0; adv(9); }); await shot('10_결과창');
    }
    if (g === 'e') { await hold(); await toFight(4, false, 3); await adv(4); await shot('11_웨이브5_대왕깜빡이_막기'); }
    if (g === 'f') { await hold(); await toFight(9); await adv(10.8); await shot('12_웨이브10_녹슨거인_막기'); }
    await page.close();
  }
  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
})();
