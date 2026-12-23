// 낙서장 놀이마당 소개 사진 찍기
// 사용: NODE_PATH=/opt/node22/lib/node_modules node capture.js "<게임.html>" <저장 폴더>
const { chromium } = require('playwright'), path = require('path'), { pathToFileURL } = require('url');
const [html, out] = process.argv.slice(2), NICKNAME = '장도초 놀이천재';
const BOT = 'G.g.bot("perfect");tick(1/60)';
/* [파일 이름, 화면을 만드는 코드, 기다릴 시간]. 게임 안 점검 창구(__test)와 자동 놀이로 실제 장면까지 간다 */
const SHOTS = [
  ['01_시작화면_이름쓰기', 0, 1200],
  ['02_놀이터_지도', 'S.hero=0;S.stars=[2,1,0,3,1];S.shown=[2,1,0,3,1];S.met=6;setScene("map")', 900],
  ['03_얼음발자국', `S.best=[0,0,0,0,0];__test.goto(1);for(let i=0;i<4000&&!(G.g.ph=="look"&&G.g.x>290&&G.g.x<520);i++){${BOT}}`, 60],
  ['04_꼬리잡기', `__test.goto(2);for(let i=0;i<4000&&!(G.T>16&&G.g.s[0].len>8&&G.g.s.every(q=>!(q.inv>0)));i++){${BOT}}`, 60],
  ['05_경단잡기', `__test.goto(3);for(let i=0;i<3000&&G.score<300;i++){${BOT}}for(let i=0;i<6000&&!(G.g.r.some(q=>q.st=="tell"&&q.t>.3)&&G.g.pile.length>9);i++)tick(1/60)`, 60],
  ['06_동그라미', `__test.goto(4);for(let i=0;i<6000&&!(G.g.n==4&&G.g.bi>32);i++){${BOT}}`, 60],
  ['07_탑쌓기', `__test.goto(5);for(let i=0;i<9000&&!(G.g.floors==14&&G.g.stT>.4);i++){${BOT}}`, 60],
  ['08_이어달리기_결과창', 'S.hero=0;relay={i:0,s:[],st:[]};newGame(0);setScene("intro");for(let n=0;scene!="result"&&n<30000;n++)__test.botStep("mixed")', 3600],
  ['09_모두_색칠한_놀이터', 'S.stars=[3,3,3,3,3];S.shown=[3,3,3,3,3];S.fin=1;S.met=8;S.hero=7;setScene("map")', 900],
];
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }), er = []; p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => m.type() === 'error' && er.push(m.text()));
  await p.goto(pathToFileURL(path.resolve(html)).href + '?test=1'); await p.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 40000 }); await p.fill('#nick', NICKNAME); await p.evaluate((n) => { __test.quiet(); S.nick = n; document.activeElement.blur(); }, NICKNAME);
  for (const [n, f, w] of SHOTS) { if (f) await p.evaluate(f); await p.waitForTimeout(w); if (await p.evaluate(() => scene === 'play' && (paused = true))) await p.waitForTimeout(80); await p.screenshot({ path: path.join(out, n + '.png') }); await p.evaluate(() => { paused = false; }); }
  console.log(er.length ? '⚠ 게임 오류: ' + er.join(' / ') : `사진 ${SHOTS.length}장, 게임 오류 없음`); await b.close(); })();
