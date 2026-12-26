// 좀비 디펜스: 지식 성벽을 지켜라! 3학년 판 스크린샷 12장.  사용: NODE_PATH=/opt/node22/lib/node_modules node capture.js <게임.html> <저장 폴더> [a|b|c|d|e|f]
// 3D를 소프트웨어로 그리면 느려서, 게임 시계를 직접 넘기고(FT) 찍는 순간에만 그린다. 화면 내용은 실제 게임 그대로다.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const file = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), only = process.argv[4] ? process.argv[4].split(',') : ['a', 'b', 'c', 'd', 'e', 'f']; fs.mkdirSync(OUT, { recursive: true });
const sl = (ms) => new Promise((r) => setTimeout(r, ms)), err = [];
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (save) => { const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }); p.setDefaultTimeout(60000); p.on('pageerror', (e) => err.push(e.message));
    await p.addInitScript((save) => { try { localStorage.setItem('zd-quality', 'high'); if (save) localStorage.setItem('zd3-save-v1', JSON.stringify(save)); } catch (e) { /* 저장 못 하면 처음부터 */ }
      let now = 1000, q = [], id = 0; performance.now = () => now; window.requestAnimationFrame = (f) => { q.push([++id, f]); return id; }; window.cancelAnimationFrame = (i) => { q = q.filter((x) => x[0] !== i); };
      let skip = false; for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const o = C.prototype[k]; if (o) C.prototype[k] = function (...a) { if (!skip) return o.apply(this, a); }; }
      window.FT = (s) => { const n = Math.max(1, Math.round(s * 40)); for (let i = 0; i < n; i++) { now += 25; skip = i < n - 1; const r = q; q = []; r.forEach((x) => x[1](now)); } skip = false; }; }, save);
    await p.goto(pathToFileURL(file).href, { waitUntil: 'load' }); for (let i = 0; i < 60 && await p.evaluate(() => document.getElementById('title').classList.contains('hidden')); i++) { await p.evaluate(() => FT(0.1)); await sl(100); } return p; };
  const ft = (p, s) => p.evaluate((s) => FT(s), s), ck = async (p, sel) => { await p.evaluate((s) => document.querySelector(s).click(), sel); await sl(60); };
  const shot = async (p, label, wait = 900) => { await sl(wait); await ft(p, 0.03); await p.screenshot({ path: path.join(OUT, label + '.png') }); console.log('저장:', label); };
  const waitQ = async (p) => { for (let i = 0; i < 80 && !await p.evaluate(() => !document.getElementById('question').classList.contains('hidden')); i++) { await ft(p, 0.5); await sl(120); } await sl(300); };
  const answer = async (p, ok) => { await p.evaluate((ok) => { const n = +document.getElementById('qNo').textContent.replace(/\D/g, ''), Q = QUESTIONS[n - 1], c = [...document.getElementById('choices').children];
      if (Q.type === 'one') c[ok ? Q.answer : (Q.answer + 1) % c.length].click(); else if (Q.type === 'multi') Q.answer.slice(0, ok ? 9 : Q.need || 1).forEach((a, i) => c[ok || i ? a : [0, 1, 2, 3].find((x) => !Q.answer.includes(x))].click()); else c.forEach((r, i) => { const a = Q.type === 'ox' ? (Q.answer[i] ? 0 : 1) : Q.answer[i]; r.querySelectorAll('.tgb')[ok ? a : 1 - a].click(); }); document.getElementById('bCheck').click(); }, ok); await sl(200); };
  const skipWave = async (p) => { await ck(p, '#bPause'); await ck(p, '#bSkip'); await ft(p, 3); await sl(150); };
  /* k번째(1~5) 문제의 웨이브까지: 앞 문제는 맞히고 웨이브를 건너뛴다 */
  const toWave = async (p, k) => { await ck(p, '#bStart'); for (let i = 1; i <= k; i++) { await waitQ(p); await answer(p, true); await ck(p, '#bWave'); if (i < k) { await ft(p, 1); await skipWave(p); } } };
  const W = (o) => o, save = (stage, turrets, x = {}) => ({ v: 1, done: false, stage, coins: 260, wall: 1000, turrets: W(turrets), stars: [], correct: stage * 5, wrong: [], fixed: [], earned: 2600, earn: { quiz: 1200, zombie: 900, bonus: 500 }, spent: 2300, cured: 180, perfects: 3, maxCombo: 14, ...x });
  const zoom = async (p, n) => { for (let i = 0; i < n; i++) await ck(p, '#bZoomIn'); await ft(p, 1.2); };
  const J = {
    async a() { const p = await open(); await ft(p, 1); await shot(p, '01_시작화면'); await ck(p, '#bStart'); await waitQ(p); await shot(p, '02_초반_문제'); await answer(p, false); await shot(p, '03_초반_오답풀이'); await ck(p, '#bShop'); await ft(p, 0.5); await shot(p, '05_무기상점'); await ck(p, '#bShopGo'); await ft(p, 12); await shot(p, '04_초반_좀비막기'); },
    async b() { const p = await open(save(1, { cannon: 2, water: 1, tesla: 1, pizza: 1 })); await ck(p, '#bStart'); await waitQ(p); await shot(p, '06b_중반_첫문제'); await answer(p, true); await ck(p, '#bWave'); await ft(p, 15.5); await shot(p, '07_중반_눈마을_막기'); },
    async c() { const p = await open(save(2, { cannon: 3, water: 2, tesla: 2, frost: 2, pizza: 2, firework: 1 })); await toWave(p, 2); await ft(p, 1); await skipWave(p); await waitQ(p); await shot(p, '06_중반_문제'); await answer(p, true); await ck(p, '#bWave'); for (let i = 0; i < 4; i++) { await ft(p, i ? 2.5 : 8); await shot(p, '08_후반_항구_막기' + (i || ''), 200); } },
    async d() { const p = await open(save(3, { cannon: 4, water: 3, tesla: 3, frost: 3, laser: 3, pizza: 2, firework: 3, dragon: 2, blackhole: 2, mortar: 2 })); await toWave(p, 1); await ft(p, 1); await skipWave(p); await waitQ(p); await shot(p, '09_후반_문제'); },
    /* 보스전은 여러 장 찍어 가장 좋은 것을 고른다 */
    async e() { const p = await open(save(3, { cannon: 4, water: 3, tesla: 3, frost: 2, laser: 3, pizza: 2, firework: 2, dragon: 2, blackhole: 2 })); await toWave(p, 5); await zoom(p, 1); await ft(p, 18); for (let i = 0; i < 12; i++) { await ft(p, 1.5); await shot(p, '10_보스전_' + String(i).padStart(2, '0'), 150); } },
    async f() { const p = await open(save(3, { cannon: 4, water: 3, tesla: 3, frost: 2, laser: 2, pizza: 2 }, { correct: 13, wrong: [4, 12], stars: [3, 2, 3] })); await ck(p, '#bStart'); for (let i = 0; i < 5; i++) { await waitQ(p); await answer(p, i !== 2); await ck(p, '#bWave'); await ft(p, 1); await skipWave(p); } await ft(p, 3); await sl(500); await ft(p, 1); await shot(p, '11_스테이지클리어'); await p.evaluate(() => [...document.querySelectorAll('#resultBox .btn')].find((x) => /최종/.test(x.textContent)).click()); await ft(p, 2); await shot(p, '12_결과창'); } };
  for (const k of only) try { await J[k](); } catch (e) { console.log('실패', k, e.message.split('\n')[0]); }
  console.log(err.length ? '게임 오류: ' + [...new Set(err)].join(' / ') : '게임 오류 없음'); process.exit(0); })();
