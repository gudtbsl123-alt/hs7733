// 퀴즈섬 탐험대 — 온라인 방 서버 (Cloudflare Workers + Durable Objects, 무료 요금제용)
// 방 하나 = Durable Object 하나. 방 코드 4자리, 한 방 최대 6명, WebSocket 절전(Hibernation) API 사용.

const MAX_PLAYERS = 6;
const MAX_SOCKETS = 10;            // 재접속이 겹칠 때를 위한 여유
const LOBBY_IDLE_MS = 30 * 60e3;   // 아무도 안 들어오면 30분 뒤 방 없어짐
const EMPTY_ROOM_MS = 5 * 60e3;    // 모두 나가면 5분 뒤 방 없어짐
const END_KEEP_MS = 20 * 60e3;     // 게임이 끝나고 20분 뒤 방 없어짐
const OX_SECS = 12, BAL_SECS = 15, REVEAL_SECS = 8, SPEED_START_SECS = 4;
const TYPE_REVEAL_SECS = 5, TYPE_START_LVL = 5, TYPE_TOP = 10, TYPE_LIVES = 5;
// 타자 서바이벌 문장(초등 중학년 수준, 문장부호 없음). 속담은 옛날부터 내려오는 말이라 누구나 쓸 수 있어요.
const SENTENCES = [
  '가는 말이 고와야 오는 말이 곱다', '낮말은 새가 듣고 밤말은 쥐가 듣는다', '티끌 모아 태산', '세 살 버릇 여든까지 간다',
  '천 리 길도 한 걸음부터', '백지장도 맞들면 낫다', '소 잃고 외양간 고친다', '원숭이도 나무에서 떨어진다',
  '돌다리도 두들겨 보고 건너라', '고래 싸움에 새우 등 터진다', '등잔 밑이 어둡다', '누워서 떡 먹기',
  '하늘이 무너져도 솟아날 구멍이 있다', '말 한마디로 천 냥 빚을 갚는다', '발 없는 말이 천 리 간다', '우물 안 개구리',
  '윗물이 맑아야 아랫물이 맑다', '구슬이 서 말이라도 꿰어야 보배', '콩 심은 데 콩 나고 팥 심은 데 팥 난다', '쇠뿔도 단김에 빼라',
  '오늘도 친구와 함께 즐겁게 공부해요', '아침밥을 먹으면 힘이 나요', '복도에서는 사뿐사뿐 걸어요', '고운 말을 쓰면 마음도 고와져요',
  '책을 읽으면 생각이 쑥쑥 자라요', '우리 반은 서로 돕는 멋진 반이에요', '바다 위에 하얀 갈매기가 날아요', '하늘에 뭉게구름이 둥실 떠 있어요',
  '작은 씨앗이 자라서 큰 나무가 돼요', '다람쥐가 도토리를 열심히 모아요', '고마워 미안해 사랑해', '횡단보도에서는 좌우를 살피고 건너요',
  '실수해도 괜찮아 다시 하면 돼', '악어 떼를 피해 높이 올라가자', '구름다리를 건너 보물섬으로', '펭귄은 날지 못해도 헤엄을 잘 쳐요',
  '개구리가 연못에서 개굴개굴 울어요', '토끼와 거북이가 달리기를 해요', '여우가 꼬리를 흔들며 달려가요', '곰은 겨울이 오면 겨울잠을 자요',
  '수달이 물속에서 조개를 찾아요', '깨끗한 손으로 맛있게 먹어요', '친구의 이야기를 끝까지 들어요', '우리 모두 힘을 모아 해 보자',
  '밤하늘에 별이 반짝반짝 빛나요',
];
const typeSecs = t => Math.min(45, Math.max(16, Math.round(10 + t.length * 1.2)));
const norm = v => String(v ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const NAME_MAX = 8;

// 우리 사이트(GitHub Pages)에 올린 게임 화면에서도 부를 수 있게 다른 주소의 요청을 허락한다
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', ...h } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    if (p === '/api/health') return json({ ok: true });
    if (p === '/api/new' && req.method === 'POST') {
      // 방 만들기는 한 사람(IP)당 1분에 8번까지만
      if (env.RL) {
        const ip = req.headers.get('cf-connecting-ip') || 'x';
        const { success } = await env.RL.limit({ key: 'new:' + ip });
        if (!success) return json({ error: '방을 너무 자주 만들었어요. 1분 뒤에 다시 해 주세요.' }, 429);
      }
      for (let i = 0; i < 14; i++) {
        const code = String(1000 + Math.floor(Math.random() * 9000));
        const stub = env.ROOM.get(env.ROOM.idFromName(code));
        const r = await stub.fetch('https://room/create?code=' + code, { method: 'POST' });
        if (r.status === 200) return json({ code });
      }
      return json({ error: '지금은 빈 방 코드를 찾지 못했어요. 잠시 뒤 다시 해 주세요.' }, 503);
    }
    const rc = p.match(/^\/api\/room\/(\d{4})$/);
    if (rc) {
      const stub = env.ROOM.get(env.ROOM.idFromName(rc[1]));
      return stub.fetch('https://room/info');
    }
    const m = p.match(/^\/ws\/(\d{4})$/);
    if (m) {
      if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ error: 'websocket only' }, 426);
      const stub = env.ROOM.get(env.ROOM.idFromName(m[1]));
      return stub.fetch(req);
    }
    if (p.startsWith('/api/')) return json({ error: 'not found' }, 404);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', { status: 404 });
  }
};

