// 허브 카드에 쓸 게임 썸네일(thumbs/<id>.webp, 480×270)과 링크 미리보기 그림(share/<id>.jpg, 1200×630)을 만든다.
// 게임을 1280×720으로 열어 첫 화면을 찍고 줄인다. 다 찍으면 make_share.js를 불러 공유 페이지(g/<id>.html)와 게임 파일의 미리보기 태그까지 만든다.
// 사용법(저장소 맨 위에서):
//   NODE_PATH=/opt/node22/lib/node_modules node tools/hub/make_thumbs.js            ← 썸네일이 없는 게임만
//   NODE_PATH=/opt/node22/lib/node_modules node tools/hub/make_thumbs.js 69 70     ← 고른 게임만(다시 찍기)
//   … make_thumbs.js --all                                                        ← 전부 다시
// 선택: --share-only (카드 썸네일은 그대로 두고 share/<id>.jpg만), --no-pages (make_share.js를 부르지 않기), --wait=4000 (찍기 전 기다리는 시간 ms), --via-curl (인터넷 글꼴·CDN을 curl로 받아 넣기: 브라우저가 인터넷에 못 나가는 환경용)
// 허브는 thumb 칸이 없으면 ./thumbs/<id>.webp를 자동으로 쓰고, 파일이 없으면 이모지로 보여 준다.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'thumbs');
const SHARE = path.join(ROOT, 'share');
const args = process.argv.slice(2);
const opt = k => { const a = args.find(x => x.startsWith('--' + k)); return a ? (a.split('=')[1] || true) : null; };
const WAIT = +(opt('wait') || 3200);
const VIA_CURL = !!opt('via-curl');
const SHARE_ONLY = !!opt('share-only');
const ids = args.filter(a => /^\d+$/.test(a)).map(Number);

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = src.match(/const FALLBACK = (\{[\s\S]*?\n\] \});/);
if (!m) { console.error('index.html에서 FALLBACK 목록을 찾지 못했어요.'); process.exit(1); }
const games = eval('(' + m[1] + ')').games;
const files = new Map(fs.readdirSync(ROOT).map(f => [f.normalize('NFC'), f]));
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(SHARE, { recursive: true });
const missing = id => !fs.existsSync(path.join(SHARE, id + '.jpg')) || (!SHARE_ONLY && !fs.existsSync(path.join(OUT, id + '.webp')));
const todo = games.filter(g => opt('all') || (ids.length ? ids.includes(g.id) : missing(g.id)));

