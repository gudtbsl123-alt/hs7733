/* 확장앱 묶음 만들기: 허브 index.html의 게임 목록(FALLBACK)을 games.json으로 뽑고,
   카드 썸네일을 작게 줄여 thumbs/에 넣은 뒤 스토어에 올릴 zip을 만든다.
   쓰는 법: node whale-extension/tools/build.js [zip 저장 경로]
   (인터넷이 끊기거나 학교망에서 사이트가 막혀도 사이드바에 목록과 그림이 보이도록 확장 안에 넣어 둔다.) */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const EXT = path.resolve(__dirname, '..'), REPO = path.resolve(EXT, '..');

const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const i = html.indexOf('const FALLBACK = {');
const v = Number((html.slice(i, i + 80).match(/version:\s*(\d+)/) || [])[1] || 0);
const j = html.indexOf('games: [', i) + 7, k = html.indexOf('\n]', j);
const games = JSON.parse(html.slice(j, k + 2));

fs.rmSync(path.join(EXT, 'thumbs'), { recursive: true, force: true });
fs.mkdirSync(path.join(EXT, 'thumbs'));
const out = games.map(g => {
  const o = { id: g.id, title: g.title, url: g.url };
  for (const key of ['name', 'game', 'unit', 'tags', 'series', 'ep']) if (g[key] != null) o[key] = g[key];
  const src = path.join(REPO, 'thumbs', g.id + '.webp');
  if (fs.existsSync(src)) {
    execFileSync('python3', ['-I', '-c',
      'import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im.thumbnail((240,135));im.save(sys.argv[2],"WEBP",quality=72,method=6)',
      src, path.join(EXT, 'thumbs', g.id + '.webp')]);
    o.t = 1;
  }
  return o;
});
fs.writeFileSync(path.join(EXT, 'games.json'), JSON.stringify({ version: v, games: out }) + '\n');
console.log('games.json', out.length, 'games, version', v, ', thumbs', out.filter(g => g.t).length);

const zip = process.argv[2];
if (zip) {
  fs.rmSync(zip, { force: true });
  execFileSync('zip', ['-qr', zip, '.', '-x', 'README.md', 'tools/*'], { cwd: EXT });
  console.log('zip', zip, fs.statSync(zip).size, 'bytes');
}
