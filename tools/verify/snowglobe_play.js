// 스노볼 박물관 대소동: 실제 키보드·두 손가락 터치로 걷기·점프·던지기·굴리기를 하는 시험, 기기 13종
// game-verify의 '한 번 누르기' 시험을 대신한다(문항 종류가 'roll-*').
// 사용: NODE_PATH=<playwright 있는 곳> [DEV=이름일부] [FULL=문항 수] node tools/verify/snowglobe_play.js "<게임.html 절대 경로>" <결과 폴더>
const { chromium } = require('playwright'); const fs = require('fs'); const { pathToFileURL } = require('url');
const DEVICES = [
  ['노트북 1366x768', 1366, 768, 1, false], ['노트북 1536x864', 1536, 864, 1.25, false], ['PC 1920x1080', 1920, 1080, 1, false],
  ['PC 2560x1440', 2560, 1440, 1, false], ['구형 4:3 1024x768', 1024, 768, 1, false],
  ['아이패드 가로 1180x820', 1180, 820, 2, true], ['아이패드 세로 820x1180', 820, 1180, 2, true], ['갤럭시탭 가로 1280x800', 1280, 800, 2, true],
  ['아이패드 미니 가로 1024x768', 1024, 768, 2, true], ['아이폰 가로 844x390', 844, 390, 3, true], ['갤럭시 가로 915x412', 915, 412, 2.6, true],
  ['아이폰SE 가로 667x375', 667, 375, 2, true], ['휴대폰 세로 390x844', 390, 844, 3, true]];
/* 화면 안에서 '지금 무엇을 누르고 있어야 하는가'만 정한다. 누르는 일은 진짜 키보드·터치 이벤트로 한다 */
const BRAIN = `window.brain = (want) => { const { G, P, nearBall } = GAME, K = { l: 0, r: 0, j: 0, d: 0, f: 0 }; if (G.mode !== 'play' || G.phase !== 'ask' || G.balls.length || P.stun > 0) return K;
  const q = G.q, L = ['walk', 'snow', 'ball']; let t; if (want === 'wrong') t = G.enemies.find((e) => !e.ok && L.includes(e.st)) || G.enemies.find((e) => e.label === q.ok[2]); else if (q.type === 'pick' || q.type === 'sweep') t = G.enemies.find((e) => e.ok && L.includes(e.st)); else t = G.enemies.find((e) => e.label === q.ok[G.got.length] && L.includes(e.st)); if (!t) return K;
  const ball = t.st === 'ball', side = P.x < t.x ? -1 : 1, far = ball ? 1.5 : 3.2, pf = G.map.p.find((p) => t.x >= p[0] && t.x <= p[1] && Math.abs(p[2] - t.y) < 0.1); let tx = t.x + side * far; if (Math.abs(tx) > 12.4) tx = t.x - side * far; if (pf) tx = Math.max(pf[0] + 0.3, Math.min(pf[1] - 0.3, tx)); if (G.boss) tx = Math.min(6.3, tx);
  if (Math.abs(P.y - t.y) < 0.5 && P.ground && Math.abs(P.x - t.x) < (ball ? 2.1 : 7) && Math.abs(P.x - t.x) > 0.3) { const d = t.x > P.x ? 1 : -1; if (P.dir !== d) K[d > 0 ? 'r' : 'l'] = 1; else K.f = ball || nearBall() ? (Date.now() >> 7) & 1 : 1; if (ball && nearBall() && nearBall() !== t) { K.f = 0; K[d > 0 ? 'l' : 'r'] = 1; } return K; }
  const dy = t.y - P.y; if (dy < -1 && P.ground && P.y > 0.1) { K.d = 1; return K; }
  if (dy > 1 && P.ground) { const nx = P.y + 3.95, gap = (p) => Math.max(0, p[0] - P.x, P.x - p[1]), c = G.map.p.filter((p) => Math.abs(p[2] - nx) < 0.2).sort((a, b) => gap(a) - gap(b)), on = c.find((p) => pf === p) || c[0]; if (on) { const gx = Math.max(on[0] + 0.7, Math.min(on[1] - 0.7, P.x)); if (Math.abs(P.x - gx) < 0.5) K.j = 1; else K[gx > P.x ? 'r' : 'l'] = 1; return K; } }
  if (!P.ground && P.vy > 2) K.j = 1; if (Math.abs(tx - P.x) > 0.3) K[tx > P.x ? 'r' : 'l'] = 1; return K; };`;
