// 겨울방학 안전 랠리 스크린샷 10장 (game-release 템플릿을 이 게임에 맞게 채움)
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 안전천재'; // 창체 안전교육 게임

// 실제 차를 봇으로 몰아 코스를 달린다. stop 번째 관문(0부터)에 닿으면 문제창을 열고 멈춘다.
// 앞의 관문은 한 번에 맞히며 지나간다. stop이 없으면 결승선까지 달린다.
const DRIVE = (o) => {
  const T = UI.test, r = G.run; let n = 0; G.state = 'paused0';
  while (n < 120 * 240) {
    if (r.state === 'quiz') {
      if (!UI.state().Z) T.openQuiz(r);
      if (o.stop !== undefined && r.q === o.stop) break;
      const z = UI.state().Z, Q = z.Q; z.fresh = 0; z.lock = 0; z.sel = [];
      if (Q.type === 'choice') T.quizPick(Q.ans); else Q.ans.forEach(a => T.quizPick(a));
      T.quizCheck(); UI.state().Z.fresh = 0; T.quizDone(); T.setReady(0); resumeRun(r);
    }
    if (r.state === 'done') break;
    botDrive(r, o.skill || 0.9, G.input); stepRun(r, G.input, FX); n++;
  }
  G.state = 'race'; G.acc = 0; updateCam(r, 0.016, true); return [r.state, r.q];
};
// 오답 고르기: 한 개 고르기는 정답이 아닌 첫 보기, 여러 개 고르기는 정답 하나만, 차례 문제는 거꾸로
const WRONG = () => {
  const T = UI.test, z = UI.state().Z, Q = z.Q; z.fresh = 0; z.lock = 0; z.sel = [];
  if (Q.type === 'choice') { let k = 0; while (k === Q.ans || z.out[k]) k++; T.quizPick(k); }
  else if (Q.type === 'multi') T.quizPick(Q.ans[0]); else [...Q.ans].reverse().forEach(a => T.quizPick(a));
  T.quizCheck(); return Q.no;
};
const RIGHT_AND_GO = () => {
  const T = UI.test, z = UI.state().Z, Q = z.Q, r = G.run; z.fresh = 0; z.lock = 0; z.sel = [];
  if (Q.type === 'choice') T.quizPick(Q.ans); else Q.ans.forEach(a => T.quizPick(a));
  T.quizCheck(); UI.state().Z.fresh = 0; T.quizDone(); T.setReady(0); resumeRun(r);
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const preinstalled = '/opt/pw-browsers/chromium';
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled } : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(gameFile).href);
  await page.waitForFunction("G.state==='attract'", null, { timeout: 90000 });
  await page.evaluate("G.slowT=-1e9");
  await page.waitForTimeout(1200);

  let count = 0;
  const shot = async (label, wait = 700) => {
    await page.waitForTimeout(wait);
    count += 1;
    const file = path.join(outDir, `${String(count).padStart(2, '0')}_${label}.png`);
    await page.screenshot({ path: file });
    console.log('저장:', path.basename(file));
  };
  const ev = (f, a) => page.evaluate(`(${f})(${JSON.stringify(a || {})})`);
  const start = async (id, lg) => { await page.evaluate(`Save.d.seen=1;Save.d.lg=${lg};UI.start('${id}')`); await page.waitForFunction("G.state==='race'", null, { timeout: 90000 }); };

  // 1) 시작 화면: 별명 칸에 입력
  await page.fill('#nick', NICKNAME);
  await page.dispatchEvent('#nick', 'input');
  await shot('시작화면', 500);

  // 2·3) 초반: 저학년 1코스 눈 온 등굣길
  await start('L1', 0);
  console.log(await ev(DRIVE, { stop: 0 }));
  await shot('초반_문제', 800);
  await ev(RIGHT_AND_GO); await ev(DRIVE, { stop: 1 });
  await page.waitForTimeout(800); console.log('오답', await ev(WRONG));
  await shot('초반_오답힌트', 450);

  // 4·5) 중반: 고학년 2코스 급경사 스키장
  await start('H2', 1);
  await ev(DRIVE, { stop: 1 });
  await shot('중반_문제', 800);
  await ev(RIGHT_AND_GO); await ev(DRIVE, { stop: 2 });
  await page.waitForTimeout(800); console.log('오답', await ev(WRONG));
  await shot('중반_오답힌트', 450);

  // 6·7) 후반: 고학년 3코스 얼음 호수 캠핑장
  await start('H3', 1);
  await ev(DRIVE, { stop: 3 });
  await shot('후반_문제', 2400); // 연속 정답 색종이가 다 떨어진 뒤에 찍는다
  await ev(RIGHT_AND_GO); await ev(DRIVE, { stop: 4 });
  await page.waitForTimeout(800); console.log('오답', await ev(WRONG));
  await shot('후반_오답힌트', 450);

  // 8·9) 보스전: 고학년 4코스 한파 특보 밤길 — 보스 소개, 한 번에 맞혀 보스가 미끄러지는 장면
  await page.evaluate("Save.d.seen=1;Save.d.lg=1;UI.start('H4')");
  await page.waitForFunction("G.state==='race'", null, { timeout: 90000 });
  await shot('보스전_등장', 500);
  await page.waitForFunction("G.run.state==='run'", null, { timeout: 30000 });
  await ev(DRIVE, { stop: 0 });
  await page.waitForTimeout(800);
  await ev(() => { const T = UI.test, z = UI.state().Z, Q = z.Q; z.fresh = 0; z.lock = 0; z.sel = []; if (Q.type === 'choice') T.quizPick(Q.ans); else Q.ans.forEach(a => T.quizPick(a)); T.quizCheck(); });
  await shot('보스전_한번에_정답', 900);
  await ev(() => { const T = UI.test; UI.state().Z.fresh = 0; T.quizDone(); T.setReady(0); resumeRun(G.run); });

  // 10) 결과창: 끝까지 달려 시상대와 기록
  await ev(DRIVE, {});
  await page.waitForFunction("UI.state().screen==='results'", null, { timeout: 30000 });
  await shot('결과창', 3200);

  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log(`총 ${count}장 저장 → ${outDir}`);
  if (count < 8 || count > 10) console.log('⚠ 8~10장이 아닙니다. 시나리오를 확인하세요.');
})();
