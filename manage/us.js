/* 부서원 화면이 파이어베이스와 주고받는 부분. 큐티를 내고 우리 부서 현황을 봐요. 나와 부서 목록은 net.js에 있어요.
   - 다른 사람 것은 '냄' 기록만 읽어요. 큐티 글과 사진은 내 것만 다시 볼 수 있어요(열쇠로 확인).
   - 하루 읽기 양을 아끼려고 받은 기록은 이 기기에 두고, 그 뒤에 바뀐 것만 새로 받아요. */
(function () {
  'use strict';
  var N = window.QTNet, S = window.QTStats, F, db, shown = true, box = null, KEY = 'qt-us-marks/', at = N.at;
  function me() { return N.rec(); }
  function run(fn, ms) { return N.run(function (uid) { F = N.F(); db = N.db(); return fn(uid); }, ms); }
  function list(name) { return F.getDocs(F.query.apply(null, [F.collection(db, 'depts/' + me().did + '/' + name)].concat([].slice.call(arguments, 1)))); }

  function load() {
    var id = [me().did, me().pid, shown ? 1 : 0, 'm'].join('/');
    if (box && box.id === id) return;
    try { box = JSON.parse(localStorage.getItem(KEY + me().did)); } catch (e) { box = null; }
    if (!box || box.id !== id) box = { id: id, t: 0, yms: {}, docs: {} };
  }
  function keep() { try { localStorage.setItem(KEY + me().did, JSON.stringify(box)); } catch (e) { } }
  function take(s) {
    s.docs.forEach(function (d) {
      var v = d.data(), t = v.at && v.at.toMillis ? v.at.toMillis() : 0;
      if (t > box.t) box.t = t;
      if (box.yms[v.ym]) box.docs[d.id] = { pid: v.pid, ym: v.ym, d: v.d || {}, uid: 'us' };      // 누가 올렸는지는 부서원 화면에 안 보여요
    });
  }
  function read() {
    return run(function () {
      return Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) {
        var main = r[0].data() || null, people = (r[1].data() || {}).people || {};
        shown = !main || main.show !== false;
        var r2 = me(), p = people[r2.pid];
        if (!shown) { people = {}; if (p) people[r2.pid] = p; }
        if (p) N.put({ did: r2.did, dept: main && main.dept || r2.dept, g: p.g, n: p.n, x: p.x || '' });
        return { main: main, people: people };
      });
    });
  }
  window.QTSides = window.QTSides || {};
  window.QTSides.us = {
    us: true,
    club: read,
    marks: function (yms) {
      load();
      var old = box.t, miss = yms.filter(function (y) { return !old || !box.yms[y]; });      // 받은 기록이 하나도 없으면 '바뀐 것만'을 물을 수 없어서 달째로 받아요
      return run(function () {
        if (!shown) return list('marks', F.where('pid', '==', me().pid)).then(function (s) { box.docs = {}; yms.forEach(function (y) { box.yms[y] = 1; }); take(s); });
        return (old ? list('marks', F.where('at', '>', new Date(old - 60000))).then(take) : Promise.resolve()).then(function () {
          if (!miss.length) return;
          miss.forEach(function (y) { box.yms[y] = 1; });
          return list('marks', F.where('ym', 'in', miss)).then(take, function (e) { miss.forEach(function (y) { delete box.yms[y]; }); throw e; });
        });
      }).then(function () {
        keep();
        return yms.map(function (ym) { return Object.keys(box.docs).map(function (k) { return box.docs[k]; }).filter(function (k) { return k.ym === ym; }); });
      }, function (e) { if (e.code === 'denied') { box = null; try { localStorage.removeItem(KEY + me().did); } catch (x) { } } throw e; });
    },
    /* 그날 내가 낸 큐티 {text, photos: [{bytes, w, h}]}. 없으면 null */
    own: function (date) {
      return run(function () {
        var pid = me().pid;
        return list('entries', F.where('pid', '==', pid), F.where('date', '==', date)).then(function (s) {
          var d = s.docs.filter(function (x) { return x.data().uid === 'm'; })[0]; if (!d) return null;
          var v = d.data();
          return (v.photos ? list('photos', F.where('pid', '==', pid), F.where('entry', '==', d.id)) : Promise.resolve({ docs: [] })).then(function (p) {
            return { text: v.text || '', photos: p.docs.map(function (x) { return x.data(); }).sort(function (a, b) { return a.n - b.n; }).map(function (x) { return { bytes: x.data.toUint8Array(), w: x.w, h: x.h }; }) };
          });
        });
      }, 60000);
    },
    /* 큐티 내기 o = {date, text, photos: [{bytes, w, h}], had 전에 낸 사진 수(처음이면 null)}. 같은 날 다시 내면 그날 것이 바뀌어요.
       사진을 먼저 올리고 글과 '냄'을 한 묶음으로 남겨요. 그래서 사진을 올리다 끊기면 '냄'이 되지 않아요. */
    turnIn: function (o, step) {
      var pid = me().pid, key = pid + '_' + o.date, id = 'm_' + key, k = o.photos.length, q = Promise.resolve();
      o.photos.forEach(function (p, i) {
        q = q.then(function () { return run(function () { return F.setDoc(at('photos/' + id + '_' + i), { entry: id, uid: 'm', pid: pid, date: o.date, n: i, data: F.Bytes.fromUint8Array(p.bytes), b: p.bytes.length, w: p.w, h: p.h, at: F.serverTimestamp() }); }, 90000); }).then(function () { if (step) step(i + 1); });
      });
      return q.then(function () {
        return run(function () {
          var ym = o.date.slice(0, 7), dd = o.date.slice(8), day = {}, body = { uid: 'm', key: key, pid: pid, date: o.date, title: '', passage: '', text: o.text, photos: k, at: F.serverTimestamp() };
          day[dd] = true;
          function commit(old) {
            var b = F.writeBatch(db), e = at('entries/' + id);
            if (old) b.update(e, body); else b.set(e, Object.assign({ first: F.serverTimestamp() }, body));
            b.set(at('marks/' + pid + '_' + ym + '_m'), { uid: 'm', pid: pid, ym: ym, d: day, last: dd, at: F.serverTimestamp() }, { merge: true });
            return b.commit();
          }
          // 관리자가 지웠거나(다시 새로), 다른 기기에서 먼저 낸 경우(고치기)에는 반대로 한 번 더 해 봐요.
          return commit(o.had != null).catch(function (e) { if (!/not-found|permission-denied/.test(e.code)) throw e; return commit(o.had == null).catch(function () { throw e; }); }).then(function () {
            var gone = []; for (var i = k; i < (o.had || 0); i++) gone.push(F.deleteDoc(at('photos/' + id + '_' + i)).catch(function () { }));
            return Promise.all(gone);
          });
        });
      });
    }
  };
})();