const KEY = { l: 'ArrowLeft', r: 'ArrowRight', j: 'ArrowUp', d: 'ArrowDown', f: 'Space' };
async function run(b, dev, html, out) {
  const T0 = Date.now(), [name, w, h, dsf, touch] = dev, r = { name }, errs = [], ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Math.min(dsf, 1.5), hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), wait = (ms) => p.waitForTimeout(ms); p.on('pageerror', (e) => errs.push(e.message)); p.on('request', (q) => { if (/^https?:/.test(q.url())) errs.push('바깥 주소 ' + q.url()); });
  const until = async (fn, ms = 8000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await wait(60); } return false; };
  const click = async (s) => { if (touch) await p.tap(s); else await p.click(s); };
  const vis = (s) => p.isVisible(s);
  /* 여러 손가락: 지금 누르고 있는 단추 전부를 터치 점으로 보낸다 */
  const held = {}; const pos = {}; const pads = async () => { for (const k of 'lrjdf') pos[k] = await p.evaluate((k) => { const q = document.querySelector(`#pad [data-k=${k}]`).getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, k); };
  const pts = () => Object.keys(held).map((k) => ({ x: pos[k][0], y: pos[k][1], id: 'lrjdf'.indexOf(k) + 1 }));
  const hold = async (k, on) => { if (!!held[k] === !!on) return; if (touch) { if (on) { held[k] = 1; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts() }); } else { delete held[k]; const q = pts(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); if (q.length) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: q });   /* 시험 도구는 한 손가락만 떼지 못해, 다 떼고 남은 손가락을 다시 댄다 */ } } else { if (on) { held[k] = 1; await p.keyboard.down(KEY[k]); } else { delete held[k]; await p.keyboard.up(KEY[k]); } } };
  const free = async () => { for (const k of Object.keys(held)) await hold(k, false); };
  const play = async (want, done, ms) => { const t0 = Date.now(); let ok = false, last = 0; while (Date.now() - t0 < ms) { const s = await p.evaluate((q) => ({ k: brain(q), ph: GAME.G.phase, gr: GAME.P.ground }), want); if (process.env.DEBUG && Date.now() - last > 1500) { last = Date.now(); console.log(want, s.ph, JSON.stringify(s.k), Object.keys(held).join(''), await p.evaluate(() => JSON.stringify([GAME.P.x.toFixed(1), GAME.P.y.toFixed(1), GAME.P.dir, GAME.G.q.type, GAME.G.enemies.map((e) => [e.label, e.st, e.x.toFixed(1), e.y.toFixed(1), e.snow])]))); } if (done(s.ph)) { ok = true; break; } if (s.k.j && s.gr && held.j) await hold('j', false); for (const k in s.k) await hold(k, s.k[k]); await wait(25); } await free(); return ok; };
  const shot = async (n) => { await p.evaluate(() => { window.SKIPGPU = 0; GAME.draw(0.016); window.SKIPGPU = 1; }); await p.screenshot({ path: `${file}_${n}.png` }); };
  const file = `${out}/${name.replace(/[ :]/g, '_')}`;
  try {
    await p.goto(pathToFileURL(html).href + '?test=1'); await p.waitForFunction(() => window.READY && __test.isReady(), null, { timeout: 40000 }); await p.evaluate(BRAIN); await p.evaluate(() => { __test.quiet(); window.SKIPGPU = 1; });   /* 시험용 브라우저는 3D가 느려 입력 시험 동안에는 그리기를 쉰다 */
    if (h > w) { r.rotate = await vis('#rot'); await click('#rotok'); await wait(150); r.rotateGone = !(await vis('#rot')); }
    r.fit = await p.evaluate(() => { const g = document.getElementById('stage').getBoundingClientRect(); return g.left >= -1 && g.top >= -1 && g.right <= innerWidth + 1 && g.bottom <= innerHeight + 1 && (Math.abs(g.width - innerWidth) < 2 || Math.abs(g.height - innerHeight) < 2) && Math.abs(g.left + g.right - innerWidth) < 2; });
    r.noMenu = await p.evaluate(() => { const e = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.getElementById('gl').dispatchEvent(e); return e.defaultPrevented; });
    await wait(400); await click('#bNew'); r.pick = await until(() => GAME.G.mode === 'pick'); await wait(420); await click('#heroes button:nth-child(3)'); await click('#nick'); await p.keyboard.type('장도초 상식천재'); await click('#lvX'); await wait(80); r.form = await p.evaluate(() => GAME.G.hero === 2 && GAME.G.level === 'x');
    await click('#bGo'); r.lobby = await until(() => GAME.G.mode === 'lobby' && GAME.G.name === '장도초 상식천재'); await wait(500); await pads();
    /* 로비: 오른쪽으로 걸어 역사·위인관 문 앞에서 던지기 */
    await hold('r', true); r.walk = await until(() => GAME.P.x > 8.4, 15000); await free(); await wait(150); await hold('f', true); r.door = await until(() => GAME.G.mode === 'play' && GAME.G.hall === 2, 3000); await free();
    r.readyGuard = await p.evaluate(() => GAME.G.phase === 'ready'); await wait(500); await click('#rgo'); r.help = await until(() => !document.getElementById('help').classList.contains('hide'), 2000); await wait(450); await click('#helpok'); r.go = await until(() => GAME.G.phase === 'ask' && !GAME.G.paused, 3000);
    /* 오답을 굴리면 힌트, 대기 중 연타는 먹지 않음 */
    await p.evaluate(() => __test.goto(1)); r.wrong = await play('wrong', (s) => s === 'hint', 40000); r.hint = await p.evaluate(() => GAME.G.tries === 1 && document.getElementById('hint').textContent.length > 8); await shot('hint');
    for (let i = 0; i < 4; i++) { await hold('f', true); await wait(20); await hold('f', false); } r.noMash = await p.evaluate(() => GAME.G.tries === 1 && GAME.G.phase !== 'ok');
    /* 정답: 던지기 → 굴리기 */
    r.right = await play('right', (s) => s === 'ok', 40000); r.card = await until(() => !document.getElementById('okcard').classList.contains('hide'), 4000); await wait(200); await shot('ok');
    await wait(700); await click('#oknext'); r.next = await until(() => GAME.G.phase === 'ready' || GAME.G.phase === 'clear', 3000);
    /* 멈춤·소리 */
    await p.evaluate(() => __test.goto(14)); await wait(450); await click('#bSound'); r.mute = await p.evaluate(() => __test.state().muted); await click('#bPause'); await wait(400); r.pause = await p.evaluate(() => __test.state().paused); await click('#pResume'); await wait(120); r.resume = await p.evaluate(() => !__test.state().paused);
    /* 끝까지 실제 조작으로 (FULL개 문항) */
    const full = +(process.env.FULL || 2); let done = 0; const ids = await p.evaluate(() => GAME.G.set.flat()); const step = Math.max(1, Math.floor(ids.length / full)), off = DEVICES.indexOf(dev) % step; const bad = []; for (let i = 0; i < full; i++) { const id = ids[(off + i * step) % ids.length]; await p.evaluate((n) => __test.goto(n + 1), id); if (await play('right', (s) => s === 'ok', 75000)) done++; else bad.push(id + 1); } r.full = done === full; /* 엄지를 누른 채 옆 단추로 미끄러뜨리면 방향이 바뀐다 */ if (touch) { await p.evaluate(() => __test.goto(2)); await wait(100); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pos.l[0], y: pos.l[1], id: 1 }] }); await wait(60); const a = await p.evaluate(() => GAME.K.l); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pos.r[0], y: pos.r[1], id: 1 }] }); await wait(60); const c = await p.evaluate(() => GAME.K.r && !GAME.K.l); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(60); r.slide = a && c && await p.evaluate(() => !GAME.K.r && !GAME.K.l); } if (bad.length) r.bad = bad;
    /* 이어서 하기 → 새 친구로 시작(기록 지우기) */
    await p.evaluate(() => { GAME.G.done[GAME.G.set[0][0]] = { first: true }; }); await p.reload(); await p.waitForFunction(() => window.READY, null, { timeout: 40000 }); await p.evaluate(() => { window.SKIPGPU = 1; }); if (h > w) await click('#rotok'); await wait(450); r.cont = await vis('#bCont'); await click('#bNew'); await wait(420); await click('#askyes'); r.reset = await until(() => GAME.G.mode === 'pick', 6000) && await p.evaluate(() => !localStorage.getItem('hs7733_snowglobe_v1') && document.getElementById('nick').value === '');
  } catch (e) { r.err = e.message.split('\n')[0]; await p.screenshot({ path: file + '_x.png' }).catch(() => {}); }
  r.errs = errs.length ? errs.slice(0, 3) : 0; await ctx.close(); const no = Object.entries(r).filter(([k, v]) => v === false || k === 'err' || k === 'bad' || (k === 'errs' && v)); console.log(no.length ? '✗' : '✓', name, no.length ? JSON.stringify(Object.fromEntries(no)) : `${Object.keys(r).length - 2}가지 통과`, Math.round((Date.now() - T0) / 1000) + '초'); return no.length;
}
(async () => { const [html, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const L = DEVICES.filter((d) => !process.env.DEV || process.env.DEV.split(',').some((s) => d[0].includes(s))); let bad = 0; const N = Math.min(L.length, +(process.env.JOBS || 3)); await Promise.all([...Array(N).keys()].map(async (k) => { for (let i = k; i < L.length; i += N) bad += (await run(b, L[i], html, out)) ? 1 : 0; })); await b.close(); console.log(bad ? `FAIL ${bad}대` : 'PASS'); })();
