/* 큐티 제출이 파이어베이스와 주고받는 부분. 화면은 js/app.js의 '큐티 제출'에 있어요.
   - 로그인 화면 없이 기기마다 이름 없는 번호(익명 로그인)를 하나 받아요.
   - 무엇을 할 수 있는지는 submit-firebase/firestore.rules가 서버에서 정해요. 여기 코드는 부탁만 해요. */
window.QTSubmit = (function () {
  'use strict';
  var F = null, app, auth, db, ready = null, did = '';     // did = 부서 번호
  var APP = 'qt-submit';     // 관리자 화면(manage/)의 로그인과 섞이지 않게 이름을 따로 써요

  function err(code) { var e = new Error(code); e.code = code; return e; }
  function why(e) {
    var c = String(e && e.code || '');
    if (/permission-denied/.test(c)) return err('denied');
    if (/resource-exhausted|quota|too-many-requests/.test(c)) return err('full');
    if (/not-found/.test(c)) return err('gone');
    if (e && e.code && !/\//.test(c) && /^(code|wait|denied|person|net|full|gone)$/.test(c)) return e;
    return err('net');
  }
  function start() {
    if (ready) return ready;
    ready = import('./vendor/firebase.js').then(function (m) {
      F = m;
      var cfg = window.QT_FIREBASE;
      app = F.initializeApp(cfg, APP);
      auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] });
      db = F.getFirestore(app);
      if (cfg.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
      return auth.authStateReady();
    }).then(function () { return auth.currentUser || F.signInAnonymously(auth); })
      .then(function () { return auth.currentUser.uid; });
    ready.catch(function () { ready = null; });
    return ready;
  }
  function run(fn) {
    var timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(err('net')); }, 30000); });
    return Promise.race([start().then(fn), late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw why(e); });
  }
  function at(path) { return F.doc(db, 'depts/' + did + '/' + path); }

  function plan(m) { return { dept: m.dept || '', unit: m.unit || '기수', show: m.show !== false, base: m.base || [], off: m.off || {}, first: m.first == null ? 3 : m.first, due: m.due == null ? 9840 : m.due, duex: m.duex || {}, shut: m.shut || 0 }; }
  function club() {
    return Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) {
      var m = r[0].data() || {}, people = (r[1].data() || {}).people || {};
      return {
        main: plan(m),
        people: Object.keys(people).filter(function (id) { return !people[id].e; }).map(function (id) { var p = people[id]; return { id: id, g: p.g, n: p.n + (p.x ? ' (' + p.x + ')' : ''), o: p.o || 0 }; })
          .sort(function (a, b) { return (parseInt(a.g, 10) || 999) - (parseInt(b.g, 10) || 999) || a.o - b.o || a.n.localeCompare(b.n, 'ko'); })
      };
    });
  }
  return {
    /* 부서원용 화면(manage/us.js)이 같은 로그인으로 현황을 읽을 때 */
    open: function () { return run(function (uid) { return { F: F, db: db, uid: uid }; }); },
    /* 내 '냄' 날짜들. 다른 기기에서 냈거나 관리자가 올린 것도 들어 있어요. */
    mine: function (pid) {
      return run(function () {
        return F.getDocs(F.query(F.collection(db, 'depts/' + did + '/marks'), F.where('pid', '==', pid))).then(function (s) {
          var o = {}; s.docs.forEach(function (x) { var v = x.data(); Object.keys(v.d || {}).forEach(function (k) { o[v.ym + '-' + k] = 1; }); }); return o;
        });
      });
    },
    /* 전에 들어간 부서로 이어요(앱을 켤 때). */
    use: function (id) { did = id || ''; },
    /* PIN이 맞으면 부서를 찾고 명단을 받아요. 틀리면 서버가 막아요. */
    join: function (pin) {
      return run(function (uid) {
        return F.getDoc(F.doc(db, 'pins/' + pin)).catch(function (e) { throw /permission-denied/.test(e.code) ? err('wait') : e; }).then(function (d) {
          if (!d.exists()) throw err('code');
          var was = did; did = d.data().dept;
          return F.setDoc(at('members/' + uid), { code: pin, at: F.serverTimestamp() })
            .catch(function (e) { did = was; throw /permission-denied/.test(e.code) ? err('code') : e; }).then(club).then(function (c) { c.did = did; return c; });
        });
      });
    },
    names: function () { return run(club); },
    /* 예배 요일과 마감만 새로 받아요. */
    plan: function () { return run(function () { return F.getDoc(at('club/main')).then(function (d) { return plan(d.data() || {}); }); }); },
    /* 다른 기기가 이미 쓰는 이름인지 */
    taken: function (pid) {
      return run(function (uid) { return F.getDoc(at('claims/' + pid)).then(function (d) { return d.exists() && (d.data().uids || []).indexOf(uid) < 0; }); });
    },
    pick: function (code, pid) {
      return run(function (uid) {
        return F.setDoc(at('members/' + uid), { code: code, pid: pid, at: F.serverTimestamp() }).then(function () {
          return F.setDoc(at('claims/' + pid), { uids: [uid] }).catch(function () { });     // 이미 있으면 그대로 둬요
        });
      });
    },
    /* n = {key, pid, date, title, passage, text}, was = 이 기기에서 같은 큐티를 전에 낸 기록({pid, date, uid}) 또는 null,
       keepOld = 전에 낸 날짜에 다른 큐티도 냈으면 true(그 날짜 표시는 남겨요) */
    send: function (n, was, keepOld) {
      return run(function (uid) {
        var entry = at('entries/' + uid + '_' + n.key), ym = n.date.slice(0, 7), dd = n.date.slice(8), day = {};
        day[dd] = true;
        var body = { uid: uid, key: n.key, pid: n.pid, date: n.date, title: n.title, passage: n.passage, text: n.text, at: F.serverTimestamp() };
        function commit(again) {
          var b = F.writeBatch(db);
          if (again) b.update(entry, body); else b.set(entry, Object.assign({ first: F.serverTimestamp() }, body));
          b.set(at('marks/' + n.pid + '_' + ym + '_' + uid), { uid: uid, pid: n.pid, ym: ym, d: day, last: dd, at: F.serverTimestamp() }, { merge: true });
          return b.commit();
        }
        var again = !!(was && was.uid === uid);
        return commit(again).catch(function (e) {
          // 관리자가 지운 큐티를 다시 내는 경우: 새 글로 한 번 더 해 봐요.
          // 부서에서 나갔다 다시 들어와 이 기기에 기록이 없는 경우: 전에 낸 것을 고쳐 봐요.
          if (/not-found|permission-denied/.test(e.code)) { again = !again; return commit(again).catch(function () { throw e; }); }
          throw e;
        }).then(function () {
          if (was && was.uid === uid && !keepOld && (was.date !== n.date || was.pid !== n.pid)) {
            // 날짜나 이름을 고쳐 냈으면 전에 남긴 '냄' 표시를 지워요.
            return F.updateDoc(at('marks/' + was.pid + '_' + was.date.slice(0, 7) + '_' + uid), new F.FieldPath('d', was.date.slice(8)), F.deleteField(), 'last', was.date.slice(8), 'at', F.serverTimestamp()).catch(function () { });
          }
        }).then(function () { return { uid: uid, again: again }; });
      });
    }
  };
})();
