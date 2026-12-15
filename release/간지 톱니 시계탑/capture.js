// 게임 스크린샷 8~10장 자동 캡처 템플릿
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
// Claude가 게임마다 이 파일을 복사한 뒤 "시나리오" 부분만 채워서 실행한다.

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
// 게임 과목에 맞게 바꾼다: 장도초 국어천재 / 수학천재 / 사회천재 / 과학천재 등
const NICKNAME = '장도초 사회천재';

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  // Claude Code 웹 환경에는 브라우저가 이 위치에 미리 깔려 있다. 없으면 기본 설치본을 쓴다
  const preinstalled = '/opt/pw-browsers/chromium';
  const glArgs = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];   // 3D 게임: 소프트웨어 WebGL
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled, args: glArgs } : { args: glArgs });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  await page.goto(pathToFileURL(gameFile).href);
  await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 60000 });

  let count = 0;
  // 화면 캡처: 애니메이션이 멈출 시간을 준 뒤 찍는다
  const shot = async (label, wait = 700) => {
    await page.waitForTimeout(wait);
    count += 1;
    const file = path.join(outDir, `${String(count).padStart(2, '0')}_${label}.png`);
    await page.screenshot({ path: file });
    console.log('저장:', path.basename(file));
  };

  // ================= 시나리오: 간지 톱니 시계탑 (보스전 없음 → 8장) =================
  // 무대(1280×720) 좌표를 화면 좌표로 바꿔 누른다
  const tapStage = async (x, y) => { const g = await page.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return [r.left, r.top, r.width / 1280]; }); await page.mouse.click(g[0] + x * g[2], g[1] + y * g[2]); };
  const wrongTag = async () => { const t = await page.evaluate(() => __test.targets().filter(x => !x.confirm && !x.correct)[0]); await tapStage(t.x, t.y); };
  // 1. 타이틀(책상 위로 카메라가 내려앉은 뒤) + 나뭇잎에 이름 쓰기
  await page.waitForTimeout(3500);
  await page.fill('#nick', NICKNAME);
  await shot('시작화면_이름쓰기', 500);
  // 2~3. 1층 톱니방: 1번 문제(1984 갑자 → 1985) / 일부러 세 칸 돌리고 종 → 힌트
  await page.click('#bStart'); await page.waitForTimeout(1200);
  await page.click('#bGo'); await shot('초반_문제', 1800);
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200); }
  await page.waitForTimeout(400); await page.keyboard.press('Enter'); await shot('초반_오답힌트', 1100);
  // 4~5. 2층 맞춤방 12번 문제 / 3층 기록방 17번에서 오답 꼬리표 → 힌트
  await page.evaluate(() => __test.goto(12, 0)); await shot('중반_문제', 2600);
  await page.evaluate(() => __test.goto(17, 0)); await page.waitForTimeout(2600); await wrongTag(); await shot('중반_오답힌트', 1100);
  // 6~7. 4층 종탑 25번(환갑, 바퀴 60칸) / 26번에서 오답 꼬리표 → 힌트
  await page.evaluate(() => __test.goto(25, 0)); await shot('후반_문제', 2600);
  await page.evaluate(() => __test.goto(26, 0)); await page.waitForTimeout(2600); await wrongTag(); await shot('후반_오답힌트', 1100);
  // 8. 처음부터 끝까지 섞어서 풀고 결과 화면(등불이 켜진 시계탑 + 병뚜껑 기록)
  await page.evaluate(name => { __test.goto(1, 0); __test.S.scene = 'title'; __test.start(name); let g = 0; while (__test.state().scene !== 'result' && g++ < 60000) __test.botStep('mixed'); }, NICKNAME);
  await shot('결과창', 4000);
  // ============================================================================

  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log(`총 ${count}장 저장 → ${outDir}`);
  if (count < 8 || count > 10) console.log('⚠ 8~10장이 아닙니다. 시나리오를 확인하세요.');
})();
