/* 웨일 사이드바: 게임 저장소(허브)를 띄우고, 허브에서 고른 게임은 브라우저 새 탭으로 연다. */
const HUB = 'https://gudtbsl123-alt.github.io/hs7733/';
const ORIGIN = 'https://gudtbsl123-alt.github.io';
const frame = document.getElementById('hub');
const off = document.getElementById('off');

function load() {
  off.hidden = true;
  frame.hidden = false;
  if (!navigator.onLine) { frame.hidden = true; off.hidden = false; return; }
  frame.src = HUB + '?from=whale#browse';
}
function openTab(url) { chrome.tabs.create({ url }); }

/* 허브가 "이 게임 열어 주세요"를 보내면 새 탭으로 연다. 이 사이트 주소만 받는다. */
addEventListener('message', e => {
  if (e.origin !== ORIGIN || e.source !== frame.contentWindow) return;
  const d = e.data;
  if (!d || d.hs7733 !== 'open' || typeof d.url !== 'string') return;
  if (!d.url.startsWith(HUB)) return;
  openTab(d.url);
});

document.getElementById('home').onclick = load;
document.getElementById('tab').onclick = () => openTab(HUB);
document.getElementById('retry').onclick = load;
addEventListener('online', () => { if (!off.hidden) load(); });
load();
