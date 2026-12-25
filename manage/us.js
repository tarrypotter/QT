/* 부서원용(manage/?us). 부서 PIN을 넣고 이름을 고르면 우리 부서 현황이 보여요. 큐티노트와 같은 이름 없는 로그인(js/submit-api.js)과
   같은 기록(qtlife.submit)을 써서, 한쪽에서 PIN을 넣으면 같은 브라우저의 다른 쪽에서도 바로 이어져요.
   '냄' 기록만 읽고 큐티 글은 읽지 않아요(규칙도 막아요). 하루 읽기 양을 아끼려고 받은 기록은 이 기기에 두고, 그 뒤에 바뀐 것만 새로 받아요. */
(function () {
  'use strict';
  var F, db, Q = window.QTSubmit, me = null, next = null, tell, again = false, shown = true, box = null, KEY = 'qt-us-marks', MINE = 'qtlife.submit';
  function saved() { try { var v = JSON.parse(localStorage.getItem(MINE)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function save(v) { try { localStorage.setItem(MINE, JSON.stringify(v)); } catch (e) { } }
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
  function open() { return Q.open().then(function (o) { F = o.F; db = o.db; }); }
  function read() {
    return run(Promise.all([F.getDoc(at('club/main')), F.getDoc(at('club/roster'))]).then(function (r) {
      var main = r[0].data() || null, people = (r[1].data() || {}).people || {};
      shown = !main || main.show !== false;
      if (!shown) { var one = {}; if (people[me.pid]) one[me.pid] = people[me.pid]; people = one; }
      return { main: main, people: people };
    }));
  }
  window.QTSides = window.QTSides || {};
  window.QTSides.us = {
    us: true,
    start: function (onUser) {
      tell = onUser; var v = saved(); again = false;
      me = v.did && v.code && v.who ? { did: v.did, code: v.code, pid: v.who.id } : null;
      Q.use(v.did);
      if (!me) { onUser(null); return Promise.resolve(); }
      return open().then(function () { onUser({ uid: 'us' }); });
    },
    code: function () { return me ? me.code : ''; },
    /* PIN이 맞으면 명단을 받아요. 이름을 고를 때까지는 아무것도 적어 두지 않아요. */
    join: function (pin) { return Q.join(pin).then(function (c) { next = { did: c.did, code: pin, main: c.main }; return c; }); },
    names: function () { return Q.names().then(function (c) { next = { did: me.did, code: me.code, main: c.main }; return c; }); },
    taken: function (pid) { return Q.taken(pid); },
    pick: function (p) {
      return Q.pick(next.code, p.id).then(function () {
        var v = Object.assign({ sent: saved().sent || {} }, next.main, { did: next.did, code: next.code, who: { id: p.id, g: p.g, n: p.n } });
        save(v); me = { did: v.did, code: v.code, pid: p.id }; again = false;
        return open();
      }).then(function () { tell({ uid: 'us' }); });
    },
    leave: function () { save({ sent: saved().sent || {} }); me = next = box = null; Q.use(''); try { localStorage.removeItem(KEY); } catch (e) { } tell(null); },
    me: function () { return Promise.resolve({ role: 'member', changed: true, pid: me.pid }); },
    /* 브라우저가 이름 없는 로그인을 지웠으면, 적어 둔 PIN으로 한 번 다시 들어가 봐요. PIN이 바뀐 거면 그대로 막혀요. */
    club: function () {
      return read().catch(function (e) {
        if (e.code !== 'denied' || again) throw e;
        again = true;
        return Q.join(me.code).then(function () { return Q.pick(me.code, me.pid); }).then(read, function (x) { throw x.code === 'code' ? e : x; });
      });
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