/* 첫 화면이 작은 상자뿐인 게임은 시작 단추를 누른 뒤 찍는다. 코스터 타이쿤은 학생이 실제로 짓는 놀이공원 모습을 꾸며서 찍는다. */
const PREP = {
  coaster: async (page, g) => {
    await page.locator('button.intro-btn:visible').first().click(); await page.waitForTimeout(500);   // '다음으로' 또는 '새로 시작하기'
    await page.fill('#player-nickname', '장도초'); await page.click('text=공원 개장하기'); await page.waitForTimeout(1200);
    await page.evaluate(seed => {
      const rot = (a, k) => a.length ? a.slice(k % a.length).concat(a.slice(0, k % a.length)) : a;
      const rides = CATALOG.ride.slice().sort((a, b) => b.size - a.size);
      const big = rot(rides.filter(x => x.size >= 5), seed), mid = rot(rides.filter(x => x.size === 4 || x.size === 3), seed), small = rides.filter(x => x.size <= 2);
      const entrance = CATALOG.facility.find(x => x.id === 'park_entrance');
      let put;
      if (typeof placeItem === 'function' && typeof canPlace === 'function') {
        /* 새 엔진: 입구 → 보도 → 시설 순서 규칙과 연구 단계가 있어 직접 배치한다 */
        correctCount = 999; parkOpened = true;
        put = (item, r, c) => { if (item && canPlace(item, r, c)) placeItem(item, r, c); };
        put(entrance, 0, 14);
        const path = (CATALOG.path || [])[0];
        if (path) { for (let r = 2; r < 26; r++) put(path, r, 14); for (let c = 3; c < 27; c++) put(path, 11, c); }
      } else {
        money = 1e9;
        put = (item, r, c) => { if (!item) return; currentBuildItem = item; const p = toScreen(r, c); buildItemAt(p.x, p.y + TILE_H / 2); };
        put(entrance, 0, 14);
      }
      put(big[4] || big[0], 4, 7); put(big[0], 13, 16); put(mid[0], 4, 17); put(mid[1], 13, 6); put(mid[2], 19, 9); put(big[2], 19, 19);
      (CATALOG.shop || []).slice(0, 6).forEach((x, i) => put(x, 7 + (i % 3) * 2, 21 + Math.floor(i / 3) * 2));
      small.slice(0, 4).forEach((x, i) => put(x, 3 + i * 2, 3));
      for (let i = 0; i < 18; i++) spawnGuestAt(2 + (i * 7) % 20, 3 + (i * 11) % 22);
      money = 45000;
    }, g.id);
  },
  start: async page => { await page.click('#btnStart'); await page.waitForTimeout(1500); },
  /* 3D 게임: 소프트웨어 렌더는 느리므로 게임 안 시간이 충분히 흐를 때까지(타이틀 로고가 다 떨어질 때까지) 기다린다 */
  logo: async page => { await page.waitForFunction(() => typeof LOGO_FX !== 'undefined' && LOGO_FX.on, null, { timeout: 30000 }).catch(() => {}); },   // 불꽃 글씨 시작 → WAIT 뒤 글씨가 다 모인 장면
  /* 우리 섬 개척단: 영화식 오프닝이 끝나고 로고가 절벽에 새겨진 타이틀 장면 */
  island: async page => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 120000 }); },
  kart: async page => { await page.waitForFunction(() => window.GAME && GAME.SCENE === 'title', null, { timeout: 120000 }); await page.waitForTimeout(8000); },   // 태엽 카트: 불러오기 화면이 끝나고 타이틀 주행 장면이 돌 때까지
  ready: async page => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 120000 }); await page.waitForTimeout(8000); },   // 분수 서킷: GAME을 밖에 두지 않아 점검 창구로 준비를 확인하고 타이틀 연출을 기다린다
  skipop: async page => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 60000 }); await page.mouse.click(640, 360); },   // 모두의 백화점: 영화식 오프닝을 건너뛰고 셔터 내린 타이틀을 찍는다
  cubeshow: async page => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 120000 }); await page.evaluate(() => { for (let i = 0; i < 140; i++) stepTitle(0.05); }); await page.waitForTimeout(2000); },   // 굴려라 큐브 쇼: 큐브가 여섯 글자를 다 찍을 때까지 타이틀을 감아 둔다
  /* 쑥쑥 행복 도시 키우기: 점검 봇으로 큰 도시(3단계)까지 키운 지도 장면 */
  happycity: async page => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 120000 }); await page.evaluate(() => { __test.quiet(); let g = 0; while (!(__test.gs.stage >= 3 && !__test.state().meeting) && g++ < 2000) __test.botStep('perfect'); }); await page.waitForTimeout(9000); },
  /* 사계절 그랜드 투어: 학년판마다 다른 계절이 보이게 타이틀 길을 그 계절까지 옮긴다(5학년 봄, 3학년 가을, 6학년 겨울) */
  tour: async (page, g) => { await page.waitForFunction(() => window.__test && __test.isReady(), null, { timeout: 60000 }); await page.evaluate(u => { G.s = 60 + 250 * u; CM.snap = 1; }, { 106: 0.2, 107: 2.2, 111: 3.2 }[g.id]); },
  neon: async page => { await page.waitForFunction(() => typeof SIGN !== 'undefined' && SIGN.lit === 9, null, { timeout: 60000 }); },   // 골목 민원 해결단: 간판 불이 다 켜진 뒤 찍는다
  gametime: async page => { await page.waitForFunction(() => window.GAME && GAME.T > 4, null, { timeout: 120000 }); },
};
const PREP_BY_ID = { 1: 'coaster', 49: 'coaster', 48: 'coaster', 11: 'coaster', 51: 'start', 70: 'gametime', 50: 'logo', 71: 'logo', 73: 'logo', 76: 'island', 77: 'island', 78: 'gametime', 79: 'kart', 80: 'ready', 81: 'gametime', 83: 'skipop', 84: 'kart', 86: 'ready', 88: 'gametime', 89: 'cubeshow', 91: 'ready', 92: 'ready', 93: 'happycity', 94: 'ready', 95: 'ready', 96: 'ready', 87: 'ready', 69: 'neon', 106: 'tour', 107: 'tour', 111: 'tour' };   // 50·71(코스터 v4.1 픽셀판 6-2·3-2)은 타이틀 불꽃 글씨가 시작될 때까지 기다린 뒤 찍는다
/* 선생님이 고른 화면이 따로 있는 게임은 그 그림을 줄여 쓴다 */
const FROM_IMAGE = { 40: 'screenshots/07_후반_고조선시대_플레이화면.png' };

