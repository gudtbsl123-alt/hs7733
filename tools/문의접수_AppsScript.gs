/**
 * 에듀플레이(EduPlay) · 문의·제보 접수 + 주간 인기 순위 (구글 Apps Script 웹 앱)
 *
 * (순위) 허브에서 게임을 열 때마다 ?op=hit 로 그날 연 횟수를 세고, ?op=top 으로 최근 7일 합계를 돌려준다.
 *
 * 허브(index.html) 오른쪽 아래 '문의·제보' 창에서 보낸 내용을
 *  1) 이 스크립트가 붙은 구글 시트의 '문의' 탭에 한 줄씩 적고
 *  2) 이 스크립트를 배포한 선생님의 Gmail로 알림 메일을 보낸다.
 * 받는 메일 주소는 코드에 적지 않는다(배포한 구글 계정 주소를 자동으로 쓴다).
 *
 * 설치(처음 한 번):
 *  1. 구글 시트를 새로 만들고 이름을 '게임 허브 문의함'으로 한다.
 *  2. 메뉴 [확장 프로그램] → [Apps Script]를 열고, 있던 글을 모두 지운 뒤 이 파일 전체를 붙여 넣고 저장한다.
 *  3. 위쪽 함수 고르기에서 '시험_보내기'를 고르고 [실행] → 권한 허용(고급 → 안전하지 않은 페이지로 이동
 *     → '모두 선택' 체크 → 계속). 체크칸을 빼먹으면 권한 창이 다시 뜬다.
 *     시트에 '문의' 탭과 시험 줄이 생기고 메일이 오면 성공.
 *  4. [배포] → [새 배포] → 유형 '웹 앱'
 *     · 다음 사용자 인증 정보로 실행: 나
 *     · 액세스 권한이 있는 사용자: 모든 사용자
 *     → [배포] 후 나오는 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 허브의 ASK_ENDPOINT에 넣는다.
 *  코드를 고친 뒤에는 [배포] → [배포 관리] → 연필 → 버전 '새 버전' → [배포] (주소는 그대로).
 */

const SHEET_NAME = '문의';
const MAX_PER_HOUR = 30;        // 장난 대량 전송 막기: 한 시간에 30건까지만 받는다
const MAX_LEN = 1000;

function doPost(e) {
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    return out_(receive_(d));
  } catch (err) {
    console.error(err);
    return out_('error');
  }
}

/* 받은 문의 한 건을 시트에 적고 메일을 보낸다(문제가 있으면 오류를 그대로 던진다) */
function receive_(d) {
  const msg = clip_(d['내용'], MAX_LEN);
  if (msg.length < 5) return 'short';
  if (!underLimit_()) return 'busy';

  const row = [
    new Date(),
    clip_(d['종류'], 30),
    clip_(d['게임'], 120),
    msg,
    clip_(d['답장_메일'], 120),
    clip_(d['보낸_곳'], 300),
    clip_(d['기기'], 40)
  ];
  sheet_().appendRow(row.map(safeCell_));

  const me = Session.getEffectiveUser().getEmail();
  const subject = clip_(d['_subject'], 120) || '[게임 허브] 문의';
  const body = [
    '종류: ' + row[1],
    '게임: ' + row[2],
    '',
    msg,
    '',
    '답장 받을 메일: ' + (row[4] || '(적지 않음)'),
    '보낸 곳: ' + row[5],
    '기기: ' + row[6],
    '',
    '문의함 시트: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ].join('\n');
  const opt = {};
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row[4])) opt.replyTo = row[4];   // 메일에서 [답장]을 누르면 보낸 사람에게 간다
  MailApp.sendEmail(me, subject, body, opt);
  return 'ok';
}

/* GET: ?op=hit&id=게임번호 → 오늘 연 횟수 +1, ?op=top → 최근 7일 게임별 연 횟수, 그 밖에는 살아 있는지 확인 */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.op === 'hit') return out_(hit_(p.id));
    if (p.op === 'top') return outJson_(top_());
  } catch (err) { console.error(err); return out_('error'); }
  return out_('alive');
}

/* ── 주간 인기 순위: 날짜(한국 시간)마다 {게임번호: 연 횟수}를 스크립트 속성에 모은다. 14일 지난 날은 지운다. ── */
const KEEP_DAYS = 14, RANK_DAYS = 7;
function kstDay_(offset) { return Utilities.formatDate(new Date(Date.now() - (offset || 0) * 864e5), 'Asia/Seoul', 'yyyy-MM-dd'); }
function hit_(id) {
  id = String(id || '');
  if (!/^\d{1,5}$/.test(id)) return 'bad';
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const props = PropertiesService.getScriptProperties(), key = 'd:' + kstDay_(0);
    const day = JSON.parse(props.getProperty(key) || '{}');
    if (!day[id] && Object.keys(day).length >= 400) return 'full';
    day[id] = (day[id] || 0) + 1;
    props.setProperty(key, JSON.stringify(day));
    if (Math.random() < 0.02) sweep_(props);
    return 'ok';
  } finally { lock.releaseLock(); }
}
function top_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('top');
  if (hit) return JSON.parse(hit);
  const props = PropertiesService.getScriptProperties(), counts = {};
  for (let k = 0; k < RANK_DAYS; k++) {
    const day = JSON.parse(props.getProperty('d:' + kstDay_(k)) || '{}');
    for (const id in day) counts[id] = (counts[id] || 0) + day[id];
  }
  const res = { result: 'ok', days: RANK_DAYS, from: kstDay_(RANK_DAYS - 1), to: kstDay_(0), counts };
  cache.put('top', JSON.stringify(res), 120);          // 2분 동안은 같은 답을 돌려준다
  return res;
}
function sweep_(props) {
  const keep = {}; for (let k = 0; k < KEEP_DAYS; k++) keep['d:' + kstDay_(k)] = 1;
  props.getKeys().forEach(k => { if (k.indexOf('d:') === 0 && !keep[k]) props.deleteProperty(k); });
}
function outJson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* 설치 3단계: 시트·메일이 되는지 시험 */
function 시험_보내기() {
  // 권한 창에서 체크칸을 하나라도 빼면 시트·메일이 안 된다. 빠진 권한이 있으면 권한 창을 다시 띄운다.
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const r = receive_({
    _subject: '[게임 허브] 시험 문의', 종류: '시험', 게임: '사이트 전체',
    내용: '문의함이 잘 연결됐는지 보는 시험이에요.', 보낸_곳: 'Apps Script 편집기', 기기: '-'
  });
  console.log(r === 'ok' ? '성공! 시트의 \'문의\' 탭과 Gmail을 확인하세요.' : '결과: ' + r);
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['받은 때', '종류', '게임', '내용', '답장 받을 메일', '보낸 곳', '기기', '처리']);
    sh.setFrozenRows(1);
    sh.getRange('1:1').setFontWeight('bold');
    sh.setColumnWidth(4, 420);
  }
  return sh;
}

function underLimit_() {
  const cache = CacheService.getScriptCache();
  const key = 'n' + Math.floor(Date.now() / 3600000);
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const n = Number(cache.get(key) || 0);
    if (n >= MAX_PER_HOUR) return false;
    cache.put(key, String(n + 1), 3700);
    return true;
  } finally { lock.releaseLock(); }
}

function clip_(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }
/* 시트 수식으로 읽히지 않게(=, +, -, @로 시작하면 앞에 ' 를 붙인다) */
function safeCell_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
function out_(s) { return ContentService.createTextOutput(JSON.stringify({ result: s })).setMimeType(ContentService.MimeType.JSON); }
