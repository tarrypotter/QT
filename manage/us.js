/* 부서원용(manage/?us)이 파이어베이스와 주고받는 부분. 입장 코드를 넣고 이름을 고르면 큐티를 내고 우리 부서 현황을 봐요.
   - 로그인 화면 없이 기기마다 이름 없는 번호(익명 로그인)를 하나 받아요. 관리자용 로그인(data.js)과 섞이지 않게 이름을 따로 써요.
   - 무엇을 할 수 있는지는 submit-firebase/firestore.rules가 서버에서 정해요. 여기 코드는 부탁만 해요.
   - 다른 사람 것은 '냄' 기록만 읽어요. 큐티 글과 사진은 이 기기에서 낸 것만 다시 볼 수 있어요.
   - 하루 읽기 양을 아끼려고 받은 기록은 이 기기에 두고, 그 뒤에 바뀐 것만 새로 받아요. */
(function () {
  'use strict';
  var F, auth, db, ready = null, me = null, next = null, tell, again = false, shown = true, box = null, KEY = 'qt-us-marks', MINE = 'qt-us';
  function saved() { try { var v = JSON.parse(localStorage.getItem(MINE)); return v && v.did && v.code && v.pid ? v : null; } catch (e) { return null; } }
  function save(v) { try { if (v) localStorage.setItem(MINE, JSON.stringify(v)); else { localStorage.removeItem(MINE); localStorage.removeItem(KEY); } } catch (e) { } }
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function why(e) { var c = String(e && e.code || ''); return /permission-denied/.test(c) ? fail('denied') : /resource-exhausted|quota|too-many-requests/.test(c) ? fail('full') : /^[a-z]+$/.test(c) ? e : fail('net'); }
  function start() {
    if (ready) return ready;
    ready = import('./vendor/firebase.js').then(function (m) {
      F = m; var cfg = window.QT_FIREBASE, app = F.initializeApp(cfg, 'qt-submit');
      auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] });
      db = F.getFirestore(app);
      if (cfg.emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8085); }
      return auth.authStateReady();
    }).then(function () { return auth.currentUser || F.signInAnonymously(auth); }).then(function () { return auth.currentUser.uid; });
    ready.catch(function () { ready = null; });
    return ready;
  }
  function run(fn, ms) {
    var timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(fail('net')); }, ms || 30000); });
    return Promise.race([start().then(fn), late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw why(e); });
  }
  function at(p, did) { return F.doc(db, 'depts/' + (did || me.did) + '/' + p); }
  function list(name) { return F.getDocs(F.query.apply(null, [F.collection(db, 'depts/' + me.did + '/' + name)].concat([].slice.call(arguments, 1)))); }
  function names(did) {
    return Promise.all([F.getDoc(at('club/main', did)), F.getDoc(at('club/roster', did))]).then(function (r) {
      var m = r[0].data() || {}, p = (r[1].data() || {}).people || {};
      return { main: { dept: m.dept || '', unit: m.unit || '기수' }, people: Object.keys(p).filter(function (id) { return !p[id].e; }).map(function (id) { var x = p[id]; return { id: id, g: x.g, n: x.n + (x.x ? ' (' + x.x + ')' : ''), o: x.o || 0 }; })
        .sort(function (a, b) { return (parseInt(a.g, 10) || 999) - (parseInt(b.g, 10) || 999) || a.o - b.o || a.n.localeCompare(b.n, 'ko'); }) };
    });
  }
  /* 입장 코드로 부서를 찾고, 이 기기를 그 부서에 적어요. 틀리면 서버가 막아요. */
  function join(code, uid) {
    return F.getDoc(F.doc(db, 'pins/' + code)).catch(function (e) { throw /permission-denied/.test(e.code) ? fail('wait') : e; }).then(function (d) {
      if (!d.exists()) throw fail('code');
      var did = d.data().dept;
      return F.setDoc(at('members/' + uid, did), { code: code, at: F.serverTimestamp() }).catch(function (e) { throw /permission-denied/.test(e.code) ? fail('code') : e; }).then(function () { return did; });
    });
  }
  function pick(did, code, pid, uid) {
    return F.setDoc(at('members/' + uid, did), { code: code, pid: pid, at: F.serverTimestamp() }).then(function () { return F.setDoc(at('claims/' + pid, did), { uids: [uid] }).catch(function () { }); });     // 이미 있으면 그대로 둬요
  }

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
  function read() {
    return run(function () {
      return Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) {
        var main = r[0].data() || null, people = (r[1].data() || {}).people || {};
        shown = !main || main.show !== false;
        if (!shown) { var one = {}; if (people[me.pid]) one[me.pid] = people[me.pid]; people = one; }
        return { main: main, people: people };
      });
    });
  }
  window.QTSides = window.QTSides || {};
  window.QTSides.us = {
    us: true,
    start: function (onUser) {
      tell = onUser; me = saved(); again = false;
      if (!me) { onUser(null); return Promise.resolve(); }
      return run(function () { }).then(function () { onUser({ uid: 'us' }); });
    },
    code: function () { return me ? me.code : ''; },
    /* 코드가 맞으면 명단을 받아요. 이름을 고를 때까지는 아무것도 적어 두지 않아요. */
    join: function (code) { return run(function (uid) { return join(code, uid).then(function (did) { next = { did: did, code: code }; return names(did); }); }); },
    names: function () { return run(function () { next = { did: me.did, code: me.code }; return names(me.did); }); },
    /* 다른 기기가 이미 쓰는 이름인지 */
    taken: function (pid) { return run(function (uid) { return F.getDoc(at('claims/' + pid, next.did)).then(function (d) { return d.exists() && (d.data().uids || []).indexOf(uid) < 0; }); }); },
    pick: function (p) {
      return run(function (uid) { return pick(next.did, next.code, p.id, uid); }).then(function () { me = { did: next.did, code: next.code, pid: p.id }; save(me); again = false; tell({ uid: 'us' }); });
    },
    leave: function () { save(null); me = next = box = null; tell(null); },
    me: function () { return Promise.resolve({ role: 'member', changed: true, pid: me.pid }); },
    /* 브라우저가 이름 없는 로그인을 지웠으면, 적어 둔 입장 코드로 한 번 다시 들어가 봐요. 코드가 바뀐 거면 그대로 막혀요. */
    club: function () {
      return read().catch(function (e) {
        if (e.code !== 'denied' || again) throw e;
        again = true;
        return run(function (uid) { return join(me.code, uid).then(function () { return pick(me.did, me.code, me.pid, uid); }); }).then(read, function (x) { throw x.code === 'code' ? e : x; });
      });
    },
    marks: function (yms) {
      load();
      var old = box.t, miss = yms.filter(function (y) { return !old || !box.yms[y]; });      // 받은 기록이 하나도 없으면 '바뀐 것만'을 물을 수 없어서 달째로 받아요
      return run(function () {
        if (!shown) return list('marks', F.where('pid', '==', me.pid)).then(function (s) { box.docs = {}; yms.forEach(function (y) { box.yms[y] = 1; }); take(s); });
        return (old ? list('marks', F.where('at', '>', new Date(old - 60000))).then(take) : Promise.resolve()).then(function () {
          if (!miss.length) return;
          miss.forEach(function (y) { box.yms[y] = 1; });
          return list('marks', F.where('ym', 'in', miss)).then(take, function (e) { miss.forEach(function (y) { delete box.yms[y]; }); throw e; });
        });
      }).then(function () {
        keep();
        return yms.map(function (ym) { return Object.keys(box.docs).map(function (k) { return box.docs[k]; }).filter(function (k) { return k.ym === ym; }); });
      }, function (e) { if (e.code === 'denied') { box = null; try { localStorage.removeItem(KEY); } catch (x) { } } throw e; });
    },
    /* 이 기기에서 그날 낸 큐티 {text, photos: [{bytes, w, h}]}. 없으면 null */
    own: function (date) {
      return run(function (uid) {
        var key = me.pid + '_' + date;
        return list('entries', F.where('uid', '==', uid), F.where('key', '==', key)).then(function (s) {
          if (!s.docs.length) return null;
          var v = s.docs[0].data();
          return (v.photos ? list('photos', F.where('uid', '==', uid), F.where('entry', '==', uid + '_' + key)) : Promise.resolve({ docs: [] })).then(function (p) {
            return { text: v.text || '', photos: p.docs.map(function (x) { return x.data(); }).sort(function (a, b) { return a.n - b.n; }).map(function (x) { return { bytes: x.data.toUint8Array(), w: x.w, h: x.h }; }) };
          });
        });
      }, 60000);
    },
    /* 큐티 내기 o = {date, text, photos: [{bytes, w, h}], had 전에 이 기기에서 낸 사진 수(처음이면 null)}. 같은 날 다시 내면 그날 것이 바뀌어요.
       사진을 먼저 올리고 글과 '냄'을 한 묶음으로 남겨요. 그래서 사진을 올리다 끊기면 '냄'이 되지 않아요. */
    turnIn: function (o, step) {
      var key = me.pid + '_' + o.date, pid = me.pid, k = o.photos.length, q = Promise.resolve();
      o.photos.forEach(function (p, i) {
        q = q.then(function () { return run(function (uid) { return F.setDoc(at('photos/' + uid + '_' + key + '_' + i), { entry: uid + '_' + key, uid: uid, pid: pid, date: o.date, n: i, data: F.Bytes.fromUint8Array(p.bytes), b: p.bytes.length, w: p.w, h: p.h, at: F.serverTimestamp() }); }, 90000); }).then(function () { if (step) step(i + 1); });
      });
      return q.then(function () {
        return run(function (uid) {
          var ym = o.date.slice(0, 7), dd = o.date.slice(8), day = {}, body = { uid: uid, key: key, pid: pid, date: o.date, title: '', passage: '', text: o.text, photos: k, at: F.serverTimestamp() };
          day[dd] = true;
          function commit(old) {
            var b = F.writeBatch(db), e = at('entries/' + uid + '_' + key);
            if (old) b.update(e, body); else b.set(e, Object.assign({ first: F.serverTimestamp() }, body));
            b.set(at('marks/' + pid + '_' + ym + '_' + uid), { uid: uid, pid: pid, ym: ym, d: day, last: dd, at: F.serverTimestamp() }, { merge: true });
            return b.commit();
          }
          // 관리자가 지웠거나(다시 새로), 이 기기가 전에 낸 것을 모르는 경우(고치기)에는 반대로 한 번 더 해 봐요.
          return commit(o.had != null).catch(function (e) { if (!/not-found|permission-denied/.test(e.code)) throw e; return commit(o.had == null).catch(function () { throw e; }); }).then(function () {
            var gone = []; for (var i = k; i < (o.had || 0); i++) gone.push(F.deleteDoc(at('photos/' + uid + '_' + key + '_' + i)).catch(function () { }));
            return Promise.all(gone);
          });
        });
      });
    }
  };
})();
