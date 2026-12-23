// 퀴즈섬 탐험대: 한 화면 모드 네 놀이를 기기 13종에서 실제 터치·마우스로 끝까지 해 본다(서버 없이 파일로 연다).
// 사용: NODE_PATH=/opt/node22/lib/node_modules node tools/verify/quizisland_play.js "<게임.html>" <결과 폴더> [기기 번호,…]
// 시간은 6배 빠르게 돌린다. 보는 것: 오류 · 바깥 요청 · 안 되는 온라인 단추가 숨었는지 · 무대가 화면에 맞는지 · 이름표/캐릭터가 문제판에 가리는지 · 제목이 위 단추에 가리는지 · 끝까지 가는지
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const D = [['노트북', 1366, 768, 0], ['PC', 1920, 1080, 0], ['학교PC 4:3', 1024, 768, 0], ['작은 창', 1280, 720, 0], ['와이드', 2560, 1080, 0], ['태블릿 가로', 1180, 820, 1], ['태블릿 세로', 820, 1180, 1], ['갤럭시탭 가로', 1280, 800, 1], ['갤럭시탭 세로', 800, 1280, 1], ['아이폰 가로', 844, 390, 1], ['아이폰 세로', 390, 844, 1], ['갤럭시 가로', 800, 360, 1], ['작은 폰 세로', 360, 640, 1]];
const file = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]), only = process.argv[4] && process.argv[4].split(',').map(Number); fs.mkdirSync(out, { recursive: true });
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => { const br = await chromium.launch(); let bad = 0; const list = D.map((d, i) => [d, i]).filter(([, i]) => !only || only.includes(i));
  const run = async ([[name, w, h, touch], i]) => { const err = [], ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await ctx.newPage();
    p.on('pageerror', (e) => err.push('오류 ' + e.message)); p.on('console', (m) => m.type() === 'error' && err.push('콘솔 ' + m.text())); p.on('request', (r) => /^(https?|wss?):/.test(r.url()) && err.push('바깥 요청 ' + r.url()));
    await p.addInitScript(() => { const a = setTimeout, b = setInterval; window.setTimeout = (f, t, ...x) => a(f, (t || 0) / 6, ...x); window.setInterval = (f, t, ...x) => b(f, (t || 0) / 6, ...x); });
    const tap = (s) => touch ? p.tap(s, { timeout: 6000 }) : p.click(s, { timeout: 6000 }), snap = (n) => p.screenshot({ path: `${out}/${String(i).padStart(2, '0')}_${n}.png` });
    const check = async (tag) => { const r = await p.evaluate(() => { const R = (e) => e.getBoundingClientRect(), hit = (a, b) => a.width && b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, o = [], scr = document.querySelector('.screen.on'), hud = R(document.getElementById('hud')), st = R(document.getElementById('stage'));
      if (Math.abs(st.left + st.right - innerWidth) > 2 || st.width > innerWidth + 1 || st.height > innerHeight + 1) o.push('무대가 화면에 안 맞음');
      if (scr.id === 'ox') { const q = R(scr.querySelector('.qcard')), T = [...scr.querySelectorAll('.token')], tags = T.map((t) => t.querySelector('.tag')); T.forEach((t) => { if (!t.classList.contains('swim') && (hit(R(t.querySelector('img')), q) || hit(R(t.querySelector('.tag')), q))) o.push(t.textContent + ' 문제판에 가림'); }); tags.forEach((a, k) => tags.slice(k + 1).forEach((b) => hit(R(a), R(b)) && o.push(a.textContent + '×' + b.textContent))); }
      if (scr.id === 'result') { const h1 = document.getElementById('rTitle'), g = document.createRange(); g.selectNodeContents(h1); if (hit(g.getBoundingClientRect(), hud)) o.push('제목이 위 단추에 가림'); document.querySelectorAll('.pod img').forEach((m) => { if (R(m).top + R(m).height * .15 < g.getBoundingClientRect().bottom) o.push('시상대 캐릭터가 제목을 가림'); }); document.querySelectorAll('.pod .nm').forEach((n) => n.scrollWidth > n.clientWidth + 1 && o.push(n.textContent + ' 잘림')); }
      return o; }); if (r.length) err.push(tag + ': ' + [...new Set(r)].join(', ')); };
    try { await p.goto(pathToFileURL(file).href); await sl(900); for (const b of ['#mkBtn', '#joinBtn']) if (await p.isVisible(b)) err.push(b + ' 단추가 보임'); await snap('0첫화면'); await tap('#startBtn'); await sl(150);
      await tap('#tPlus'); await tap('#tPlus'); await p.fill('#tname0', '장도초 상식천재'); await p.fill('#tname1', '무지개고래왕자');
      const res = async (n) => { await p.waitForSelector('#podium .pod', { timeout: 15000 }); await sl(350); await check(n + ' 결과'); await snap(n + '_결과'); await tap('#homeBtn2'); await sl(150); };
      await tap('#modes [data-m=ox]'); await tap('#segCnt [data-v="5"]'); await tap('#goBtn');
      for (let k = 0; k < 5; k++) { await sl(150); for (let t = 0; t < 6; t++) await tap(`#oxPad [data-t="${t}"][data-v="${k % 3 === 2 ? (t % 2 ? 'O' : 'X') : k % 2 ? 'X' : 'O'}"]`); await sl(700); await check('OX ' + (k + 1)); if (k < 3) await snap('1OX_' + k); if (!await p.isVisible('#oxGo')) await tap('#oxReveal').catch(() => {}); await p.waitForSelector('#oxExplain.show', { timeout: 8000 }); await sl(120); if (k === 0) await snap('1OX_풀이'); await tap('#oxGo'); }
      await res('1OX');
      await tap('#modes [data-m=balloon]'); await tap('#goBtn'); for (let k = 0; k < 8 && await p.isVisible('#balloon'); k++) { await sl(120); for (let t = 0; t < 6; t++) await tap(`#bPad [data-t="${t}"][data-v="${(t + k) % 4}"]`); if (k === 1) await snap('2열기구'); if (!await p.isVisible('#bGo')) await tap('#bReveal').catch(() => {}); await p.waitForSelector('#bExplain.show', { timeout: 8000 }); await sl(100); await tap('#bGo'); await sl(80); }
      await res('2열기구');
      await tap('#modes [data-m=speed]'); await tap('#segCnt [data-v="30"]'); await tap('#goBtn'); for (let t = 0; t < 6; t++) { await tap('#spStart'); await p.waitForSelector('#spChoices button'); await sl(80); if (!t) await snap('3스피드'); await tap(`#spChoices [data-k="${t % 4}"]`); await p.waitForSelector('#spNext', { timeout: 12000 }); await tap('#spNext'); }
      await res('3스피드');
      await tap('#modes [data-m=type]'); await tap('#segCnt [data-v="3"]'); await tap('#goBtn'); await sl(150); for (let t = 0; t < 40 && !await p.isVisible('#result'); t++) { await tap('#stStart'); await sl(120); const s = (await p.textContent('#stSent')).replace(/\u00a0/g, ' '); await p.fill('#stIn', t % 6 === 3 ? s + '요' : s); if (t === 1) await snap('4타자'); await tap('#stGo'); await p.waitForSelector('#stNext', { timeout: 8000 }); await tap('#stNext'); await sl(80); }
      await res('4타자');
      await tap('#editBtn'); await sl(80); if (!await p.isVisible('#qEdit')) err.push('문제 고치기 안 열림'); await tap('#qClose'); await tap('#muteBtn');
    } catch (e) { err.push('멈춤: ' + e.message.split('\n').slice(0, 2).join(' ')); await snap('멈춤').catch(() => {}); }
    if (err.length) bad++; console.log(err.length ? '✗' : '✓', name, `${w}×${h}`, [...new Set(err)].join(' | ')); await ctx.close(); };
  let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < list.length) await run(list[k++]); })); console.log(bad ? `FAIL ${bad}종` : `PASS ${list.length}종`); process.exit(bad ? 1 : 0); })();
