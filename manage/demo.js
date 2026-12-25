/* 예시 보기(주소 뒤에 ?demo). 이름과 기록은 모두 지어낸 것이고, 바꿔도 이 창에서만 바뀌어요. 서버에는 아무것도 보내지 않아요. */
(function () {
  'use strict';
  var S = window.QTStats, now = S.today(), wait = function (v) { return new Promise(function (ok) { setTimeout(function () { ok(v); }, 60); }); };
  var NAMES = { '10기': ['강예시', '고보기', '나견본', '도모형', '류예제', '문가상', '민연습'], '11기': ['라연습', '마시험', '박가상', '백샘플', '서보기', '석모의', '선견본', '성예시'], '12기': ['송예제', '신모의', '안견본', '양가명', '오시범', '왕샘플', '위보기'], '13기': ['우연습', '유보기', '임시험', '장가상', '정샘플', '조예시', '차예제', '채모형'] };
  var RATE = { '10기': .82, '11기': .9, '12기': .93, '13기': .76 }, seed = 20261225;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var first = S.weekStart(S.add(now, -150), 3), people = {}, marks = {}, entries = [], n = 0;
  var main = { dept: '청년3부', first: 3, base: [true, false, false, true, true, true, true], names: ['주일예배', '', '', '수요예배', '목요예배', '금요예배', '토요예배'], off: {}, due: S.DUE, duex: {} }, late = [];
  main.off[S.add(S.weekStart(now, 3), -4)] = true;                 // 지난주 토요일은 예배가 없던 걸로
  Object.keys(NAMES).forEach(function (g) { NAMES[g].forEach(function (x, i) { people['demo' + (++n)] = { g: g, n: x, x: '', s: first, o: i }; }); });
  function put(pid, d, uid, more) {
    var id = pid + '_' + d.slice(0, 7) + '_' + uid, k = marks[id] = marks[id] || { pid: pid, ym: d.slice(0, 7), uid: uid, d: {} };
    k.d[d.slice(8)] = true;
    var t = new Date(d + 'T21:00:00+09:00'), e = Object.assign({ id: uid + '_' + pid + d, uid: uid, key: pid + d, pid: pid, date: d, title: '예시 설교 제목', passage: '시편 23:1-6', text: '[내용]\n여호와는 나의 목자시니 내게 부족함이 없으리로다. 예시로 적어 둔 큐티예요.\n\n[적용점]\n오늘 저녁에 말씀을 한 번 더 읽어요.\n\n[기도]\n하루를 말씀으로 시작하게 해 주세요.', at: t, first: t, photos: 0 }, more);
    entries = entries.filter(function (x) { return x.id !== e.id; }); entries.push(e);
  }
  Object.keys(people).forEach(function (id, i) {
    var p = people[id], base = RATE[p.g] + (i % 5 === 1 ? -.3 : i % 3 === 0 ? .1 : .02);
    for (var d = first; d <= now; d = S.add(d, 1)) {
      if (!main.base[S.dow(d)] || main.off[d]) continue;
      var grow = (Date.parse(d) - Date.parse(first)) / 864e5 / 150 * .12 - .06;
      if (rnd() < base + grow && !(d === now && rnd() < .5)) put(id, d, i % 7 === 6 ? 'adm' : 'dev' + id, i % 7 === 6 ? { title: '', passage: '', text: '' } : null);
    }
  });
  var code = 'DEMA22', staff = [{ id: 'v1', role: 'viewer', name: '예시 볼 사람', email: 'viewer@example.com', changed: true }], photos = {}, claims = {}, mine = {};
  Object.keys(people).forEach(function (id) { claims[id] = ['dev' + id]; });
  var copy = function (v) { return JSON.parse(JSON.stringify(v)); };
  /* ?demo 는 관리자용, ?demo=us 는 부서원용 */
  function side(asUs) { var onUser, me = asUs ? { role: 'member', changed: true, pid: 'demo9' } : { role: 'admin', changed: true }; return {
    demo: true, us: asUs, signup: function () { return wait(); }, found: function () { return wait(); }, rand: function (k) { return Math.random().toString(36).slice(2, 2 + k).padEnd(k, 'x'); },
    start: function (cb) { onUser = cb; setTimeout(function () { cb({ uid: 'demo', email: 'admin@example.com' }); }, 0); return wait(); },
    login: function () { onUser({ uid: 'demo', email: 'admin@example.com' }); return wait(); }, logout: function () { onUser(null); return wait(); }, reset: function () { return wait(); },
    join: function (pin) { return pin === code ? this.names() : new Promise(function (_, no) { setTimeout(function () { no({ code: 'code' }); }, 300); }); }, names: function () { return wait({ main: copy(main), gone: [], people: Object.keys(people).map(function (id) { var p = people[id]; return { id: id, g: p.g, n: p.n, x: p.x || '', o: p.o || 0 }; }) }); }, taken: function () { return wait({}); },
    did: function () { return 'demo'; }, depts: function () { var p = people[me.pid] || {}; return asUs ? [{ did: 'demo', code: code, dept: main.dept, g: p.g || '', n: p.n || '', on: true }] : []; }, hop: function () { onUser({ uid: 'demo' }); },
    pick: function (p) { me.pid = p.id; onUser({ uid: 'demo' }); return wait(); }, add: function (v) { var id = 'demo' + (++n); people[id] = { g: v.g, n: v.n, x: v.x || '', s: S.weekStart(now, 3), o: 99 }; return this.pick({ id: id }); }, rename: function (v) { Object.assign(people[me.pid], v); onUser({ uid: 'demo' }); return wait(); }, leave: function () { onUser(null); },
    me: function () { return wait(me); }, password: function () { return wait(); },
    club: function () { return wait({ main: copy(main), people: copy(people) }); }, begin: function () { return wait(); },
    saveMain: function (p) { Object.assign(main, copy(p)); return wait(); }, setDue: function (k, n) { if (n == null) delete main.duex[k]; else main.duex[k] = n; return wait(); }, late: function (a, b) { return wait(late.filter(function (x) { return x.date >= a && x.date <= b; })); },
    setOff: function (d, v, l) { if (l) late.push({ pid: '', date: d, what: 'plan', at: new Date() }); if (v == null) delete main.off[d]; else main.off[d] = v; return wait(); },
    savePeople: function (l) { l.forEach(function (x) { if (x[1]) people[x[0]] = copy(x[1]); else delete people[x[0]]; }); return wait(); },
    code: function () { return wait(code); }, setCode: function () { code = 'NEW' + Math.random().toString(36).replace(/[^2-9a-hjkmnp-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'A'); return wait(code); },
    own: function (d) { return wait(mine[me.pid + d] || null); }, turnIn: function (o, step) { o.photos.forEach(function (x, i) { step(i + 1); }); mine[me.pid + o.date] = { text: o.text, photos: o.photos }; photos['devus' + '_' + me.pid + o.date] = o.photos.map(function (x, i) { return { n: i, w: x.w, h: x.h, bytes: x.bytes }; }); put(me.pid, o.date, 'devus', { title: '', passage: '', text: o.text, photos: o.photos.length, at: new Date(), first: new Date() }); return wait(); },
    marks: function (yms) { return wait(yms.map(function (ym) { return Object.keys(marks).map(function (k) { return marks[k]; }).filter(function (k) { return k.ym === ym; }).map(copy); })); },
    claims: function () { return wait(copy(claims)); }, trust: function (p, u) { claims[p] = u; return wait(); },
    entries: function (pid, d) { return wait(entries.filter(function (e) { return e.pid === pid && e.date === d; }).sort(function (a, b) { return b.at - a.at; })); },
    range: function (a, b) { return wait(entries.filter(function (e) { return e.date >= a && e.date <= b; })); },
    photos: function (id) { return wait(photos[id] || []); },
    monthPhotos: function (ym) { var o = []; entries.forEach(function (e) { if (e.date.slice(0, 7) === ym) (photos[e.id] || []).forEach(function (p) { o.push({ id: p.id, entry: e.id, pid: e.pid, date: e.date, n: p.n, bytes: p.bytes }); }); }); return wait(o); },
    room: function () { var n = 0, b = 0; Object.keys(photos).forEach(function (k) { photos[k].forEach(function (p) { n++; b += p.bytes.length; }); }); return wait({ n: n, b: b }); },
    space: function () { var o = {}; entries.forEach(function (e) { var l = (photos[e.id] || []).length; if (l) o[e.date.slice(0, 7)] = (o[e.date.slice(0, 7)] || 0) + l; }); return wait(o); },
    put: function (o, step) {
      var id = 'adm_' + o.pid + o.date, had = photos[id] || [];
      (o.photos || []).forEach(function (p, i) { had.push({ id: id + had.length, n: had.length, w: p.w, h: p.h, bytes: p.bytes }); if (step) step(); });
      photos[id] = had; put(o.pid, o.date, 'adm', { id: id, title: o.title || '', passage: o.passage || '', text: o.text || '', photos: had.length, at: new Date(), first: new Date() }); if (o.late) late.push({ pid: o.pid, date: o.date, what: o.late, at: new Date() });
      return wait();
    },
    remove: function (e, last, l) { if (l) late.push({ pid: e.pid, date: e.date, what: 'del', at: new Date() }); entries = entries.filter(function (x) { return x.id !== e.id; }); delete photos[e.id]; if (last) delete marks[e.pid + '_' + e.date.slice(0, 7) + '_' + e.uid].d[e.date.slice(8)]; return wait(); },
    dropPhotos: function (ym, l, step) { l.forEach(function (p) { photos[p.entry] = []; }); if (step) step(l.length); return wait(); },
    staff: function () { return wait([{ id: 'demo', role: 'admin', changed: true }].concat(copy(staff))); },
    addViewer: function (n, e) { staff.push({ id: 'v' + (staff.length + 1), role: 'viewer', name: n, email: e, changed: false }); return wait(); },
    setViewer: function (id, on) { staff.forEach(function (x) { if (x.id === id) x.off = !on; }); return wait(); }
  }; }
  window.QTSides = { admin: side(false), us: side(true) };
})();