/* ---------------- 문제 검사 ---------------- */
function cleanText(s, max) { return String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, max); }
function cleanQs(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const q of list.slice(0, 80)) {
    if (!q || typeof q !== 'object') continue;
    const item = {
      cat: q.cat === '넌센스' ? '넌센스' : '상식',
      q: cleanText(q.q, 90), a: cleanText(q.a, 30),
      wrong: (Array.isArray(q.wrong) ? q.wrong : []).map(w => cleanText(w, 30)).filter(Boolean).slice(0, 3),
      why: cleanText(q.why, 160),
    };
    item.wrong = item.wrong.filter(w => w !== item.a);
    if (item.q && item.a && item.wrong.length) out.push(item);
  }
  return out;
}
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function opts4(q) { return shuffle([q.a, ...shuffle(q.wrong).slice(0, 3)]); }
const rid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 16);

/* ---------------- 방 ---------------- */
export class Room {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.s = null; this.rate = new Map();
    // ping은 방을 깨우지 않고 바로 답함(무료 한도 아끼기)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get('s')) || null; });
  }
  async save() { await this.ctx.storage.put('s', this.s); }
  async alarmAt(ms) { await this.ctx.storage.setAlarm(ms); }
  sockets() { return this.ctx.getWebSockets(); }
  att(ws) { try { return ws.deserializeAttachment() || {}; } catch { return {}; } }
  setAtt(ws, a) { try { ws.serializeAttachment(a); } catch { } }
  wsOf(pid) { return this.sockets().filter(w => this.att(w).pid === pid); }
  connected(pid) { return this.wsOf(pid).length > 0; }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/create') {
      const now = Date.now();
      if (this.s && !this.expired(now)) return json({ busy: true }, 409);
      if (this.s) await this.wipe();
      this.s = { code: url.searchParams.get('code'), phase: 'lobby', host: null, players: [], created: now, last: now,
        cfg: { mode: 'ox', cat: 'mix', count: 10, time60: 60 }, idx: 0, total: 0 };
      await this.save(); await this.alarmAt(now + LOBBY_IDLE_MS);
      return json({ ok: true });
    }
    if (url.pathname === '/info') {
      const ok = !!this.s && !this.expired(Date.now());
      return json(ok ? { exists: true, phase: this.s.phase, players: this.s.players.length } : { exists: false });
    }
    // WebSocket 접속
    if (!this.s || this.expired(Date.now())) return json({ error: 'nope' }, 404);
    const pid = (url.searchParams.get('pid') || '').slice(0, 20);
    const known = pid && this.s.players.some(p => p.pid === pid);
    if (this.sockets().length >= MAX_SOCKETS) return json({ error: 'full' }, 429);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    this.setAtt(server, { pid: known ? pid : null });
    if (!known && this.s.players.length >= MAX_PLAYERS) {
      server.send(JSON.stringify({ t: 'err', code: 'full', msg: '방이 꽉 찼어요(최대 6명).' })); server.close(4001, 'full');
    } else if (!known && this.s.phase !== 'lobby') {
      server.send(JSON.stringify({ t: 'err', code: 'playing', msg: '이미 게임이 시작된 방이에요. 끝나면 다시 들어와 주세요.' })); server.close(4002, 'playing');
    } else {
      server.send(JSON.stringify({ t: 'welcome', taken: this.s.players.map(p => p.ch), known: !!known }));
      if (known) { this.setAtt(server, { ...this.att(server), pid }); this.sendState(); this.sendPersonal(server); }
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  expired(now) {
    const s = this.s; if (!s) return true;
    if (s.phase === 'end') return now - s.last > END_KEEP_MS;
    return now - s.last > LOBBY_IDLE_MS + 60e3;
  }
  async wipe() { await this.ctx.storage.deleteAll(); this.s = null; }

  /* --- 들어오는 메시지 --- */
  async webSocketMessage(ws, raw) {
    if (!this.s) { ws.close(4004, 'gone'); return; }
    const a = this.att(ws);
    // 도배 막기: 1초에 8번, 10초에 40번 넘으면 끊기
    const now = Date.now(), key = a.pid || ws;
    let r = this.rate.get(key); if (!r || now - r.t > 10000) r = { t: now, n: 0, s: now, k: 0 };
    r.n++; if (now - r.s > 1000) { r.s = now; r.k = 0; } r.k++;
    this.rate.set(key, r);
    if (r.k > 8 || r.n > 40) { ws.send(JSON.stringify({ t: 'err', code: 'spam', msg: '너무 빨리 눌렀어요. 잠깐 쉬었다 다시 들어와 주세요.' })); ws.close(4008, 'rate'); return; }
    if (typeof raw !== 'string' || raw.length > (a.pid === this.s.host ? 24000 : 600)) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    const s = this.s, me = a.pid ? s.players.find(p => p.pid === a.pid) : null;

    if (m.t === 'hello' && !me) {
      if (s.phase !== 'lobby') return;
      if (s.players.length >= MAX_PLAYERS) { ws.send(JSON.stringify({ t: 'err', code: 'full', msg: '방이 꽉 찼어요(최대 6명).' })); return; }
      let ch = Math.max(0, Math.min(5, m.ch | 0));
      const taken = new Set(s.players.map(p => p.ch));
      if (taken.has(ch)) { const free = [0, 1, 2, 3, 4, 5].find(c => !taken.has(c)); ch = free; }
      let name = cleanText(m.name, NAME_MAX) || '탐험가';
      let base = name, n = 2; while (s.players.some(p => p.name === name)) name = (base.slice(0, NAME_MAX - 1) + n++);
      const pid = rid();
      s.players.push({ pid, name, ch, score: 0, out: false, lvl: 0, streak: 0, best: 0, ok: 0, ng: 0, pass: 0, tms: 0 });
      if (!s.host) s.host = pid;
      this.setAtt(ws, { pid });
      s.last = now; await this.save();
      ws.send(JSON.stringify({ t: 'you', pid }));
      this.sendState(); return;
    }
    if (!me) return;
    const isHost = me.pid === s.host;

    switch (m.t) {
      case 'cfg': {
        if (!isHost || s.phase !== 'lobby') return;
        const c = s.cfg;
        if (['ox', 'balloon', 'speed', 'type'].includes(m.mode)) c.mode = m.mode;
        if (['mix', '상식', '넌센스'].includes(m.cat)) c.cat = m.cat;
        if ([5, 10, 15, 20, 30].includes(m.count)) c.count = m.count;
        if ([30, 60, 90].includes(m.time60)) c.time60 = m.time60;
        this.sendState(); return; // 저장은 시작할 때
      }
      case 'kick': {
        if (!isHost || s.phase !== 'lobby' || m.pid === me.pid) return;
        const i = s.players.findIndex(p => p.pid === m.pid); if (i < 0) return;
        s.players.splice(i, 1);
        for (const w of this.wsOf(m.pid)) { w.send(JSON.stringify({ t: 'err', code: 'kicked', msg: '방장이 방에서 내보냈어요.' })); w.close(4003, 'kicked'); }
        await this.save(); this.sendState(); return;
      }
      case 'leave': {
        if (s.phase === 'lobby') { s.players = s.players.filter(p => p.pid !== me.pid); if (s.host === me.pid) s.host = s.players[0]?.pid || null; await this.save(); }
        ws.close(1000, 'bye'); this.fixHost(); this.sendState(); return;
      }
      case 'start': {
        if (!isHost || s.phase !== 'lobby' && s.phase !== 'end') return;
        if (s.players.filter(p => this.connected(p.pid)).length < 1) return;
        const c = s.cfg;
        if (c.mode === 'type') {
          const order = []; while (order.length < c.count) order.push(...shuffle(SENTENCES));
          s.qs = order.slice(0, c.count).map(t => ({ s: t }));
        } else {
          let qs = cleanQs(m.qs);
          const pool = c.cat === 'mix' ? qs : qs.filter(q => q.cat === c.cat);
          if (pool.length < 4) { ws.send(JSON.stringify({ t: 'err', code: 'qs', msg: '고른 종류의 문제가 4개 이상 있어야 해요.' })); return; }
          // 문제 순서 정하기(같은 판 안에서는 겹치지 않게)
          const need = c.mode === 'speed' ? Math.max(pool.length, 40) : c.count;
          const order = []; while (order.length < need) order.push(...shuffle(pool));
          s.qs = order.slice(0, need).map(q => ({ ...q, opts: opts4(q) }));
        }
        s.mode = c.mode; s.idx = 0; s.total = c.mode === 'speed' ? 0 : c.count; s.goal = Math.max(3, Math.ceil(c.count / 2));
        s.players = s.players.filter(p => this.connected(p.pid));
        for (const p of s.players) { Object.assign(p, { score: 0, out: false, lvl: c.mode === 'type' ? TYPE_START_LVL : 0, streak: 0, best: 0, ok: 0, ng: 0, pass: 0, tms: 0 }); delete p.sp; }
        for (const w of this.sockets()) { const at = this.att(w); this.setAtt(w, { pid: at.pid }); }
        s.reveal = null;
        if (s.mode === 'speed') {
          s.phase = 'spready'; s.deadline = now + SPEED_START_SECS * 1000; s.secs = c.time60;
          await this.save(); await this.alarmAt(s.deadline); this.sendState();
        } else await this.askNext(now);
        return;
      }
      case 'ty': {
        if (s.phase !== 'q' || s.mode !== 'type' || me.out || m.i !== s.idx) return;
        if (this.answers()[me.pid] != null) return;               // 한 문장에 한 번만
        const v = String(m.v ?? '').slice(0, 120);
        const ok = norm(v) === norm(s.qs[s.idx].s);
        this.setAtt(ws, { pid: me.pid, ans: { ok, ms: Math.max(0, now - (s.qStart || now)) }, qi: s.idx });
        for (const w of this.wsOf(me.pid)) if (w !== ws) this.setAtt(w, { pid: me.pid });
        ws.send(JSON.stringify({ t: 'tyr', ok, i: s.idx }));
        const answered = this.answers();
        const live = s.players.filter(p => !p.out && this.connected(p.pid));
        if (live.length > 0 && live.every(p => answered[p.pid] != null)) {
          const soon = now + 1200;
          if (soon < s.deadline) { s.deadline = soon; await this.alarmAt(soon); }
        }
        this.sendState(); return;
      }
      case 'ans': {
        if (s.phase !== 'q' || s.mode === 'type') return;
        const v = s.mode === 'ox' ? (m.v === 'O' || m.v === 'X' ? m.v : null) : (Number.isInteger(m.v) && m.v >= 0 && m.v < 4 ? m.v : null);
        this.setAtt(ws, { ...this.att(ws), pid: me.pid, ans: v, qi: s.idx });
        // 같은 사람의 다른 연결(재접속 중복)은 지움
        for (const w of this.wsOf(me.pid)) if (w !== ws) this.setAtt(w, { pid: me.pid });
        const answered = this.answers();
        const live = s.players.filter(p => this.connected(p.pid));
        const all = live.length > 0 && live.every(p => answered[p.pid] != null);
        if (all) {
          const soon = now + (s.mode === 'ox' ? 2500 : 1200);
          if (soon < s.deadline) { s.deadline = soon; await this.alarmAt(soon); }
        }
        this.sendState(); return;
      }
      case 'sp': {
        if (s.phase !== 'speed') return;
        const at = this.att(ws), sp = at.sp || me.sp || { i: 0, ok: 0, ng: 0, pass: 0, st: 0, best: 0 };
        if (m.i !== sp.i) { this.sendPersonal(ws); return; }       // 이미 지나간 문제
        if (now - (at.lastSp || 0) < 250) return;                 // 연타 막기
        const q = s.qs[sp.i % s.qs.length];
        let ok = null;
        if (m.pass) sp.pass++;
        else { ok = q.opts[m.k] === q.a; if (ok) { sp.ok++; sp.st++; sp.best = Math.max(sp.best, sp.st); } else { sp.ng++; sp.st = 0; } }
        sp.i++;
        this.setAtt(ws, { pid: me.pid, sp, lastSp: now });
        Object.assign(me, { ok: sp.ok, ng: sp.ng, pass: sp.pass, score: sp.ok - sp.ng, best: sp.best, streak: sp.st, sp });
        ws.send(JSON.stringify({ t: 'spr', ok, a: q.a, pass: !!m.pass, sp }));
        this.sendPersonal(ws); this.sendState(); return;
      }
      case 'next': {
        if (!isHost || s.phase !== 'reveal') return;
        await this.advance(now); return;
      }
      case 'lobby': {
        if (!isHost || s.phase !== 'end') return;
        s.phase = 'lobby'; s.qs = null; s.reveal = null; s.last = now;
        s.players = s.players.filter(p => this.connected(p.pid));
        await this.save(); await this.alarmAt(now + LOBBY_IDLE_MS); this.sendState(); return;
      }
    }
  }

  answers() {
    const out = {}, s = this.s;
    for (const w of this.sockets()) { const a = this.att(w); if (a.pid && a.qi === s.idx && a.ans != null) out[a.pid] = a.ans; }
    return out;
  }
  async askNext(now) {
    const s = this.s;
    const q = s.qs[s.idx];
    s.phase = 'q'; s.reveal = null;
    if (s.mode === 'ox') { s.truth = Math.random() < .5; s.cand = s.truth ? q.a : q.wrong[Math.floor(Math.random() * q.wrong.length)]; }
    s.qSecs = s.mode === 'type' ? typeSecs(q.s) : s.mode === 'ox' ? OX_SECS : BAL_SECS;
    s.qStart = now; s.deadline = now + s.qSecs * 1000; s.last = now;
    for (const w of this.sockets()) { const a = this.att(w); this.setAtt(w, { pid: a.pid }); }
    await this.save(); await this.alarmAt(s.deadline); this.sendState();
  }
  async doReveal(now) {
    const s = this.s, q = s.qs[s.idx], ans = this.answers(), res = {};
    let rsecs = REVEAL_SECS;
    if (s.mode === 'type') {
      const alive = s.players.filter(p => !p.out);
      const good = alive.filter(p => ans[p.pid] && ans[p.pid].ok).sort((a, b) => ans[a.pid].ms - ans[b.pid].ms);
      const fast = alive.length >= 2 && good.length ? good[0].pid : null;
      const ms = {};
      for (const p of s.players) {
        if (p.out) { res[p.pid] = 'still'; continue; }
        const a = ans[p.pid];
        if (a && a.ok) {
          ms[p.pid] = a.ms; p.ok++; p.score++; p.tms = (p.tms || 0) + a.ms; p.streak++;
          p.lvl = Math.min(TYPE_TOP, p.lvl + (p.pid === fast ? 2 : 1)); res[p.pid] = p.pid === fast ? 'fast' : 'up';
        } else {
          p.ng++; p.streak = 0; p.lvl = Math.max(0, p.lvl - 1); res[p.pid] = a ? 'miss' : 'late';
          if (p.ng >= TYPE_LIVES) { p.out = true; p.lvl = 0; res[p.pid] = 'eaten'; }
        }
        p.best = Math.max(p.best, p.streak);
      }
      s.reveal = { a: q.s, res, ms, fast };
      rsecs = TYPE_REVEAL_SECS;
    } else if (s.mode === 'ox') {
      const right = s.truth ? 'O' : 'X';
      for (const p of s.players) {
        const ok = ans[p.pid] === right;
        if (ok) { if (p.out) { p.out = false; res[p.pid] = 'back'; } else { p.score++; res[p.pid] = 'ok'; } p.streak++; if (p.streak > 0 && p.streak % 3 === 0 && res[p.pid] === 'ok') { p.score++; res[p.pid] = 'combo'; } }
        else { res[p.pid] = p.out ? 'still' : 'fall'; p.out = true; p.streak = 0; }
        p.best = Math.max(p.best, p.streak);
      }
      s.reveal = { right, a: q.a, why: q.why, res, picks: ans };
    } else {
      const ri = q.opts.indexOf(q.a);
      for (const p of s.players) {
        const ok = ans[p.pid] === ri;
        if (ok) { p.lvl++; p.score++; p.streak++; res[p.pid] = 'up'; if (p.streak % 3 === 0) { p.lvl++; res[p.pid] = 'combo'; } }
        else { res[p.pid] = p.lvl > 0 ? 'down' : 'floor'; p.lvl = Math.max(0, p.lvl - 1); p.streak = 0; }
        p.best = Math.max(p.best, p.streak);
      }
      s.reveal = { right: ri, a: q.a, why: q.why, res, picks: ans };
    }
    s.phase = 'reveal'; s.rSecs = rsecs; s.deadline = now + rsecs * 1000; s.last = now;
    await this.save(); await this.alarmAt(s.deadline); this.sendState();
  }
  async advance(now) {
    const s = this.s;
    const won = (s.mode === 'balloon' && s.players.some(p => p.lvl >= s.goal)) || (s.mode === 'type' && (s.players.every(p => p.out) || (s.players.length > 1 && s.players.filter(p => !p.out).length <= 1)));
    s.idx++;
    if (won || s.idx >= s.total) return this.endGame(now);
    await this.askNext(now);
  }
  async endGame(now) {
    const s = this.s;
    // 스피드 점수는 연결 정보에서 최종 확인
    if (s.mode === 'speed') for (const w of this.sockets()) { const a = this.att(w); const p = s.players.find(x => x.pid === a.pid); if (p && a.sp) Object.assign(p, { ok: a.sp.ok, ng: a.sp.ng, pass: a.sp.pass, score: a.sp.ok - a.sp.ng, best: a.sp.best }); }
    s.phase = 'end'; s.qs = null; s.deadline = 0; s.last = now;
    await this.save(); await this.alarmAt(now + END_KEEP_MS); this.sendState();
  }
  async alarm() {
    if (!this.s) return;
    const s = this.s, now = Date.now();
    if (now + 50 < (s.deadline || 0)) { await this.alarmAt(s.deadline); return; } // 일찍 깬 경우
    if (s.phase === 'q') return this.doReveal(now);
    if (s.phase === 'reveal') return this.advance(now);
    if (s.phase === 'spready') { s.phase = 'speed'; s.deadline = now + s.secs * 1000; await this.save(); await this.alarmAt(s.deadline); this.sendState(); for (const w of this.sockets()) this.sendPersonal(w); return; }
    if (s.phase === 'speed') return this.endGame(now);
    // 대기실/끝난 방 정리: 사람이 있으면 최대 3시간까지 유지
    const live = this.sockets().filter(w => this.att(w).pid).length;
    if (live > 0 && now - s.created < 3 * 3600e3) { s.last = now; await this.save(); await this.alarmAt(now + 10 * 60e3); return; }
    if (live > 0 || this.expired(now) || now - s.last > EMPTY_ROOM_MS) {
      for (const w of this.sockets()) { try { w.close(4004, 'expired'); } catch { } }
      await this.wipe(); return;
    }
    await this.alarmAt(s.last + EMPTY_ROOM_MS + 1000);
  }
  async webSocketClose(ws) { await this.onGone(ws); }
  async webSocketError(ws) { await this.onGone(ws); }
  async onGone(ws) {
    if (!this.s) return;
    const a = this.att(ws); this.setAtt(ws, {});
    try { ws.close(); } catch { }
    if (!a.pid) return;
    const s = this.s;
    if (this.fixHost()) await this.save();
    const live = this.sockets().filter(w => w !== ws && this.att(w).pid).length;
    if (live === 0) { s.last = Date.now(); await this.save(); if (s.phase === 'lobby' || s.phase === 'end') await this.alarmAt(Date.now() + EMPTY_ROOM_MS); }
    this.sendState();
  }
  fixHost() {
    const s = this.s;
    if (s.host && this.connected(s.host)) return false;
    const next = s.players.find(p => this.connected(p.pid));
    if (next && next.pid !== s.host) { s.host = next.pid; return true; }
    return false;
  }

  /* --- 보내는 메시지(나가는 메시지는 무료) --- */
  pub() {
    const s = this.s, ans = s.phase === 'q' ? this.answers() : {};
    const st = {
      t: 'state', code: s.code, phase: s.phase, host: s.host, cfg: s.cfg, mode: s.mode, idx: s.idx, total: s.total, goal: s.goal,
      deadline: s.deadline || 0, now: Date.now(), secs: s.secs, qsecs: s.qSecs || 0, rsecs: s.rSecs || REVEAL_SECS, lives: TYPE_LIVES, top: TYPE_TOP,
      players: s.players.map(({ sp, ...p }) => ({ ...p, on: this.connected(p.pid), picked: ans[p.pid] != null, pick: s.mode === 'ox' ? (ans[p.pid] ?? null) : null })),
    };
    if ((s.phase === 'q' || s.phase === 'reveal') && s.qs) {
      const q = s.qs[s.idx];
      st.q = s.mode === 'type' ? { q: q.s, cat: '타자' } : { q: q.q, cat: q.cat, opts: s.mode === 'balloon' ? q.opts : undefined, cand: s.mode === 'ox' ? s.cand : undefined };
    }
    if (s.phase === 'reveal') st.reveal = s.reveal;
    return st;
  }
  sendState() { if (!this.s) return; const msg = JSON.stringify(this.pub()); for (const w of this.sockets()) { try { w.send(msg); } catch { } } }
  sendPersonal(ws) {
    const s = this.s; if (!s) return;
    if (s.phase === 'q' && s.mode === 'type') { const a = this.att(ws); if (a.qi === s.idx && a.ans) { try { ws.send(JSON.stringify({ t: 'tyr', ok: a.ans.ok, i: s.idx })); } catch { } } return; }
    if (s.phase !== 'speed') return;
    const a = this.att(ws); if (!a.pid) return;
    const me = s.players.find(p => p.pid === a.pid);
    const sp = a.sp || me?.sp || { i: 0, ok: 0, ng: 0, pass: 0, st: 0, best: 0 };
    if (!a.sp && me?.sp) this.setAtt(ws, { pid: a.pid, sp });
    const q = s.qs[sp.i % s.qs.length];
    try { ws.send(JSON.stringify({ t: 'spq', i: sp.i, q: { q: q.q, cat: q.cat, opts: q.opts }, sp })); } catch { }
  }
}
