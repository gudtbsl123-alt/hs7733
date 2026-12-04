// 둥실 진로 퓨처쇼 스크린샷 9장 자동 캡처
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 과학천재';

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const preinstalled = '/opt/pw-browsers/chromium';
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled, args } : { args });
  // 게임 무대가 1280×720이라 같은 비율로 찍는다
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(pathToFileURL(gameFile).href);
  await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 60000 });

  let count = 0;
  const shot = async (label, wait = 700) => {
    await page.waitForTimeout(wait);
    count += 1;
    const file = path.join(outDir, `${String(count).padStart(2, '0')}_${label}.png`);
    await page.screenshot({ path: file });
    console.log('저장:', path.basename(file));
  };
  // 문제 화면으로 이동(입력 막기 시간은 지난 것으로)
  const ask = async (no) => { await page.evaluate((n) => { G.name = '장도초 과학천재'; __test.goto(n, 0); }, no); await page.waitForTimeout(400); await page.evaluate(() => { G.askAt = -1e9; }); };
  // 실제로 오답 이름표를 눌러 달려가 힌트가 뜰 때까지 기다린다
  const wrongTap = async () => {
    const t = await page.evaluate(() => __test.targets().find((o) => !o.correct));
    const box = await page.locator('#game').boundingBox(); const k = box.width / 1280;
    const soc = await page.evaluate(() => ROUNDS[G.r].kind === 'soc');
    if (!soc) await page.mouse.click(box.x + t.x * k, box.y + t.y * k);
    else { /* 축구: 오답 골대를 가리키고 꾹 눌렀다가 힘 막대 초록 칸에서 떼기 */
      await page.mouse.move(box.x + t.x * k, box.y + (t.y + 120) * k); await page.waitForTimeout(300); await page.mouse.down();
      await page.waitForFunction(() => SHOT.pow > 0.35 && SHOT.pow < 0.6, null, { timeout: 120000, polling: 16 }); await page.mouse.up(); }
    await page.waitForFunction(() => G.phase === 'hint', null, { timeout: 120000 });
  };

  // 1) 시작 화면: 이름 칸에 닉네임
  await page.waitForTimeout(2500);
  await page.fill('#nick', NICKNAME);
  await shot('시작화면_이름쓰기', 500);

  // 2~3) 초반: 라운드 1 미래 예보 무대(발판)
  await ask(2); await shot('초반_문제', 2200);
  await wrongTap(); await shot('초반_오답힌트', 900);

  // 4~5) 중반: 라운드 4 해결 컵(축구) — 정답 골대 쪽을 조준한 화면(조준 점·과녁·힘 막대)
  await ask(11); await page.waitForTimeout(1500);
  { const g = await page.evaluate(() => { const i = G.opts.findIndex((o) => o.correct); const s = proj(W.goals[i].x, 2.5, -13.4); return [s.x, s.y]; }); await page.mouse.move(g[0], g[1]); }
  await shot('중반_문제', 1200);
  await wrongTap(); await shot('중반_오답힌트', 900);

  // 6~7) 후반: 라운드 9 꿈 설계 무대(발판, 장애물 4종)
  await ask(25); await shot('후반_문제', 2200);
  await wrongTap(); await shot('후반_오답힌트', 900);

  // 8) 미래 도시 복구 장면(쇼 지도)
  await page.evaluate(() => { G.scene = 'x'; G.cleared = [true, true, true, true, true, true, true, false, false, false]; G.hats = ['sci', 'eco', 'eng', 'doc', 'farm', 'fire', 'coach']; G.hat = 'coach';
    /* 1~21번을 푼 기록(그중 3문항은 한 번 틀림) → 왕관 18 */ G.rec = {}; for (let n = 1; n <= 21; n++) G.rec[n] = { done: true, wrong: [4, 12, 19].includes(n) ? 1 : 0 }; goHub(6); });
  await shot('쇼지도_미래도시', 4500);

  // 9) 결과창: 30문항을 끝까지 풀고, 그중 4문항은 한 번 틀렸다가 맞힌 기록
  await page.evaluate(() => { G.botting = true; for (let i = 0; i < 4000 && __test.state().scene !== 'result'; i++) __test.botStep('perfect'); G.botting = false;
    /* 30문항 중 4문항은 한 번 틀렸다가 실마리를 보고 맞힌 기록 */ const W4 = { 4: 1, 12: 1, 19: 1, 25: 1 }; ITEMS.forEach((it) => { if (W4[it.no]) { const s0 = it.steps[0]; G.rec[it.no].wrong = 1; G.rec[it.no].mine = s0.opts.find((o) => o !== s0.ans); } });
    G.playMs = 17 * 60000; showResult(); });
  await shot('결과창', 2600);

  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log(`총 ${count}장 저장 → ${outDir}`);
  if (count < 8 || count > 10) console.log('⚠ 8~10장이 아닙니다. 시나리오를 확인하세요.');
})();
