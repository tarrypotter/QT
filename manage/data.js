/* 관리자 화면이 파이어베이스와 주고받는 부분. 무엇을 할 수 있는지는 submit-firebase/firestore.rules가 서버에서 정해요. */
(function () {
  'use strict';
  var F, app, auth, db, dept = '', S = window.QTStats;
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function why(e) {
    var c = String(e && e.code || '');
    if (/permission-denied/.test(c)) return fail('denied');
    if (/resource-exhausted|quota-exceeded/.test(c)) return fail('full');
    if (/too-many-requests/.test(c)) return fail('many');
    if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return fail('login');
    if (/user-disabled/.test(c)) return fail('disabled');
    if (/email-already-in-use/.test(c)) return fail('used');
    if (/weak-password|password-does-not-meet/.test(c)) return fail('weak');
    if (/requires-recent-login/.test(c)) return fail('recent');
    return /^[a-z]+$/.test(c) ? e : fail('net');
  }
  function run(p, ms) {
    var timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(fail('net')); }, ms || 30000); });
    return Promise.race([p, late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw why(e); });
  }
  function top(p) { return F.doc(db, p); }                                  // 부서 밖(계정, 입장 코드)
  function at(p) { return F.doc(db, 'depts/' + dept + '/' + p); }             // 우리 부서 안
  function all(name) { return F.getDocs.apply(null, [F.query.apply(null, [F.collection(db, name === 'staff' ? name : 'depts/' + dept + '/' + name)].concat([].slice.call(arguments, 1)))]).then(function (s) { return s.docs.map(function (d) { var v = d.data(); v.id = d.id; return v; }); }); }
  function rand(n) { var a = '23456789abcdefghjkmnpqrstuvwxyz', b = crypto.getRandomValues(new Uint8Array(n * 2)), s = ''; for (var i = 0; s.length < n; i++) if (b[i] < 248) s += a[b[i] % 31]; return s; }
  function newPin() { return rand(6).toUpperCase(); }
  function time(t) { return t && t.toDate ? t.toDate() : t ? new Date(t) : null; }

  var tell;
  window.QTSides = window.QTSides || {};
  window.QTSides.admin = {
    rand: rand,
    start: function (onUser) {
      tell = onUser;
      if (auth) return auth.authStateReady().then(function () { var u = auth.currentUser; tell(u ? { uid: u.uid, email: u.email } : null); });      // 부서원용에 다녀온 경우
      return import('./vendor/firebase.js').then(function (m) {
        F = m; var cfg = window.QT_FIREBASE;
        app = F.initializeApp(cfg, 'qt-manage');
        auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] });
        db = F.getFirestore(app);
        if (cfg.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
        F.onAuthStateChanged(auth, function (u) { tell(u ? { uid: u.uid, email: u.email } : null); });
      }).catch(function (e) { throw why(e); });
    },
    /* 관리자 회원가입. 계정만 만들고, 부서는 found에서 만들어요. */
    signup: function (email, pw) { return run(F.createUserWithEmailAndPassword(auth, email, pw)); },
    /* 새 부서 만들기 j = {code 가입 코드, name 내 이름}. 가입 코드가 맞는지는 서버가 봐요. 부서 번호는 만든 사람의 로그인 번호예요. */
    found: function (j) {
      var u = auth.currentUser;
      return run(F.getDoc(top('pins/222222')).catch(function (e) { throw /permission-denied/.test(e.code) ? fail('wait') : e; }).then(function () {      // 새 규칙이 게시됐는지 먼저 봐요
        var b = F.writeBatch(db);
        b.set(top('signups/' + u.uid), { code: j.code, at: F.serverTimestamp() });
        b.set(top('staff/' + u.uid), { dept: u.uid, role: 'admin', name: j.name, email: u.email, changed: true });
        return b.commit().catch(function (e) { throw /permission-denied/.test(e.code) ? fail('gate') : e; });
      }));
    },
    login: function (email, pw) { return run(F.signInWithEmailAndPassword(auth, email, pw)); },
    logout: function () { return F.signOut(auth); },
    reset: function (email) { return run(F.sendPasswordResetEmail(auth, email)); },
    me: function () { return run(F.getDoc(top('staff/' + auth.currentUser.uid)).then(function (d) { var v = d.exists() ? d.data() : null; dept = v && v.dept || ''; return v; })); },
    /* 지금 비밀번호를 한 번 더 확인하고 바꿔요. 처음이면 '바꿨음'까지 남겨야 자료가 열려요. */
    password: function (now, next, first) {
      var u = auth.currentUser;
      return run(F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, now)).then(function () { return F.updatePassword(u, next); })
        .then(function () { return first ? F.updateDoc(top('staff/' + u.uid), { changed: true }) : null; }));
    },
    club: function () { return run(Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) { return { main: r[0].data() || null, people: (r[1].data() || {}).people || null }; })); },
    /* 관리자가 처음 들어왔을 때 기본값과 입장 코드를 만들어요. 끊겼다가 다시 들어와도 빠진 것만 채워요. */
    begin: function (main) {
      return run(F.getDoc(at('secret/join')).then(function (d) { return d.exists() ? null : window.QTSides.admin.setCode(null); }).then(function () {
        return F.getDoc(at('club/roster')).then(function (d) { return d.exists() ? null : F.setDoc(at('club/roster'), { people: {} }); });
      }).then(function () { return F.setDoc(at('club/main'), main); }));
    },
    saveMain: function (part) { return run(F.setDoc(at('club/main'), part, { merge: true })); },
    setOff: function (d, v, late) {
      var b = F.writeBatch(db); b.update(at('club/main'), new F.FieldPath('off', d), v == null ? F.deleteField() : v);
      if (late) b.set(at('late/' + rand(16)), { pid: '', date: d, what: 'plan', at: F.serverTimestamp() });
      return run(b.commit());
    },
    /* 한 주만 다른 마감. n = 그 주 첫날 0시부터 몇 분, null이면 기본값으로 */
    setDue: function (k, n) { return run(F.updateDoc(at('club/main'), new F.FieldPath('duex', String(k)), n == null ? F.deleteField() : n)); },
    late: function (a, b) { return run(all('late', F.where('date', '>=', a), F.where('date', '<=', b)).then(function (l) { l.forEach(function (x) { x.at = time(x.at); }); return l.sort(function (x, y) { return x.at - y.at; }); })); },
    savePeople: function (list) {      // [[번호, {g,n,x,s,o} 또는 null]]
      var args = []; list.forEach(function (x) { args.push(new F.FieldPath('people', x[0]), x[1] || F.deleteField()); });
      return run(F.updateDoc.apply(null, [at('club/roster')].concat(args)));
    },
    code: function () { return run(F.getDoc(at('secret/join')).then(function (d) { return d.data().code; })); },
    /* 새 입장 코드. 부서마다 달라야 해서 저절로 만들고, 다른 부서와 겹치면 한 번 더 만들어요. old = 지금 코드 */
    setCode: function (old, n) {
      var c = newPin(), b = F.writeBatch(db);
      if (old) b.delete(top('pins/' + old));
      b.set(at('secret/join'), { code: c }); b.set(top('pins/' + c), { dept: dept });
      return run(b.commit().then(function () { return c; }, function (e) { if ((n || 0) < 3 && /permission-denied/.test(e.code)) return window.QTSides.admin.setCode(old, (n || 0) + 1); throw e; }));
    },
    marks: function (yms) { return run(Promise.all(yms.map(function (ym) { return all('marks', F.where('ym', '==', ym)); }))); },
    claims: function () { return run(all('claims').then(function (a) { var o = {}; a.forEach(function (c) { o[c.id] = c.uids || []; }); return o; })); },
    trust: function (pid, uids) { return run(F.setDoc(at('claims/' + pid), { uids: uids })); },
    entries: function (pid, d) {
      return run(all('entries', F.where('pid', '==', pid), F.where('date', '==', d)).then(function (a) {
        a.forEach(function (e) { e.at = time(e.at); e.first = time(e.first) || e.at; });
        return a.sort(function (x, y) { return y.at - x.at; });
      }));
    },
    range: function (a, b) { return run(all('entries', F.where('date', '>=', a), F.where('date', '<=', b)).then(function (l) { l.forEach(function (e) { e.at = time(e.at); e.first = time(e.first) || e.at; }); return l; }), 60000); },
    photos: function (entry) { return run(all('photos', F.where('entry', '==', entry)).then(function (a) { return a.sort(function (x, y) { return x.n - y.n; }).map(function (p) { return { id: p.id, n: p.n, w: p.w, h: p.h, bytes: p.data.toUint8Array() }; }); }), 60000); },
    monthPhotos: function (ym) { return run(all('photos', F.where('date', '>=', ym + '-01'), F.where('date', '<=', S.monthEnd(ym))).then(function (a) { return a.map(function (p) { return { id: p.id, entry: p.entry, pid: p.pid, date: p.date, n: p.n, bytes: p.data.toUint8Array() }; }); }), 120000); },
    /* 사진이 쓰는 자리 {n 장, b 바이트}. 사진을 읽지 않고 서버가 세어 줘요(천 장마다 읽기 1번). */
    room: function () { return run(F.getAggregate(F.collection(db, 'depts/' + dept + '/photos'), { n: F.count(), b: F.sum('b') }).then(function (s) { var v = s.data(); return { n: v.n || 0, b: v.b || 0 }; })); },
    /* 달마다 사진 몇 장인지 {'2026-12': 31} */
    space: function (yms) {
      return run(Promise.all(yms.map(function (y) { return F.getAggregate(F.query(F.collection(db, 'depts/' + dept + '/photos'), F.where('date', '>=', y + '-01'), F.where('date', '<=', S.monthEnd(y))), { n: F.count() }); })).then(function (r) { var o = {}; r.forEach(function (x, i) { if (x.data().n) o[yms[i]] = x.data().n; }); return o; }));
    },
    /* 대신 올리기. o.late = 마감 뒤에 올리는 것('add' 새로, 'edit' 고침)이면 관리자만 보는 자취를 남겨요. o = {pid, date, title, passage, text, photos:[{bytes,w,h}], from: 이미 있던 사진 수} */
    put: function (o, step) {
      var key = o.pid + '_' + o.date, id = 'adm_' + key, ym = o.date.slice(0, 7), k = o.from || 0, q = Promise.resolve();
      (o.photos || []).forEach(function (p, i) {
        q = q.then(function () { return run(F.setDoc(at('photos/' + id + '_' + rand(8)), { entry: id, uid: 'adm', pid: o.pid, date: o.date, n: k + i, data: F.Bytes.fromUint8Array(p.bytes), b: p.bytes.length, w: p.w, h: p.h, at: F.serverTimestamp() }), 90000); })
          .then(function () { if (step) step(); });
      });
      return q.then(function () {
        var b = F.writeBatch(db), day = {}; day[o.date.slice(8)] = true;
        b.set(at('entries/' + id), { uid: 'adm', key: key, pid: o.pid, date: o.date, title: o.title || '', passage: o.passage || '', text: o.text || '', photos: k + (o.photos || []).length, at: F.serverTimestamp(), first: F.serverTimestamp() });
        b.set(at('marks/' + o.pid + '_' + ym + '_adm'), { uid: 'adm', pid: o.pid, ym: ym, d: day, at: F.serverTimestamp() }, { merge: true });
        if (o.late) b.set(at('late/' + rand(16)), { pid: o.pid, date: o.date, what: o.late, at: F.serverTimestamp() });
        return run(b.commit());
      });
    },
    /* 큐티 한 편 지우기. last = 그날 이 기기에서 낸 마지막 큐티면 '냄' 표시도 지워요. late = 마감 뒤면 true */
    remove: function (e, last, late) {
      var ym = e.date.slice(0, 7), mk = at('marks/' + e.pid + '_' + ym + '_' + e.uid);
      return (e.photos ? window.QTSides.admin.photos(e.id) : Promise.resolve([])).then(function (ph) {
        var b = F.writeBatch(db);
        ph.forEach(function (p) { b.delete(at('photos/' + p.id)); });
        b.delete(at('entries/' + e.id));
        if (late) b.set(at('late/' + rand(16)), { pid: e.pid, date: e.date, what: 'del', at: F.serverTimestamp() });
        return run(b.commit());
      }).then(function () { return last ? run(F.updateDoc(mk, new F.FieldPath('d', e.date.slice(8)), F.deleteField(), 'at', F.serverTimestamp())).catch(function () { }) : null; });
    },
    /* 한 달 사진만 지우기. 큐티와 '냄' 기록은 그대로 남아요. */
    dropPhotos: function (ym, list, step) {
      var q = Promise.resolve();
      for (var i = 0; i < list.length; i += 100) (function (part) {
        q = q.then(function () {
          var b = F.writeBatch(db);
          part.forEach(function (p) { b.delete(at('photos/' + p.id)); });
          return run(b.commit(), 60000).then(function () { if (step) step(part.length); });
        });
      })(list.slice(i, i + 100));
      return q;
    },
    staff: function () { return run(all('staff', F.where('dept', '==', dept))); },
    /* 볼 사람 계정 만들기. 관리자의 로그인이 바뀌지 않게 따로 연 자리에서 만들고 바로 닫아요. */
    addViewer: function (name, email, pw) {
      var side = F.initializeApp(window.QT_FIREBASE, 'qt-side-' + rand(6)), sa = F.initializeAuth(side, { persistence: F.inMemoryPersistence });
      if (window.QT_FIREBASE.emulator) F.connectAuthEmulator(sa, 'http://127.0.0.1:9099', { disableWarnings: true });
      return run(F.createUserWithEmailAndPassword(sa, email, pw).then(function (c) {
        return F.setDoc(top('staff/' + c.user.uid), { dept: dept, role: 'viewer', name: name, email: email, changed: false });
      })).then(function (v) { F.deleteApp(side); return v; }, function (e) { F.deleteApp(side); throw e; });
    },
    setViewer: function (uid, on) { return run(F.updateDoc(top('staff/' + uid), { off: !on })); }
  };
})();
