/* 큐티 제출의 밑바탕(2.0.0). 로그인 화면이 없어서, 이 기기가 '나'를 기억해요.
   - 나: 이름과 직분. 들어간 부서마다 내 번호(pid)와 열쇠(k)가 따로 있고, 모두 이 기기의 qt-my에만 있어요.
   - 서버에는 기기마다 이름 없는 번호(익명 로그인)로 이어져요. 기기를 바꾸거나 기록을 지우면 번호가 달라지지만, 백업에 든 열쇠로 다시 같은 사람이 돼요.
   - 관리자인지 부서원인지는 부서마다 서버가 정해요(depts/{부서}/admins). 여기 적힌 role은 화면에 보여 주려고 적어 둔 것뿐이에요.
   - 무엇을 할 수 있는지는 submit-firebase/firestore.rules가 정해요. 여기 코드는 부탁만 해요. */
(function () {
  'use strict';
  var F, auth, db, ready = null, S = window.QTStats, MY = 'qt-my', VK = 'qt-my-vault', QTV = 'qtlife.vault', VAULT = 'https://qt-vault.albajangbu-xh16.workers.dev', NOTE = 'qt-submit-backup';
  var TITLES = ['전도사', '간사', '교사', '기수장', '성도'], box = read(MY), hear = function () { };
  function read(k) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
  function write(k, v) { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); return true; } catch (e) { return false; } }
  if (!box || !box.n || !Array.isArray(box.depts)) box = null;
  function fail(code) { var e = new Error(code); e.code = code; return e; }
  function why(e) { var c = String(e && e.code || ''); return /permission-denied/.test(c) ? fail('denied') : /resource-exhausted|quota|too-many-requests/.test(c) ? fail('full') : /^[a-z]+$/.test(c) ? e : fail('net'); }
  function denied(e) { return /permission-denied|^denied$/.test(e && e.code); }
  function rand(n) { var a = '23456789abcdefghjkmnpqrstuvwxyz', b = crypto.getRandomValues(new Uint8Array(n * 2)), s = ''; for (var i = 0; s.length < n; i++) { if (i >= b.length) { b = crypto.getRandomValues(b); i = 0; } if (b[i] < 248) s += a[b[i] % 31]; } return s; }
  function print(k) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)).then(function (d) { return [].map.call(new Uint8Array(d), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }); }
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
  /* fn(uid)을 돌리고, 오래 걸리면 끊고, 잘못된 까닭을 우리 말로 바꿔요 */
  function run(fn, ms) {
    var timer, late = new Promise(function (_, no) { timer = setTimeout(function () { no(fail('net')); }, ms || 30000); });
    return Promise.race([start().then(fn), late]).then(function (v) { clearTimeout(timer); return v; }, function (e) { clearTimeout(timer); throw why(e); });
  }
  function top(p) { return F.doc(db, p); }
  function at(p, did) { return F.doc(db, 'depts/' + (did || box.cur) + '/' + p); }
  function now() { return new Date().toISOString(); }

  /* ---------- 내 부서 목록 ---------- */
  function rec(did) { return box && box.depts.filter(function (x) { return x.did === (did || box.cur); })[0] || null; }
  function live() { return box ? box.depts.filter(function (x) { return !x.out; }) : []; }
  function save(quiet) { if (box) box.up = now(); var ok = write(MY, box); if (!quiet) hear(); return ok; }
  function put(v) {      // 부서 하나를 적거나 고쳐요. 목록이나 역할이 달라졌을 때만 백업도 새로 해요
    var o = rec(v.did), was = o && [o.pid, o.k, o.role, o.code, o.out, o.n, o.g].join(); if (!o) box.depts.push(o = { did: v.did, since: now() });
    Object.keys(v).forEach(function (k) { o[k] = v[k]; }); if (was === [o.pid, o.k, o.role, o.code, o.out, o.n, o.g].join()) { write(MY, box); return o; }
    o.up = now(); save(); return o;
  }
  /* 이 기기를 그 부서의 나로 적어요. 열쇠가 맞아야 서버가 받아요. */
  function sign(r, uid) { return F.setDoc(at('members/' + uid, r.did), { code: r.code || '', pid: r.pid, k: r.k, at: F.serverTimestamp() }); }
  function names(did) {
    return Promise.all([F.getDoc(at('club/main', did)), F.getDoc(at('club/roster', did))]).then(function (r) {
      var m = r[0].data() || {}, p = (r[1].data() || {}).people || {}, l = Object.keys(p).map(function (id) { var x = p[id]; return { id: id, g: x.g, n: x.n, x: x.x || '', s: x.s || '', o: x.o || 0, t: x.t || '', e: x.e }; });
      return { did: did, first: m.first == null ? 3 : m.first, main: { dept: m.dept || '', unit: m.unit || '기수' }, people: l.filter(function (x) { return !x.e; }), gone: l.filter(function (x) { return x.e; }) };
    });
  }
  function grams(t) { t = t.normalize('NFC').toLowerCase().replace(/\s+/g, ''); var o = {}; for (var i = 0; i < t.length; i++) { o[t[i]] = 1; if (i + 1 < t.length) o[t.slice(i, i + 2)] = 1; } return Object.keys(o).slice(0, 110); }
  function flat(t) { return String(t || '').normalize('NFC').toLowerCase().replace(/\s+/g, ''); }

  /* ---------- 백업 ---------- */
  function pack() { return { app: 'qt-submit', v: 1, savedAt: now(), me: { n: box.n, t: box.t, up: box.meUp || '' }, depts: box.depts.map(function (x) { return { did: x.did, dept: x.dept || '', pid: x.pid, k: x.k, code: x.code || '', role: x.role || '', n: x.n || '', g: x.g || '', x: x.x || '', since: x.since || '', up: x.up || '', out: !!x.out }; }) }; }
  function good(o) { return o && o.app === 'qt-submit' && o.me && typeof o.me.n === 'string' && o.me.n && Array.isArray(o.depts); }
  /* 백업을 이 기기 것과 합쳐요. 같은 부서가 양쪽에 있으면 관리자인 쪽, 그다음 먼저 들어간 쪽이 진짜 나예요(낸 기록이 거기 있어요). 돌려주는 값은 새로 생긴 부서 수 */
  function merge(o) {
    if (!good(o)) throw fail('file');
    var k = 0, s = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }; if (!box) box = { v: 1, n: '', t: '', depts: [], cur: '', meUp: '' };
    if (!box.n || (o.me.up || '') > (box.meUp || '')) { box.n = s(o.me.n, 20); box.t = TITLES.indexOf(o.me.t) < 0 ? '성도' : o.me.t; box.meUp = s(o.me.up, 30); }
    o.depts.forEach(function (d) {
      if (!d || !/^[\w-]{10,60}$/.test(d.did) || !/^[\w-]{1,60}$/.test(d.pid) || !/^\w{16,64}$/.test(d.k)) return;
      var v = { did: d.did, dept: s(d.dept, 20), pid: d.pid, k: d.k, code: s(d.code, 6), role: s(d.role, 8), n: s(d.n, 20), g: s(d.g, 12), x: s(d.x, 12), since: s(d.since, 30), up: s(d.up, 30), out: !!d.out }, m = rec(d.did);
      if (!m) { box.depts.push(v); if (!v.out) k++; return; }
      if (m.pid === v.pid && m.k === v.k) { if (v.up > (m.up || '')) Object.assign(m, v); return; }
      var a = m.role === 'admin', b = v.role === 'admin'; if (b && !a || a === b && v.since < (m.since || '')) { if (m.out) k++; Object.assign(m, v, { out: false, view: '' }); }
    });
    if (!rec() || rec().out) box.cur = (live()[0] || {}).did || '';
    write(MY, box); return k;
  }
  var vt = read(VK), busy = null, later;       // vt = {code, since 마지막으로 받은 때, at 마지막으로 저장한 때, up 그때의 내 목록, err}
  function call(path, body) {
    return fetch(VAULT + path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.ok) throw fail(d.error === 'unknown_code' ? 'vcode' : d.error === 'vault_full' ? 'vfull' : 'net'); return d; }); }, function () { throw fail('net'); });
  }
  function keep(v) { vt = v; write(VK, v); }
  /* 보관함에서 받아 합치고, 다르면 올려요. 큐티노트와 같은 보관함을 써도 서로 섞이지 않아요(큐티노트는 이 종류를 건너뛰어요). */
  function sync() {
    if (!vt) return Promise.resolve(0); if (busy) return busy.then(sync, sync);
    var code = vt.code, got = 0;
    var pull = function (from) { return call('/vault/sync', { code: code, since: from }).then(function (d) { return d.more ? pull(d.now).then(function (e) { e.notes = d.notes.concat(e.notes); return e; }) : d; }); };
    busy = pull(vt.since || 0).then(function (d) {
      d.notes.forEach(function (x) { if (x.id === NOTE && x.note && good(x.note.data)) got = merge(x.note.data); });
      var since = d.now; if (!box || vt.up === box.up) return since;
      var up = box.up || (box.up = now());
      return call('/vault/sync', { code: code, since: Date.now() + 6e5, notes: [{ id: NOTE, kind: 'presentation', updatedAt: now(), data: pack() }] }).then(function () { if (vt && vt.code === code) { vt.up = up; vt.at = now(); } return since; });
    }).then(function (since) { busy = null; if (vt && vt.code === code) { vt.since = since; vt.err = ''; keep(vt); } return got; }, function (e) { busy = null; if (vt && vt.code === code) { vt.err = e.code; keep(vt); } throw e; });
    return busy;
  }
  function tidy(c) { var s = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); if (s.indexOf('QT') === 0 && s.length === 14) s = s.slice(2); return s.length === 12 ? 'QT-' + s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8) : ''; }

  window.QTNet = {
    TITLES: TITLES, rand: rand, run: run, fail: fail, denied: denied, at: at, top: top, F: function () { return F; }, db: function () { return db; }, print: print, rec: rec, put: put, names: names, grams: grams,
    onChange: function (f) { hear = function () { f(); if (vt) { clearTimeout(later); later = setTimeout(function () { sync().then(f, f); }, 1500); } }; },
    me: function () { return box ? { n: box.n, t: box.t } : null; },
    setMe: function (n, t) { if (!box) box = { v: 1, depts: [], cur: '' }; box.n = n; box.t = t; box.meUp = now(); return save(); },
    depts: live, cur: function () { return rec() && !rec().out ? box.cur : ''; },
    use: function (did) { box.cur = did; write(MY, box); },
    /* 목록 순서. 나온 부서는 뒤에 그대로 둬요 */
    sort: function (ids) { var i = function (x) { var k = ids.indexOf(x.did); return k < 0 ? 999 : k; }; box.depts.sort(function (a, b) { return i(a) - i(b); }); return save(); },

    /* ---------- 부서 찾기, 만들기, 들어가기 ---------- */
    search: function (q) {
      q = flat(q); if (!q) return Promise.resolve([]);
      return run(function () { return F.getDocs(F.query(F.collection(db, 'rooms'), F.where('q', 'array-contains', q.slice(0, 2)), F.limit(50))); }).then(function (s) {
        return s.docs.map(function (d) { var v = d.data(); return { did: d.id, name: v.name, place: v.place || '' }; }).filter(function (x) { return flat(x.name + x.place).indexOf(q) >= 0 || flat(x.place + x.name).indexOf(q) >= 0; }).sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
      });
    },
    /* 새 부서. 만든 사람이 관리자예요. 첫 묶음에서 부서의 뼈대를, 그다음 관리자로서 나머지를 적어요(begin). */
    found: function (o, n) {
      var did = rand(20), k = rand(32), code = rand(6).toUpperCase();
      return run(function (uid) {
        return Promise.all([print(k), F.getDoc(top('makers/' + uid)).catch(function (e) { throw denied(e) ? fail('rule') : e; })]).then(function (r) {      // 방금 하나 만들었으면 서버가 10초를 기다리게 해요
          var t = r[1].exists() && r[1].data().at, w = t ? Math.min(10500, 10500 - (Date.now() - t.toMillis())) : 0; return w > 0 ? new Promise(function (ok) { setTimeout(function () { ok(r); }, w); }) : r;
        }).then(function (r) {
          var b = F.writeBatch(db), t = F.serverTimestamp(), pid = 'u' + uid, c = r[1].exists() ? r[1].data().n : 0;
          if (c >= 20) throw fail('many');
          b.set(top('makers/' + uid), { n: c + 1, at: t }); b.set(at('keys/' + pid, did), { h: r[0], at: t }); b.set(at('admins/' + pid, did), { role: 'admin', n: box.n, t: box.t, at: t });
          b.set(at('members/' + uid, did), { code: code, pid: pid, k: k, at: t }); b.set(at('secret/join', did), { code: code }); b.set(top('pins/' + code), { dept: did });
          return b.commit().then(function () { put({ did: did, dept: o.dept, pid: pid, k: k, code: code, role: 'admin', n: box.n, g: '', x: '', view: 'admin' }); box.cur = did; write(MY, box); return did; }, function (e) {
            if (!denied(e)) throw e; if ((n || 0) < 1) return null; throw fail('rule');       // 입장 코드가 우연히 겹쳤거나, 새 규칙이 아직 게시되지 않았거나
          });
        });
      }).then(function (v) { return v || window.QTNet.found(o, 1); });
    },
    /* 입장 코드 확인. did가 있으면 그 부서의 코드인지도 봐요. 전에 들어갔던 부서면 {back: true} */
    join: function (code, did) {
      return run(function (uid) {
        return F.getDoc(top('pins/' + code)).then(function (d) {
          if (!d.exists() || did && d.data().dept !== did) throw fail('code'); var id = d.data().dept, r = rec(id);
          return F.setDoc(at('members/' + uid, id), { code: code, at: F.serverTimestamp() }).catch(function (e) { throw denied(e) ? fail('rule') : e; }).then(function () { return names(id); }).then(function (c) {
            c.code = code; if (!r) return c;
            return sign(Object.assign({}, r, { code: code }), uid).then(function () { put({ did: id, code: code, out: false, dept: c.main.dept || r.dept }); box.cur = id; write(MY, box); c.back = true; return c; }, function (e) { if (!denied(e)) throw e; box.depts.splice(box.depts.indexOf(r), 1); save(); return c; });      // 관리자가 끊은 이름이면 처음부터
          });
        });
      });
    },
    /* 이미 누가 쓰는 이름인지 {번호: true} */
    taken: function (did, ids) { return run(function () { return Promise.all(ids.map(function (id) { return F.getDoc(at('keys/' + id, did)); })).then(function (l) { var o = {}; l.forEach(function (d, i) { if (d.exists()) o[ids[i]] = true; }); return o; }); }); },
    /* 그 부서에 내 이름을 적고 들어가요. v = {g, x, id 관리자가 미리 넣어 둔 이름이면 그 번호}. 명단, 열쇠, 이 기기를 한 묶음으로 적어서 중간에 끊겨도 반쪽이 안 남아요. */
    enlist: function (c, v) {
      var k = rand(32), pid = v.id;
      return run(function (uid) {
        return Promise.all([print(k), F.getDoc(at('club/roster', c.did))]).then(function (r) {
          var p = (r[1].data() || {}).people || {}, i = 0, o = 0, b = F.writeBatch(db), t = F.serverTimestamp(), old = pid && p[pid];
          if (!pid) { pid = 'u' + uid; while (p[pid]) { if (++i > 9) throw fail('crowd'); pid = 'u' + uid + '_' + i; } if (Object.keys(p).length >= 500) throw fail('crowd'); Object.keys(p).forEach(function (q) { if (p[q].g === v.g) o = Math.max(o, (p[q].o || 0) + 1); }); }
          if (!old) b.update(at('club/roster', c.did), new F.FieldPath('people', pid), { g: v.g, n: box.n, x: v.x || '', t: box.t, s: S.weekStart(S.today(), c.first), o: Math.min(o, 1000) }, 'by', pid);
          b.set(at('keys/' + pid, c.did), { h: r[0], at: t }); b.set(at('members/' + uid, c.did), { code: c.code, pid: pid, k: k, at: t });
          return b.commit().catch(function (e) { throw denied(e) ? fail(old ? 'took' : 'rule') : e; }).then(function () {
            put({ did: c.did, dept: c.main.dept, pid: pid, k: k, code: c.code, role: '', n: box.n, g: old ? old.g : v.g, x: old ? old.x || '' : v.x || '', out: false, view: 'us' }); box.cur = c.did; write(MY, box);
          });
        });
      });
    },
    /* 지금 부서를 열어요: 이 기기를 다시 적어야 하면 적고, 서버에 적힌 내 역할을 돌려줘요('admin' | 'viewer' | '') */
    open: function () {
      var r = rec(), ask = function () { return F.getDoc(at('admins/' + r.pid, r.did)).then(function (d) { return d.exists() ? d.data().role : ''; }); };
      return run(function (uid) {
        return ask().catch(function (e) { if (!denied(e)) throw e; return sign(r, uid).catch(function (x) { throw denied(x) ? fail('lost') : x; }).then(ask); });
      }).then(function (role) { if ((r.role || '') !== role) put({ did: r.did, role: role }); return role; });
    },
    /* 이름과 직분을 들어간 모든 부서에 고쳐 적어요. g가 있으면 지금 부서의 기수도. 못 고친 부서 이름을 돌려줘요 */
    spread: function (g) {
      var bad = [], cur = box.cur;
      return live().reduce(function (q, r) {
        return q.then(function () {
          return run(function (uid) {
            return F.getDoc(at('club/roster', r.did)).catch(function (e) { if (!denied(e)) throw e; return sign(r, uid).then(function () { return F.getDoc(at('club/roster', r.did)); }); }).then(function (d) {
              var p = (d.data() || {}).people || {}, m = p[r.pid], jobs = [], w = m && !m.e ? { g: g && r.did === cur ? g : m.g, n: box.n, t: box.t, x: flat(m.n) === flat(box.n) ? m.x || '' : '', s: m.s || '', o: m.o || 0 } : null, n = 2;
              if (w) { while (Object.keys(p).some(function (id) { return id !== r.pid && !p[id].e && p[id].g === w.g && flat(p[id].n) === flat(w.n) && (p[id].x || '') === w.x; })) w.x = String(n++); jobs.push(F.updateDoc(at('club/roster', r.did), new F.FieldPath('people', r.pid), w, 'by', r.pid)); }
              if (r.role) jobs.push(F.setDoc(at('admins/' + r.pid, r.did), { role: r.role, n: box.n, t: box.t, at: F.serverTimestamp() }));
              return Promise.all(jobs).then(function () { put({ did: r.did, n: box.n, g: w ? w.g : r.g || '', x: w ? w.x : '' }); });
            });
          }).catch(function (e) { if (e.code === 'net' || e.code === 'full') throw e; bad.push(r.dept || '부서'); });
        });
      }, Promise.resolve()).then(function () { return bad; });
    },
    /* 부서에서 나가기. 열쇠는 적어 둬서, 같은 부서에 다시 들어오면 그대로 이어져요. */
    leave: function (did) {
      var next; put({ did: did, out: true }); try { localStorage.removeItem('qt-us-marks/' + did); } catch (e) { }
      if (box.cur === did) { next = live()[0]; box.cur = next ? next.did : ''; write(MY, box); }
      return run(function (uid) { return F.deleteDoc(at('members/' + uid, did)); }).catch(function () { });
    },

    /* ---------- 백업과 불러오기 ---------- */
    backup: {
      pack: function () { return JSON.stringify(pack(), null, 2); },
      load: function (text) { var o; try { o = JSON.parse(text); } catch (e) { throw fail('file'); } var k = merge(o); save(); return k; },
      saved: function () { if (box) { box.file = box.up || (box.up = now()); box.fileAt = now(); write(MY, box); } },
      /* 지금 것이 백업돼 있는지: 'vault' 보관함에 저절로, 'file' 파일로 저장함, 'old' 저장한 뒤에 바뀜, '' 없음 */
      state: function () { if (!box) return ''; if (vt && !vt.err && vt.at) return 'vault'; if (!box.fileAt) return vt && vt.at ? 'old' : ''; return box.file === box.up ? 'file' : 'old'; },
      fileAt: function () { return box && box.fileAt || ''; },
      vault: function () { return vt ? { code: vt.code, at: vt.at || '', err: vt.err || '', busy: !!busy } : null; },
      /* 이 기기의 큐티노트가 쓰는 보관함 코드 */
      near: function () { var v = read(QTV); return v && tidy(v.code) || ''; },
      make: function () { return call('/vault/new', {}).then(function (d) { keep({ code: d.code, since: 0 }); return sync(); }); },
      /* 가진 코드로 잇기. 먼저 있는 코드인지 봐요 */
      link: function (c) { c = tidy(c); if (!c) return Promise.reject(fail('vshape')); return call('/vault/sync', { code: c, since: Date.now() + 6e5 }).then(function () { keep({ code: c, since: 0 }); return sync(); }); },
      sync: sync,
      unlink: function () { keep(null); },
      /* 큐티노트에서 새 코드로 바꿨으면 따라가요 */
      follow: function () { var n = this.near(); if (vt && vt.err === 'vcode' && n && n !== vt.code) return this.link(n); return sync(); }
    },
    /* 이 기기에서 나를 지워요. 서버의 기록은 그대로예요. */
    forget: function () { box = null; keep(null); try { Object.keys(localStorage).forEach(function (k) { if (k === MY || /^qt-us/.test(k) || k === 'qt-manage-side' || k === 'qt-manage-who' || k === 'qt-manual' || k === 'qt-notice') localStorage.removeItem(k); }); } catch (e) { } }
  };
  window.addEventListener('storage', function (e) { if (e.key === MY && e.newValue) { var v = read(MY); if (v && v.n) box = v; } });      // 다른 창에서 바꾼 것 따라가기
})();
