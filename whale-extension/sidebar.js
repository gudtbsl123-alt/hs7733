/* 웨일 사이드바: 에듀플레이(허브)를 띄우고, 허브에서 고른 게임은 브라우저 새 탭으로 연다.
   - 사이트에 닿지 못하면(인터넷 끊김, 학교망 차단, 너무 느림) 빈 화면이나 오류 페이지 대신 안내와 '새 탭으로 열기'를 보여 준다.
   - 최근에 연 게임 3개를 이 확장 안(localStorage)에 기억해 위쪽에서 바로 다시 열 수 있다. 바깥으로 보내지 않는다. */
const HUB = 'https://gudtbsl123-alt.github.io/hs7733/';
const ORIGIN = 'https://gudtbsl123-alt.github.io';
const LOAD_LIMIT = 15000;   // 이 시간 안에 허브가 안 뜨면 안내를 띄운다
const RECENT_KEY = 'eduplay_recent';
const $ = id => document.getElementById(id);
const frame = $('hub'), off = $('off'), loading = $('loading');
let loadToken = 0, loadTimer = 0;

function showOff(msg) {
  clearTimeout(loadTimer);
  loading.hidden = true;
  frame.removeAttribute('src');
  $('stage').hidden = true;
  $('offMsg').innerHTML = msg;
  off.hidden = false;
}
function load() {
  const token = ++loadToken;
  clearTimeout(loadTimer);
  off.hidden = true;
  $('stage').hidden = false;
  if (!navigator.onLine) { showOff('인터넷에 연결되어 있지 않아요.<br>연결한 뒤 <b>다시 불러오기</b>를 눌러 주세요.'); return; }
  loading.hidden = false;
  /* 먼저 사이트에 닿는지 확인한다. 닿지 않으면 iframe에 브라우저 오류 페이지가 뜨므로 미리 걸러 낸다. */
  fetch(HUB, { mode: 'no-cors', cache: 'no-store' }).then(() => {
    if (token !== loadToken) return;
    frame.onload = () => { if (token === loadToken) { clearTimeout(loadTimer); loading.hidden = true; } };
    frame.src = HUB + '?from=whale#browse';
    loadTimer = setTimeout(() => {
      if (token === loadToken && !loading.hidden) showOff('게임 목록이 너무 늦게 열려요.<br><b>다시 불러오기</b>를 누르거나 새 탭으로 열어 보세요.');
    }, LOAD_LIMIT);
  }, () => {
    if (token === loadToken) showOff('에듀플레이 사이트에 연결하지 못했어요.<br>인터넷 연결이나 학교 인터넷 차단을 확인해 주세요.');
  });
}

/* 게임 이름: 파일 이름의 괄호 속 게임 이름(없으면 파일 이름) */
function nameOf(url) {
  let f = '';
  try { f = decodeURIComponent(new URL(url).pathname.split('/').pop()).replace(/\.html?$/i, ''); } catch (e) { return '게임'; }
  const m = f.match(/\(([^()]+)\)\s*$/);
  return (m ? m[1] : f) || '게임';
}
function readRecent() {
  try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a.filter(u => typeof u === 'string' && u.startsWith(HUB)) : []; }
  catch (e) { return []; }
}
function remember(url) {
  const list = [url].concat(readRecent().filter(u => u !== url)).slice(0, 3);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) {}
  drawRecent();
}
function drawRecent() {
  const list = readRecent(), box = $('recentList');
  box.textContent = '';
  list.forEach(url => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = nameOf(url); b.title = nameOf(url) + ' 새 탭으로 열기';
    b.onclick = () => openTab(url);
    box.appendChild(b);
  });
  $('recent').hidden = !list.length;
}
function openTab(url) {
  if (url !== HUB) remember(url);
  chrome.tabs.create({ url });
}

/* 허브가 "이 게임 열어 주세요"를 보내면 새 탭으로 연다. 이 사이트 주소만 받는다. */
addEventListener('message', e => {
  if (e.origin !== ORIGIN || e.source !== frame.contentWindow) return;
  const d = e.data;
  if (!d || d.hs7733 !== 'open' || typeof d.url !== 'string') return;
  if (!d.url.startsWith(HUB)) return;
  openTab(d.url);
});

/* 링크·즐겨찾기를 사이드바에 끌어다 놓으면 사이드바가 다른 페이지로 바뀌어 돌아올 수 없으므로 막는다(웨일 개발자센터 권장). */
['dragover', 'drop'].forEach(t => addEventListener(t, e => {
  e.preventDefault();
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'none'; e.dataTransfer.dropEffect = 'none'; }
}));

$('home').onclick = load;
$('tab').onclick = () => openTab(HUB);
$('retry').onclick = load;
$('offTab').onclick = () => openTab(HUB);
addEventListener('online', () => { if (!off.hidden) load(); });
drawRecent();
load();
