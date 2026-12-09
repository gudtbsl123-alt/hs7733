// 굴려라 큐브 쇼 스크린샷 9장: 시작 → 친구 고르기 → 초반(굴리기)·중반(달리기)·후반(굴리기) 문제·오답 실마리 → 결과
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 수학천재';

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const preinstalled = '/opt/pw-browsers/chromium';
  /* 3D 게임: 그래픽 가속이 없는 환경에서도 찍히게 소프트웨어 WebGL로 연다 */
  const args = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled, args } : { args });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(pathToFileURL(gameFile).href);
  await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 90000 });

  let count = 0;
  const shot = async (label, wait = 700) => {
    await page.waitForTimeout(wait);
    count += 1;
    const file = path.join(outDir, `${String(count).padStart(2, '0')}_${label}.png`);
    await page.screenshot({ path: file });
    console.log('저장:', path.basename(file));
  };
  /* 오답 꼬리표를 눌러 실마리 팻말이 뜨게 */
  const wrongTap = async () => {
    const T = await page.evaluate(() => __test.targets()); const w = T.find(t => !t.correct);
    await page.mouse.click(w.x, w.y);
    await page.waitForFunction(() => __test.state().phase === 'hint', null, { timeout: 60000 });
  };

  // ================= 시나리오 =================
  /* 1. 시작 화면: 큐브가 '굴려라 큐브 쇼'를 다 찍은 뒤 이름 블록에 이름 */
  await page.evaluate(() => { for (let i = 0; i < 140; i++) stepTitle(0.05); });
  await page.click('#nick'); await page.keyboard.type(NICKNAME);
  await shot('시작화면', 1500);
  /* 2. 친구 고르기(20종 중 큐비) */
  await page.click('#bStart'); await page.waitForTimeout(1500);
  await page.click('#pkGrid .pk:nth-child(5)');
  await shot('친구고르기', 1500);
  await page.click('#bPick'); await page.waitForTimeout(600);
  if (await page.isVisible('#bHowOk')) await page.click('#bHowOk');
  await page.waitForTimeout(800);
  /* 3~4. 초반(1무대, 큐브 굴리기): 문제 → 오답 실마리 */
  await page.evaluate(() => __test.goto(1)); await page.waitForTimeout(800);
  await page.keyboard.press('ArrowUp'); 
  await shot('초반_문제', 1500);
  await wrongTap();
  await shot('초반_오답실마리', 1500);
  /* 5~6. 중반(3무대, 장애물 달리기): 달리는 중 → 틀린 문에 튕겨 실마리 */
  await page.evaluate(() => __test.goto(13)); await page.waitForTimeout(800);
  await page.keyboard.down('ArrowUp'); await page.waitForTimeout(1300); 
  await shot('중반_문제_장애물달리기', 0);
  await page.keyboard.up('ArrowUp');
  await wrongTap();
  await shot('중반_오답실마리', 1500);
  /* 7~8. 후반(5무대, 전개도 문항 굴리기): 문제 → 오답 실마리 */
  await page.evaluate(() => __test.goto(25)); await page.waitForTimeout(800);
  await page.keyboard.press('ArrowRight');
  await shot('후반_문제', 1500);
  await wrongTap();
  await shot('후반_오답실마리', 1500);
  /* 9. 끝까지 진행 → 결과(기록 판 다섯 개가 다 솟은 뒤) */
  for (let i = 0; i < 4000; i++) { const s = await page.evaluate(() => { __test.botStep('mixed'); return __test.state(); }); if (s.scene === 'result') break; }
  await page.evaluate(() => { for (let i = 0; i < 160; i++) { stepResult(0.05); stepFx(0.05, i * 0.05); } });
  await shot('결과창', 2000);
  // ============================================================

  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log(`총 ${count}장 저장 → ${outDir}`);
  if (count < 8 || count > 10) console.log('⚠ 8~10장이 아닙니다. 시나리오를 확인하세요.');
})();
