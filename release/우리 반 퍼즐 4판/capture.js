// 우리 반 퍼즐 4판 스크린샷. 사용법: NODE_PATH=/opt/node22/lib/node_modules node capture.js <게임.html> <저장 폴더>
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const game = path.resolve(process.argv[2]), out = path.resolve(process.argv[3]);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const exe = '/opt/pw-browsers/chromium', b = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errors = []; p.on('pageerror', e => errors.push(e.message));
  let n = 0; const shot = async (label, wait = 700) => { await p.waitForTimeout(wait); await p.screenshot({ path: path.join(out, String(++n).padStart(2, '0') + '_' + label + '.png') }); };
  const put = async k => { for (let j = 0; j < k; j++) { const q = await p.evaluate(() => { for (let i = 0; i < 64; i++) { try { const a = __test.where((i * 7) % __test.state().n || i); if (!a[4]) return a; } catch { return null; } } return null; }) || await p.evaluate(() => { for (let i = 0; i < 24; i++) { const a = __test.where(i); if (!a[4]) return a; } return null; });
    if (!q) return; await p.mouse.move(q[0], q[1]); await p.mouse.down(); await p.mouse.move((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); await p.mouse.move(q[2] + 5, q[3] - 5); await p.mouse.up(); await p.waitForTimeout(230); } };
  await p.goto(pathToFileURL(game).href); await p.waitForFunction(() => window.__test && __test.isReady());
  await shot('시작화면_그림고르기');
  await p.click('.pc[data-i="0"]'); await shot('퍼즐_시작', 1300);
  await put(6); await shot('초반_맞추는_중', 5500);
  await p.click('#ghost'); await put(2); await shot('밑그림_켠_화면', 2600);
  await p.click('#hint'); await shot('힌트_쓰기', 900);
  await p.click('#ghost'); await put(9); await shot('후반_거의_완성', 2600);
  await put(24); await shot('완성', 3000);
  await p.click('#next'); await p.setInputFiles('#file', { name: '시험용 그림.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(path.join(path.dirname(out), '시험용_그림.jpg')) }); await shot('내_그림_미리보기', 900);
  await p.click('#cropno'); await p.click('#menu [data-n="60"]'); await p.click('.pc[data-i="2"]'); await shot('세계지도_60조각', 7500);
  await b.close(); if (errors.length) console.log('게임 오류:', errors); console.log(n + '장');
})();
