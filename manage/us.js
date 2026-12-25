/* 부서원이 보는 현황(manage/?us). 큐티노트에서 PIN을 넣은 기기의 이름 없는 로그인(js/submit-api.js)을 그대로 써요.
   '냄' 기록만 읽고 큐티 글은 읽지 않아요(규칙도 막아요). 하루 읽기 양을 아끼려고 받은 기록은 이 기기에 두고, 그 뒤에 바뀐 것만 새로 받아요. */
(function () {
  'use strict';
  var F, auth, db, me = null, uid = '', shown = true, box = null, KEY = 'qt-us-marks';
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function why(e) { var c = String(e && e.code || ''); return /permission-denied/.test(c) ? fail('denied') : /resource-exhausted|quota/.test(c) ? fail('full') : fail('net'); }
  function run(p) {
    var timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(fail('net')); }, 30000); });
    return Promise.race([p, late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw why(e); });
  }
  function at(p) { return F.doc(db, 'depts/' + me.did + '/' + p); }
  function ask() { return F.getDocs(F.query.apply(null, [F.collection(db, 'depts/' + me.did + '/marks')].concat([].slice.call(arguments)))); }
  function load() {
    var id = [me.did, me.pid, shown ? 1 : 0].join('/');
    if (box && box.id === id) return;
    try { box = JSON.parse(localStorage.getItem(KEY)); } catch (e) { box = null; }
    if (!box || box.id !== id) box = { id: id, t: 0, yms: {}, docs: {} };
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(box)); } catch (e) { } }
  function take(s) {
    s.docs.forEach(function (d) {
      var v = d.data(), t = v.at && v.at.toMillis ? v.at.toMillis() : 0;
      if (t > box.t) box.t = t;
      if (box.yms[v.ym]) box.docs[d.id] = { pid: v.pid, ym: v.ym, d: v.d || {}, uid: 'us' };      // 누가 올렸는지는 부서원 화면에 안 보여요
    });
  }
  window.QTData = {
    us: true,
    start: function (onUser) {
      try { var v = JSON.parse(localStorage.getItem('qtlife.submit')); if (v && v.did && v.code && v.who) me = { did: v.did, pid: v.who.id }; } catch (e) { }
      if (!me) { onUser(null); return Promise.resolve(); }
      return import('../js/vendor/firebase.js').then(function (m) {
        F = m; var cfg = window.QT_FIREBASE, app = F.initializeApp(cfg, 'qt-submit');
        auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] });
        db = F.getFirestore(app);
        if (cfg.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
        return auth.authStateReady();
      }).then(function () { uid = auth.currentUser ? auth.currentUser.uid : ''; onUser(uid ? { uid: uid } : null); }).catch(function (e) { throw why(e); });
    },
    me: function () { return Promise.resolve({ role: 'member', changed: true, pid: me.pid }); },
    club: function () {
      return run(Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) {
        var main = r[0].data() || null, people = (r[1].data() || {}).people || {};
        shown = !main || main.show !== false;
        if (!shown) { var one = {}; if (people[me.pid]) one[me.pid] = people[me.pid]; people = one; }
        return { main: main, people: people };
      }));
    },
    marks: function (yms) {
      load();
      var miss = yms.filter(function (y) { return !box.yms[y]; }), old = box.t, p;
      if (!shown) p = ask(F.where('pid', '==', me.pid)).then(function (s) { box.docs = {}; yms.forEach(function (y) { box.yms[y] = 1; }); take(s); });
      else p = (old ? ask(F.where('at', '>', new Date(old - 60000))).then(take) : Promise.resolve()).then(function () {
        if (!miss.length) return;
        miss.forEach(function (y) { box.yms[y] = 1; });
        return ask(F.where('ym', 'in', miss)).then(take, function (e) { miss.forEach(function (y) { delete box.yms[y]; }); throw e; });
      });
      return run(p).then(function () {
        keep();
        return yms.map(function (ym) { return Object.keys(box.docs).map(function (k) { return box.docs[k]; }).filter(function (k) { return k.ym === ym; }); });
      }, function (e) { if (e.code === 'denied') { box = null; try { localStorage.removeItem(KEY); } catch (x) { } } throw e; });
    }
  };
})();
