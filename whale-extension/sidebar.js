/* 에듀플레이 웨일 사이드바
   - 게임 목록을 확장 안에서 직접 그린다(학년·과목·이번 학기 거르기, 검색, 즐겨찾기, 최근 연 게임).
   - 목록은 확장 안의 games.json으로 바로 보여 주고, 인터넷이 되면 사이트의 최신 목록(데이터만)을 받아 바꾼다.
     사이트에서 받은 글은 textContent로만 넣고, 주소는 에듀플레이 사이트의 .html만 받는다.
   - 고른 게임은 브라우저 새 탭으로 연다(사이드바는 좁아서 게임을 하기 어렵다).
   - 즐겨찾기·최근 기록·받아 둔 목록은 이 브라우저의 확장 저장소(localStorage)에만 둔다. 바깥으로 보내는 정보는 없다. */
const HUB = 'https://gudtbsl123-alt.github.io/hs7733/';
const KEY = { list: 'ep_list', fav: 'ep_fav', recent: 'ep_recent', ui: 'ep_ui' };
const GRADES = ['3학년', '4학년', '5학년', '6학년', '놀이·창체'];
const SUBJECTS = ['국어', '수학', '사회', '과학'];
const TINT = { '3학년': 'var(--g3)', '4학년': 'var(--g4)', '5학년': 'var(--g5)', '6학년': 'var(--g6)', '놀이·창체': 'var(--play)' };
const NOW_TERM = (() => { const m = new Date().getMonth() + 1; return m >= 3 && m <= 8 ? '1학기' : '2학기'; })();
const $ = id => document.getElementById(id);

const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
let games = [], listVersion = 0, newIds = new Set();
let fav = new Set(store.get(KEY.fav, []).map(String));
let recent = store.get(KEY.recent, []).map(String);
const ui = Object.assign({ view: 'all', grade: 'all', subject: 'all', term: false }, store.get(KEY.ui, {}));
let q = '';

/* ── 게임 정보 읽기 (허브 index.html과 같은 규칙) ── */
function subjectOf(t) { for (const s of ['국어', '수학', '사회', '과학', '창체']) if (t.includes(s)) return s; return '기타'; }
function gradeOf(t) { if (subjectOf(t) === '창체') return '놀이·창체'; const m = t.match(/([3-6])학년/); return m ? m[1] + '학년' : '기타'; }
function termOf(t) { const m = t.match(/([12])학기/); return m ? m[1] + '학기' : ''; }
function parse(g) {
  let rest = g.title.trim(), m, genre = '';
  for (const re of [/^[3-6]학년\s*/, /^[12]학기\s*/, /^(국어|수학|사회|과학|창체|영어|도덕|실과|음악|미술|체육)\s*/]) if ((m = rest.match(re))) rest = rest.slice(m[0].length);
  const gm = rest.match(/[（(]([^()（）]+)[）)]\s*$/);
  if (gm) { genre = gm[1].trim(); rest = rest.slice(0, gm.index).trim(); }
  const grade = gradeOf(g.title), term = termOf(g.title), subject = subjectOf(g.title);
  const name = g.name || rest || g.title, game = g.game || genre;
  const meta = grade === '놀이·창체' ? '놀이·창체' : [grade, term, subject, g.unit ? g.unit + '단원' : ''].filter(Boolean).join(' · ');
  const hay = [g.title, name, game, g.series || '', (g.tags || []).join(' '), g.unit ? g.unit + '단원' : ''].join(' ').toLowerCase();
  return Object.assign({}, g, { id: String(g.id), grade, term, subject, name, game, meta, hay });
}
/* 사이트·확장에서 온 목록을 검사한다. 이상한 항목은 버린다. */
function clean(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const g of list.slice(0, 600)) {
    if (!g || typeof g.title !== 'string' || typeof g.url !== 'string' || g.id == null) continue;
    let url;
    try { url = new URL(g.url, HUB).href; } catch (e) { continue; }
    if (!url.startsWith(HUB) || !/\.html?$/i.test(new URL(url).pathname)) continue;
    const o = { id: g.id, title: g.title.slice(0, 200), url, t: g.t };
    if (typeof g.name === 'string') o.name = g.name.slice(0, 80);
    if (typeof g.game === 'string') o.game = g.game.slice(0, 80);
    if (typeof g.series === 'string') o.series = g.series.slice(0, 80);
    if (Number.isFinite(+g.unit) && g.unit !== '') o.unit = +g.unit;
    if (Number.isFinite(+g.ep)) o.ep = +g.ep;
    if (Array.isArray(g.tags)) o.tags = g.tags.filter(x => typeof x === 'string').slice(0, 20);
    out.push(parse(o));
  }
  return out;
}
function setGames(list, version) {
  const bundled = new Set(games.filter(g => g.t).map(g => g.id));
  games = clean(list).map(g => (bundled.has(g.id) && !g.t ? Object.assign(g, { t: 1 }) : g));
  listVersion = version || 0;
  newIds = new Set(games.filter(g => !g.series).sort((a, b) => b.id - a.id).slice(0, 6).map(g => g.id));
  recent = recent.filter(id => games.some(g => g.id === id));
  render();
}

