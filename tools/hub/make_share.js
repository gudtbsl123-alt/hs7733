// 게임마다 "링크 미리보기"를 만든다(카카오톡·밴드·문자 등에 붙여 넣었을 때 그 게임의 그림과 이름이 뜬다).
//   1) g/<id>.html : 허브의 '링크 복사' 주소(…/hs7733/g/<id>). 미리보기 태그만 있고, 사람이 열면 허브의 #game=<id>로 옮겨 준다.
//      (주소의 # 뒤는 메신저 서버로 전달되지 않아 #game=<id> 주소로는 게임별 미리보기를 띄울 수 없다)
//   2) 게임 HTML의 <head> : 게임 파일 주소를 바로 공유해도 같은 미리보기가 뜨게 태그 묶음을 넣는다. 다시 돌리면 그 묶음만 바꾼다.
// 그림은 share/<id>.jpg(1200×630, make_thumbs.js가 만듦)를 쓴다. 없으면 카드 썸네일, 그것도 없으면 허브의 og.png를 쓴다.
// 사용법(저장소 맨 위에서): node tools/hub/make_share.js          ← make_thumbs.js가 끝에 자동으로 부르므로 보통은 따로 돌리지 않는다
//                          node tools/hub/make_share.js --check  ← 빠졌거나 옛것인 파일이 있는지만 본다
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://gudtbsl123-alt.github.io/hs7733/';
const OPEN = '<!-- 링크 미리보기: tools/hub/make_share.js가 만든다 -->', CLOSE = '<!-- /링크 미리보기 -->';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* '3학년 2학기 수학 분수(분수 컬링)' → 큰 제목 '분수 컬링', 설명 '3학년 2학기 수학 4단원 분수 …' */
function words(g) {
  const m = g.title.match(/^(.*?)\s*[（(]([^()（）]+)[）)]\s*$/);
  const lesson = (m ? m[1] : g.title).trim(), name = (g.game || (m ? m[2] : '')).trim();
  const unit = g.unit ? lesson.replace(/^([3-6]학년 [12]학기 \S+)/, '$1 ' + g.unit + '단원') : lesson;
  return { title: name || lesson, desc: (name ? unit + ' · ' : '') + '설치·로그인 없이 링크만 누르면 바로 하는 초등 수업 게임이에요.' };
}
function image(id) {
  if (fs.existsSync(path.join(ROOT, 'share', id + '.jpg'))) return { url: SITE + 'share/' + id + '.jpg', w: 1200, h: 630 };
  if (fs.existsSync(path.join(ROOT, 'thumbs', id + '.webp'))) return { url: SITE + 'thumbs/' + id + '.webp', w: 480, h: 270 };
  return { url: SITE + 'og.png', w: 1200, h: 630 };
}
/* 게임을 만들 때 미리보기 문구·그림을 따로 정해 둔 게임(예: 98 낱말 블록 다리)은 그것을 그대로 쓴다 */
function ownOg(src) {
  const a = src.indexOf(OPEN), b = src.indexOf(CLOSE), head = (a >= 0 && b > a ? src.slice(0, a) + src.slice(b) : src).slice(0, 8000);
  const get = k => { const m = head.match(new RegExp('<meta property="og:' + k + '" content="([^"]*)"')); return m && m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); };
  return get('title') && get('image') ? { title: get('title'), desc: get('description') || '', url: get('image'), w: get('image:width') || 1200, h: get('image:height') || 630 } : null;
}
function tags(g, url, own) {
  const t = own || words(g), i = own || image(g.id);
  return [
    ['name', 'description', t.desc],
    ['property', 'og:type', 'website'], ['property', 'og:site_name', '에듀플레이(EduPlay)'], ['property', 'og:locale', 'ko_KR'],
    ['property', 'og:url', url], ['property', 'og:title', t.title], ['property', 'og:description', t.desc],
    ['property', 'og:image', i.url], ['property', 'og:image:width', i.w], ['property', 'og:image:height', i.h],
    ['property', 'og:image:alt', t.title + ' 게임 화면'], ['name', 'twitter:card', 'summary_large_image'],
  ].map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`);
}
function sharePage(g, own) {
  const to = '../#game=' + g.id, t = own || words(g);
  return ['<!DOCTYPE html>', '<html lang="ko">', '<head>', '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">', `<title>${esc(t.title)} · 에듀플레이</title>`,
    ...tags(g, SITE + 'g/' + g.id, own), `<script>location.replace(${JSON.stringify(to)});</script>`, '</head>',
    `<body><p><a href="${to}">${esc(t.title)} 열기</a></p></body>`, '</html>', ''].join('\n');
}
/* 게임 파일은 태그 묶음만 넣거나 바꾸고 나머지는 한 글자도 건드리지 않는다 */
function withTags(src, g, url) {
  const nl = /^[^\n]*\r\n/.test(src) ? '\r\n' : '\n';
  const a = src.indexOf(OPEN), b = src.indexOf(CLOSE);
  /* 게임에 원래 있던 설명(description)이 있으면 그대로 두고 새로 넣지 않는다 */
  const rest = (a >= 0 && b > a ? src.slice(0, a) + src.slice(b) : src).slice(0, 8000), own = /<meta[^>]*name=["']description["']/i.test(rest);
  const block = [OPEN, ...tags(g, url).filter(t => !(own && t.startsWith('<meta name="description"'))), CLOSE].join(nl);
  if (a >= 0 && b > a) return src.slice(0, a) + block + src.slice(b + CLOSE.length);
  const head = src.slice(0, 6000);
  const at = head.match(/<\/title>/i) || head.match(/<meta[^>]*name=["']viewport["'][^>]*>/i) || head.match(/<meta[^>]*charset[^>]*>/i);
  if (!at) return null;
  const p = at.index + at[0].length;
  return src.slice(0, p) + nl + block + src.slice(p);
}

function run(check) {
  const m = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/const FALLBACK = (\{[\s\S]*?\n\] \});/);
  if (!m) throw new Error('index.html에서 FALLBACK 목록을 찾지 못했어요.');
  const games = eval('(' + m[1] + ')').games;
  const files = new Map(fs.readdirSync(ROOT).map(f => [f.normalize('NFC'), f]));
  const changed = [], bad = [], seen = new Set();
  const put = (rel, text) => {
    const file = path.join(ROOT, rel);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
    changed.push(rel);
    if (!check) fs.writeFileSync(file, text);
  };
  if (!check) fs.mkdirSync(path.join(ROOT, 'g'), { recursive: true });
  for (const g of games) {
    if (!fs.existsSync(path.join(ROOT, 'share', g.id + '.jpg'))) bad.push(g.id + ' 미리보기 그림 없음(make_thumbs.js ' + g.id + ')');
    if (/^https?:/.test(g.url)) { put('g/' + g.id + '.html', sharePage(g)); continue; }
    const name = decodeURIComponent(g.url).replace(/^\.\//, '').replace(/[?#].*$/, ''), file = files.get(name.normalize('NFC'));
    if (!file) { bad.push(g.id + ' 파일 없음 ' + name); continue; }
    const buf = fs.readFileSync(path.join(ROOT, file)), src = buf.toString('utf8'), own = ownOg(src);
    put('g/' + g.id + '.html', sharePage(g, own));
    if (own || seen.has(file)) continue;                    // 한 파일을 여러 편으로 나눠 올린 게임은 첫 편의 태그를 쓴다
    seen.add(file);
    if (!Buffer.from(src, 'utf8').equals(buf)) { bad.push(g.id + ' UTF-8이 아니라 건너뜀 ' + file); continue; }
    const out = withTags(src, g, SITE + encodeURIComponent(file));
    if (out === null) bad.push(g.id + ' 태그 넣을 자리를 못 찾음 ' + file); else put(file, out);
  }
  console.log(`공유 미리보기: 게임 ${games.length}개, ${check ? '새로 만들어야 할' : '새로 쓴'} 파일 ${changed.length}개`);
  if (check) changed.forEach(f => console.log('  △', f));
  bad.forEach(b => console.log('  ✗', b));
  return !bad.length && !(check && changed.length);
}
module.exports = { run };
if (require.main === module) process.exit(run(process.argv.includes('--check')) ? 0 : 1);
