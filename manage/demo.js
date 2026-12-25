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
  Object.keys(people).forEach(function (id, i) { people[id].t = i % 8 === 0 ? '기수장' : '성도'; });
  var code = 'DEMA22', US = /demo=us/.test(location.search), staff = [{ id: 'boss', role: 'admin', n: '예시 관리자', t: '간사' }, { id: 'demo3', role: 'viewer', n: people.demo3.n, t: '성도' }], photos = {}, links = {}, mine = {};
  Object.keys(people).forEach(function (id, i) { if (i % 6) links[id] = true; });
  var my = US ? { n: people.demo9.n, t: people.demo9.t } : { n: '예시 관리자', t: '간사' }, cur = 'demo', depts = [{ did: 'demo', dept: main.dept, pid: US ? 'demo9' : 'boss', role: US ? '' : 'admin', code: code, g: US ? people.demo9.g : '', n: my.n }];
  var copy = function (v) { return JSON.parse(JSON.stringify(v)); };
  /* ?demo 는 관리자용, ?demo=us 는 부서원용 */
  var no = function (c) { return new Promise(function (_, f) { setTimeout(function () { f({ code: c }); }, 300); }); }, rec = function (d) { return depts.filter(function (x) { return x.did === (d || cur); })[0] || null; }, rand = function (k) { return Math.random().toString(36).slice(2, 2 + k).padEnd(k, 'x'); };
  window.QTNet = {
    TITLES: ['전도사', '간사', '교사', '기수장', '성도'], rand: rand, me: function () { return my; }, setMe: function (n, t) { my = { n: n, t: t }; return true; }, rec: rec, depts: function () { return depts.filter(function (x) { return !x.out; }); }, cur: function () { return rec() && !rec().out ? cur : ''; }, use: function (d) { cur = d; }, sort: function (ids) { depts.sort(function (a, b) { return ids.indexOf(a.did) - ids.indexOf(b.did); }); return true; }, put: function (v) { Object.assign(rec(v.did), v); }, onChange: function () { },
    search: function (q) { return wait([{ did: 'demo', name: main.dept, place: '예시교회' }, { did: 'x1', name: '찬양팀', place: '예시교회' }].filter(function (x) { return (x.name + x.place).indexOf(q.replace(/\s/g, '')) >= 0; })); },
    found: function () { return no('demo'); }, join: function (c) { return c === code ? wait({ did: 'demo', back: true }) : no('code'); }, taken: function () { return wait({}); }, enlist: function () { return wait(); }, open: function () { return wait(rec().role); },
    spread: function (g) { var r = rec(), p = people[r.pid]; if (p) { p.n = my.n; p.t = my.t; if (g) p.g = r.g = g; } r.n = my.n; return wait([]); }, leave: function (d) { rec(d).out = true; if (cur === d) cur = ''; return wait(); }, forget: function () { my = null; depts = []; cur = ''; },
    backup: { state: function () { return ''; }, pack: function () { return '{}'; }, load: function () { return 0; }, saved: function () { }, fileAt: function () { return ''; }, vault: function () { return null; }, near: function () { return ''; }, make: function () { return no('net'); }, link: function () { return no('vcode'); }, sync: function () { return wait(0); }, unlink: function () { }, follow: function () { return wait(0); } }
  };
  /* ?demo 는 관리자, ?demo=us 는 부서원 */
  function side(asUs) { return {
    demo: true, us: asUs, rand: rand,
    club: function () { return wait({ main: copy(main), people: copy(people) }); }, begin: function () { return wait(); }, sign: function () { return wait(); }, links: function () { return wait(copy(links)); }, unlink: function (p) { delete links[p]; return wait(); }, addMe: function (g) { people[rec().pid] = { g: g, n: my.n, t: my.t, x: '', s: first, o: 99 }; rec().g = g; return wait(); },
    saveMain: function (p) { Object.assign(main, copy(p)); return wait(); }, setDue: function (k, n) { if (n == null) delete main.duex[k]; else main.duex[k] = n; return wait(); }, late: function (a, b) { return wait(late.filter(function (x) { return x.date >= a && x.date <= b; })); },
    setOff: function (d, v, l) { if (l) late.push({ pid: '', date: d, what: 'plan', at: new Date() }); if (v == null) delete main.off[d]; else main.off[d] = v; return wait(); },
    savePeople: function (l) { l.forEach(function (x) { if (x[1]) people[x[0]] = copy(x[1]); else delete people[x[0]]; }); return wait(); },
    code: function () { return wait(code); }, setCode: function () { code = 'NEW' + Math.random().toString(36).replace(/[^2-9a-hjkmnp-z]/g, '').slice(0, 3).toUpperCase().padEnd(3, 'A'); return wait(code); },
    own: function (d) { return wait(mine[rec().pid + d] || null); }, turnIn: function (o, step) { o.photos.forEach(function (x, i) { step(i + 1); }); mine[rec().pid + o.date] = { text: o.text, photos: o.photos }; photos['devus' + '_' + rec().pid + o.date] = o.photos.map(function (x, i) { return { n: i, w: x.w, h: x.h, bytes: x.bytes }; }); put(rec().pid, o.date, 'devus', { title: '', passage: '', text: o.text, photos: o.photos.length, at: new Date(), first: new Date() }); return wait(); },
    marks: function (yms) { return wait(yms.map(function (ym) { return Object.keys(marks).map(function (k) { return marks[k]; }).filter(function (k) { return k.ym === ym; }).map(copy); })); },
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
    staff: function () { return wait(copy(staff)); }, setRole: function (p, role) { staff = staff.filter(function (x) { return x.id !== p.id; }); if (role) staff.push({ id: p.id, role: role, n: p.n, t: p.t || '성도' }); return wait(); }
  }; }
  window.QTSides = { admin: side(false), us: side(true) };
})();