/* ── 목록 받기: 확장 안 목록 → 받아 둔 목록 → 사이트 최신 목록 ── */
async function loadBundled() {
  try { const r = await fetch('games.json'); const d = await r.json(); setGames(d.games, d.version); } catch (e) {}
  const c = store.get(KEY.list, null);
  if (c && c.version > listVersion && Array.isArray(c.games)) setGames(c.games, c.version);
}
function extractList(html) {
  const i = html.indexOf('const FALLBACK = {');
  if (i < 0) return null;
  const v = Number((html.slice(i, i + 80).match(/version:\s*(\d+)/) || [])[1] || 0);
  const j = html.indexOf('games: [', i), k = html.indexOf('\n]', j);
  if (j < 0 || k < 0) return null;
  try { return { version: v, games: JSON.parse(html.slice(j + 7, k + 2)) }; } catch (e) { return null; }
}
let checking = false;
async function refresh(manual) {
  if (checking) return;
  checking = true;
  status('사이트에서 최신 목록을 확인하는 중이에요');
  if (!navigator.onLine) { offline(); checking = false; return; }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(HUB, { cache: 'no-store', signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    const d = extractList(await r.text());
    if (d && d.games.length) {
      if (d.version >= listVersion) { setGames(d.games, d.version); store.set(KEY.list, { version: d.version, games: d.games }); }
      note('');
      status('최신 목록이에요 · 게임 ' + games.length + '개');
      if (manual) toast('목록을 새로 받았어요');
    } else { status('게임 ' + games.length + '개'); }
  } catch (e) {
    offline(e && e.name === 'AbortError');
  } finally { clearTimeout(timer); checking = false; }
}
function offline(slow) {
  status('저장된 목록이에요 · 게임 ' + games.length + '개');
  note(!navigator.onLine ? '인터넷에 연결되어 있지 않아요. 목록은 볼 수 있지만, 게임은 인터넷이 연결되어야 열려요.'
    : slow === true ? '사이트 응답이 늦어 저장된 목록을 보여 줘요. 잠시 뒤 새로 고침을 눌러 보세요.'
    : '에듀플레이 사이트에 연결되지 않아 저장된 목록을 보여 줘요. 학교 인터넷에서 막혀 있으면 게임이 열리지 않을 수 있어요.'
    );
}
function status(t) { $('status').textContent = t; }
function note(t) { $('note').textContent = t; $('note').hidden = !t; }
let toastTimer = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200); }

