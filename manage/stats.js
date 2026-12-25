/* 통계 계산. 화면도 그림 저장도 모두 여기서 나온 숫자만 써요(두 화면의 숫자가 달라질 일이 없게).
   날짜는 모두 '2026-12-16' 글자이고 한국 날짜예요. 큐티 글은 쓰지 않아요.
   m = { dept, first(한 주의 첫 요일 0~6), base[7](보통 때 예배), names[7], off{날짜: true 예배 없음 / false 따로 있음},
         past[{until, base}](예전 예배 요일), due(기본 마감: 한 주 첫날 0시부터 몇 분), duex{주: 분}(그 주만 다른 마감),
         shut(이 주보다 앞선 주는 이미 마감), today, ms(지금), people(지금 명단), all(뺀 사람까지) [{id, g, n, x, start, end, show, label}],
         done{사람: {날짜: 1 본인 / 2 관리자가 올림}} }
   마감 계산은 submit-firebase/firestore.rules의 open()과 똑같아야 해요. */
(function (root) {
  'use strict';
  var DUE = 6 * 1440 + 20 * 60;      // 처음 값: 수요일부터 여섯째 날 뒤, 곧 다음 화요일 20:00
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ms(iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function iso(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function add(d, n) { return iso(ms(d) + n * 86400000); }
  function dow(d) { return new Date(ms(d)).getUTCDay(); }
  function md(d) { var p = d.split('-'); return +p[1] + '/' + +p[2]; }
  function dd(d) { return +d.split('-')[2]; }
  function wd(d) { return dow(d) ? WD[dow(d)] : '주일'; }
  function dayName(d) { return dow(d) ? WD[dow(d)] + '요일' : '주일'; }
  function long(d, year) { var p = d.split('-'); return (year ? p[0] + '년 ' : '') + +p[1] + '월 ' + +p[2] + '일(' + wd(d) + ')'; }
  function today() { return iso(Date.now() + 9 * 3600000); }
  function weekStart(d, first) { return add(d, -((dow(d) - first + 7) % 7)); }
  function ymAdd(ym, n) { var p = ym.split('-'), k = +p[0] * 12 + +p[1] - 1 + n; return Math.floor(k / 12) + '-' + pad(k % 12 + 1); }
  function monthEnd(ym) { return add(ymAdd(ym, 1) + '-01', -1); }
  function monthName(ym) { return +ym.split('-')[1] + '월'; }
  function pct(n, d) { return d ? Math.round(n / d * 100) : 0; }

  function baseAt(m, d) { for (var i = 0; i < m.past.length; i++) if (d < m.past[i].until) return m.past[i].base; return m.base; }
  function usual(m, d) { return !!baseAt(m, d)[dow(d)]; }      // 보통 때 예배가 있는 날인지
  function has(m, d) { return Object.prototype.hasOwnProperty.call(m.off, d) ? !m.off[d] : !!baseAt(m, d)[dow(d)]; }

  /* ---- 마감: 한국 시각. 마감 시각이 되는 순간부터 닫혀요 ---- */
  function wk(ws) { return ms(ws) / 86400000; }
  function dueMin(m, ws) { return m.duex[wk(ws)] != null ? m.duex[wk(ws)] : wk(ws) < m.shut ? null : m.due; }
  function dueAt(m, ws) { var n = dueMin(m, ws); return n == null ? 0 : ms(ws) + n * 60000 - 9 * 3600000; }     // 0 = 예전에 이미 마감
  function closed(m, ws) { return m.ms >= dueAt(m, ws); }
  function shutDay(m, d) { return closed(m, weekStart(d, m.first)); }
  /* 아직 안 끝난 주 가운데 가장 앞선 주(따로 늦춘 주는 빼고). 기본값을 바꿀 때 이보다 앞은 그대로 굳어요. */
  function openFrom(m) { var w = weekStart(m.today, m.first), n = 0; while (n++ < 4 && !closed(m, add(w, -7)) && m.duex[wk(add(w, -7))] == null) w = add(w, -7); return w; }
  function clock(t) { var d = new Date(t + 9 * 3600000); return long(iso(t + 9 * 3600000)) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); }
  function left(t) {
    var n = Math.floor(t / 60000), d = Math.floor(n / 1440), h = Math.floor(n % 1440 / 60);
    return n < 1 ? '1분 안에 마감' : d ? d + '일' + (h ? ' ' + h + '시간' : '') + ' 남음' : h ? h + '시간' + (n % 60 ? ' ' + n % 60 + '분' : '') + ' 남음' : n + '분 남음';
  }

  function services(m, a, b) { var out = []; for (var d = a; d <= b; d = add(d, 1)) if (has(m, d)) out.push(d); return out; }
  /* o 냄, x 안 냄(마감한 주만), - 아직(마감 전이거나, 집계 시작 전이거나, 명단에서 뺀 뒤) */
  function counts(p, d) { return d >= p.start && (!p.end || d < p.end); }
  function mark(m, p, d) { return m.done[p.id] && m.done[p.id][d] ? 'o' : counts(p, d) && shutDay(m, d) ? 'x' : '-'; }
  /* n/d는 마감한 주만 센 횟수(완료율은 이걸로), got/may는 아직 열린 주까지 넣은 횟수 */
  function tally(m, p, days) {
    var t = { p: p, n: 0, d: 0, got: 0, may: 0 };
    t.marks = days.map(function (d) {
      var k = mark(m, p, d), end = shutDay(m, d);
      if (k === 'o') { t.got++; if (end) t.n++; }
      if (k === 'o' || counts(p, d)) { t.may++; if (end) t.d++; }
      return k;
    });
    return t;
  }
  function sum(rows) { return rows.reduce(function (a, r) { return { n: a.n + r.n, d: a.d + r.d }; }, { n: 0, d: 0 }); }
  function groups(m) { var out = []; m.people.forEach(function (p) { if (out.indexOf(p.g) < 0) out.push(p.g); }); return out; }
  /* 그 기간에 세는 사람. 명단에서 뺀 사람도 뺀 날 앞의 주에는 그대로 나와요. */
  function pick(m, g, days) {
    var a = days[0], b = days[days.length - 1];
    return m.all.filter(function (p) { return (!g || p.g === g) && (!p.end || a && a < p.end) && (!b || p.start <= b || !p.end); });
  }

  function week(m, ws, g) {
    var days = services(m, ws, add(ws, 6));
    var end = closed(m, ws);
    // 한 주는 마감 전이라도 그 주 예배 전체를 놓고 세요. 다만 마감 전에는 '미제출'이라고 하지 않아요.
    var rows = pick(m, g, days).map(function (p) {
      var t = tally(m, p, days); t.n = t.got; t.d = t.may;
      t.kind = !t.d ? 'none' : t.n === t.d ? 'full' : !end ? (t.n ? 'go' : 'wait') : t.n ? 'part' : 'zero'; return t;
    });
    var s = sum(rows), off = [], plus = [];
    for (var i = 0; i < 7; i++) { var d = add(ws, i); if (usual(m, d) && !has(m, d)) off.push(d); if (!usual(m, d) && has(m, d)) plus.push(d); }
    return {
      ws: ws, days: days, rows: rows, n: s.n, d: s.d, off: off, plus: plus, closed: end, due: dueAt(m, ws),
      perDay: days.map(function (_, i) { return rows.filter(function (r) { return r.marks[i] === 'o'; }).length; }),
      kind: function (k) { return rows.filter(function (r) { return r.kind === k; }); }
    };
  }
  function month(m, ym, g) {
    var days = services(m, ym + '-01', monthEnd(ym)), weeks = [], by = {};
    days.forEach(function (d) { var k = weekStart(d, m.first); if (!by[k]) weeks.push(by[k] = { ws: k, days: [] }); by[k].days.push(d); });
    var rows = pick(m, g, days).map(function (p) { var t = tally(m, p, days); t.weeks = weeks.map(function (w) { return tally(m, p, w.days); }); return t; });
    weeks.forEach(function (w, i) { var s = sum(rows.map(function (r) { return r.weeks[i]; })); w.n = s.n; w.d = s.d; w.closed = closed(m, w.ws); });
    var s = sum(rows);
    return { ym: ym, days: days, weeks: weeks, rows: rows, n: s.n, d: s.d, got: rows.reduce(function (a, r) { return a + r.got; }, 0), open: weeks.filter(function (w) { return !w.closed; }).length, full: rows.filter(function (r) { return r.d && r.n === r.d; }) };
  }
  function now(m) { m.ms = Date.now(); m.today = today(); return m; }      // 화면을 오래 켜 둬도 지금 시각으로
  /* 지난달과 견준 완료율 차이. 견줄 기록이 없으면 null */
  function change(now, before) { return now.d && before.d ? pct(now.n, now.d) - pct(before.n, before.d) : null; }
  function cohorts(m, ym) {
    var list = groups({ people: m.all }).map(function (g) { var s = month(m, ym, g); return { g: g, s: s, rate: s.d ? s.n / s.d : -1, change: change(s, month(m, ymAdd(ym, -1), g)) }; }).filter(function (x) { return x.s.rows.length; });
    list.slice().sort(function (a, b) { return b.rate - a.rate; }).forEach(function (x, i) { x.rank = i; });
    var top = Math.max.apply(null, list.map(function (x) { return x.rate; }).concat(0));
    return { list: list, best: top > 0 ? list.filter(function (x) { return x.rate === top; }) : [] };
  }
  /* from부터 오늘까지 이어서 낸 횟수. 마감 전인 주는 아직 낼 수 있으니 끊긴 걸로 보지 않아요. */
  function streak(m, p, from) {
    var run = 0, best = 0, start = p.start > from ? p.start : from;
    services(m, start, m.today).forEach(function (d) {
      if (m.done[p.id] && m.done[p.id][d]) { run++; if (run > best) best = run; } else if (shutDay(m, d)) run = 0;
    });
    return { now: run, best: best };
  }
  function person(m, p, ym) {
    var days = services(m, ym + '-01', monthEnd(ym)), past = [];
    for (var i = 0; i < 6; i++) { var k = ymAdd(ym, -i); past.push({ ym: k, t: tally(m, p, services(m, k + '-01', monthEnd(k))) }); }
    return { t: tally(m, p, days), days: days, past: past, streak: streak(m, p, ymAdd(m.today.slice(0, 7), -5) + '-01') };
  }
  function iga(s) { var c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 ? ((c - 0xac00) % 28 ? '이' : '가') : '이(가)'; }
  function wa(s) { var c = s.charCodeAt(s.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '과' : '와'; }
  function serviceName(m, d) { var n = m.names[dow(d)] || '예배', day = dayName(d); return n.charAt(0) === day.charAt(0) ? n : day + ' ' + n; }
  function offLine(m, w) {
    if (!w.off.length && !w.plus.length) return '';
    var t = w.off.map(function (d) { return serviceName(m, d); }).join(', '), p = w.plus.map(function (d) { return serviceName(m, d); }).join(', ');
    return (t ? t + iga(t) + (p ? ' 없고 ' : ' 없어 ') : '') + (p ? p + iga(p) + ' 더 있어 ' : '') + '이 주는 총 ' + w.days.length + '회로 집계했습니다.';
  }
  function joinNames(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + wa(a[a.length - 2]) + ' ' + a[a.length - 1]; }

  /* 서버에서 받은 것으로 m 만들기 */
  function model(main, people, marks, now, at) {
    var seen = {}, list = Object.keys(people).map(function (id) {
      var p = people[id], show = p.n + (p.x ? ' (' + p.x + ')' : '');
      return { id: id, g: p.g, n: p.n, x: p.x || '', o: p.o || 0, start: p.s || '2000-01-01', end: p.e || '', show: show, label: p.g + ' ' + show };
    }).sort(function (a, b) {
      var p = parseInt(a.g, 10), q = parseInt(b.g, 10);
      if (isNaN(p) !== isNaN(q)) return isNaN(p) ? 1 : -1;
      return (!isNaN(p) && p - q) || (a.g < b.g ? -1 : a.g > b.g ? 1 : 0) || a.o - b.o || a.n.localeCompare(b.n, 'ko');
    });
    var here = list.filter(function (p) { return !p.end; });
    here.forEach(function (p) { seen[p.label] = (seen[p.label] || 0) + 1; });
    here.forEach(function (p) { p.twin = seen[p.label] > 1; });
    var done = {};
    marks.forEach(function (k) {
      if (!people[k.pid]) return;
      var by = done[k.pid] = done[k.pid] || {};
      Object.keys(k.d || {}).forEach(function (x) { var d = k.ym + '-' + x; if (d <= now) by[d] = by[d] === 1 || k.uid !== 'adm' ? 1 : 2; });
    });
    return { dept: main.dept || '', unit: main.unit || '기수', first: main.first == null ? 3 : main.first, base: main.base, names: main.names, off: main.off || {}, past: main.past || [], due: main.due == null ? DUE : main.due, duex: main.duex || {}, shut: main.shut || 0, today: now, ms: at == null ? Date.now() : at, people: here, all: list, done: done };
  }
  root.QTStats = { iga: iga, usual: usual, now: now, WD: WD, DUE: DUE, wk: wk, dueMin: dueMin, dueAt: dueAt, closed: closed, shutDay: shutDay, openFrom: openFrom, clock: clock, left: left, add: add, dow: dow, md: md, dd: dd, wd: wd, dayName: dayName, long: long, today: today, weekStart: weekStart, ymAdd: ymAdd, monthEnd: monthEnd, monthName: monthName, pct: pct, has: has, services: services, mark: mark, counts: counts, tally: tally, groups: groups, week: week, month: month, change: change, cohorts: cohorts, streak: streak, person: person, serviceName: serviceName, offLine: offLine, joinNames: joinNames, model: model };
})(typeof window === 'undefined' ? globalThis : window);
