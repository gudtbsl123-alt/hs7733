// 태엽 카트 랠리 스크린샷 10장 자동 캡처 (game-release 템플릿을 이 게임에 맞게 채움)
// 사용법: node capture.js <게임 HTML 경로> <저장 폴더>
// 3D 게임이라 소프트웨어 WebGL을 켜고, ?step(정해진 시간만큼 화면 넘기기)으로 같은 장면을 매번 똑같이 찍는다.
// 보스전은 없다(코스 3개 × 3랩 레이스, 랩 사이 공방 정비소에서 문제).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

const gameFile = path.resolve(process.argv[2] || 'index.html');
const outDir = path.resolve(process.argv[3] || 'screenshots');
const NICKNAME = '장도초 사회천재';

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const preinstalled = '/opt/pw-browsers/chromium';
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled, args } : { args });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(gameFile).href + '?step&low=0');
  await page.waitForFunction(() => window.GAME && window.__test && GAME.SCENE === 'title', null, { timeout: 90000 });

  let count = 0;
  const shot = async (label, wait = 400) => {
    await page.evaluate(() => GAME.draw()); await page.waitForTimeout(wait);
    await page.evaluate(() => { GAME.draw(); if (GAME.SCENE === 'race' && GAME.RACE.state === 'pit') hx.clearRect(0, 0, 1280, 720); /* 정비소에는 레이스 HUD가 없다 */ }); count += 1;
    const file = path.join(outDir, `${String(count).padStart(2, '0')}_${label}.png`);
    await page.screenshot({ path: file }); console.log('저장:', path.basename(file));
  };
  /* 정비소 문제 열기(작업표 + 부품 상자) → 오답 상자를 끼워 노란 쪽지(실마리) 띄우기 */
  const ask = (no) => page.evaluate((no) => { __test.goto(no, 0); GAME.tickN(1.2); show($('toast'), false); for (const k of GAME.RACE.karts) k.sayT = 0; hx.clearRect(0, 0, 1280, 720); }, no); /* 정비소에서는 레이스 HUD가 없다(앞 장면 HUD 지우기) */
  const wrong = () => page.evaluate(() => { const st = GAME.PIT.q[GAME.PIT.qi].steps[GAME.PIT.si], ans = Array.isArray(st.ans) ? st.ans : [st.ans];
    const b = [...document.querySelectorAll('#bench .part')].find((x) => !ans.includes(x.dataset.v)); GAME.PIT.askAt = 0; tapGuard = 0; b.click(); GAME.tickN(0.7); hx.clearRect(0, 0, 1280, 720); });
  /* 경주 장면: 내 카트를 잠깐 자동으로 달리게 한 뒤 멈춰 찍기 */
  const drive = (sec) => page.evaluate((sec) => { const R = GAME.RACE; R.me.ai = { band: 1, kind: { id: 'bold', line: 0.8, drift: 0.9, itemHold: 0.5, box: 1 }, hold: 0, dT: 0, lane: 0 }; GAME.tickN(sec); R.me.ai = null; show($('toast'), false); }, sec);

  // 1 이름 쓰기: 캐릭터 고르기 화면 오른쪽 '정비사 작업표' 서명 칸
  await page.evaluate(() => { GAME.tickN(3); toChar(); GAME.tickN(1.5); });
  await page.fill('#nick', NICKNAME); await page.evaluate(() => { $('nick').blur(); GAME.tickN(0.3); });
  await shot('시작화면_이름쓰기', 500);
  // 2 경주 장면: 1코스 등대 항구, 출발 정비를 마치고 달리는 중
  await page.evaluate((nick) => { __test.start(nick); const R = GAME.RACE; let n = 0; while (n++ < 300 && R.state !== 'run') { if (R.state === 'pit') __test.botStep('perfect'); else GAME.tickN(0.2); } }, NICKNAME);
  await drive(8); await shot('경주_등대항구');
  // 3·4 초반(1코스 등대 항구 · 옛날 교통수단 그림 (가)~(라))
  await ask(4); await shot('초반_문제');
  await wrong(); await shot('초반_오답힌트');
  // 5·6 중반(2코스 뿌리 숲 마을 · 교통의 발달로 넓어진 생활 공간 ㉠~㉣)
  await ask(13); await shot('중반_문제');
  await wrong(); await shot('중반_오답힌트');
  // 7·8 후반(3코스 잿불 제련소 · 미래의 교통수단)
  await ask(19); await shot('후반_문제');
  await wrong(); await shot('후반_오답힌트');
  // 9 경주 장면: 3코스 잿불 제련소(컨베이어 지름길 입구 앞)
  await page.evaluate(() => { const R = GAME.RACE; hideAll(); startRace(2, CHARS[0]); let n = 0; while (n++ < 300 && R.state !== 'run') { if (R.state === 'pit') __test.botStep('perfect'); else GAME.tickN(0.2); }
    show($('sys'), true); const S = RACE.M.sc, me = R.me; me.ai = null; me.s = S.s0 - 14; me.lat = S.side * TR.hw[TR.idx(S.s0)] * 0.6; me.v = 22; me.yaw = 0;
    for (const k of R.karts) if (k !== me) k.s = me.s - 80; n = 0; while (n++ < 400 && !(me.sc && me.sc.u > 0.4)) { KEYS.ArrowUp = 1; GAME.tickN(1 / 30); } KEYS.ArrowUp = 0; show($('toast'), false); });
  await shot('경주_잿불제련소');
  // 10 결과창: 1코스를 처음부터 끝까지 달리고(정비 문제 일부는 한 번 틀림) 결과 순회 장면
  await page.evaluate((nick) => { __test.start(nick); let n = 0; while (n++ < 500 && GAME.SCENE !== 'result') { if (GAME.RACE.state === 'run') GAME.RACE.clock = 98.6 + n * 0.01; __test.botStep('mixed'); } GAME.tickN(1.6); }, NICKNAME); /* 빨리 감기라 완주 시간이 0이 되지 않게 실제 한 판 길이(약 1분 40초)로 */
  await shot('결과창', 1600);

  await browser.close();
  if (errors.length) console.log('게임 오류 발견:\n- ' + errors.join('\n- '));
  console.log(`총 ${count}장 저장 → ${outDir}`);
  if (count < 8 || count > 10) console.log('⚠ 8~10장이 아닙니다. 시나리오를 확인하세요.');
})();