/* ── 열기·즐겨찾기 ── */
/* 새 탭으로 열기. tabs API는 권한 없이 쓸 수 있고, 혹시 없으면 window.open으로 연다. */
function openUrl(url) {
  const api = (typeof whale !== 'undefined' && whale.tabs) ? whale : (typeof chrome !== 'undefined' && chrome.tabs ? chrome : null);
  if (api) { try { api.tabs.create({ url }); return; } catch (e) {} }
  window.open(url, '_blank', 'noopener');
}
function open(g) {
  if (!navigator.onLine) { toast('인터넷에 연결되면 열 수 있어요'); return; }
  recent = [g.id].concat(recent.filter(x => x !== g.id)).slice(0, 10);
  store.set(KEY.recent, recent);
  openUrl(g.url);
  toast('새 탭에서 열었어요');
  if (ui.view === 'recent') render(); else counts();
}
function toggleFav(g, btn) {
  if (fav.has(g.id)) fav.delete(g.id); else fav.add(g.id);
  store.set(KEY.fav, [...fav]);
  btn.setAttribute('aria-pressed', fav.has(g.id));
  btn.setAttribute('aria-label', (fav.has(g.id) ? '즐겨찾기에서 빼기: ' : '즐겨찾기에 넣기: ') + g.name);
  toast(fav.has(g.id) ? '즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요');
  if (ui.view === 'fav') render(); else counts();
}