const CACHE = path.join(require('os').tmpdir(), 'hub-thumb-cache');
function viaCurl(route) {
  const url = route.request().url();
  const key = path.join(CACHE, crypto.createHash('md5').update(url).digest('hex'));
  try {
    if (!fs.existsSync(key)) {
      fs.mkdirSync(CACHE, { recursive: true });
      execFileSync('curl', ['-sSL', '--max-time', '30', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
        '-D', key + '.h', '-o', key, url]);
    }
    const head = fs.existsSync(key + '.h') ? fs.readFileSync(key + '.h', 'utf8') : '';
    const ct = (head.match(/content-type:\s*([^\r\n]+)/gi) || []).pop();
    return route.fulfill({ status: 200, contentType: ct ? ct.split(':').slice(1).join(':').trim() : undefined, body: fs.readFileSync(key) });
  } catch (e) { return route.abort(); }
}

/* 그림을 가운데 맞춰 자르고(cover) 정한 크기로 줄인다 */
/* side: 화면 위아래의 제목이 잘리지 않게 그림을 통째로 넣고, 남는 양옆은 같은 그림을 흐리게 채운다 */
const shrink = async ({ b64, W, H, type, q, side }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const sw = W / s, sh = H / s, sx = (img.naturalWidth - sw) / 2, sy = (img.naturalHeight - sh) / 2;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  if (side) {
    x.filter = 'blur(18px) brightness(.85)'; x.drawImage(img, sx, sy, sw, sh, -40, -40, W + 80, H + 80); x.filter = 'none';
    const w = H * img.naturalWidth / img.naturalHeight; x.drawImage(img, (W - w) / 2, 0, w, H);
  } else x.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  return c.toDataURL(type, q).split(',')[1];
};
/* 카드 썸네일은 webp, 링크 미리보기는 카카오톡 등이 모두 읽는 jpg */
async function save(conv, id, b64) {
  const put = async (file, o) => fs.writeFileSync(file, Buffer.from(await conv.evaluate(shrink, { b64, ...o }), 'base64'));
  if (!SHARE_ONLY) await put(path.join(OUT, id + '.webp'), { W: 480, H: 270, type: 'image/webp', q: 0.82 });
  await put(path.join(SHARE, id + '.jpg'), { W: 1200, H: 630, type: 'image/jpeg', q: 0.8, side: true });
}
const pages = () => { if (!opt('no-pages')) require('./make_share.js').run(); };

(async () => {
  if (!todo.length) { console.log('새로 찍을 게임이 없어요.'); pages(); return; }
  const preinstalled = '/opt/pw-browsers/chromium';
  /* 3D(three.js) 게임도 찍히도록 소프트웨어 WebGL을 켠다 */
  const glArgs = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch(fs.existsSync(preinstalled) ? { executablePath: preinstalled, args: glArgs } : { args: glArgs });
  const conv = await browser.newPage();
  for (const g of todo) {
    const file = files.get(decodeURIComponent(g.url).replace(/^\.\//, '').replace(/[?#].*$/, '').normalize('NFC'));
    if (!file) { console.log('✗', g.id, '파일 없음', g.url); continue; }
    if (FROM_IMAGE[g.id]) {
      const b64 = fs.readFileSync(path.join(ROOT, FROM_IMAGE[g.id])).toString('base64');
      await save(conv, g.id, b64);
      console.log('✓', g.id, '(그림에서)', g.title);
      continue;
    }
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    if (VIA_CURL) await ctx.route(u => /^https?:/.test(u.href) && !/^https?:\/\/(127\.0\.0\.1|localhost)/.test(u.href), viaCurl);
    const page = await ctx.newPage();
    try {
      await page.goto(pathToFileURL(path.join(ROOT, file)).href + ((g.url.match(/\?.*$/) || [''])[0]), { waitUntil: 'load', timeout: 60000 });
      await page.waitForTimeout(PREP_BY_ID[g.id] ? 1500 : WAIT);
      if (PREP_BY_ID[g.id]) {
        await PREP[PREP_BY_ID[g.id]](page, g); await page.waitForTimeout(WAIT);
        await page.evaluate(() => {                     // 잠깐 뜨는 알림(토스트·목표 달성)은 빼고 찍는다
          const t = document.getElementById('toast'); if (t) t.style.display = 'none';
          document.querySelectorAll('body *').forEach(e => {
            if (e.children.length < 6 && /목표 달성/.test(e.textContent) && /fixed|absolute/.test(getComputedStyle(e).position)) e.style.display = 'none';
          });
        });
      }
      const png = await page.screenshot({ type: 'png' });
      await save(conv, g.id, png.toString('base64'));
      console.log('✓', g.id, (fs.statSync(path.join(SHARE, g.id + '.jpg')).size / 1024).toFixed(0) + 'KB', g.title);
    } catch (e) { console.log('✗', g.id, e.message.split('\n')[0], g.title); }
    await ctx.close();
  }
  await browser.close();
  pages();
})();
