/* 관리자(와 볼 사람) 화면이 파이어베이스와 주고받는 부분. 나와 부서 목록은 net.js, 무엇을 할 수 있는지는 submit-firebase/firestore.rules가 서버에서 정해요. */
(function () {
  'use strict';
  var N = window.QTNet, S = window.QTStats, fail = N.fail, rand = N.rand, F, db;
  /* p(uid)를 돌려요. 서버와 이어진 뒤에 불러야 해서 늘 함수로 넘겨요 */
  function run(p, ms) { return N.run(function (uid) { F = N.F(); db = N.db(); return p(uid); }, ms); }
  var top = N.top, at = N.at;
  function all(name) { var q = [].slice.call(arguments, 1); return F.getDocs(F.query.apply(null, [F.collection(db, 'depts/' + N.cur() + '/' + name)].concat(q))).then(function (s) { return s.docs.map(function (d) { var v = d.data(); v.id = d.id; return v; }); }); }
  function newPin() { return rand(6).toUpperCase(); }
  function time(t) { return t && t.toDate ? t.toDate() : t ? new Date(t) : null; }
  /* 이름과 기기를 끊어요: 열쇠의 지문과 그 이름으로 적힌 기기들을 지워요. 볼 사람이었으면 그것도 */
  function cut(pid, role) { return all('members', F.where('pid', '==', pid)).then(function (l) { var b = F.writeBatch(db); l.forEach(function (x) { b.delete(at('members/' + x.id)); }); b.delete(at('keys/' + pid)); if (role) b.delete(at('admins/' + pid)); return b.commit(); }); }

  window.QTSides = window.QTSides || {};
  window.QTSides.admin = {
    rand: rand,
    club: function () { return run(function () { return Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) { var m = r[0].data() || null, q = N.rec(); if (m && m.dept && m.dept !== q.dept) N.put({ did: q.did, dept: m.dept }); return { main: m, people: (r[1].data() || {}).people || null }; }); }); },
    /* 새 부서의 나머지(명단, 기본값, 찾기 이름표). 끊겼다가 다시 들어와도 빠진 것만 채워요. */
    begin: function (main) {
      return run(function () {
        return F.getDoc(at('club/roster')).then(function (d) { return d.exists() ? null : F.setDoc(at('club/roster'), { people: {} }); }).then(function () { return F.setDoc(at('club/main'), main); });
      }).then(function () { return window.QTSides.admin.sign(main); });
    },
    /* 부서 찾기에 보이는 이름표. main.find가 false면 찾기에서 빼요(입장 코드로는 그대로 들어와요) */
    sign: function (m) {
      return run(function () { return m.find === false ? F.deleteDoc(top('rooms/' + N.cur())) : F.setDoc(top('rooms/' + N.cur()), { name: m.dept, place: m.place || '', q: N.grams(m.dept + ' ' + (m.place || '')).concat(N.grams((m.place || '') + m.dept)).filter(function (x, i, l) { return l.indexOf(x) === i; }).slice(0, 110), at: F.serverTimestamp() }); });
    },
    saveMain: function (part) { return run(function () { return F.setDoc(at('club/main'), part, { merge: true }); }); },
    setOff: function (d, v, late) {
      return run(function () {
        var b = F.writeBatch(db); b.update(at('club/main'), new F.FieldPath('off', d), v == null ? F.deleteField() : v);
        if (late) b.set(at('late/' + rand(16)), { pid: '', date: d, what: 'plan', at: F.serverTimestamp() });
        return b.commit();
      });
    },
    /* 한 주만 다른 마감. n = 그 주 첫날 0시부터 몇 분, null이면 기본값으로 */
    setDue: function (k, n) { return run(function () { return F.updateDoc(at('club/main'), new F.FieldPath('duex', String(k)), n == null ? F.deleteField() : n); }); },
    late: function (a, b) { return run(function () { return all('late', F.where('date', '>=', a), F.where('date', '<=', b)); }).then(function (l) { l.forEach(function (x) { x.at = time(x.at); }); return l.sort(function (x, y) { return x.at - y.at; }); }); },
    savePeople: function (list) {      // [[번호, {g,n,x,s,o,t} 또는 null]]. 빼면 그 이름의 기기도 끊어요
      return run(function () {
        var args = []; list.forEach(function (x) { args.push(new F.FieldPath('people', x[0]), x[1] || F.deleteField()); });
        return F.updateDoc.apply(null, [at('club/roster')].concat(args)).then(function () {
          return Promise.all(list.filter(function (x) { return !x[1] || x[1].e; }).map(function (x) { return x[0] === N.rec().pid ? null : F.getDoc(at('admins/' + x[0])).then(function (d) { return cut(x[0], d.exists()); }); }));
        });
      });
    },
    /* 지금 명단에 나도 넣어요(관리자도 큐티를 내려고 할 때) */
    addMe: function (g) {
      return run(function () {
        return F.getDoc(at('club/roster')).then(function (d) {
          var p = d.data().people || {}, r = N.rec(), m = N.me(), o = 0, v; Object.keys(p).forEach(function (k) { if (p[k].g === g) o = Math.max(o, (p[k].o || 0) + 1); });
          v = Object.assign({ s: S.weekStart(S.today(), 3), o: Math.min(o, 1000) }, p[r.pid], { g: g, n: m.n, t: m.t, x: Object.keys(p).some(function (k) { return k !== r.pid && !p[k].e && p[k].g === g && p[k].n === m.n; }) ? '2' : '' }); delete v.e;
          return F.updateDoc(at('club/roster'), new F.FieldPath('people', r.pid), v).then(function () { N.put({ did: r.did, g: g, n: m.n, x: v.x }); });
        });
      });
    },
    /* 기기와 이어진 이름 {번호: true} */
    links: function () { return run(function () { return all('keys'); }).then(function (l) { var o = {}; l.forEach(function (x) { o[x.id] = true; }); return o; }); },
    /* 기기 다시 잇기: 끊어 두면 그 사람이 새 기기에서 같은 이름을 적을 때 이어져요 */
    unlink: function (pid) { return run(function () { return cut(pid, false); }); },
    code: function () { return run(function () { return F.getDoc(at('secret/join')).then(function (d) { return d.data().code; }); }); },
    /* 새 입장 코드. 부서마다 달라야 해서 저절로 만들고, 다른 부서와 겹치면 한 번 더 만들어요. old = 지금 코드 */
    setCode: function (old, n) {
      var c = newPin();
      return run(function (uid) {
        var b = F.writeBatch(db), r = N.rec(); if (old) b.delete(top('pins/' + old));
        b.set(at('secret/join'), { code: c }); b.set(top('pins/' + c), { dept: r.did });
        return b.commit().then(function () { N.put({ did: r.did, code: c }); return F.setDoc(at('members/' + uid), { code: c, pid: r.pid, k: r.k, at: F.serverTimestamp() }).then(function () { return c; }, function () { return c; }); }, function (e) { if ((n || 0) < 3 && N.denied(e)) return window.QTSides.admin.setCode(old, (n || 0) + 1); throw e; });
      });
    },
    marks: function (yms) { return run(function () { return Promise.all(yms.map(function (ym) { return all('marks', F.where('ym', '==', ym)); })); }); },
    entries: function (pid, d) {
      return run(function () { return all('entries', F.where('pid', '==', pid), F.where('date', '==', d)); }).then(function (a) {
        a.forEach(function (e) { e.at = time(e.at); e.first = time(e.first) || e.at; });
        return a.sort(function (x, y) { return y.at - x.at; });
      });
    },
    range: function (a, b) { return run(function () { return all('entries', F.where('date', '>=', a), F.where('date', '<=', b)); }, 60000).then(function (l) { l.forEach(function (e) { e.at = time(e.at); e.first = time(e.first) || e.at; }); return l; }); },
    photos: function (entry) { return run(function () { return all('photos', F.where('entry', '==', entry)); }, 60000).then(function (a) { return a.sort(function (x, y) { return x.n - y.n; }).map(function (p) { return { id: p.id, n: p.n, w: p.w, h: p.h, bytes: p.data.toUint8Array() }; }); }); },
    monthPhotos: function (ym) { return run(function () { return all('photos', F.where('date', '>=', ym + '-01'), F.where('date', '<=', S.monthEnd(ym))); }, 120000).then(function (a) { return a.map(function (p) { return { id: p.id, entry: p.entry, pid: p.pid, date: p.date, n: p.n, bytes: p.data.toUint8Array() }; }); }); },
    /* 사진이 쓰는 자리 {n 장, b 바이트}. 사진을 읽지 않고 서버가 세어 줘요(천 장마다 읽기 1번). */
    room: function () { return run(function () { return F.getAggregate(F.collection(db, 'depts/' + N.cur() + '/photos'), { n: F.count(), b: F.sum('b') }); }).then(function (s) { var v = s.data(); return { n: v.n || 0, b: v.b || 0 }; }); },
    /* 달마다 사진 몇 장인지 {'2026-12': 31} */
    space: function (yms) {
      return run(function () { return Promise.all(yms.map(function (y) { return F.getAggregate(F.query(F.collection(db, 'depts/' + N.cur() + '/photos'), F.where('date', '>=', y + '-01'), F.where('date', '<=', S.monthEnd(y))), { n: F.count() }); })); }).then(function (r) { var o = {}; r.forEach(function (x, i) { if (x.data().n) o[yms[i]] = x.data().n; }); return o; });
    },
    /* 대신 올리기. o.late = 마감 뒤에 올리는 것('add' 새로, 'edit' 고침)이면 관리자만 보는 자취를 남겨요. o = {pid, date, title, passage, text, photos:[{bytes,w,h}], from: 이미 있던 사진 수} */
    put: function (o, step) {
      var key = o.pid + '_' + o.date, id = 'adm_' + key, ym = o.date.slice(0, 7), k = o.from || 0, q = Promise.resolve();
      (o.photos || []).forEach(function (p, i) {
        q = q.then(function () { return run(function () { return F.setDoc(at('photos/' + id + '_' + rand(8)), { entry: id, uid: 'adm', pid: o.pid, date: o.date, n: k + i, data: F.Bytes.fromUint8Array(p.bytes), b: p.bytes.length, w: p.w, h: p.h, at: F.serverTimestamp() }); }, 90000); })
          .then(function () { if (step) step(); });
      });
      return q.then(function () { return run(function () {
        var b = F.writeBatch(db), day = {}; day[o.date.slice(8)] = true;
        b.set(at('entries/' + id), { uid: 'adm', key: key, pid: o.pid, date: o.date, title: o.title || '', passage: o.passage || '', text: o.text || '', photos: k + (o.photos || []).length, at: F.serverTimestamp(), first: F.serverTimestamp() });
        b.set(at('marks/' + o.pid + '_' + ym + '_adm'), { uid: 'adm', pid: o.pid, ym: ym, d: day, at: F.serverTimestamp() }, { merge: true });
        if (o.late) b.set(at('late/' + rand(16)), { pid: o.pid, date: o.date, what: o.late, at: F.serverTimestamp() });
        return b.commit();
      }); });
    },
    /* 큐티 한 편 지우기. last = 그날 이 기기에서 낸 마지막 큐티면 '냄' 표시도 지워요. late = 마감 뒤면 true */
    remove: function (e, last, late) {
      var ym = e.date.slice(0, 7);
      return (e.photos ? window.QTSides.admin.photos(e.id) : Promise.resolve([])).then(function (ph) { return run(function () {
        var b = F.writeBatch(db);
        ph.forEach(function (p) { b.delete(at('photos/' + p.id)); });
        b.delete(at('entries/' + e.id));
        if (late) b.set(at('late/' + rand(16)), { pid: e.pid, date: e.date, what: 'del', at: F.serverTimestamp() });
        return b.commit();
      }); }).then(function () { return last ? run(function () { return F.updateDoc(at('marks/' + e.pid + '_' + ym + '_' + e.uid), new F.FieldPath('d', e.date.slice(8)), F.deleteField(), 'at', F.serverTimestamp()); }).catch(function () { }) : null; });
    },
    /* 한 달 사진만 지우기. 큐티와 '냄' 기록은 그대로 남아요. */
    dropPhotos: function (ym, list, step) {
      var q = Promise.resolve();
      for (var i = 0; i < list.length; i += 100) (function (part) {
        q = q.then(function () {
          return run(function () { var b = F.writeBatch(db); part.forEach(function (p) { b.delete(at('photos/' + p.id)); }); return b.commit(); }, 60000).then(function () { if (step) step(part.length); });
        });
      })(list.slice(i, i + 100));
      return q;
    },
    /* 관리자와 볼 사람 [{id 번호, role, n, t}] */
    staff: function () { return run(function () { return all('admins'); }); },
    setRole: function (p, role) { return run(function () { return role ? F.setDoc(at('admins/' + p.id), { role: role, n: p.n, t: p.t || '성도', at: F.serverTimestamp() }) : F.deleteDoc(at('admins/' + p.id)); }); }
  };
})();