/* ── 그리기 ── */
const STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2.2l2.4 5 5.4.7-4 3.8 1 5.4L10 14.5l-4.8 2.6 1-5.4-4-3.8 5.4-.7z"/></svg>';
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function thumb(g) {
  const box = el('div', 'thumb');
  box.style.background = TINT[g.grade] || 'var(--etc)';
  const img = new Image();
  img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
  img.src = g.t ? 'thumbs/' + g.id + '.webp' : HUB + 'thumbs/' + g.id + '.webp';
  img.onerror = () => { img.remove(); box.appendChild(el('b', '', g.game || g.name)); };
  box.appendChild(img);
  return box;
}
function card(g, eps) {
  const c = el('div', 'card');
  c.tabIndex = 0; c.setAttribute('role', 'link');
  c.setAttribute('aria-label', g.name + (g.game ? ' (' + g.game + ')' : '') + ' 새 탭에서 열기');
  c.appendChild(thumb(g));
  const info = el('div', 'info');
  info.appendChild(el('span', 'meta', g.meta));
  const nm = el('span', 'name');
  if (newIds.has(g.id)) nm.appendChild(el('span', 'new', 'NEW'));
  nm.appendChild(document.createTextNode(eps ? g.series : g.name));
  info.appendChild(nm);
  if (eps) {
    info.appendChild(el('span', 'game', eps.length + '편 · 골라서 열어요'));
    const row = el('div', 'eps');
    eps.forEach(e => {
      const b = el('button', '', (e.ep || '') + '편');
      b.type = 'button'; b.title = e.name + ' 새 탭에서 열기';
      b.onclick = ev => { ev.stopPropagation(); open(e); };
      row.appendChild(b);
    });
    info.appendChild(row);
  } else if (g.game) info.appendChild(el('span', 'game', g.game));
  c.appendChild(info);
  const target = eps ? eps[0] : g;
  if (!eps) {
    const s = el('button', 'star'); s.type = 'button'; s.innerHTML = STAR;
    s.setAttribute('aria-pressed', fav.has(g.id));
    s.setAttribute('aria-label', (fav.has(g.id) ? '즐겨찾기에서 빼기: ' : '즐겨찾기에 넣기: ') + g.name);
    s.onclick = ev => { ev.stopPropagation(); toggleFav(g, s); };
    c.appendChild(s);
  }
  c.onclick = () => open(target);
  c.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(target); } };
  return c;
}
function chips() {
  const gb = $('grades'), sb = $('subjects');
  gb.textContent = ''; sb.textContent = '';
  [['all', '전체']].concat(GRADES.map(x => [x, x === '놀이·창체' ? '놀이' : x])).forEach(([v, label]) => {
    const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', ui.grade === v);
    b.onclick = () => { ui.grade = v; save(); render(); }; gb.appendChild(b);
  });
  [['all', '전체']].concat(SUBJECTS.map(x => [x, x])).forEach(([v, label]) => {
    const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', ui.subject === v);
    b.onclick = () => { ui.subject = v; save(); render(); }; sb.appendChild(b);
  });
  const t = el('button', 'term', '이번 ' + NOW_TERM + '만'); t.type = 'button'; t.setAttribute('aria-pressed', ui.term);
  t.title = '지금 배우는 학기 게임만 보기';
  t.onclick = () => { ui.term = !ui.term; save(); render(); }; sb.appendChild(t);
}
function counts() { $('favN').textContent = [...fav].filter(id => games.some(g => g.id === id)).length; $('recentN').textContent = recent.length; }
function save() { store.set(KEY.ui, ui); }
function matches(g) {
  if (q && !q.split(/\s+/).every(w => g.hay.includes(w))) return false;
  if (ui.view !== 'all') return true;
  if (ui.grade !== 'all' && g.grade !== ui.grade) return false;
  if (ui.subject !== 'all' && g.subject !== ui.subject) return false;
  if (ui.term && g.term && g.term !== NOW_TERM) return false;
  return true;
}
function render() {
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.view === ui.view));
  $('filters').hidden = ui.view !== 'all';
  chips(); counts();
  const box = $('list'); box.textContent = '';
  let pool;
  if (ui.view === 'fav') pool = games.filter(g => fav.has(g.id));
  else if (ui.view === 'recent') pool = recent.map(id => games.find(g => g.id === id)).filter(Boolean);
  else pool = games;
  pool = pool.filter(matches);
  if (!pool.length) {
    const e = el('div', 'empty');
    if (!games.length) e.textContent = '게임 목록을 불러오는 중이에요.';
    else if (ui.view === 'fav' && !q) e.textContent = '게임 카드의 별을 누르면 여기에 모여요.';
    else if (ui.view === 'recent' && !q) e.textContent = '사이드바에서 연 게임이 여기에 남아요.';
    else {
      e.textContent = '조건에 맞는 게임이 없어요.';
      const b = el('button', '', '조건 지우기'); b.type = 'button';
      b.onclick = () => { q = ''; $('q').value = ''; $('clear').hidden = true; Object.assign(ui, { grade: 'all', subject: 'all', term: false }); save(); render(); };
      e.appendChild(el('br')); e.appendChild(b);
    }
    box.appendChild(e); return;
  }
  if (ui.view !== 'all') { pool.forEach(g => box.appendChild(card(g))); return; }
  /* 전체: 학년별로 묶고, 연작(1편·2편…)은 카드 하나로 */
  for (const gr of GRADES.concat(['기타'])) {
    const items = pool.filter(g => g.grade === gr);
    if (!items.length) continue;
    const h = el('div', 'sec', gr); h.appendChild(el('small', '', items.length + '개')); box.appendChild(h);
    const done = new Set();
    items.sort((a, b) => (a.term || '9').localeCompare(b.term || '9') || a.subject.localeCompare(b.subject) || (a.unit || 99) - (b.unit || 99) || a.id - b.id);
    for (const g of items) {
      if (g.series) {
        if (done.has(g.series)) continue;
        done.add(g.series);
        box.appendChild(card(g, items.filter(x => x.series === g.series).sort((a, b) => (a.ep || 0) - (b.ep || 0))));
      } else box.appendChild(card(g));
    }
  }
}

/* ── 이벤트 ── */
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { ui.view = b.dataset.view; save(); render(); $('list').scrollTop = 0; });
let qt = 0;
$('q').oninput = () => { $('clear').hidden = !$('q').value; clearTimeout(qt); qt = setTimeout(() => { q = $('q').value.trim().toLowerCase(); render(); }, 120); };
$('clear').onclick = () => { $('q').value = ''; q = ''; $('clear').hidden = true; render(); $('q').focus(); };
$('tab').onclick = () => openUrl(HUB);
$('refresh').onclick = () => refresh(true);
addEventListener('online', () => refresh(false));
addEventListener('offline', () => offline());
/* 링크·즐겨찾기를 사이드바에 끌어다 놓으면 사이드바가 다른 페이지로 바뀌어 돌아올 수 없으므로 막는다(웨일 개발자센터 권장). */
['dragover', 'drop'].forEach(t => addEventListener(t, e => {
  if (e.target && e.target.id === 'q') return;
  e.preventDefault();
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'none'; e.dataTransfer.dropEffect = 'none'; }
}));

loadBundled().then(() => refresh(false));
