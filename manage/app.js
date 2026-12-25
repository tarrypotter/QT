/* 큐티 제출 화면. 관리자용(?admin)과 부서원용(?us)이 한 화면이에요. 계산은 stats.js, 서버는 data.js(관리자용)와 us.js(부서원용), 그림 저장은 poster.js. 두 겉모습(night 불 켜진 창, chart 성경읽기표)은 manage.css가 바꿔요. */
(function () {
  'use strict';
  var S = window.QTStats, D = null, Fi = window.QTFiles, st = { marks: {}, claims: null, me: null, user: null, box: {} };
  var $ = function (q, r) { return (r || document).querySelector(q); }, $$ = function (q, r) { return [].slice.call((r || document).querySelectorAll(q)); };
  var main = $('#main'), dlg = $('#dlg'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function look() { return document.documentElement.getAttribute('data-look'); }
  function admin() { return st.me && st.me.role === 'admin'; }
  /* 부서원(입장 코드로 들어온 사람): 자기 큐티를 내고, 다른 사람은 냄 현황만 봐요 */
  function us() { return st.me && st.me.role === 'member'; }
  /* 사람을 묶는 말: 기수, 조, 반… 부서마다 달라요 */
  var UNITS = ['기수', '조', '반', '목장', '셀', '팀'];
  function unit() { return st.main && st.main.unit || '기수'; }
  function eul(w) { return w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를'); }
  function groupName(v, u) { u = u || unit(); v = v.replace(/\s+/g, ''); return /^\d+$/.test(v) ? v + (u === '기수' ? '기' : u) : v; }
  function cut(g) { var x = g.match(/^(\d+)(기|조|반|목장|셀|팀)$/) || g.match(/^(.{1,4})(조|반|목장|셀|팀)$/); return x ? '<b' + (/^\d/.test(x[1]) ? '' : ' class="w"') + '>' + esc(x[1]) + '</b><span>' + x[2] + '</span>' : '<b class="w">' + esc(g) + '</b>'; }
  /* 두 겉모습에서 말이 다른 곳: 앞은 창문, 뒤는 읽기표 */
  function two(n, c) { return '<span class="n">' + n + '</span><span class="c">' + c + '</span>'; }
  var ICON = {
    write: '<path d="M12 16V4.500M7 9l5-5 5 5M4.500 14.500V20h15v-5.500"/>',
    mine: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/>', stats: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', read: '<path d="M4 5.5A2.5 2.5 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500zM4 20.500A2.500 2.500 0 0 0 6.500 21H20M8 7.500h8M8 11h6"/>', set: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    save: '<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M4.500 19.500h15"/>', l: '<path d="m14.500 5.500-6.500 6.500 6.500 6.500"/>', r: '<path d="m9.500 5.500 6.500 6.500-6.500 6.500"/>', plus: '<path d="M12 5v14M5 12h14"/>', turn: '<path d="M20 11a8 8 0 1 0-2.300 6M20 5v6h-6"/>'
  };
  function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }
  var tt; function toast(t, ms) { var e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tt); tt = setTimeout(function () { e.hidden = true; }, ms || 3200); }
  var ERR = {
    code: '입장 코드가 맞지 않아요. 받은 코드를 다시 확인해 주세요.', denied: '볼 수 있는 권한이 없어요.', full: '오늘 쓸 수 있는 양이 다 찼어요. 내일 다시 열어 주세요.', many: '여러 번 틀려서 잠깐 막혔어요. 잠시 뒤 다시 해 주세요.', login: '이메일이나 비밀번호가 맞지 않아요.', disabled: '쓸 수 없게 된 계정이에요.',
    rule: '아직 새 이름을 받을 준비가 안 됐어요. 관리자에게 파이어베이스 규칙을 새로 게시해 달라고 알려 주세요.', keep: '이 이름은 처음 쓴 기기나 관리자만 고칠 수 있어요. 관리자에게 부탁해 주세요.', crowd: '이름을 더 넣을 수 없어요. 관리자에게 알려 주세요.', wait: '아직 준비하는 중이에요. 잠시 뒤 다시 해 주세요.', join: '이미 가입한 이메일이에요. 로그인해 주세요.', room: '우리 부서 사진 자리가 다 찼어요. 관리의 ‘내려받기와 사진 자리’에서 오래된 달을 내려받고 지워 주세요.',
    used: '이미 쓰고 있는 이메일이에요. 다른 부서에서 쓰는 이메일도 안 돼요. 전에 뺀 사람이면 목록에서 다시 넣어 주세요.', weak: '비밀번호가 너무 쉬워요. 8자 이상으로 해 주세요.', recent: '로그아웃했다가 다시 들어와서 해 주세요.', photo: '이 기기에서 열 수 없는 사진이에요. JPG로 바꾸거나 아이폰에서 올려 주세요.', pdf: '열 수 없는 PDF예요. 화면을 사진으로 찍어 올려 주세요.', lock: '비밀번호가 걸린 PDF예요. 비밀번호를 풀고 다시 골라 주세요.', kind: '사진과 PDF만 올릴 수 있어요. 한글이나 워드 파일은 PDF로 바꿔 주세요.', net: '서버에 닿지 않아요. 인터넷을 확인하고 다시 해 주세요.'
  };
  function say(e) { return ERR[e && e.code] || ERR.net; }

  /* ---------- 창 ---------- */
  function open(title, html, on) {
    $('#dlgT').textContent = title; $('#dlgB').innerHTML = html; dlg.className = '';
    if (!dlg.open) dlg.showModal(); $('#dlgB').scrollTop = 0;
    if (on) on($('#dlgB'));
  }
  function close() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () { $('#dlgB').innerHTML = ''; });
  dlg.addEventListener('click', function (e) { if (e.target === dlg && !dlg.classList.contains('hold') || e.target.closest('[data-close]')) close(); });
  dlg.addEventListener('cancel', function (e) { if (dlg.classList.contains('hold')) e.preventDefault(); });
  function ask(title, text, yes) {
    return new Promise(function (ok) {
      var v = false;
      open(title, '<p>' + esc(text) + '</p><div class="acts"><button type="button" class="b" data-close>취소</button><button type="button" class="b hot" id="yes">' + esc(yes) + '</button></div>', function (b) { $('#yes', b).onclick = function () { v = true; close(); }; });
      dlg.addEventListener('close', function () { ok(v); }, { once: true });
    });
  }
  /* 누른 단추를 잠그고, 끝나면 풀고, 잘못되면 까닭을 보여 줘요. */
  function work(btn, p, err) {
    if (btn.disabled) return; btn.disabled = true; btn.classList.add('busy'); if (err) err.textContent = '';
    var off = function () { btn.disabled = false; btn.classList.remove('busy'); };
    return p().then(function (v) { off(); return v; }, function (e) { off(); if (err && err.isConnected) err.textContent = say(e); else toast(say(e), 4600); });
  }

  /* ---------- 겉모습 ---------- */
  function setLook(l) {
    document.documentElement.setAttribute('data-look', l);
    $('meta[name="theme-color"]').content = l === 'chart' ? '#fdfefd' : '#141c3b';
    $('#lookBtn span').textContent = l === 'chart' ? '어둡게' : '밝게';
    $('#lookBtn').setAttribute('aria-label', l === 'chart' ? '어두운 화면(불 켜진 창)으로 바꾸기' : '밝은 화면(성경읽기표)으로 바꾸기');
  }
  $('#lookBtn').onclick = function () {
    var l = look() === 'chart' ? 'night' : 'chart', b = this.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    try { localStorage.setItem('qt-manage-look', l); } catch (e) { }
    if (!document.startViewTransition || calm.matches) { setLook(l); return; }
    document.startViewTransition(function () { setLook(l); }).ready.then(function () {
      var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.documentElement.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(function () { });
  };
  setLook(look());

  /* ---------- 자료 ---------- */
  function build() { var all = []; Object.keys(st.marks).forEach(function (k) { all = all.concat(st.marks[k]); }); st.m = S.model(st.main, st.people, all, S.today()); }
  function need(yms, fresh) {
    var miss = yms.filter(function (y) { return fresh || !st.marks[y]; });
    if (!miss.length) { build(); return Promise.resolve(); }
    return D.marks(miss).then(function (r) { miss.forEach(function (y, i) { st.marks[y] = r[i]; }); st.at = Date.now(); build(); });
  }
  function span(a, b) { var o = []; for (var y = a; y <= b; y = S.ymAdd(y, 1)) o.push(y); return o; }
  function back(ym, n) { return span(S.ymAdd(ym, -n), ym); }
  function needFor(r) {
    if (r.v === 'week' || r.v === 'read') return span(r.ws.slice(0, 7), S.add(r.ws, 6).slice(0, 7));
    if (r.v === 'month') return back(r.ym, 1);
    if (r.v === 'cohort') return back(r.ym, 1);
    if (r.v === 'person') { var a = back(r.ym, 5); back(S.today().slice(0, 7), 5).forEach(function (y) { if (a.indexOf(y) < 0) a.push(y); }); return a; }
    if (r.v === 'write') return span(S.add(S.today(), -27).slice(0, 7), S.today().slice(0, 7));
    return [];
  }

  /* ---------- 길 ---------- */
  function route() {
    var p = decodeURIComponent(location.hash.slice(1)).split('/'), v = p[0] || 'week', t = S.today(), r;
    if (us() && st.main.show === false && v !== 'person' && v !== 'write') { v = 'person'; p = []; }       // 자기 기록만 보게 한 부서
    if (us() ? v === 'read' || v === 'set' : v === 'write') v = 'week';
    r = { v: v };
    var iso = function (s) { return /^20\d\d-\d\d-\d\d$/.test(s || '') ? s : t; }, ym = function (s) { return /^20\d\d-\d\d$/.test(s || '') && s <= t.slice(0, 7) ? s : t.slice(0, 7); };
    if (v === 'week') { r.ws = S.weekStart(iso(p[1]), st.main.first); r.g = p[2] || ''; }
    else if (v === 'month') { r.ym = ym(p[1]); r.g = p[2] || ''; }
    else if (v === 'cohort') r.ym = ym(p[1]);
    else if (v === 'person') { r.pid = p[1] || (us() ? st.me.pid : ''); r.ym = ym(p[2]); }
    else if (v === 'read') { r.date = iso(p[1]); r.ws = S.weekStart(r.date, st.main.first); }
    else if (v === 'write') r.date = p[1] || '';
    else if (v === 'set') r.page = p[1] || '';
    else return { v: 'week', ws: S.weekStart(t, st.main.first), g: '' };
    if (r.g && S.groups(S.model(st.main, st.people, [], t)).indexOf(r.g) < 0) r.g = '';
    return r;
  }
  function href(r) { return '#' + [r.v].concat(r.v === 'week' ? [r.ws, r.g] : r.v === 'month' ? [r.ym, r.g] : r.v === 'cohort' ? [r.ym] : r.v === 'person' ? [r.pid, r.ym] : r.v === 'read' || r.v === 'write' ? [r.date] : [r.page]).filter(Boolean).map(encodeURIComponent).join('/'); }
  var last = null, turn = 0;
  function go(fresh) {
    if (!st.main) return;
    var r = route(), my = ++turn, before = last, list = needFor(r), slow;
    menu(r);
    if (list.some(function (y) { return !st.marks[y]; })) slow = setTimeout(function () { if (my === turn) main.innerHTML = '<p class="wait">불러오는 중…</p>'; }, 180);
    (list.length ? need(list, fresh) : Promise.resolve(build())).then(function () {
      clearTimeout(slow); if (my !== turn) return;
      var html = r.v === 'week' ? week(r) : r.v === 'month' ? month(r) : r.v === 'cohort' ? cohort(r) : r.v === 'person' ? person(r) : r.v === 'read' ? read(r) : r.v === 'write' ? write(r) : settings(r);
      var same = before && before.v === r.v, box = document.createElement('div');
      box.className = 'view v-' + r.v + (same ? '' : ' enter'); box.innerHTML = html;
      main.replaceChildren(box); last = r; st.r = r;
      if (!same) { window.scrollTo(0, 0); }
      else if (!calm.matches && box.animate) {     // 주나 달을 넘기면 그쪽에서 살짝 밀려 들어와요
        var a = before.ws || before.ym || '', b = r.ws || r.ym || '', dir = b > a ? 1 : b < a ? -1 : 0, mv = $('.move', box);
        if (dir && mv) mv.animate([{ transform: 'translateX(' + dir * 26 + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
      lateBox(); roomBox(); if (r.v === 'write') writeOn(r);
      if (r.v === 'set' && PAGES[r.page]) PAGES[r.page].on($('.page', box));
    }).catch(function (e) {
      clearTimeout(slow); if (my !== turn) return;
      if (e.code === 'denied') { gate(us() ? 'lost' : ''); return; }
      main.innerHTML = '<div class="hush"><p>' + esc(say(e)) + '</p><button type="button" class="b" id="again">다시 불러오기</button></div>'; $('#again').onclick = function () { go(true); };
    });
  }
  addEventListener('hashchange', function () { close(); go(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && st.main && st.at && Date.now() - st.at > 120000 && !dlg.open && st.r && st.r.v !== 'set' && st.r.v !== 'write') { var y = S.today().slice(0, 7); delete st.marks[y]; go(); } });

  var STATS = [['week', '주간'], ['month', '월별'], ['cohort', '기수'], ['person', '개별']];
  function menu(r) {
    var on = /^(read|set|write)$/.test(r.v) ? r.v : 'stats', nav = $('#menu');
    nav.hidden = false; $('#app').className = ''; st.back = null;
    if (us() && r.v === 'person' && (!r.pid || r.pid === st.me.pid)) on = 'mine';
    nav.innerHTML = (us() ? (st.main.show === false ? [] : [['stats', '#week', '부서 현황']]).concat([['write', '#write', '큐티 내기'], ['mine', '#person/' + encodeURIComponent(st.me.pid), '내 기록']]) : [['stats', '#week', '통계'], ['read', '#read', '큐티'], ['set', '#set', admin() ? '관리' : '내 계정']]).map(function (x) {
      return '<a href="' + x[1] + '"' + (on === x[0] ? ' aria-current="page"' : '') + '>' + ic(x[0]) + '<span>' + x[2] + '</span></a>';
    }).join('');
    var title = (st.main.dept ? st.main.dept + ' ' : '') + '큐티', bd = $('#barDept');
    $('#barTitle').textContent = title; $('#barTitle').hidden = us(); bd.hidden = !us(); $('span', bd).textContent = title; bd.setAttribute('aria-label', title + ', 부서 바꾸기'); $('#allBtn').hidden = false; $('#app').classList.toggle('mem', !!us());      // 부서원은 부서 이름이나 오른쪽 위 메뉴에서 부서와 이름을 바꿔요
    document.title = title + (us() ? ' 현황' : ' 관리');
  }
  function tabs(r) {
    if (us() && st.main.show === false) return '';
    var ym = r.ym || (r.ws === S.weekStart(S.today(), st.m.first) ? S.today() : r.ws).slice(0, 7), nowYm = S.today().slice(0, 7);
    return '<nav class="tabs" aria-label="통계 종류">' + STATS.map(function (x) {
      var h = x[0] === 'week' ? { v: 'week', ws: r.ws || S.weekStart(ym === nowYm ? S.today() : S.monthEnd(ym), st.m.first), g: r.g } : x[0] === 'person' ? { v: 'person', pid: r.pid || '', ym: ym } : { v: x[0], ym: ym, g: r.g };
      if (x[0] === 'person' && !h.pid && us()) h.pid = st.me.pid;
      if (x[0] === 'person' && !h.pid) h.pid = (S.groups(st.m).length && (st.m.people.filter(function (p) { return !r.g || p.g === r.g; })[0] || {}).id) || '';
      return '<a href="' + href(h) + '"' + (x[0] === r.v ? ' aria-current="page"' : '') + '>' + (x[0] === 'cohort' ? unit() : x[1]) + '</a>';
    }).join('') + '</nav>';
  }

  /* ---------- 그림 조각 ---------- */
  var PENS = ['#3a6fc4', '#e2574c', '#2f9a63', '#ef9f22', '#8a5cc2', '#1d95a6', '#c2558f', '#7b8a2e'];
  function pen(g) { var n = parseInt(g, 10); return PENS[isNaN(n) ? Math.max(0, S.groups({ people: st.m.all }).indexOf(g)) % 8 : ((n - 10) % 8 + 8) % 8]; }
  function mark(k, i, more) { return '<i class="m ' + (k === 'o' ? 'on' : k === 'x' ? 'off' : 'nx') + ' s' + i % 6 + (more || '') + '"></i>'; }
  function pager(r, cur, opts, prev, next, label) {
    return '<div class="pager"><a class="pg' + (prev ? '' : ' no') + '"' + (prev ? ' href="' + prev + '"' : ' aria-disabled="true"') + ' aria-label="앞 ' + label + '">' + ic('l') + '</a>' +
      '<label class="pk"><span>' + cur + '</span><select data-jump aria-label="' + label + ' 고르기">' + opts + '</select></label>' +
      '<a class="pg' + (next ? '' : ' no') + '"' + (next ? ' href="' + next + '"' : ' aria-disabled="true"') + ' aria-label="다음 ' + label + '">' + ic('r') + '</a></div>';
  }
  function weekPager(r, make) {
    var m = st.m, cur = S.weekStart(S.today(), m.first), o = '', w = cur, i, days = S.services(m, r.ws, S.add(r.ws, 6)), a = days[0] || r.ws, b = days[days.length - 1] || S.add(r.ws, 6);
    for (i = 0; i < 53; i++, w = S.add(w, -7)) o += '<option value="' + make(w) + '"' + (w === r.ws ? ' selected' : '') + '>' + (i ? S.long(w, true) + ' 주' : '이번 주') + '</option>';
    if (r.ws < S.add(cur, -7 * 52)) o += '<option selected>' + S.long(r.ws, true) + ' 주</option>';
    return pager(r, S.long(a, a.slice(0, 4) !== m.today.slice(0, 4)) + ' ~ ' + S.long(b), o, make(S.add(r.ws, -7)), r.ws < cur ? make(S.add(r.ws, 7)) : '', '주');
  }
  function monthPager(r, make) {
    var cur = S.today().slice(0, 7), o = '', y = cur, i;
    for (i = 0; i < 24; i++, y = S.ymAdd(y, -1)) o += '<option value="' + make(y) + '"' + (y === r.ym ? ' selected' : '') + '>' + y.split('-')[0] + '년 ' + S.monthName(y) + '</option>';
    return pager(r, r.ym.split('-')[0] + '년 ' + S.monthName(r.ym), o, make(S.ymAdd(r.ym, -1)), r.ym < cur ? make(S.ymAdd(r.ym, 1)) : '', '달');
  }
  function chips(r) {
    var g = S.groups(st.m); if (g.length < 2) return '';
    return '<div class="chips" role="group" aria-label="' + unit() + ' 고르기">' + [''].concat(g).map(function (x) { return '<a href="' + href(Object.assign({}, r, { g: x })) + '"' + (x === r.g ? ' aria-current="true"' : '') + '>' + (x ? esc(x) : '전체') + '</a>'; }).join('') + '</div>';
  }
  function saveBtn() { return us() || !st.m.people.length ? '' : '<button type="button" class="b save" data-act="save">' + ic('save') + '저장</button>'; }
  function nobody() {
    if (!admin()) return '<div class="hush"><p>아직 들어온 사람이 없어요.</p></div>';
    return '<section class="first"><h2>입장 코드만 알려 주면 시작돼요</h2><ol><li><a href="#set/code"><b>부서원에게 입장 코드 알려 주기</b><span>부서원이 들어와 이름을 적으면 여기에 나와요</span>' + ic('r') + '</a></li><li><a href="#set/due"><b>마감 확인하기</b><span>지금은 ' + dueShort() + '이에요</span>' + ic('r') + '</a></li><li><a href="#set/roster"><b>명단 미리 넣기</b><span>안 해도 돼요. 넣어 두면 아직 안 들어온 사람도 미제출로 보여요</span>' + ic('r') + '</a></li></ol></section>';
  }
  function names(a) { return a.map(function (x) { return '<span class="nw">' + esc(x) + '</span>'; }).join(', '); }

  function groupsOf(rows) { return rows.reduce(function (a, x) { if (a.indexOf(x.p.g) < 0) a.push(x.p.g); return a; }, []); }
  /* 마감 한 줄: 진행 중이면 남은 시간까지 */
  function dueLine(w) { return w.closed ? '<p class="due end"><b>마감됨</b>' + (w.due ? ' ' + S.clock(w.due) : '') + '</p>' : '<p class="due"><b>진행 중</b> ' + S.clock(w.due) + ' 마감, ' + S.left(w.due - st.m.ms) + '</p>'; }
  var WHAT = { add: '새로 올림', edit: '고침', del: '지움', plan: '예배 일정 바꿈' };
  function lateLine(x) { var p = st.people[x.pid]; return S.long(x.date) + (p ? ' ' + esc(p.n) : '') + ' ' + WHAT[x.what] + ' <small>(' + when(x.at) + ')</small>'; }

  /* ---------- 주간 ---------- */
  function week(r) {
    var m = st.m, w = S.week(m, r.ws, r.g), head = tabs(r) + '<header class="vh"><h1>주간 큐티 체크리스트</h1>' + saveBtn() + weekPager(r, function (x) { return href({ v: 'week', ws: x, g: r.g }); }) + chips(r) + '</header>';
    if (!m.people.length) return head + nobody();
    if (!w.days.length) return head + '<div class="hush"><p>이 주에는 예배가 없는 것으로 되어 있어요.</p>' + (admin() ? '<button type="button" class="b" data-act="days" data-w="' + r.ws + '">이 주 예배 더하기</button>' : '') + '</div>';
    var gs = groupsOf(w.rows), full = w.kind('full'), part = w.kind('part').concat(w.kind('go')), zero = w.kind('zero').concat(w.kind('wait')), end = w.closed, c = 0;
    // 마감 전에는 어제까지 온 예배만 놓고 누가 빠졌는지 봐요. 오늘 것은 아직 낼 시간이 있어요.
    var past = w.days.filter(function (d) { return d < m.today; }).length, miss = {}, live = !end && past > 0, sum = [[w.days.length + '회 모두 완료', full], [end ? '일부 완료' : '진행 중', part], [end ? '미제출' : '아직', zero]];
    if (live) {
      w.rows.forEach(function (x) { miss[x.p.id] = w.days.slice(0, past).filter(function (d, i) { return x.marks[i] !== 'o' && S.counts(x.p, d); }).length; });
      sum = [['어제까지 모두 냄', w.rows.filter(function (x) { return x.n && !miss[x.p.id]; })], ['빠진 날 있음', w.rows.filter(function (x) { return x.n && miss[x.p.id]; })], ['아직 안 냄', w.rows.filter(function (x) { return !x.n; })]];
    }
    var body = gs.map(function (g) {
      var rs = w.rows.filter(function (x) { return x.p.g === g; });
      return '<tbody style="--pen:' + pen(g) + '">' + rs.map(function (x, i) {
        return '<tr style="--i:' + (c++) + '"' + (us() && x.p.id === st.me.pid ? ' class="me"' : '') + '>' + (i ? '' : '<th class="co" scope="rowgroup" rowspan="' + rs.length + '">' + cut(g) + '</th>') +
          '<th class="nm" scope="row"><a href="' + href({ v: 'person', pid: x.p.id, ym: r.ws.slice(0, 7) }) + '">' + esc(x.p.show) + '</a></th>' +
          x.marks.map(function (k, j) {
            var by = k === 'o' && m.done[x.p.id][w.days[j]] === 2, t = k === 'o' ? (by ? '관리자가 올림' : '완료') : k === 'x' ? '미완료' : '아직';
            return '<td class="bx">' + (k === 'o' && !us() ? '<button type="button" data-act="open" data-pid="' + x.p.id + '" data-date="' + w.days[j] + '" aria-label="' + esc(x.p.show + ' ' + S.dayName(w.days[j]) + ' ' + t + ', 큐티 보기') + '">' + mark(k, c + j) + '</button>' : mark(k, k === 'o' ? c + j : 0) + '<span class="sr">' + t + '</span>') + '</td>';
          }).join('') + '<td class="ct">' + (x.d ? x.n + '/' + x.d : '') + '</td><td class="kd ' + x.kind + '">' + { full: x.d + '회 완료', part: '일부 완료', zero: '미제출', go: '진행 중', wait: '아직', none: '집계 전' }[x.kind] + '</td></tr>';
      }).join('') + '</tbody>';
    }).join('');
    var by = r.g || gs.length < 2 ? '' : '<section class="by"><h2>' + unit() + '별</h2>' + gs.map(function (g) {
      var rs = w.rows.filter(function (x) { return x.p.g === g; }), z = rs.filter(function (x) { return x.kind === 'zero'; }), n = rs.reduce(function (a, x) { return a + x.n; }, 0), d = rs.reduce(function (a, x) { return a + x.d; }, 0);
      return '<p style="--pen:' + pen(g) + '"><b>' + esc(g) + '</b><span>' + rs.length + '명, ' + d + '번 가운데 ' + n + '번 냄' + (end && z.length ? '<br><em>안 낸 사람 ' + names(z.map(function (x) { return x.p.show; })) + '</em>' : '') + '</span></p>';
    }).join('') + '</section>';
    return head + '<div class="move cols"><div class="lead">' + (us() ? mine(w, r) : '') + dueLine(w) + (admin() ? '<button type="button" class="t wkp" data-act="days" data-w="' + r.ws + '">이 주만 예배 빼거나 더하기</button>' : '') + '<p class="say">' + two('창문 ' + w.d + '개 가운데 <b>' + w.n + '개</b>에 불이 켜졌습니다', w.d + '칸 가운데 <b>' + w.n + '칸</b>을 칠했습니다') + '</p>' +
      '<dl class="sum">' + sum.map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1].length + '명</dd></div>'; }).join('') + '</dl></div>' +
      '<table class="wk d' + w.days.length + '"><thead><tr><th class="co"><span class="sr">' + unit() + '</span></th><th class="nm" scope="col">이름</th>' + w.days.map(function (d) { return '<th scope="col"' + (d === m.today ? ' class="today"' : '') + '>' + S.wd(d) + '<small><i>' + d.slice(5, 7).replace(/^0/, '') + '/</i>' + S.dd(d) + '</small></th>'; }).join('') + '<th class="ct" scope="col">횟수</th><th class="kd" scope="col">구분</th></tr></thead>' + body +
      '<tfoot><tr><th colspan="2" class="nm" scope="row">요일별 완료</th>' + w.perDay.map(function (v) { return '<td>' + v + '<span>명</span></td>'; }).join('') + '<td class="all">' + w.n + '회</td></tr></tfoot></table>' +
      '<div class="tail">' + (live && admin() ? [1, 2].map(function (i) { return sum[i][1].length ? '<p><b>' + sum[i][0] + '</b> ' + names(sum[i][1].map(function (x) { return x.p.show + (i < 2 ? ' ' + miss[x.p.id] + '번' : ''); })) + '</p>' : ''; }).join('') : '') + (end && part.length ? '<p><b>일부 완료</b> ' + names(part.map(function (x) { return x.p.show + ' ' + x.n + '회'; })) + '</p>' : '') + (end && zero.length ? '<p><b>미제출</b> ' + names(zero.map(function (x) { return x.p.show; })) + '</p>' : '') +
      '<p class="q">' + (end ? two('불 켜진 창은 완료, 꺼진 창은 미완료입니다.', '칠한 칸은 완료, 빈칸은 미완료입니다.') : two('불 켜진 창은 완료, 테두리만 있는 창은 아직 마감 전입니다.', '칠한 칸은 완료, 줄무늬 칸은 아직 마감 전입니다.')) + (S.offLine(m, w) ? ' ' + esc(S.offLine(m, w)) : '') + (us() ? ' 큐티 글은 다른 부서원에게 안 보여요.' : '') + '</p>' + by + (admin() && end ? '<section class="latelog" id="late" data-a="' + r.ws + '"></section>' : '') + '</div></div>';
  }
  /* 부서원: 표에서 내 줄을 찾지 않아도 되게 이 주의 내 것을 맨 위에 크게 */
  function mine(w, r) {
    var x = w.rows.filter(function (y) { return y.p.id === st.me.pid; })[0]; if (!x || r.g && x.p.g !== r.g) return '';
    var more = x.d - x.n;
    return '<section class="my" style="--pen:' + pen(x.p.g) + '"><h2>' + esc(x.p.show) + '님의 한 주</h2><div>' + x.marks.map(function (k, i) {
      var d = w.days[i], t = mark(k, i) + '<span>' + S.wd(d) + '</span><span class="sr">' + (k === 'o' ? '완료' : k === 'x' ? '미완료' : '아직') + '</span>';
      return w.closed || d > st.m.today ? '<p>' + t + '</p>' : '<a href="#write/' + d + '">' + t + '</a>';
    }).join('') + '</div><p class="q">' + (!more ? '이 주 큐티를 모두 냈어요.' : w.closed ? x.d + '번 가운데 ' + x.n + '번 냈어요.' : x.n ? x.n + '번 냈고, 마감까지 ' + more + '번 더 낼 수 있어요.' : '아직 안 냈어요. 마감까지 ' + more + '번 낼 수 있어요.') + '</p>' + (!w.closed && more ? '<a class="b hot" href="#write">' + ic('write') + '큐티 내기</a>' : '') + '</section>';
  }
  /* 마감 뒤에 고친 자취는 관리자에게만 보여요. 그림과 PDF에는 안 들어가요. */
  function lateBox() {
    var b = $('#late'); if (!b) return; var a = b.getAttribute('data-a');
    D.late(a, S.add(a, 6)).then(function (l) { if (b.isConnected && l.length) b.innerHTML = '<h2>마감 뒤에 고친 것 ' + l.length + '건</h2><ul>' + l.map(function (x) { return '<li>' + lateLine(x) + '</li>'; }).join('') + '</ul><p class="q">관리자에게만 보여요.</p>'; }).catch(function () { });
  }

  /* 사진 자리가 거의 찼으면 관리자에게 먼저 알려요. 들어와서 한 번만 세어 봐요. */
  function roomBox() {
    if (!admin() || st.r && st.r.v !== 'week' && st.r.v !== 'read') return;
    var put = function (v) { var h = $('.v-week .vh, .v-read .vh'); if (h && v.b > ROOM * .8 && !$('.roomy')) h.insertAdjacentHTML('afterend', '<a class="nextup roomy" href="#set/files"><b>' + (v.b > ROOM ? '사진 자리가 다 찼어요. 지난달 사진을 내려받고 지워 주세요' : '사진 자리가 얼마 안 남았어요. 지난달 사진을 내려받고 지워 주세요') + '</b>' + ic('r') + '</a>'); };
    if (st.room) put(st.room); else D.room().then(function (v) { st.room = v; put(v); }).catch(function () { });
  }

  /* ---------- 월별: 예배마다 한 줄기, 낸 사람만큼 불이 켜져요 ---------- */
  function month(r) {
    var m = st.m, s = S.month(m, r.ym, r.g), ch = S.change(s, S.month(m, S.ymAdd(r.ym, -1), r.g)), nm = S.monthName(r.ym);
    var head = tabs(r) + '<header class="vh"><h1>' + nm + ' 큐티</h1>' + saveBtn() + monthPager(r, function (y) { return href({ v: 'month', ym: y, g: r.g }); }) + chips(r) + '</header>';
    if (!m.people.length) return head + nobody();
    if (!s.days.length || !s.rows.length) return head + '<div class="hush"><p>이 달에는 집계한 예배가 없어요.</p></div>';
    var sky = s.weeks.map(function (w) {
      return '<div class="wg" style="flex:' + w.days.length + '"><div class="ds">' + w.days.map(function (d) {
        var j = s.days.indexOf(d), on = s.rows.filter(function (x) { return x.marks[j] === 'o'; }), t = s.rows.filter(function (x) { return x.marks[j] !== '-'; }).length, h = '';   // 낸 사람, 안 낸 사람, 아직 순서로 쌓아요
        on.forEach(function (x, i) { h += '<i class="m on s' + i % 6 + '" style="--pen:' + pen(x.p.g) + '"></i>'; });
        for (var i = on.length; i < s.rows.length; i++) h += '<i class="m ' + (i < t ? 'off' : 'nx') + '"></i>';
        return '<div class="dy" title="' + S.long(d) + ' ' + on.length + '명"><span class="sr">' + S.long(d) + ' ' + on.length + '명</span>' + h + '</div>';
      }).join('') + '</div><p>' + S.md(w.days[0]) + (w.days.length > 2 ? '~' + S.dd(w.days[w.days.length - 1]) : '') + '<b>' + (w.d ? S.pct(w.n, w.d) + '%' : w.closed ? '&nbsp;' : w.ws > m.today ? '예정' : '진행 중') + '</b></p></div>';
    }).join('');
    var gs = groupsOf(s.rows), run = s.open ? '진행 중인 주는 마감한 뒤 완료율에 들어갑니다. ' : '';
    return head + '<div class="move"><div class="hero">' + (s.d ? '<p class="big">' + S.pct(s.n, s.d) + '<span>%</span></p>' : '') + '<p class="say">' + (s.d ? two(s.d + '번 가운데 <b>' + s.n + '번</b> 불이 켜졌습니다', s.d + '칸 가운데 <b>' + s.n + '칸</b>을 칠했습니다') : two('지금까지 불이 <b>' + s.got + '번</b> 켜졌습니다', '지금까지 <b>' + s.got + '칸</b>을 칠했습니다')) +
      '<small>' + (!s.d ? (s.open ? '아직 마감한 주가 없습니다' : '집계를 시작하기 전입니다') : ch == null ? '지난달 기록은 아직 없습니다' : ch ? '지난달보다 ' + Math.abs(ch) + '%p ' + (ch > 0 ? '올랐습니다' : '내렸습니다') : '지난달과 같습니다') + '</small></p></div>' +
      '<div class="sky" style="--p:' + s.rows.length + '">' + sky + '</div>' +
      (run ? '<p class="q run">' + run + '</p>' : '') + '<section class="done"><h2>' + nm + ' 모두 낸 사람' + (s.full.length ? ' ' + s.full.length + '명' : '') + '</h2><p>' + (s.full.length ? names(s.full.map(function (x) { return x.p.show; })) : '아직 없습니다.') + '</p></section>' +
      '<table class="mt w' + s.weeks.length + '"><thead><tr><th class="co"><span class="sr">' + unit() + '</span></th><th class="nm" scope="col">이름</th>' + s.weeks.map(function (w) { return '<th scope="col"' + (w.closed ? '' : ' class="go"') + '>' + S.md(w.days[0]) + '<small>~' + S.dd(w.days[w.days.length - 1]) + '</small></th>'; }).join('') + '<th class="tt" scope="col">합계</th><th class="rt" scope="col">완료율</th></tr></thead>' +
      gs.map(function (g) {
        var rs = s.rows.filter(function (x) { return x.p.g === g; });
        return '<tbody style="--pen:' + pen(g) + '">' + rs.map(function (x, i) {
          return '<tr>' + (i ? '' : '<th class="co" scope="rowgroup" rowspan="' + rs.length + '">' + cut(g) + '</th>') + '<th class="nm" scope="row"><a href="' + href({ v: 'person', pid: x.p.id, ym: r.ym }) + '">' + esc(x.p.show) + '</a></th>' +
            x.weeks.map(function (w, i) { var go = !s.weeks[i].closed; return '<td class="' + (!w.may ? 'none' : w.got === w.may ? 'full' : go ? 'go' : w.n ? '' : 'zero') + '">' + (w.may ? w.got + '/' + w.may : '') + '</td>'; }).join('') + '<td class="tt">' + (x.d ? x.n + '/' + x.d : '') + '</td><td class="rt' + (x.d && x.n === x.d ? ' full' : '') + '">' + (x.d ? S.pct(x.n, x.d) + '%' : '') + '</td></tr>';
        }).join('') + '</tbody>';
      }).join('') + '</table></div>';
  }

  /* ---------- 기수: 한 층이 한 기수 ---------- */
  var RING = '<svg class="ring" viewBox="0 0 150 78" aria-hidden="true"><path d="M22 47C10 20 58 5 96 8c36 3 49 21 42 38-8 21-52 28-84 24C28 67 10 54 17 34 25 14 70 3 108 9"/></svg>';
  function cohort(r) {
    var m = st.m, c = S.cohorts(m, r.ym), nm = S.monthName(r.ym), best = S.joinNames(c.best.map(function (x) { return x.g; }));
    var head = tabs(r) + '<header class="vh"><h1>' + nm + ' ' + unit() + '별 큐티</h1>' + saveBtn() + monthPager(r, function (y) { return href({ v: 'cohort', ym: y }); }) + '</header>';
    if (!m.people.length) return head + nobody();
    if (!c.list.length || !c.list[0].s.days.length) return head + '<div class="hush"><p>이 달에는 집계한 예배가 없어요.</p></div>';
    var days = c.list[0].s.days, ws = days.map(function (d) { return S.weekStart(d, m.first); });
    return head + '<div class="move"><p class="say top">' + (best ? two(esc(best) + ' 창이 <b>가장 환했습니다</b>', esc(best) + S.iga(best) + ' <b>가장 많이 칠했습니다</b>') : c.list.some(function (x) { return x.s.d; }) ? '아직 낸 큐티가 없습니다' : c.list[0].s.open ? '아직 마감한 주가 없습니다' : '집계를 시작하기 전입니다') + '</p>' +
      '<div class="house"><div class="roof" aria-hidden="true"><svg viewBox="0 0 430 150" preserveAspectRatio="none"><path d="M0 150v-22l88-42h84V60L215 6l43 54v26h84l88 42v22z"/></svg><svg class="cross" viewBox="0 0 24 34"><path d="M12 1v32M4 11h16"/></svg><i class="m on arch"></i></div>' +
      '<div class="floors">' + c.list.map(function (x, f) {
        var top = c.best.indexOf(x) >= 0;
        return '<article class="floor' + (top ? ' best' : '') + '" style="--pen:' + pen(x.g) + ';--f:' + (c.list.length - f) + ';--r:' + x.rank + '"><header><h2>' + esc(x.g) + '</h2><p>' + (x.s.d ? two(x.s.d + '번 중 ' + x.s.n + '번', x.s.d + '칸 중 ' + x.s.n + '칸') : two('지금까지 ' + x.s.got + '번', '지금까지 ' + x.s.got + '칸')) + (x.change == null ? '' : '<br>지난달' + (x.change ? '보다 ' + Math.abs(x.change) + '%p ' + (x.change > 0 ? '올랐어요' : '내렸어요') : '과 같아요')) + '</p><strong>' + (top ? RING : '') + (x.s.d ? S.pct(x.s.n, x.s.d) + '%' : '') + '</strong></header>' +
          '<div class="cells" aria-hidden="true" style="--n:' + days.length + '">' + x.s.rows.map(function (q, i) { return '<div style="--i:' + (f * 4 + i) + '">' + q.marks.map(function (k, j) { return mark(k, i * 7 + j * 5, j && ws[j] !== ws[j - 1] ? ' wkk' : ''); }).join('') + '</div>'; }).join('') + days.map(function (d, j) { return j && ws[j] !== ws[j - 1] ? '<u style="left:' + j / days.length * 100 + '%"></u>' : ''; }).join('') + '</div></article>';
      }).join('') + '</div></div><p class="q">' + two('창문 하나가 큐티 한 번, 한 층이 한 ' + unit() + '입니다. 가로는 예배, 세로는 사람입니다.', '큐티 한 번에 한 칸입니다. 가로는 예배, 세로는 사람입니다.') + ' ' + unit() + '마다 사람 수가 달라 완료율로 비교했습니다.' + (c.list[0].s.open ? ' 진행 중인 주는 마감한 뒤 완료율에 들어갑니다.' : '') + '</p></div>';
  }

  /* ---------- 개별 ---------- */
  function person(r) {
    var m = st.m, p = m.people.filter(function (x) { return x.id === r.pid; })[0] || m.people[0];
    if (!p) return tabs(r) + '<header class="vh"><h1>개별 큐티</h1></header>' + nobody();
    r.pid = p.id;
    var at = m.people.indexOf(p), to = function (x) { return href({ v: 'person', pid: x.id, ym: r.ym }); }, z = S.person(m, p, r.ym), nm = S.monthName(r.ym), d = r.ym + '-01', end = S.monthEnd(r.ym), cal = '', i, n = 0;
    d = S.add(d, -S.dow(d));
    for (; d <= end;) {
      cal += '<tr>';
      for (i = 0; i < 7; i++, d = S.add(d, 1)) {
        var here = d.slice(0, 7) === r.ym, svc = here && S.has(m, d), k = svc ? S.mark(m, p, d) : '';
        cal += '<td class="' + (d === m.today ? 'today' : '') + (svc ? ' svc' : '') + '">' + (here ? (k === 'o' && us() ? mark('o', n++) + '<span>' + S.dd(d) + '</span><span class="sr">완료</span>' : k === 'o' ? '<button type="button" data-act="open" data-pid="' + p.id + '" data-date="' + d + '" aria-label="' + S.long(d) + ' 완료, 큐티 보기">' + mark('o', n++) + '<span>' + S.dd(d) + '</span></button>' : (svc ? mark(k, 0) : '') + '<span>' + S.dd(d) + '</span>' + (k === 'x' ? '<span class="sr">미완료</span>' : k === '-' ? '<span class="sr">아직</span>' : '')) : '') + '</td>';
      }
      cal += '</tr>';
    }
    return tabs(r) + '<header class="vh"><h1 style="--pen:' + pen(p.g) + '"><em>' + esc(p.g) + '</em> ' + esc(p.show) + '</h1>' + saveBtn() +
      '<div class="pgs">' + (m.people.length < 2 ? '' : pager(r, '이름 고르기', S.groups(m).map(function (g) { return '<optgroup label="' + esc(g) + '">' + m.people.filter(function (x) { return x.g === g; }).map(function (x) { return '<option value="' + to(x) + '"' + (x === p ? ' selected' : '') + '>' + esc(x.show) + '</option>'; }).join('') + '</optgroup>'; }).join(''), at ? to(m.people[at - 1]) : '', at < m.people.length - 1 ? to(m.people[at + 1]) : '', '사람')) +
      monthPager(r, function (y) { return href({ v: 'person', pid: p.id, ym: y }); }) + '</div></header>' +
      '<div class="move cols"><div style="--pen:' + pen(p.g) + '"><p class="say">' + (z.t.d ? nm + ' ' + z.t.d + '번 가운데 <b>' + z.t.n + '번</b> 냈습니다' : z.t.may ? nm + '에 지금까지 <b>' + z.t.got + '번</b> 냈습니다' : '이 달에는 집계한 예배가 없습니다') + '<small>' + (z.t.d && z.t.may > z.t.d ? '진행 중인 주에는 ' + (z.t.got - z.t.n) + '번 냈습니다. ' : '') + (z.streak.now > 1 ? '지금까지 ' + z.streak.now + '번을 이어서 냈습니다' + (z.streak.best > z.streak.now ? '. 가장 길게는 ' + z.streak.best + '번입니다' : '') : z.streak.best > 1 ? '가장 길게는 ' + z.streak.best + '번을 이어서 냈습니다' : '') + '</small></p>' +
      '<table class="cal"><caption class="sr">' + nm + ' 달력</caption><thead><tr>' + S.WD.map(function (w) { return '<th scope="col">' + (w === '일' ? '주일' : w) + '</th>'; }).join('') + '</tr></thead><tbody>' + cal + '</tbody></table></div>' +
      '<section class="past" style="--pen:' + pen(p.g) + '"><h2>여섯 달</h2>' + z.past.map(function (x) {
        return '<a href="' + href({ v: 'person', pid: p.id, ym: x.ym }) + '"><b>' + S.monthName(x.ym) + '</b><span class="strip">' + x.t.marks.map(function (k, j) { return mark(k, j * 5); }).join('') + '</span><em>' + (x.t.d ? x.t.n + '/' + x.t.d : x.t.got ? x.t.got + '번' : '') + '</em></a>';
      }).join('') + '</section></div>';
  }

  /* ---------- 큐티 보기 ---------- */
  function read(r) {
    var m = st.m, days = S.services(m, r.ws, S.add(r.ws, 6));
    if (days.indexOf(r.date) < 0 && !m.people.some(function (p) { return m.done[p.id] && m.done[p.id][r.date]; })) r.date = days.filter(function (d) { return d <= m.today; }).pop() || days[0] || r.date;
    if (days.indexOf(r.date) < 0) days = days.concat(r.date).sort();
    var head = '<header class="vh"><h1>낸 큐티</h1>' + (admin() ? '<button type="button" class="b hot" data-act="put">' + ic('plus') + '대신 올리기</button>' : '') + weekPager(r, function (w) { return href({ v: 'read', date: w === S.weekStart(m.today, m.first) ? m.today : S.add(w, 6) }); }) + '</header>';
    if (!m.people.length) return head + nobody();
    var did = function (p, d) { return m.done[p.id] && m.done[p.id][d]; };
    var wk = { closed: S.closed(m, r.ws), due: S.dueAt(m, r.ws) };
    return head + '<div class="move">' + dueLine(wk) + '<nav class="dayz" aria-label="예배 고르기">' + days.map(function (d) {
      var c = m.people.filter(function (p) { return did(p, d); }).length;
      return '<a href="' + href({ v: 'read', date: d }) + '"' + (d === r.date ? ' aria-current="date"' : '') + '><b>' + S.wd(d) + '</b><small>' + S.md(d) + '</small><span>' + c + '명</span></a>';
    }).join('') + '</nav>' + S.groups(m).map(function (g) {
      return '<section class="who" style="--pen:' + pen(g) + '"><h2>' + esc(g) + '</h2><div>' + m.people.filter(function (p) { return p.g === g; }).map(function (p, i) {
        var k = did(p, r.date);
        return k ? '<button type="button" data-act="open" data-pid="' + p.id + '" data-date="' + r.date + '">' + mark('o', i) + '<span>' + esc(p.show) + '</span></button>' : '<p>' + mark(S.mark(m, p, r.date), 0) + '<span>' + esc(p.show) + '</span></p>';
      }).join('') + '</div></section>';
    }).join('') + '<p class="q">이름을 누르면 큐티를 읽을 수 있어요.</p></div>';
  }
  function when(t) { return t ? new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(t) : ''; }
  function openEntry(pid, d) {
    var m = st.m, p = m.people.filter(function (x) { return x.id === pid; })[0], my = {}, urls = [];
    if (!p) return;
    st.reading = my;
    var line = m.people.filter(function (x) { return m.done[x.id] && m.done[x.id][d]; }), i = line.indexOf(p), nav = function (x, t, c) { return x ? '<button type="button" class="b" data-act="open" data-pid="' + x.id + '" data-date="' + d + '">' + (c === 'l' ? ic('l') : '') + esc(x.show) + (c === 'r' ? ic('r') : '') + '</button>' : '<span></span>'; };
    open(p.g + ' ' + p.show, '<p class="wait">불러오는 중…</p>');
    dlg.className = 'paper';
    Promise.all([D.entries(pid, d), st.claims && !D.demo ? st.claims : D.claims()]).then(function (v) {
      if (st.reading !== my || !dlg.open) return;
      var list = v[0]; st.claims = v[1];
      var known = st.claims[pid] || [];
      $('#dlgB').innerHTML = '<p class="dt">' + S.long(d, true) + '</p>' + (list.length ? list.map(function (e, k) {
        var mine = e.uid === 'adm', fresh = !mine && known.length && known.indexOf(e.uid) < 0;
        return '<article class="en">' + (e.title ? '<h3>' + esc(e.title) + '</h3>' : '') + (e.passage ? '<p class="ps">' + esc(e.passage) + '</p>' : '') +
          (e.text ? '<div class="tx">' + e.text.split(/\n\n(?=\[)/).map(function (s) { var x = s.match(/^\[([^\]\n]{1,12})\]\n([\s\S]*)$/); return x ? '<h4>' + esc(x[1]) + '</h4><p>' + esc(x[2]) + '</p>' : '<p>' + esc(s) + '</p>'; }).join('') + '</div>' : '') +
          (e.photos ? '<div class="ph" data-e="' + esc(e.id) + '"><p class="wait">사진을 불러오는 중…</p></div>' : '') + (!e.text && !e.photos ? '<p class="only">글 없이 ‘냄’만 표시했어요.</p>' : '') +
          '<footer><span>' + (mine ? '관리자가 올림, ' : '') + when(e.first) + (e.at - e.first > 60000 && !mine ? ', ' + when(e.at) + '에 고침' : '') + '</span>' +
          (fresh ? '<p class="new">이 이름을 처음 고른 기기가 아닌 곳에서 냈어요.' + (admin() ? ' <button type="button" class="t" data-act="trust" data-pid="' + pid + '" data-uid="' + esc(e.uid) + '">본인이 맞아요</button>' : '') + '</p>' : '') +
          (admin() ? '<div class="fx">' + (mine ? '<button type="button" class="t" data-act="edit" data-k="' + k + '">고치기</button>' : '') + '<button type="button" class="t bad" data-act="del" data-k="' + k + '">지우기</button></div>' : '') + '</footer></article>';
      }).join('') : '<p class="only">큐티를 찾지 못했어요. 지워졌을 수 있어요.</p>') + '<nav class="np">' + nav(line[i - 1], '', 'l') + nav(line[i + 1], '', 'r') + '</nav>';
      st.list = list;
      $$('.ph', dlg).forEach(function (box) {
        D.photos(box.getAttribute('data-e')).then(function (ph) {
          if (!box.isConnected) return;
          box.innerHTML = ph.length ? '' : '<p class="only">사진은 자리를 비우느라 지웠어요. 냄 기록은 남아 있어요.</p>';
          ph.forEach(function (x, n) { var u = URL.createObjectURL(new Blob([x.bytes], { type: 'image/jpeg' })), a = document.createElement('a'), im = new Image(); urls.push(u); a.href = u; a.target = '_blank'; a.rel = 'noopener'; im.src = u; im.width = x.w; im.height = x.h; im.alt = p.show + '의 큐티 사진 ' + (n + 1); a.appendChild(im); box.appendChild(a); });
        }).catch(function (e) { box.innerHTML = '<p class="only">' + esc(say(e)) + '</p>'; });
      });
      dlg.addEventListener('close', function () { urls.forEach(function (u) { URL.revokeObjectURL(u); }); }, { once: true });
    }).catch(function (e) { if (st.reading === my && dlg.open) $('#dlgB').innerHTML = '<p class="only">' + esc(say(e)) + '</p>'; });
  }
  /* 새로 받아 다시 그려요. d가 있으면 큐티 보기를 그 날짜로 옮겨서, 방금 올린 것이 바로 보이게 해요. */
  function again(yms, d) { return need(yms, true).then(function () { show(d); }); }
  function show(d) { var h = '#read/' + d; if (d && st.r && st.r.v === 'read' && location.hash !== h) location.hash = h; else go(); }

  var ACT = {
    open: function (b) { openEntry(b.getAttribute('data-pid'), b.getAttribute('data-date')); },
    trust: function (b) { var pid = b.getAttribute('data-pid'), u = (st.claims[pid] || []).concat(b.getAttribute('data-uid')); work(b, function () { return D.trust(pid, u).then(function () { st.claims[pid] = u; b.closest('.new').remove(); toast('본인 기기로 적어 뒀어요.'); }); }); },
    del: function (b) {
      var e = st.list[+b.getAttribute('data-k')], left = st.list.filter(function (x) { return x !== e && x.uid === e.uid; }).length;
      ask('이 큐티를 지울까요?', '되돌릴 수 없어요.' + (st.list.length > 1 ? '' : ' 이날 ‘냄’ 표시도 없어져요.'), '지우기').then(function (y) {
        if (!y) return openEntry(e.pid, e.date);
        D.remove(e, !left, S.shutDay(S.now(st.m), e.date)).then(function () { toast('지웠어요.'); return again([e.date.slice(0, 7)]); }).catch(function (x) { toast(say(x), 4600); });
      });
    },
    edit: function (b) { var e = st.list[+b.getAttribute('data-k')]; writeFor({ pid: e.pid, date: e.date, title: e.title, passage: e.passage, text: e.text, had: e.photos || 0, edit: true }); },
    put: function () { putStart(st.r.date); },
    days: function (b) { weekDays(b.getAttribute('data-w')); },
    save: function () { saveSheet(); },
    /* 관리자용은 로그인까지 해야 기억해요 */
    side: function (b) { var w = b.getAttribute('data-side'), go2 = function () { if (w === 'us') remember(w); side(w); came = true; }; if (us()) part(go2); else go2(); },
    rename: function (b) { work(b, function () { var id = st.me.pid, bare = !Object.keys(st.m.done[id] || {}).length; return D.names().then(function (c) { part(function () { whoami(c, id, false, bare); }); }); }); },
    leave: function () { var o = D.depts().length > 1; ask('로그아웃할까요?', (st.main.dept || '이 부서') + '에서 나가요. 이 기기에서만 나가고, 낸 큐티와 기록은 그대로예요. 입장 코드를 다시 넣으면 들어올 수 있어요.' + (o ? ' 다른 부서는 그대로 들어가 있어요.' : ''), '로그아웃').then(function (y) { if (y) { clean(); D.leave(); toast('로그아웃했어요.'); } }); },
    logout: function () { close(); D.logout(); },
    /* 전체 메뉴(부서원): 부서 바꾸기, 이름 바꾸기, 나가기, 관리자용 */
    depts: function () {
      if (!us()) { open('메뉴', '<section class="all"><div class="dl">' + allRow('side', '부서원 화면으로 가기', '입장 코드로 들어가 큐티를 내요', ' data-side="us"') + allRow('logout', '로그아웃', esc(st.user.email) + '. 다른 계정으로 들어갈 때도 눌러요') + '</div></section>'); return; }
      var p = st.people[st.me.pid] || { g: '', n: '' }, row = allRow, boss = who();
      open('메뉴', '<section class="all"><h3>내 부서</h3><div class="dl">' + D.depts().map(hopBtn).join('') + row('more', '다른 부서 들어가기', '그 부서 입장 코드를 넣어요') + '</div></section><section class="all"><h3>이 기기</h3><div class="dl">' +
        row('rename', '이름 바꾸기', '지금은 ' + esc(p.g + ' ' + p.n + (p.x ? ' (' + p.x + ')' : ''))) + row('leave', '로그아웃', esc(st.main.dept) + '에서 나가요. 낸 큐티는 그대로 있어요') + row('side', boss ? '관리자 화면으로 가기' : '관리자 로그인', boss ? esc(boss) : '부서를 만들거나 관리하는 사람만 써요', ' data-side="admin"') + '</div></section>');
    },
    hop: function (b) { var id = b.getAttribute('data-dept'); if (id === D.did() && st.main) { close(); return; } part(function () { clean(); main.innerHTML = '<p class="wait">불러오는 중…</p>'; D.hop(id); }); },
    more: function () { part(function () { pinGate('', '', true); }); }
  };
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (b && ACT[b.getAttribute('data-act')]) ACT[b.getAttribute('data-act')](b); });
  document.addEventListener('change', function (e) { if (e.target.matches('[data-jump]') && e.target.value) location.hash = e.target.value; });

  function allRow(act, t, d, more) { return '<button type="button" data-act="' + act + '"' + (more || '') + '><span><b>' + t + '</b>' + (d ? '<small>' + d + '</small>' : '') + '</span>' + ic(act === 'more' ? 'plus' : 'r') + '</button>'; }
  function hopBtn(x) { return '<button type="button" data-act="hop" data-dept="' + esc(x.did) + '"' + (x.on ? ' aria-current="true"' : '') + '><span><b>' + esc(x.dept || '부서') + '</b><small>' + esc(x.g + ' ' + x.n) + '</small></span>' + (x.on ? '<em>지금 보는 부서</em>' : ic('r')) + '</button>'; }
  /* 부서를 옮기면 보던 것을 비우고 첫 화면부터 */
  function clean() { close(); Object.keys(st.box || {}).forEach(function (d) { drop(st.box[d]); }); st.main = null; st.marks = {}; st.box = {}; st.claims = null; st.me = null; st.lit = ''; last = null; turn++; history.replaceState(null, '', location.pathname + location.search); }
  function part(then) {
    var left = Object.keys(st.box || {}).some(function (d) { return st.box[d].pages.length && (!didDay(d) || st.box[d].edit); });
    if (!left) { close(); then(); return; }      // 물을 때는 창을 닫지 않고 내용만 바꿔요(닫힘 신호가 늦게 와서 새 물음이 지워져요)
    ask('아직 안 낸 사진이 있어요', '부서를 옮기면 골라 둔 사진은 사라져요. 적던 글은 남아요.', '옮기기').then(function (y) { if (y) then(); });
  }

  /* ---------- 큐티 내기(부서원) ----------
     창문(칸)이 곧 날짜 고르기예요. 고른 사진과 적던 글은 다 낼 때까지 날짜마다 들고 있어요(st.box). 글은 화면을 닫아도 남아요. */
  var MOST = 10, LESS = { edge: 1400, goal: 140 * 1024 }, DRAFT = 'qt-us-draft';
  function drafts() { try { return JSON.parse(localStorage.getItem(DRAFT)) || {}; } catch (e) { return {}; } }
  function draftKey(d) { return d + '/' + D.did() + '/' + st.me.pid; }
  function draft(d, v) { var o = drafts(), k = draftKey(d); if (v) o[k] = v; else delete o[k]; Object.keys(o).sort().slice(0, -20).forEach(function (x) { delete o[x]; }); try { localStorage.setItem(DRAFT, JSON.stringify(o)); } catch (e) { } }
  function openWeeks() {
    var m = S.now(st.m), cur = S.weekStart(m.today, m.first), out = [], w = cur, i = 0;
    for (; i < 4; i++, w = S.add(w, -7)) if (!S.closed(m, w)) { var x = S.week(m, w, ''); if (x.days.length) out.unshift(x); }
    return out;
  }
  function meIn() { return st.m.people.filter(function (p) { return p.id === st.me.pid; })[0]; }
  function didDay(d) { return !!(st.m.done[st.me.pid] || {})[d]; }
  function write(r) {
    var ws = openWeeks(), m = st.m, p = meIn(), can = [], head = '<header class="vh"><h1>큐티 내기</h1></header>';
    ws.forEach(function (w) { w.days.forEach(function (d) { if (d <= m.today) can.push(d); }); });
    if (!can.length) { r.date = ''; return head + '<div class="hush"><p>' + (ws.length ? '이번 주 첫 예배는 ' + S.long(ws[0].days[0]) + '이에요. 그날부터 낼 수 있어요.' : '이번 주는 마감됐어요. ' + S.long(S.add(S.weekStart(m.today, m.first), 7)) + '부터 다음 주 큐티를 낼 수 있어요.') + '</p>' + (st.main.show === false ? '' : '<a class="b" href="#week">부서 현황 보기</a>') + '</div>'; }
    // 고른 날이 없으면 오늘, 오늘 것을 냈으면 가장 최근에 빠진 날
    if (can.indexOf(r.date) < 0) r.date = can.filter(function (d) { return !didDay(d); }).pop() || can[can.length - 1];
    return head + '<div class="wr" style="--pen:' + pen(p.g) + '">' + ws.map(function (w) {
      return dueLine(w) + '<nav class="wdays" aria-label="' + S.long(w.days[0]) + ' 주, 예배 고르기">' + w.days.map(function (d, i) {
        var on = didDay(d), t = mark(on ? 'o' : '-', i, st.lit === d ? ' lit' : '') + '<b>' + S.wd(d) + '</b><small>' + S.md(d) + '</small><span class="sr">' + (on ? '냄' : '아직') + '</span>';
        return d > m.today ? '<p>' + t + '</p>' : '<a href="#write/' + d + '"' + (d === r.date ? ' aria-current="date"' : '') + '>' + t + '</a>';
      }).join('') + '</nav>';
    }).join('') + '<section id="wr" aria-live="polite"><p class="wait">불러오는 중…</p></section></div>';
  }
  function writeOn(r) {
    var el = $('#wr'), d = r.date, b; if (!el) return;
    st.lit = '';
    b = st.box[d] = st.box[d] || { pages: [], text: drafts()[draftKey(d)] || '', had: null, own: undefined, edit: false };
    if (!didDay(d) || b.edit || b.own) { drawWrite(el, d, b); return; }
    D.own(d).then(function (o) { b.own = o; if (el.isConnected) drawWrite(el, d, b); }).catch(function (e) { if (el.isConnected) { el.innerHTML = '<p class="only">' + esc(say(e)) + '</p><button type="button" class="b" id="wa">다시 불러오기</button>'; $('#wa', el).onclick = function () { go(true); }; } });
  }
  function urlOf(x) { if (!x.url) x.url = URL.createObjectURL(x.f || new Blob([x.bytes], { type: 'image/jpeg' })); return x.url; }
  function drop(b) { b.pages.forEach(function (x) { if (x.url) URL.revokeObjectURL(x.url); }); }
  function drawWrite(el, d, b) {
    var day = S.long(d), o = b.own, X = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    if (didDay(d) && !b.edit) {     // 이미 낸 날
      el.innerHTML = '<h2>' + day + '</h2>' + (o ? '<p class="okay">냈어요. 관리자와 나만 볼 수 있어요.</p>' + (o.photos.length ? '<div class="ph">' + o.photos.map(function (x, i) { return '<a href="' + urlOf(x) + '" target="_blank" rel="noopener"><img src="' + urlOf(x) + '" width="' + x.w + '" height="' + x.h + '" alt="낸 큐티 ' + (i + 1) + '"></a>'; }).join('') + '</div>' : '') + (o.text ? '<div class="tx"><p>' + esc(o.text) + '</p></div>' : '') + (!o.photos.length && !o.text ? '<p class="only">사진은 자리를 비우느라 지워졌어요. 냄 기록은 남아 있어요.</p>' : '') : '<p class="okay">냈어요. 다른 기기에서 냈거나 관리자가 올려 줬어요.</p>') +
        '<div class="acts l"><button type="button" class="b" id="we">' + (o ? '고쳐서 다시 내기' : '이 기기에서 또 내기') + '</button></div>';
      $('#we', el).onclick = function () {
        b.edit = true; b.had = o ? o.photos.length : null;
        if (o) { b.pages = o.photos.map(function (x) { return { bytes: x.bytes, w: x.w, h: x.h, turn: 0 }; }); b.text = b.text || o.text; }
        drawWrite(el, d, b);
      };
      return;
    }
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);     // 아이폰이 HEIC를 JPG로 바꿔서 건네줘요
    el.innerHTML = '<h2>' + day + '</h2><label class="drop" id="wd"><input type="file" class="sr" id="wf" accept="' + (ios ? 'image/jpeg,image/png' : 'image/*') + ',application/pdf" multiple>' + ic('write') + '<b></b><span>여러 장도 한 번에 골라요. ' + MOST + '장까지</span></label><div class="tray"></div>' +
      '<details class="byt"' + (b.text ? ' open' : '') + '><summary>글로 적기</summary><textarea id="wt" rows="8" maxlength="20000" aria-label="큐티 글" placeholder="여기에 적거나, 써 둔 큐티를 붙여 넣어요">' + esc(b.text) + '</textarea></details>' +
      '<p class="er" role="alert"></p><div class="acts"><button type="button" class="b" id="wx"' + (b.edit ? '' : ' hidden') + '>그만두기</button><button type="button" class="b hot" id="wo"></button></div>';
    var box = $('.tray', el), er = $('.er', el), btn = $('#wo', el), txt = $('#wt', el), f = $('#wf', el), zone = $('#wd', el);
    var label = function () { btn.textContent = S.dayName(d) + ' 큐티 ' + (b.edit && o ? '다시 내기' : '내기'); $('b', zone).textContent = b.pages.length ? '더 올리기' : '사진이나 PDF 올리기'; zone.classList.toggle('some', !!b.pages.length); };
    var draw = function () {
      box.replaceChildren.apply(box, b.pages.map(function (x, i) {
        var c = document.createElement('div'); c.className = 'pc ok';
        c.innerHTML = '<div class="im"><img alt="올릴 큐티 ' + (i + 1) + '"><button type="button" class="tn" aria-label="' + (i + 1) + '번째 돌리기">' + ic('turn') + '</button><button type="button" class="rm" aria-label="' + (i + 1) + '번째 빼기">' + X + '</button></div>';
        var im = $('img', c); im.src = urlOf(x); im.style.transform = 'rotate(' + x.turn * 90 + 'deg)';
        $('.tn', c).onclick = function () { x.turn = (x.turn + 1) % 4; im.style.transform = 'rotate(' + x.turn * 90 + 'deg)'; };
        $('.rm', c).onclick = function () { b.pages.splice(b.pages.indexOf(x), 1); if (x.url) URL.revokeObjectURL(x.url); er.textContent = ''; draw(); };
        return c;
      })); label();
    };
    var add = function (files) {
      er.textContent = ''; if (!files.length || zone.classList.contains('busy')) return;
      zone.classList.add('busy'); $('b', zone).textContent = '여는 중…'; f.disabled = btn.disabled = true;
      var over = false, wrong = null;
      files.reduce(function (q, x) {
        return q.then(function () {
          var room = MOST - b.pages.length, pdf = x.type === 'application/pdf' || /\.pdf$/i.test(x.name);
          if (room < 1) { over = true; return; }
          if (!pdf && !/^image\//.test(x.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(x.name)) { wrong = { code: 'kind' }; return; }
          return (pdf ? Fi.pages(x, room).then(function (v) { if (v.all > v.list.length) over = true; return v.list; }) : Fi.shrink(x, 0, { edge: 1600, goal: 1e7 }).then(function (v) { return [v.blob]; })).then(function (l) { l.forEach(function (y) { b.pages.push({ f: y, turn: 0 }); }); }, function (e) { wrong = e; });
        });
      }, Promise.resolve()).then(function () {
        zone.classList.remove('busy'); f.disabled = btn.disabled = false; f.value = ''; if (!el.isConnected) return; draw();
        er.textContent = [wrong ? say(wrong) : '', over ? '한 날에 ' + MOST + '장까지라 앞의 ' + MOST + '장만 담았어요.' : ''].filter(Boolean).join(' ');
      });
    };
    f.onchange = function () { add([].slice.call(f.files)); };
    zone.ondragover = function (e) { e.preventDefault(); zone.classList.add('over'); }; zone.ondragleave = function () { zone.classList.remove('over'); };
    zone.ondrop = function (e) { e.preventDefault(); zone.classList.remove('over'); add([].slice.call(e.dataTransfer.files)); };
    txt.oninput = function () { b.text = txt.value; er.textContent = ''; clearTimeout(b.t); b.t = setTimeout(function () { if (st.me) draft(d, b.text.trim() ? b.text : ''); }, 300); };
    $('#wx', el).onclick = function () { drop(b); clearTimeout(b.t); draft(d, ''); st.box[d] = { pages: [], text: '', had: null, own: o, edit: false }; go(); };
    btn.onclick = function () {
      var text = b.text.replace(/\r\n/g, '\n').trim(), k = b.pages.length;
      if (!k && !text) { er.textContent = '사진이나 PDF를 올리거나 글을 적어 주세요.'; return; }
      if (S.shutDay(S.now(st.m), d)) { er.textContent = '이 주는 방금 마감됐어요. 관리자에게 말하면 대신 올려 줄 수 있어요.'; return; }
      el.classList.add('sending');
      work(btn, function () {
        if (k) btn.textContent = '올리는 중…';
        return b.pages.reduce(function (q, x) { return q.then(function (l) { return (x.bytes && !x.turn ? Promise.resolve(x) : Fi.shrink(x.f || new Blob([x.bytes], { type: 'image/jpeg' }), x.turn, LESS)).then(function (y) { l.push(y); return l; }); }); }, Promise.resolve([])).then(function (l) {
          return D.turnIn({ date: d, text: text, photos: l, had: b.had }, function (n) { btn.textContent = k + '장 가운데 ' + n + '장 올림'; });
        }).then(function () {
          clearTimeout(b.t); draft(d, ''); drop(b); delete st.box[d]; st.lit = d;
          return need([d.slice(0, 7)], true).catch(function () { delete st.marks[d.slice(0, 7)]; });
        }).then(function () {
          var w = S.week(st.m, S.weekStart(d, st.m.first), ''), n = w.days.filter(didDay).length;
          toast(n >= w.days.length ? '냈어요. 이 주 큐티를 모두 냈어요!' : '냈어요. 이 주 ' + w.days.length + '번 가운데 ' + n + '번 냈어요.', 4200);
          if (st.r && st.r.v === 'write') { history.replaceState(history.state, '', '#write/' + d); go(); window.scrollTo(0, 0); }
        }, function (e) {
          el.classList.remove('sending'); label();
          if (e.code !== 'denied') throw e;
          // 막힌 까닭이 바뀐 입장 코드인지, 마감인지 알아봐요
          return D.club().then(function () { er.textContent = '받지 못했어요. 마감이 지났을 수 있어요. 고른 것은 그대로 있으니 화면을 새로 열어 보고, 그래도 안 되면 관리자에게 알려 주세요.'; }, function (x) { if (x.code === 'denied') gate('lost'); else throw x; });
        });
      }, er);
    };
    draw();
  }

  /* ---------- 대신 올리기 ---------- */
  var ROOM = 300 * 1024 * 1024;       // 무료 1GiB를 여러 부서가 함께 써서 한 부서 몫을 정해 뒀어요. 넘으면 관리자의 대신 올리기만 막고, 부서원은 계속 낼 수 있어요
  function dayOptions(d) { var m = st.m, o = '', x = m.today, n = 0; for (; n < 40; x = S.add(x, -1)) { if (S.has(m, x)) { n++; o += '<option value="' + x + '"' + (x === d ? ' selected' : '') + '>' + S.long(x) + '</option>'; } if (x < S.add(m.today, -120)) break; } return o; }
  function peopleOptions(d, pick) {
    var m = st.m;
    return '<option value="">사람 고르기</option>' + S.groups(m).map(function (g) { return '<optgroup label="' + esc(g) + '">' + m.people.filter(function (p) { return p.g === g; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === pick ? ' selected' : '') + '>' + esc(p.show) + (m.done[p.id] && m.done[p.id][d] ? ' (냄)' : '') + '</option>'; }).join('') + '</optgroup>'; }).join('');
  }
  function putStart(d) {
    var m = st.m; if (!S.has(m, d) || d > m.today) d = S.services(m, S.add(m.today, -14), m.today).pop() || m.today;
    var pics = 'image/*'; if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) pics = 'image/jpeg,image/png';   // 아이폰이 HEIC를 JPG로 바꿔서 건네줘요
    open('대신 올리기', '<label class="f"><span>예배 날짜</span><select id="pd">' + dayOptions(d) + '</select></label><div class="ways">' +
      '<label class="way" tabindex="0"><b>사진 올리기</b><span>여러 장을 한 번에 고르고 사람을 붙여요</span><input type="file" id="pf" accept="' + pics + '" multiple class="sr" tabindex="-1"></label>' +
      '<button type="button" class="way" id="pt"><b>글 붙여 넣기</b><span>한 사람씩 이어서 올려요</span></button>' +
      '<button type="button" class="way" id="po"><b>냄만 표시하기</b><span>종이나 말로 확인한 사람</span></button></div>', function (b) {
      var day = function () { return $('#pd', b).value; };
      $('#pf', b).onchange = function () { if (this.files.length) tray([].slice.call(this.files), day()); };
      $('.way', b).onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#pf', b).click(); } };
      $('#pt', b).onclick = function () { writeFor({ pid: '', date: day() }); };
      $('#po', b).onclick = function () { onlyMark(day()); };
    });
  }
  function lateOf(d, had) { return S.shutDay(S.now(st.m), d) ? (had ? 'edit' : 'add') : ''; }
  var LATE = '이 주는 마감됐어요. 관리자는 올릴 수 있고, 마감 뒤에 고친 자취가 관리자에게만 남아요.';
  function lateNote(el, d) { el.textContent = lateOf(d) ? LATE : ''; }
  /* 그날 이미 낸 것이 있으면 먼저 물어봐요. 본인이 낸 큐티는 절대 덮지 않고 따로 남아요. */
  function check(list) {
    return Promise.all(list.map(function (x) { return D.entries(x.pid, x.date).then(function (e) { return { x: x, own: e.some(function (y) { return y.uid !== 'adm'; }), adm: e.filter(function (y) { return y.uid === 'adm'; })[0] }; }); }));
  }
  function label(pid) { return (st.m.people.filter(function (p) { return p.id === pid; })[0] || {}).show || ''; }
  function confirmIn(box, text, yes) {
    return new Promise(function (ok) {
      var q = $('.sure', box) || box.appendChild(document.createElement('div')); q.className = 'sure'; q.setAttribute('role', 'alert');
      q.innerHTML = '<p>' + esc(text) + '</p><div class="acts"><button type="button" class="b">그만두기</button><button type="button" class="b hot">' + esc(yes) + '</button></div>';
      $$('button', q)[0].onclick = function () { q.remove(); ok(false); }; $$('button', q)[1].onclick = function () { q.remove(); ok(true); }; q.scrollIntoView({ block: 'nearest' }); $$('button', q)[1].focus();
    });
  }
  function writeFor(o) {
    var count = '';
    open(o.edit ? '올린 큐티 고치기' : '글 붙여 넣기', '<div class="two"><label class="f"><span>예배 날짜</span><select id="wd"' + (o.edit ? ' disabled' : '') + '>' + dayOptions(o.date) + (o.edit ? '<option selected value="' + o.date + '">' + S.long(o.date) + '</option>' : '') + '</select></label><label class="f"><span>사람</span><select id="wp"' + (o.edit ? ' disabled' : '') + '>' + peopleOptions(o.date, o.pid) + '</select></label></div>' +
      '<label class="f"><span>큐티 글</span><textarea id="wt" rows="9" maxlength="20000" placeholder="받은 글을 여기에 붙여 넣어요">' + esc(o.text || '') + '</textarea></label><p class="hint ln"></p><p class="er" role="alert"></p><div class="acts"><button type="button" class="b" data-close>' + (o.edit ? '취소' : '끝내기') + '</button><button type="button" class="b hot" id="wo">' + (o.edit ? '고치기' : '올리고 다음 사람') + '</button></div>', function (b) {
      dlg.classList.add('hold');
      var day = $('#wd', b), who = $('#wp', b), txt = $('#wt', b), er = $('.er', b);
      day.onchange = function () { who.innerHTML = peopleOptions(day.value, who.value); lateNote($('.ln', b), day.value); }; lateNote($('.ln', b), o.date);
      $('#wo', b).onclick = function () {
        var btn = this, x = { pid: who.value, date: day.value, text: txt.value.trim(), title: o.title, passage: o.passage };
        if (!x.pid) { er.textContent = '사람을 골라 주세요.'; who.focus(); return; }
        if (!x.text && !o.had) { er.textContent = '글을 붙여 넣어 주세요. 글이 없으면 ‘냄만 표시하기’로 올려요.'; txt.focus(); return; }
        work(btn, function () {
          return (o.edit ? Promise.resolve([{ x: x, own: false, adm: null }]) : check([x])).then(function (r) {
            var c = r[0]; x.late = lateOf(x.date, o.edit || c.adm || c.own); x.from = o.edit ? o.had : c.adm ? c.adm.photos || 0 : 0;
            var q = c.adm && c.adm.text ? label(x.pid) + '님은 이날 전에 올린 글이 있어요. 지금 글로 바꿀까요?' : c.own ? label(x.pid) + '님이 이날 직접 낸 큐티가 있어요. 그대로 두고 이 글도 함께 남길까요?' : '';
            return q ? confirmIn(b, q, c.adm && c.adm.text ? '바꾸기' : '함께 남기기') : true;
          }).then(function (y) {
            if (!y) return;
            return D.put(x).then(function () { return need([x.date.slice(0, 7)], true); }).then(function () {
              count = x.date; toast(label(x.pid) + '님 큐티를 ' + (o.edit ? '고쳤어요.' : '올렸어요.'));
              if (o.edit) { close(); return; }
              txt.value = ''; var g = st.m.people, i = g.findIndex(function (p) { return p.id === x.pid; }), nx = g.slice(i + 1).concat(g.slice(0, i)).filter(function (p) { return !(st.m.done[p.id] && st.m.done[p.id][x.date]); })[0];
              who.innerHTML = peopleOptions(x.date, nx ? nx.id : ''); txt.focus();
            });
          });
        }, er);
      };
      dlg.addEventListener('close', function () { if (count) show(count); }, { once: true });
    });
  }
  function onlyMark(d) {
    var m = st.m;
    open('냄만 표시하기', '<label class="f"><span>예배 날짜</span><select id="od">' + dayOptions(d) + '</select></label><div id="ol"></div><p class="hint ln"></p><p class="er" role="alert"></p><div class="acts"><button type="button" class="b" data-close>취소</button><button type="button" class="b hot" id="oo">표시하기</button></div>', function (b) {
      var fill = function () {
        var day = $('#od', b).value; lateNote($('.ln', b), day);
        $('#ol', b).innerHTML = S.groups(m).map(function (g) { return '<fieldset class="ck" style="--pen:' + pen(g) + '"><legend>' + esc(g) + '</legend>' + m.people.filter(function (p) { return p.g === g; }).map(function (p) { var y = m.done[p.id] && m.done[p.id][day]; return '<label><input type="checkbox" value="' + p.id + '"' + (y ? ' checked disabled' : '') + '><span>' + esc(p.show) + '</span></label>'; }).join('') + '</fieldset>'; }).join('');
      };
      fill(); $('#od', b).onchange = fill;
      $('#oo', b).onclick = function () {
        var day = $('#od', b).value, l = $$('input:checked:not(:disabled)', b).map(function (i) { return i.value; }), er = $('.er', b);
        if (!l.length) { er.textContent = '낸 사람을 골라 주세요.'; return; }
        work(this, function () { return l.reduce(function (q, pid) { return q.then(function () { return D.put({ pid: pid, date: day, late: lateOf(day) }); }); }, Promise.resolve()).then(function () { close(); toast(l.length + '명을 냄으로 표시했어요.'); return again([day.slice(0, 7)], day); }); }, er);
      };
    });
  }
  /* 고른 사진마다 사람을 붙여요. 같은 사람을 여러 장에 고르면 한 큐티로 묶여요. */
  function tray(files, d) {
    var L = files.slice(0, 40).map(function (f) { return { f: f, turn: 0, pid: '', d: d }; });
    open('사진에 사람 붙이기', '<p class="hint">한 사람이 여러 장이면 같은 이름을 고르면 돼요.' + (lateOf(d) ? ' ' + LATE : '') + (files.length > 40 ? ' 한 번에 40장까지라 앞의 40장만 가져왔어요.' : '') + '</p><div class="tray"></div><p class="er" role="alert"></p><div class="acts"><button type="button" class="b" data-close>취소</button><button type="button" class="b hot" id="to">모두 올리기</button></div>', function (b) {
      dlg.classList.add('hold'); dlg.classList.add('wide');
      var box = $('.tray', b), er = $('.er', b), urls = [];
      L.forEach(function (x, i) {
        var c = document.createElement('div'); c.className = 'pc';
        c.innerHTML = '<div class="im"><img alt="고른 사진 ' + (i + 1) + '"><button type="button" class="tn" aria-label="사진 돌리기">' + ic('turn') + '</button><button type="button" class="rm" aria-label="이 사진 빼기">' + '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><select class="pp" aria-label="사진 ' + (i + 1) + '의 사람">' + peopleOptions(x.d, '') + '</select><select class="pd2" aria-label="사진 ' + (i + 1) + '의 예배 날짜">' + dayOptions(x.d) + '</select>';
        var u = URL.createObjectURL(x.f), im = $('img', c); urls.push(u); im.src = u; im.onerror = function () { c.classList.add('no'); im.alt = '열 수 없는 사진'; };
        $('.tn', c).onclick = function () { x.turn = (x.turn + 1) % 4; im.style.transform = 'rotate(' + x.turn * 90 + 'deg)'; };
        $('.rm', c).onclick = function () { x.gone = true; c.remove(); };
        $('.pp', c).onchange = function () { x.pid = this.value; c.classList.toggle('ok', !!x.pid); er.textContent = ''; };
        $('.pd2', c).onchange = function () { x.d = this.value; $('.pp', c).innerHTML = peopleOptions(x.d, x.pid); };
        x.c = c; box.appendChild(c);
      });
      dlg.addEventListener('close', function () { urls.forEach(function (u) { URL.revokeObjectURL(u); }); }, { once: true });
      $('#to', b).onclick = function () {
        var btn = this, live = L.filter(function (x) { return !x.gone && !x.up; }), bare = live.filter(function (x) { return !x.pid; })[0], jobs = {}, done = 0;
        if (!live.length) { er.textContent = '올릴 사진이 없어요.'; return; }
        if (bare) { er.textContent = '사람을 고르지 않은 사진이 있어요.'; bare.c.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); $('.pp', bare.c).focus({ preventScroll: true }); return; }
        live.forEach(function (x) { var k = x.pid + x.d; (jobs[k] = jobs[k] || { pid: x.pid, date: x.d, l: [] }).l.push(x); });
        jobs = Object.keys(jobs).map(function (k) { return jobs[k]; });
        work(btn, function () {
          return D.room().then(function (m) { if (m.b > ROOM) { var e = new Error('room'); e.code = 'room'; throw e; } return check(jobs); }).then(function (r) {
            r.forEach(function (c) { c.x.adm = c.adm; });
            var own = r.filter(function (c) { return c.own; }), had = r.filter(function (c) { return c.adm && c.adm.photos; }), t = [];
            if (own.length) t.push(own.map(function (c) { return label(c.x.pid); }).join(', ') + '님은 직접 낸 큐티가 있어요. 그대로 두고 사진도 함께 남겨요.');
            if (had.length) t.push(had.map(function (c) { return label(c.x.pid); }).join(', ') + '님은 전에 올린 사진이 있어요. 그 뒤에 이어 붙여요.');
            var over = r.filter(function (c) { return (c.adm && c.adm.photos || 0) + c.x.l.length > 10; })[0];
            if (over) { er.textContent = label(over.x.pid) + '님 사진이 10장을 넘어요. 한 번 큐티에 10장까지 올릴 수 있어요.'; return false; }
            return t.length ? confirmIn(b, t.join(' '), '계속 올리기') : true;
          }).then(function (y) {
            if (!y) return;
            $$('select,.tn,.rm', b).forEach(function (e) { e.disabled = true; });
            var note = function () { btn.textContent = live.length + '장 중 ' + done + '장 올림'; }; note();
            return jobs.reduce(function (q, j) {
              return q.then(function () {
                return j.l.reduce(function (a, x) { return a.then(function (o) { return Fi.shrink(x.f, x.turn).then(function (p) { o.push(p); return o; }, function (e) { x.c.classList.add('no'); throw e; }); }); }, Promise.resolve([]));
              }).then(function (ph) {
                return D.put({ pid: j.pid, date: j.date, late: lateOf(j.date, j.adm), photos: ph, from: j.adm ? j.adm.photos || 0 : 0, text: j.adm ? j.adm.text : '', title: j.adm ? j.adm.title : '', passage: j.adm ? j.adm.passage : '' }, function () { done++; note(); });
              }).then(function () { j.l.forEach(function (x) { x.up = true; x.c.classList.add('up'); }); });
            }, Promise.resolve()).then(function () {
              var y = {}; jobs.forEach(function (j) { y[j.date.slice(0, 7)] = 1; });
              close(); toast('사진 ' + done + '장을 올렸어요.'); return again(Object.keys(y), jobs[0].date);
            }).catch(function (e) { btn.textContent = '남은 사진 올리기'; $$('.pc:not(.up) select,.pc:not(.up) .tn,.pc:not(.up) .rm', b).forEach(function (x) { x.disabled = false; }); throw e; });
          });
        }, er);
      };
    });
  }

  /* ---------- 저장 ---------- */
  function saveSheet() {
    var r = st.r, name = { week: '주간-' + r.ws, month: '월별-' + r.ym, cohort: unit() + '별-' + r.ym, person: '개별-' + r.ym }[r.v] + (r.g ? '-' + r.g : '');
    open('저장하기', '<div class="ways"><button type="button" class="way" data-k="png"><b>그림으로</b><span>지금 보는 쪽 그대로 한 장</span></button><button type="button" class="way" data-k="pdf"><b>PDF로</b><span>지금 보는 쪽 그대로 한 장</span></button><button type="button" class="way" data-k="print"><b>인쇄하기</b><span>종이에는 밝은 쪽으로 나와요</span></button></div><p class="hint">큐티 글과 사진은 들어가지 않아요. 이름은 들어가요.</p><p class="er" role="alert"></p>', function (b) {
      $$('[data-k]', b).forEach(function (x) {
        x.onclick = function () {
          var k = x.getAttribute('data-k');
          work(x, function () {
            return window.QTPoster.draw(r, st.m, k === 'print' ? 'chart' : look(), { pen: pen, joinNames: S.joinNames }).then(function (c) {
              if (k === 'png') return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }).then(function (f) { return Fi.send(f, '큐티-' + name + '.png'); });
              if (k === 'pdf') return Fi.pdf(c).then(function (f) { return Fi.send(f, '큐티-' + name + '.pdf'); });
              return new Promise(function (ok) {
                var im = new Image(); im.className = 'sheet'; im.alt = ''; im.onload = function () { close(); document.body.appendChild(im); document.body.classList.add('printing'); setTimeout(function () { window.print(); ok(''); }, 60); };
                im.src = c.toDataURL('image/png'); addEventListener('afterprint', function () { im.remove(); document.body.classList.remove('printing'); }, { once: true });
              });
            }).then(function (how) { if (how === 'save') { close(); toast('내려받았어요.'); } else if (how === 'share') close(); });
          }, $('.er', b));
        };
      });
    });
  }

  /* ---------- 그 주만 예배 빼고 더하기 ---------- */
  function weekDays(w) {
    var m = S.now(st.m), end = S.closed(m, w), days = [0, 1, 2, 3, 4, 5, 6].map(function (k) { return S.add(w, k); });
    open('이 주 예배', '<p>이 주에만 바뀌고, 다른 주는 그대로예요.</p><div class="swl">' + days.map(function (d) {
      var usual = S.usual(m, d), name = m.names[S.dow(d)];
      return '<label><span><b>' + S.dayName(d) + '</b> ' + S.md(d) + '<small>' + (usual ? esc(name || '예배') : '고정된 예배는 없는 날') + '</small></span><input type="checkbox" role="switch" value="' + d + '"' + (S.has(m, d) ? ' checked' : '') + '></label>';
    }).join('') + '</div><p class="tot" aria-live="polite"></p>' + (end ? '<p class="hint">이미 마감된 주예요. 바꾸면 이 주 결과의 전체 횟수가 달라지고, 고친 자취가 관리자에게만 남아요.</p>' : '') + '<p class="er" role="alert"></p><div class="acts"><button type="button" class="b" data-close>취소</button><button type="button" class="b hot" id="wk">저장</button></div>', function (b) {
      var ins = $$('input', b), tot = $('.tot', b), show = function () {
        var n = ins.filter(function (x) { return x.checked; }).length, lost = ins.filter(function (x) { return !x.checked && m.people.some(function (p) { return m.done[p.id] && m.done[p.id][x.value]; }); });
        tot.innerHTML = n ? '이 주는 총 <b>' + n + '회</b>예요. ' + n + '번 다 내면 완료로 세요.' : '이 주는 예배가 없는 주라 통계에 안 들어가요.';
        if (lost.length) tot.innerHTML += '<br>' + lost.map(function (x) { return S.dayName(x.value); }).join(', ') + '에 이미 낸 큐티는 지워지지 않고, 횟수에서만 빠져요.';
      };
      ins.forEach(function (x) { x.onchange = show; }); show();
      $('#wk', b).onclick = function () {
        var ch = ins.filter(function (x) { return x.checked !== S.has(m, x.value); });
        if (!ch.length) { close(); return; }
        work(this, function () {
          return ch.reduce(function (q, x) { return q.then(function () { var v = x.checked === S.usual(m, x.value) ? null : !x.checked; return D.setOff(x.value, v, end).then(function () { if (v == null) delete st.main.off[x.value]; else st.main.off[x.value] = v; }); }); }, Promise.resolve()).then(function () { build(); close(); toast('이 주 예배를 바꿨어요.'); go(); });
        }, $('.er', b));
      };
    });
  }

  /* ---------- 관리 ---------- */
  function dueShort() { var m = st.m, w = S.weekStart(m.today, m.first), i = Math.floor(m.due / 1440), t = m.due % 1440, p = function (n) { return (n < 10 ? '0' : '') + n; }; return (i > 4 ? '다음 ' : '') + S.dayName(S.add(w, i)) + ' ' + p(Math.floor(t / 60)) + ':' + p(t % 60); }
  function dueWord() { return '한 주 큐티는 ' + dueShort(); }
  function unitPick(v) { return '<label class="f"><span>사람을 묶는 말</span><select id="du">' + UNITS.map(function (u) { return '<option' + (u === v ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></label>'; }
  /* 부서원에게 보낼 글. 링크에 입장 코드가 들어 있어서 누르면 바로 이름 고르기부터 나와요(주소의 # 뒤라 서버로는 안 가요). */
  function guide(c) {
    return st.main.dept + ' 큐티 제출 안내\n\n1. 아래 주소를 열고 내 이름을 적어요. 로그인은 없어요.\n' + location.href.replace(/[?#].*$/, '') + '?us#code/' + c + '\n\n2. ‘큐티 내기’에서 요일을 고르고 사진이나 PDF를 올려요. 글로 적어도 돼요.\n\n' + (st.main.show === false ? '내가 낸 기록도' : '누가 냈는지도') + ' 같은 곳에서 봐요. 코드를 넣으라고 나오면 입장 코드 ' + c + ' 를 넣어 주세요.\n\n' + dueWord() + '까지 낼 수 있어요. 큐티 내용은 다른 부서원에게 안 보여요.';
  }
  var PAGES = {
    roster: {
      t: '명단', d: '들어온 사람 보기, 이름 넣고 빼기', on: function (el) {
        var gs = S.groups(st.m), gone = st.m.all.filter(function (p) { return p.end; });
        el.innerHTML = '<p>부서원이 입장 코드로 들어와 이름을 적으면 여기에 저절로 들어와요. 미리 넣어 두면 아직 안 들어온 사람도 미제출로 보이고, 그 사람이 같은 이름을 적으면 이어져요.</p><form class="add"><label class="f"><span>' + unit() + '</span><input id="ag" maxlength="12" placeholder="예: ' + (unit() === '기수' ? '11' : unit() === '목장' ? '믿음목장' : '1') + '" list="gl" autocomplete="off"><datalist id="gl">' + gs.map(function (g) { return '<option value="' + esc(g) + '">'; }).join('') + '</datalist></label><label class="f"><span>이름</span><textarea id="an" rows="3" placeholder="여러 명은 줄을 바꾸거나 쉼표로 나눠 적어요"></textarea></label><p class="er" role="alert"></p><button class="b hot">명단에 넣기</button></form>' +
          (st.fresh ? '<a class="nextup" href="#set/code"><b>다 넣었으면 부서원에게 입장 코드 보내기</b>' + ic('r') + '</a>' : '') +
          (gs.length ? gs.map(function (g) { var l = st.m.people.filter(function (p) { return p.g === g; }); return '<section class="rl" style="--pen:' + pen(g) + '"><h2>' + esc(g) + ' <small>' + l.length + '명</small></h2>' + l.map(function (p) { return '<button type="button" data-p="' + p.id + '"><span>' + esc(p.show) + '</span>' + (p.twin ? '<em>같은 이름이 있어요</em>' : '') + '</button>'; }).join('') + '</section>'; }).join('') : '') +
          (gone.length ? '<section class="sub"><h2>뺀 사람</h2>' + gone.map(function (p) { return '<div class="vw"><p><b>' + esc(p.label) + '</b><small>' + S.long(p.end, true) + ' 주부터 빠짐</small></p><button type="button" class="t" data-back="' + p.id + '">다시 넣기</button></div>'; }).join('') + '</section>' : '');
        $$('[data-back]', el).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-back'), v = Object.assign({}, st.people[id]); delete v.e; v.s = S.weekStart(S.today(), st.m.first) > v.s ? v.s : S.weekStart(S.today(), st.m.first); work(b, function () { return D.savePeople([[id, v]]).then(function () { st.people[id] = v; toast('다시 넣었어요.'); go(); }); }); }; });
        $('form', el).onsubmit = function (e) {
          e.preventDefault(); var g = groupName($('#ag', el).value), l = $('#an', el).value.split(/[\n,、]+/).map(function (x) { return x.replace(/\s+/g, ' ').trim().slice(0, 20); }).filter(Boolean), er = $('.er', el);
          if (!g) { er.textContent = eul(unit()) + ' 적어 주세요.'; return; } if (!l.length) { er.textContent = '이름을 적어 주세요.'; return; }
          if (l.length + st.m.people.length > 500) { er.textContent = '명단은 500명까지 넣을 수 있어요.'; return; }
          var same = l.filter(function (n, i) { return l.indexOf(n) !== i || st.m.people.some(function (p) { return p.g === g && p.n === n && !p.x; }); });
          if (same.length) { er.textContent = g + '에 ' + same[0] + ' 이름이 이미 있어요. 다른 사람이면 먼저 넣은 이름을 눌러 구분을 적어 주세요.'; return; }
          var s = S.weekStart(S.today(), st.main.first), o = st.m.people.filter(function (p) { return p.g === g; }).reduce(function (a, p) { return Math.max(a, p.o + 1); }, 0);
          var add = l.map(function (n, i) { return ['p' + D.rand(10), { g: g, n: n, x: '', s: s, o: o + i }]; });
          work($('form button', el), function () { return D.savePeople(add).then(function () { add.forEach(function (x) { st.people[x[0]] = x[1]; }); toast(l.length + '명을 넣었어요.'); st.fresh = true; go(); }); }, er);
        };
        $$('[data-p]', el).forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-p'), p = st.people[id];
            if (!p) return;
            open('명단 고치기', '<div class="two"><label class="f"><span>' + unit() + '</span><input id="eg" maxlength="12" value="' + esc(p.g) + '"></label><label class="f"><span>이름</span><input id="en" maxlength="20" value="' + esc(p.n) + '"></label></div><label class="f"><span>구분 (이름이 같은 사람이 있을 때만)</span><input id="ex" maxlength="12" value="' + esc(p.x || '') + '" placeholder="예: A, 98년생"></label><label class="f"><span>이날부터 세기</span><input id="es" type="date" value="' + esc(p.s || '') + '"></label><p class="er" role="alert"></p><div class="acts"><button type="button" class="t bad" id="ed">명단에서 빼기</button><button type="button" class="b hot" id="eo">고치기</button></div>', function (d) {
              $('#eo', d).onclick = function () {
                var g = groupName($('#eg', d).value), n = $('#en', d).value.trim();
                if (!g || !n) { $('.er', d).textContent = unit() + ', 이름을 모두 적어 주세요.'; return; }
                var v = Object.assign({}, p, { g: g, n: n, x: $('#ex', d).value.trim(), s: $('#es', d).value || p.s });
                work(this, function () { return D.savePeople([[id, v]]).then(function () { st.people[id] = v; close(); toast('고쳤어요.'); go(); }); }, $('.er', d));
              };
              $('#ed', d).onclick = function () {
                var from = S.openFrom(S.now(st.m)), past = (p.s || '') < from, v = past ? Object.assign({}, p, { e: from }) : null;
                ask(p.n + '님을 명단에서 뺄까요?', past ? '진행 중인 주부터 빠지고 더는 낼 수 없어요. 이미 마감된 주의 결과와 큐티 글은 그대로 남아요.' : '아직 마감된 주가 없어서 명단에서 바로 지워져요.', '빼기').then(function (y) { if (y) D.savePeople([[id, v]]).then(function () { if (v) st.people[id] = v; else delete st.people[id]; toast('명단에서 뺐어요.'); go(); }).catch(function (e) { toast(say(e)); }); });
              };
            });
          };
        });
      }
    },
    code: {
      t: '입장 코드', d: '부서원에게 알려 줄 입장 코드', on: function (el) {
        el.innerHTML = '<p class="wait">불러오는 중…</p>';
        D.code().then(function (c) {
          var t = guide(c), can = !!navigator.share && matchMedia('(pointer: coarse)').matches;
          el.innerHTML = '<p class="code">' + esc(c) + '</p><div class="acts l"><button type="button" class="b" id="cc">코드만 복사</button></div><p>부서원은 로그인 없이 이 코드만 넣으면 돼요. 코드를 아는 사람은 부서원 이름' + (st.main.show === false ? '을' : '과 누가 냈는지를') + ' 볼 수 있으니 부서 사람에게만 알려 주세요.</p><section class="sub"><h2>단톡방에 보낼 글</h2><pre class="guide">' + esc(t) + '</pre><div class="acts l">' + (can ? '<button type="button" class="b hot" id="sh">보내기</button>' : '') + '<button type="button" class="b' + (can ? '' : ' hot') + '" id="cp">안내 글 복사</button></div></section><section class="sub"><h2>입장 코드 바꾸기</h2><p>입장 코드가 밖으로 새면 바꿔 주세요. 새 입장 코드는 저절로 만들어지고, 모두 새 코드를 다시 넣어야 해요. 낸 큐티와 기록은 그대로예요.</p><p class="er" role="alert"></p><button type="button" class="b" id="co">새 입장 코드 만들기</button></section>';
          if (can) $('#sh', el).onclick = function () { navigator.share({ text: t }).catch(function () { }); };
          $('#cp', el).onclick = function () {
            (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('복사했어요. 단톡방에 붙여 넣어 주세요.'); }, function () { open('안내 글', '<textarea class="copy" rows="12" readonly>' + esc(t) + '</textarea>', function (b) { $('textarea', b).select(); }); });
          };
          $('#cc', el).onclick = function () {
            (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { toast('입장 코드를 복사했어요.'); }, function () { toast('복사가 안 돼요. 코드를 길게 눌러 복사해 주세요.'); });
          };
          $('#co', el).onclick = function () {
            var er = $('.er', el), b = this;
            ask('입장 코드를 바꿀까요?', '전에 넣은 사람도 새 코드를 넣기 전에는 내거나 현황을 볼 수 없어요.', '바꾸기').then(function (y) { if (y) work(b, function () { return D.setCode(c).then(function () { toast('입장 코드를 바꿨어요.'); PAGES.code.on(el); }); }, er); });
          };
        }).catch(function (e) { el.innerHTML = '<p>' + esc(say(e)) + '</p>'; });
      }
    },
    view: {
      t: '부서원에게 보이기', d: '부서원이 볼 수 있는 현황', on: function (el) {
        var on = st.main.show !== false;
        el.innerHTML = '<p>다른 사람의 큐티 글과 사진은 어느 쪽이든 안 보여요.</p><form class="pick"><label><input type="radio" name="sh" value="1"' + (on ? ' checked' : '') + '><span><b>부서 전체 현황</b><small>누가 냈는지 이름까지, 주간·월별·' + unit() + '·개별 통계를 모두 봐요</small></span></label><label><input type="radio" name="sh" value="0"' + (on ? '' : ' checked') + '><span><b>자기 기록만</b><small>내 것만 보이고 다른 사람이 냈는지는 안 보여요</small></span></label><p class="er" role="alert"></p><button class="b hot">저장</button></form>';
        $('form', el).onsubmit = function (e) {
          e.preventDefault(); var p = { show: $('input:checked', el).value === '1' };
          work($('form button', el), function () { return D.saveMain(p).then(function () { Object.assign(st.main, p); toast('저장했어요.'); }); }, $('.er', el));
        };
      }
    },
    plan: {
      t: '예배 일정과 부서', d: '고정 요일, 그 주만 바꾸기, 부서 이름', on: function (el) {
        var m = st.m, w = S.add(S.weekStart(m.today, m.first), 7), h = '';
        for (var i = 0; i < 7; i++, w = S.add(w, -7)) {
          var x = S.week(m, w, '');
          h += '<div class="vw"><p><b>' + (i === 0 ? '다음 주' : i === 1 ? '이번 주' : i === 2 ? '지난주' : S.md(w) + ' 주') + '</b><small>' + (x.days.length ? x.days.map(S.wd).join(' ') + ', ' + x.days.length + '회' : '예배 없음') + (x.off.length || x.plus.length ? ', 이 주만 따로 정함' : '') + '</small></p><button type="button" class="t" data-act="days" data-w="' + w + '">바꾸기</button></div>';
        }
        el.innerHTML = '<form><h2>매주 고정된 예배</h2><p class="hint">예배가 늘거나 요일이 바뀌면 여기서 켜고 꺼요. 진행 중인 주부터 바뀌고, 이미 마감된 주의 결과는 그대로예요.</p>' + [3, 4, 5, 6, 0, 1, 2].map(function (k) { return '<div class="bd"><label><input type="checkbox" data-b="' + k + '"' + (m.base[k] ? ' checked' : '') + '><span>' + (k ? S.WD[k] : '주일') + '</span></label><input data-n="' + k + '" maxlength="20" value="' + esc(m.names[k] || '') + '" placeholder="예배 이름" aria-label="' + (k ? S.WD[k] + '요일' : '주일') + ' 예배 이름"></div>'; }).join('') +
          '<label class="f"><span>부서 이름</span><input id="dp" maxlength="20" value="' + esc(st.main.dept) + '"></label>' + unitPick(unit()) + '<p class="er" role="alert"></p><button class="b hot">저장</button></form><section class="sub"><h2>그 주만 바꾸기</h2><p>예배가 하루 없거나 더 있거나 다른 날로 옮긴 주는 그 주만 바꿔요. 횟수와 통계가 저절로 맞춰져요.</p>' + h + '</section>';
        $('form', el).onsubmit = function (e) {
          e.preventDefault(); var p = { base: [], names: [], dept: $('#dp', el).value.trim(), unit: $('#du', el).value };
          if (!p.dept) { $('.er', el).textContent = '부서 이름을 적어 주세요.'; return; }
          for (var k = 0; k < 7; k++) { p.base.push($('[data-b="' + k + '"]', el).checked); p.names.push($('[data-n="' + k + '"]', el).value.trim()); }
          if (!p.base.some(Boolean)) { $('.er', el).textContent = '예배가 있는 요일을 하나는 골라 주세요.'; return; }
          // 예배 요일이 달라지면 끝난 주는 옛 요일로 계속 세게 적어 둬요.
          if (p.base.join() !== m.base.map(Boolean).join()) { var from = S.openFrom(S.now(st.m)), old = (st.main.past || []).filter(function (x) { return x.until < from; }); p.past = old.concat({ until: from, base: m.base.map(Boolean) }); }
          work($('form button', el), function () { return D.saveMain(p).then(function () { Object.assign(st.main, p); toast('저장했어요.'); go(); }); }, $('.er', el));
        };
      }
    },
    due: {
      t: '마감', d: '한 주 큐티를 언제까지 받을지', on: function (el) {
        var m = S.now(st.m), lastDay = 0, i, o = '', cur = S.weekStart(m.today, m.first), h = '';
        for (i = 0; i < 7; i++) if (m.base[S.dow(S.add(cur, i))]) lastDay = i;
        var at = Math.floor(m.due / 1440), t = m.due % 1440, pad = function (n) { return (n < 10 ? '0' : '') + n; };
        for (i = Math.min(lastDay, at); i <= Math.max(lastDay + 6, at); i++) o += '<option value="' + i + '"' + (i === at ? ' selected' : '') + '>' + (i <= 6 && i === lastDay ? S.dayName(S.add(cur, i)) + ' 당일' : (i > lastDay ? '다음 ' : '') + S.dayName(S.add(cur, i))) + '</option>';
        for (i = 1; i > -5; i--) {
          var w = S.add(cur, i * 7), ds = S.services(m, w, S.add(w, 6)), k = S.wk(w), ex = m.duex[k] != null, end = S.closed(m, w), when2 = S.dueAt(m, w);
          h += '<div class="vw"><p><b>' + (i === 1 ? '다음 주' : i === 0 ? '이번 주' : i === -1 ? '지난주' : S.md(w) + ' 주') + '</b><small>' + (ds.length ? S.md(ds[0]) + '~' + S.md(ds[ds.length - 1]) + ' 큐티' : '예배 없음') + '<br>' + (when2 ? S.clock(when2) + (end ? ' 마감됨' : ' 마감') : '마감됨') + (ex ? ', 이 주만 따로 정함' : '') + '</small></p><button type="button" class="t" data-w="' + w + '">' + (end ? '다시 열기' : '이 주만 바꾸기') + '</button></div>';
        }
        el.innerHTML = '<p>마감 전에는 낼 수 있고 완료로 세요. 마감이 되면 부서원은 더 낼 수 없어요. 관리자는 마감 뒤에도 대신 올릴 수 있어요.</p><form><div class="two"><label class="f"><span>기본 마감 요일</span><select id="dd">' + o + '</select></label><label class="f"><span>시각</span><input id="dt" type="time" value="' + pad(Math.floor(t / 60)) + ':' + pad(t % 60) + '" required></label></div><p class="hint" id="dh"></p><p class="er" role="alert"></p><button class="b hot">저장</button></form><section class="sub"><h2>특정 주만 따로</h2>' + h + '</section>';
        var val = function () { var x = $('#dt', el).value.split(':'); return x.length < 2 ? NaN : +$('#dd', el).value * 1440 + +x[0] * 60 + +x[1]; };
        var hint = function () { var v = val(), d = S.services(m, cur, S.add(cur, 6)); $('#dh', el).textContent = isNaN(v) ? '' : '예: ' + (d.length ? S.long(d[0]) + '부터 ' + S.long(d[d.length - 1]) + '까지의 큐티는 ' : '이번 주 큐티는 ') + S.clock(Date.parse(cur + 'T00:00:00+09:00') + v * 60000) + '에 마감해요.'; };
        $('#dd', el).onchange = $('#dt', el).oninput = hint; hint();
        $('form', el).onsubmit = function (e) {
          e.preventDefault(); var v = val(), er = $('.er', el), n = S.now(st.m), from = S.openFrom(n), b = $('form button', el);
          if (isNaN(v)) { er.textContent = '시각을 골라 주세요.'; return; }
          var p = { due: v, shut: Math.max(st.main.shut || 0, S.wk(from)) }, test = Object.assign({}, n, p), closes = [], w = from;      // 끝난 주는 굳히고, 열려 있는 주부터 새 마감
          for (; w <= cur; w = S.add(w, 7)) if (!S.closed(n, w) && S.closed(test, w)) closes.push(w);
          (closes.length ? ask('저장하면 바로 마감돼요', closes.map(function (x) { return S.md(x) + ' 주'; }).join(', ') + '의 큐티를 더는 낼 수 없게 돼요.', '저장하고 마감하기') : Promise.resolve(true)).then(function (y) {
            if (y) work(b, function () { return D.saveMain(p).then(function () { Object.assign(st.main, p); toast('마감을 바꿨어요. 이미 끝난 주는 그대로예요.'); go(); }); }, er);
          });
        };
        $$('[data-w]', el).forEach(function (b) {
          b.onclick = function () {
            var w = b.getAttribute('data-w'), k = S.wk(w), base = Date.parse(w + 'T00:00:00+09:00'), now = S.dueAt(m, w), end = S.closed(m, w), sug = end ? Math.ceil(m.ms / 36e5) * 36e5 + 864e5 : now, iso = new Date(sug + 9 * 36e5).toISOString();
            open(S.md(w) + ' 주 마감', (end ? '<p>마감된 주를 다시 열면 그때까지 큐티를 더 낼 수 있어요.</p>' : '') + '<div class="two"><label class="f"><span>날짜</span><input type="date" id="xd" value="' + iso.slice(0, 10) + '"></label><label class="f"><span>시각</span><input type="time" id="xt" value="' + iso.slice(11, 16) + '"></label></div><p class="er" role="alert"></p><div class="acts">' + (m.duex[k] != null ? '<button type="button" class="t" id="xr">기본 마감으로 되돌리기</button>' : '<button type="button" class="b" data-close>취소</button>') + '<button type="button" class="b hot" id="xo">' + (end ? '다시 열기' : '이 주만 바꾸기') + '</button></div>', function (d) {
              var put = function (btn, v) { work(btn, function () { return D.setDue(k, v).then(function () { st.main.duex = st.main.duex || {}; if (v == null) delete st.main.duex[k]; else st.main.duex[k] = v; close(); toast('마감을 바꿨어요.'); go(); }); }, $('.er', d)); };
              if ($('#xr', d)) $('#xr', d).onclick = function () { put(this, null); };
              $('#xo', d).onclick = function () {
                var v = Math.round((Date.parse($('#xd', d).value + 'T' + $('#xt', d).value + ':00+09:00') - base) / 60000), er = $('.er', d);
                if (isNaN(v)) { er.textContent = '날짜와 시각을 골라 주세요.'; return; }
                if (v < 0 || v > 1440 * 365) { er.textContent = '그 주가 시작된 뒤의 날짜로 골라 주세요.'; return; }
                if (end && base + v * 60000 <= Date.now()) { er.textContent = '지금보다 뒤로 골라야 다시 열려요.'; return; }
                put(this, v);
              };
            });
          };
        });
      }
    },
    people: {
      t: '볼 사람', d: '큐티를 읽을 수 있는 사람', on: function (el) {
        el.innerHTML = '<p class="wait">불러오는 중…</p>';
        D.staff().then(function (l) {
          l = l.filter(function (x) { return x.role === 'viewer'; });
          var on = l.filter(function (x) { return !x.off; }), off = l.filter(function (x) { return x.off; });
          var li = function (x, t) { return '<div class="vw"><p><b>' + esc(x.name) + '</b><small>' + esc(x.email) + (x.changed || x.off ? '' : '<br>아직 비밀번호를 바꾸지 않았어요') + '</small></p><button type="button" class="t' + (x.off ? '' : ' bad') + '" data-u="' + esc(x.id) + '">' + t + '</button></div>'; };
          el.innerHTML = '<p>볼 사람은 큐티 글과 통계를 읽기만 해요. 명단이나 입장 코드는 바꿀 수 없어요.</p>' + (on.length ? on.map(function (x) { return li(x, '빼기'); }).join('') : '<p class="only">아직 추가한 사람이 없어요.</p>') + (off.length ? '<section class="sub"><h2>뺀 사람</h2>' + off.map(function (x) { return li(x, '다시 넣기'); }).join('') + '</section>' : '') +
            '<form class="sub"><h2>볼 사람 추가</h2><label class="f"><span>이름</span><input id="vn" maxlength="40" autocomplete="off"></label><label class="f"><span>이메일</span><input id="ve" type="email" maxlength="120" autocomplete="off"></label><label class="f"><span>처음 비밀번호 (8자 이상)</span><input id="vp" type="password" autocomplete="new-password"></label><p class="hint">이 비밀번호를 그분에게 직접 알려 주세요. 처음 들어오면 새 비밀번호로 바꿔야 큐티가 보여요.</p><p class="er" role="alert"></p><button class="b hot">추가하기</button></form>';
          $$('[data-u]', el).forEach(function (b) { var x = l.filter(function (y) { return y.id === b.getAttribute('data-u'); })[0]; b.onclick = function () { (x.off ? Promise.resolve(true) : ask(x.name + '님을 뺄까요?', '바로 큐티와 통계를 볼 수 없게 돼요.', '빼기')).then(function (y) { if (y) D.setViewer(x.id, !!x.off).then(function () { toast(x.off ? '다시 넣었어요.' : '뺐어요.'); PAGES.people.on(el); }).catch(function (e) { toast(say(e)); }); }); }; });
          $('form', el).onsubmit = function (e) {
            e.preventDefault(); var n = $('#vn', el).value.trim(), m = $('#ve', el).value.trim(), p = $('#vp', el).value, er = $('.er', el);
            if (!n || !/^\S+@\S+\.\S+$/.test(m)) { er.textContent = '이름과 이메일을 적어 주세요.'; return; } if (p.length < 8) { er.textContent = '비밀번호를 8자 이상으로 적어 주세요.'; return; }
            work($('form button', el), function () { return D.addViewer(n, m, p).then(function () { toast(n + '님을 추가했어요.'); PAGES.people.on(el); }); }, er);
          };
        }).catch(function (e) { el.innerHTML = '<p>' + esc(say(e)) + '</p>'; });
      }
    },
    files: {
      t: '내려받기와 사진 자리', d: '기록, 큐티 글, 사진', on: function (el) {
        var cur = S.today().slice(0, 7), o = ''; for (var i = 0, y = cur; i < 24; i++, y = S.ymAdd(y, -1)) o += '<option value="' + y + '">' + y.split('-')[0] + '년 ' + S.monthName(y) + '</option>';
        el.innerHTML = '<label class="f"><span>달</span><select id="fm">' + o + '</select></label><div class="ways"><button type="button" class="way" id="f1"><b>냄 기록</b><span>사람마다 날짜별로, 엑셀에서 열려요</span></button><button type="button" class="way" id="f2"><b>큐티 글</b><span>그 달에 낸 글 전체, 엑셀에서 열려요</span></button></div><section class="sub" id="sp"><h2>사진 자리</h2><p class="wait">불러오는 중…</p></section>';
        var ym = function () { return $('#fm', el).value; }, pn = function (id) { return st.people[id] || { g: '', n: '(명단에서 뺀 사람)', x: '' }; };
        $('#f1', el).onclick = function () { work(this, function () { return need([ym()], true).then(function () { var m = st.m, s = S.month(m, ym(), ''); return Fi.send(Fi.csv([[unit(), '이름'].concat(s.days.map(function (d) { return S.long(d); }), ['낸 횟수(마감한 주)', '전체(마감한 주)', '완료율'])].concat(s.rows.map(function (x) { return [x.p.g, x.p.show].concat(x.marks.map(function (k, j) { return k === 'o' ? (m.done[x.p.id][s.days[j]] === 2 ? '냄(관리자)' : '냄') : k === 'x' ? '안 냄' : ''; }), [x.n, x.d, x.d ? S.pct(x.n, x.d) + '%' : '']); }))), '큐티-냄기록-' + ym() + '.csv'); }); }); };
        $('#f2', el).onclick = function () { work(this, function () { return D.range(ym() + '-01', S.monthEnd(ym())).then(function (l) { if (!l.length) { toast('이 달에 낸 큐티가 없어요.'); return; } l.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.pid < b.pid ? -1 : 1; }); return Fi.send(Fi.csv([['예배 날짜', unit(), '이름', '낸 때', '본문', '제목', '큐티', '사진']].concat(l.map(function (e) { var p = pn(e.pid); return [e.date, p.g, p.n + (p.x ? ' (' + p.x + ')' : ''), when(e.first) + (e.uid === 'adm' ? ' 관리자가 올림' : ''), e.passage, e.title, e.text, e.photos ? e.photos + '장' : '']; }))), '큐티-글-' + ym() + '.csv'); }); }); };
        Promise.all([D.room(), D.space(back(cur, 23))]).then(function (v) {
          var m = v[1], ks = Object.keys(m).sort(), used = v[0].b, n = v[0].n, all = ROOM;
          st.room = v[0]; var mb = function (b) { return b < 1048576 ? Math.max(1, Math.round(b / 1024)) + 'KB' : Math.round(b / 1048576) + 'MB'; }, box = $('#sp', el);
          if (!box) return;
          box.innerHTML = '<h2>사진 자리</h2><p>우리 부서 몫 300MB 가운데 사진이 ' + (used ? mb(used) : '0MB') + '를 써요.' + (n ? ' 앞으로 ' + Math.floor(Math.max(0, all - used) / (used / n)).toLocaleString('ko-KR') + '장쯤 더 넣을 수 있어요.' : '') + '</p><div class="room" role="img" aria-label="' + S.pct(used, all) + '% 사용"><i style="width:' + Math.min(100, used / all * 100) + '%"></i></div>' + (used > all * .8 ? '<p class="new">자리가 얼마 안 남았어요. 오래된 달부터 내려받고 지워 주세요.</p>' : '') +
            ks.map(function (k) { return '<div class="vw"><p><b>' + k.split('-')[0] + '년 ' + S.monthName(k) + '</b><small>' + m[k] + '장, 약 ' + mb(used / n * m[k]) + '</small></p><button type="button" class="t" data-z="' + k + '">내려받기</button></div>'; }).join('') + (n ? '<p class="hint">PDF로 낸 큐티도 사진으로 들어 있어요. 내려받은 다음에만 지울 수 있고, 지워도 냄 기록과 통계, 큐티 글은 그대로예요.</p>' : '');
          $$('[data-z]', box).forEach(function (b) {
            b.onclick = function () {
              var k = b.getAttribute('data-z');
              work(b, function () {
                return D.monthPhotos(k).then(function (l) {
                  var z = Fi.zip(l.sort(function (a, c) { return a.date < c.date ? -1 : a.date > c.date ? 1 : a.n - c.n; }).map(function (p, i) { var w = pn(p.pid); return { name: (p.date + '_' + w.g + '_' + w.n + (w.x ? '(' + w.x + ')' : '') + '_' + (p.n + 1) + '_' + (i + 1) + '.jpg').replace(/[\\/:*?"<>|]/g, '-'), bytes: p.bytes }; }));
                  Fi.save(z, '큐티-사진-' + k + '.zip');
                  if (b.nextSibling) b.nextSibling.remove();
                  var d = document.createElement('button'); d.type = 'button'; d.className = 't bad'; d.textContent = '지우기'; b.after(d);
                  d.onclick = function () { ask(S.monthName(k) + ' 사진 ' + l.length + '장을 지울까요?', '되돌릴 수 없어요. 내려받은 파일이 열리는지 먼저 확인해 주세요.', '사진 지우기').then(function (y) { if (y) work(d, function () { return D.dropPhotos(k, l).then(function () { toast('사진을 지웠어요. 냄 기록은 그대로예요.'); PAGES.files.on(el); }); }); }); };
                });
              });
            };
          });
        }).catch(function (e) { var b = $('#sp', el); if (b) b.innerHTML = '<h2>사진 자리</h2><p>' + esc(say(e)) + '</p>'; });
      }
    },
    me: { t: '비밀번호 바꾸기', d: '', on: function (el) { el.innerHTML = pwForm(false); wirePw(el, false); } }
  };
  function settings(r) {
    var ks = admin() ? ['roster', 'code', 'due', 'plan', 'view', 'people', 'files', 'me'] : ['me'];
    if (PAGES[r.page] && ks.indexOf(r.page) >= 0) return '<header class="vh sub"><a class="up" href="#set">' + ic('l') + '<span>' + (admin() ? '관리' : '내 계정') + '</span></a><h1>' + PAGES[r.page].t + '</h1></header><div class="page"></div>';
    r.page = '';
    var now = admin() ? { roster: st.m.people.length ? st.m.people.length + '명' : '아직 없어요', due: dueShort(), view: st.main.show === false ? '자기 기록만' : '부서 전체 현황' } : {};
    var row = function (k) { return '<a href="#set/' + k + '"><b>' + PAGES[k].t + '</b>' + (now[k] || PAGES[k].d ? '<span>' + (now[k] || PAGES[k].d) + '</span>' : '') + ic('r') + '</a>'; };
    return '<header class="vh"><h1>' + (admin() ? '관리' : '내 계정') + '</h1></header>' + (admin() ? [['부서원', ['roster', 'code', 'view']], ['일정', ['due', 'plan']], ['자료와 계정', ['people', 'files', 'me']]] : [['', ks]]).map(function (g) { return '<nav class="set"' + (g[0] ? ' aria-label="' + g[0] + '"><h2>' + g[0] + '</h2>' : '>') + g[1].map(row).join('') + '</nav>'; }).join('') +
      '<nav class="set"><button type="button" data-act="side" data-side="us"><b>부서원용으로 가기</b><span>부서원이 보는 화면이에요. 입장 코드를 넣고 들어가요</span>' + ic('r') + '</button><button type="button" id="out"><b>로그아웃</b><span>' + esc(st.user.email) + '</span></button></nav>';
  }
  document.addEventListener('click', function (e) { if (e.target.closest('#out')) D.logout(); });

  /* ---------- 들어오기 ---------- */
  /* 이 기기가 이미 어느 부서에 들어가 있으면 관리자용/부서원용 고르는 칸은 안 보여요. 오가는 길은 메뉴와 아래 글자 단추로 */
  var came = false;
  function inDept() { return window.QTSides.us.depts().length > 0; }
  function door(html, bare) {
    st.main = null; st.marks = {}; st.box = {}; st.claims = null; st.me = null; st.back = null; turn++; $('#menu').hidden = true; $('#app').className = 'gate'; $('#barTitle').textContent = '큐티 제출'; $('#barTitle').hidden = false; $('#barDept').hidden = $('#allBtn').hidden = true; document.title = '큐티 제출' + (D.us ? ' 현황' : ' 관리');
    main.innerHTML = '<div class="door">' + (bare ? '' : '<div class="wins' + (D.us ? '' : ' low') + '" aria-hidden="true">' + 'ooxoooxoooooxoo'.split('').map(function (k, i) { return mark(k, i); }).join('') + '</div>' + (inDept() ? '' : '<nav class="sides" aria-label="누가 쓰나요">' + [['admin', '관리자용'], ['us', '부서원용']].map(function (x) { return '<button type="button" data-act="side" data-side="' + x[0] + '"' + (!!D.us === (x[0] === 'us') ? ' aria-current="page"' : '') + '>' + x[1] + '</button>'; }).join('') + '</nav>')) + html + (!bare && inDept() ? '<button type="button" class="t swap" data-act="side" data-side="' + (D.us ? 'admin">관리자 로그인' : 'us">부서원 화면으로 가기') + '</button>' : '') + '</div>';
    window.scrollTo(0, 0);
  }
  /* 문 안쪽 화면(부서 만들기, 이름 적기, 다른 부서 들어가기)에는 맨 위 왼쪽에 '뒤로'가 있어요. 휴대폰 뒤로 가기도 같은 일을 해요. */
  function mk() { return !!(history.state && history.state.mk); }
  function sub(fn) { st.back = fn; $('#app').className = 'gate mkd'; if (!mk()) history.pushState({ mk: 1 }, ''); }
  function goBack() { var f = st.back; if (!f || $('.mk .hot[disabled], .nm1 .hot[disabled]', main)) return; st.back = null; f(); }
  $('#back').onclick = function () { if (mk()) history.back(); else goBack(); };
  addEventListener('popstate', function () { if (!mk()) goBack(); });
  /* 붙여 넣은 글에서 입장 코드 찾기. 코드만 복사했어도, 단톡방 안내 글을 통째로 복사했어도 돼요 */
  function codeIn(t) {
    t = String(t || '').normalize('NFKC'); var m = t.match(/#code\/([0-9A-Za-z]{6})(?![0-9A-Za-z])/); if (m) return m[1].toUpperCase();
    t = t.replace(/https?:\S+/g, ' '); m = t.match(/코드[^0-9A-Za-z]*([0-9A-Za-z]{6})(?![0-9A-Za-z])/); if (m) return m[1].toUpperCase();
    var all = t.replace(/[^0-9A-Za-z]/g, ''); if (all.length === 6) return all.toUpperCase();
    m = (t.match(/[0-9A-Za-z]+/g) || []).filter(function (w) { return /^[2-9A-HJKMNP-Z]{6}$/.test(w); }); return m.length === 1 ? m[0] : '';
  }
  /* 부서원용 1: 입장 코드 넣기. 여섯 자가 차면 저절로 확인해요. add = 이미 다른 부서에 들어가 있을 때 */
  function pinGate(note, pin, add) {
    var on = add ? [] : D.depts().filter(function (x) { return !x.on; });
    door((add ? '<h1>다른 부서 들어가기</h1><p>그 부서 관리자에게 받은 입장 코드를 넣어요. 지금 들어간 부서는 그대로 있어요.</p>' : '<h1>우리 부서 큐티</h1><p>로그인 없이 입장 코드만 넣으면 큐티를 내고 현황도 봐요.</p>') + '<form class="pinf"><label class="pin"><span>입장 코드 6자리</span><input id="pi" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="pe">' + '<i></i><i></i><i></i><i></i><i></i><i></i></label>' + (navigator.clipboard && navigator.clipboard.readText ? '<button type="button" class="pst">붙여넣기</button>' : '') + '<p class="er" id="pe" role="alert">' + esc(note || '') + '</p><button class="b hot">들어가기</button></form><p class="hint">입장 코드는 부서 관리자에게 받아요. 한 번 넣으면 다음부터는 바로 열려요.</p>' + (on.length ? '<section class="sub"><h2>들어간 다른 부서</h2><div class="dl">' + on.map(hopBtn).join('') + '</div></section>' : ''), add || !!pin);
    if (add) sub(enter);
    var i = $('#pi'), er = $('#pe'), cell = $$('.pin i', main), busy = false, tried = '';
    var paint = function () { var v = i.value; cell.forEach(function (c, k) { c.textContent = v.charAt(k); c.className = k === Math.min(v.length, 5) ? 'at' : ''; }); };
    var go = function () {
      var v = i.value; if (busy) return;
      if (v.length < 6) { er.textContent = v ? '입장 코드는 6자리예요.' : '입장 코드를 넣어 주세요.'; i.focus(); return; }
      busy = true; tried = v; i.readOnly = true;
      work($('form .hot', main), function () { return D.join(v).then(function (c) { if (c.mine) { history.replaceState(null, '', location.pathname + location.search); return D.pick({ id: c.mine }); } whoami(c, '', add); }, function (e) { busy = false; i.readOnly = false; if (e.code === 'code') { i.value = ''; paint(); i.focus(); } throw e; }); }, er);
    };
    i.oninput = function (e) {
      if (e && e.isComposing && !/[A-Za-z0-9]$/.test(i.value)) { if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(i.value)) er.textContent = '한글 자판이에요. 영어로 바꿔서 적어 주세요.'; return; }
      var raw = i.value.normalize('NFC'), v = raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase().slice(0, 6);
      er.textContent = /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(raw) ? '한글 자판이에요. 영어로 바꿔서 적어 주세요.' : /[01ILO]/.test(v) ? '입장 코드에는 숫자 0, 1과 영어 I, L, O가 없어요. 다시 봐 주세요.' : '';
      if (v !== i.value) i.value = v; paint();
      if (v.length === 6 && v !== tried && !er.textContent) go();
    };
    var put = function (t) {
      if (busy) return; var c = codeIn(t); if (!c) { er.textContent = t.trim() ? '복사한 글에 입장 코드가 없어요. 코드를 다시 복사해 주세요.' : '복사한 글이 없어요. 입장 코드를 먼저 복사해 주세요.'; return; }
      tried = ''; i.value = c; i.oninput();
    };
    i.onpaste = function (e) { var d = e.clipboardData; if (!d) return; e.preventDefault(); put(d.getData('text')); };
    var ps = $('.pst', main); if (ps) ps.onclick = function () { navigator.clipboard.readText().then(put, function () { if (busy) return; er.textContent = '칸을 길게 누르고 ‘붙여넣기’를 골라 주세요.'; i.focus(); }); };
    $('form', main).onsubmit = function (e) { e.preventDefault(); go(); };
    if (pin) { i.value = pin; paint(); go(); } else { paint(); if (matchMedia('(pointer: fine)').matches) i.focus({ preventScroll: true }); }
  }
  /* 부서원용 2: 내 이름 적기. c = {main, people, gone}, now = 지금 이름의 번호(바꾸는 중이면), bare = 지금 이름으로 낸 것이 없으면
     명단에 같은 이름이 있고 아무도 안 쓰면 그 사람으로 이어지고, 누가 쓰고 있으면 본인인지 물어봐요. 없으면 새로 적혀요. */
  function whoami(c, now, add, bare) {
    var un = c.main.unit || '기수', cur = now && c.people.filter(function (p) { return p.id === now; })[0], gs = [], was = D.depts().filter(function (x) { return x.n; }).pop();
    c.people.forEach(function (p) { if (gs.indexOf(p.g) < 0) gs.push(p.g); });
    gs.sort(function (a, b) { return (parseInt(a, 10) || 999) - (parseInt(b, 10) || 999) || a.localeCompare(b, 'ko'); });
    door('<h1>' + (cur ? '이름 바꾸기' : '내 이름을 적어 주세요') + '</h1><p>' + (c.main.dept ? '<b>' + esc(c.main.dept) + '</b>에서 쓸 이름이에요. ' : '') + (cur ? '전에 낸 큐티도 새 이름으로 바뀌어요.' : '관리자가 알아볼 수 있게 적어 주세요.') + '</p><form class="nm1"><label class="f"><span>이름</span><input id="wn" maxlength="20" autocomplete="name" enterkeyhint="next" value="' + esc(cur ? cur.n : was ? was.n : '') + '"></label><label class="f"><span>' + esc(un) + '</span><input id="wg" maxlength="12" autocomplete="off" enterkeyhint="go" placeholder="예: ' + (un === '기수' ? '11기' : un === '목장' ? '믿음목장' : '1' + esc(un)) + '" value="' + esc(cur ? cur.g : '') + '"></label>' +
      (gs.length ? '<div class="gs" role="group" aria-label="' + esc(un) + ' 고르기">' + gs.slice(0, 24).map(function (g) { return '<button type="button">' + esc(g) + '</button>'; }).join('') + '</div>' : '') + '<p class="er" role="alert"></p><button class="b hot">' + (cur ? '바꾸기' : '들어가기') + '</button><section class="same" aria-live="polite" hidden></section></form>', true);
    sub(now ? enter : function () { pinGate('', '', add); });
    var f = $('.nm1', main), b = $('.hot', f), er = $('.er', f), nm = $('#wn'), gr = $('#wg'), same = $('.same', f), flat = function (v) { return v.normalize('NFC').replace(/\s+/g, ''); };
    var light = function () { $$('.gs button', f).forEach(function (x) { x.setAttribute('aria-pressed', x.textContent === groupName(gr.value, un)); }); };
    var fine = function (p) { history.replaceState(null, '', location.pathname + location.search + (cur ? location.hash : '')); return p; };
    $$('.gs button', f).forEach(function (x) { x.onclick = function () { gr.value = x.textContent; same.hidden = true; er.textContent = ''; light(); }; }); light();
    f.oninput = function () { same.hidden = true; er.textContent = ''; light(); };
    if (matchMedia('(pointer: fine)').matches) nm.focus({ preventScroll: true });
    f.onsubmit = function (e) {
      e.preventDefault(); same.hidden = true;
      var v = { n: nm.value.normalize('NFC').replace(/\s+/g, ' ').trim(), g: groupName(gr.value.normalize('NFC'), un), x: '' };
      if (!v.n) { er.textContent = '이름을 적어 주세요.'; nm.focus(); return; } if (!v.g) { er.textContent = eul(un) + ' 적어 주세요.'; gr.focus(); return; }
      if (cur && cur.n === v.n && cur.g === v.g) { fine(); enter(); return; }
      var is = function (p) { return p.id !== now && flat(p.n) === flat(v.n); }, inG = function (p) { return p.g === v.g; }, hit = c.people.filter(is), ex = hit.filter(inG);
      if (!ex.length && c.gone.filter(is).some(inG)) { er.textContent = '관리자가 명단에서 뺀 이름이에요. 관리자에게 물어봐 주세요.'; return; }
      var fresh = function () { for (var k = 2, x = ''; ex.some(function (p) { return p.x === x; }); k++) x = String(k); v.x = x; return cur ? D.rename(v).then(fine) : D.add(v).then(fine); };
      work(b, function () {
        if (!hit.length) return fresh();
        return D.taken(hit.map(function (p) { return p.id; })).then(function (t) {
          if (!cur && ex.length === 1 && !t[ex[0].id]) return D.pick(ex[0]).then(fine);      // 관리자가 미리 넣어 둔 이름
          same.innerHTML = '<h2>' + esc(v.n) + ' 이름이 이미 있어요</h2><p>본인이면 골라 주세요.' + (cur && !bare ? ' 전에 낸 큐티는 지금 이름에 남아요.' : '') + '</p><div class="dl">' + hit.slice(0, 6).map(function (p, i) { return '<button type="button" data-i="' + i + '"><span><b>' + esc(p.g + ' ' + p.n + (p.x ? ' (' + p.x + ')' : '')) + '</b><small>' + (t[p.id] ? '다른 기기에서 쓰고 있어요' : '아직 아무도 안 써요') + '</small></span><em>저예요</em></button>'; }).join('') + '<button type="button" data-i="-1"><span><b>이름만 같은 다른 사람이에요</b><small>' + esc(v.g + ' ' + v.n) + (ex.length ? ' (2)처럼 구분해서 적혀요' : ' 이름으로 새로 적혀요') + '</small></span>' + ic('r') + '</button></div>';
          same.hidden = false; same.scrollIntoView({ block: 'nearest' });
          $$('[data-i]', same).forEach(function (x) { x.onclick = function () { var i = +x.getAttribute('data-i'); work(x, function () { return i < 0 ? fresh() : D.pick(hit[i], bare).then(fine); }, er); }; });
        });
      }, er);
    };
  }
  function gate(note) {
    if (D.us) { pinGate(note === 'lost' ? '입장 코드가 바뀌었어요. 새 코드를 받아서 넣어 주세요.' : ''); return; }
    door('<h1>큐티 제출 관리</h1><button type="button" class="newd" id="ln"><span><b>부서 만들기</b><small>우리 부서가 처음이면 여기부터예요</small></span>' + ic('r') + '</button><h2 class="lh">이미 만들었으면 로그인</h2><form><label class="f"><span>이메일</span><input id="le" type="email" autocomplete="username" required></label><label class="f"><span>비밀번호</span><input id="lp" type="password" autocomplete="current-password" required></label><p class="er" role="alert">' + esc(note || '') + '</p><button class="b hot">들어가기</button><button type="button" class="t" id="lr">비밀번호를 잊었어요</button></form>');
    $('form', main).onsubmit = function (e) { e.preventDefault(); var m = $('#le').value.trim(), p = $('#lp').value; st.typed = p; work($('form .hot', main), function () { return D.login(m, p); }, $('.er', main)); };
    $('#lr').onclick = function () { var m = $('#le').value.trim(); if (!m) { $('.er', main).textContent = '이메일을 먼저 적어 주세요.'; $('#le').focus(); return; } work(this, function () { return D.reset(m).then(function () { $('.er', main).textContent = '등록된 이메일이면 비밀번호를 새로 정하는 메일이 가요. 메일함을 봐 주세요.'; }); }, $('.er', main)); };
    $('#ln').onclick = function () { makeDept(); };
    if (came && inDept()) sub(function () { remember('us'); side('us'); });      // 부서원 메뉴에서 넘어왔으면 '뒤로'로 돌아가요
  }
  function unmake() { st.join = null; if (st.user) D.logout(); else gate(); }
  /* 부서 만들기. 처음이면 회원가입까지 한 번에, 이미 가입했으면(만들다 끊겼을 때) 부서만 */
  function makeDept(note) {
    var on = !!st.user, j = st.join || {};
    door('<h1>' + (on ? '우리 부서를 만들어 주세요' : '부서 만들기') + '</h1><p>만들면 부서원에게 알려 줄 입장 코드가 바로 나와요.</p><form class="mk">' +
      '<label class="f"><span>부서 이름</span><input id="md" maxlength="20" placeholder="예: 청년3부" value="' + esc(j.dept || '') + '" required></label>' + unitPick(j.unit || '기수') + '<label class="f"><span>내 이름</span><input id="mn" maxlength="40" autocomplete="name" value="' + esc(j.name || '') + '" required></label>' +
      (on ? '<p class="hint">' + esc(st.user.email) + ' 계정으로 만들어요.</p>' : '<label class="f"><span>이메일</span><input id="me" type="email" maxlength="120" autocomplete="username" required></label><p class="hint">비밀번호를 잊으면 이 메일로 다시 정해요.</p><label class="f"><span>비밀번호 (8자 이상)</span><input id="m1" type="password" autocomplete="new-password" required></label><label class="f"><span>비밀번호 한 번 더</span><input id="m2" type="password" autocomplete="new-password" required></label>') +
      '<p class="er" role="alert">' + esc(note || '') + '</p><button class="b hot">부서 만들기</button>' + (on ? '<button type="button" class="t" id="mb">로그아웃</button>' : '') + '</form>', true);
    sub(unmake); if (on) $('#mb').onclick = unmake;
    $('form', main).onsubmit = function (e) {
      e.preventDefault(); var er = $('.er', main), v = function (q) { return $(q).value.trim(); }, k = { dept: v('#md'), unit: v('#du'), name: v('#mn') };
      if (!k.dept || !k.name) { er.textContent = '부서 이름과 내 이름을 적어 주세요.'; return; }
      if (!on && $('#m1').value.length < 8) { er.textContent = '비밀번호를 8자 이상으로 적어 주세요.'; return; } if (!on && $('#m1').value !== $('#m2').value) { er.textContent = '두 번 적은 비밀번호가 서로 달라요.'; return; }
      st.join = k;
      work($('form .hot', main), function () {
        var home = function () { history.replaceState(null, '', location.pathname + location.search); return enter(); };      // 새 부서는 시작 안내부터
        if (on) return D.found(k).then(home);
        st.making = true;      // 가입되자마자 들어가기가 따로 시작되지 않게
        return D.signup(v('#me'), $('#m1').value).then(function () { return D.found(k); }).then(function () { st.making = false; return home(); }, function (x) {
          st.making = false;
          if (x.code === 'used') { x.code = 'join'; throw x; }
          if (st.user) { makeDept('계정은 만들어졌어요. ' + say(x)); return; }
          throw x;
        });
      }, er);
    };
  }
  function pwForm(first) { return '<form class="pw">' + (first && st.typed ? '' : '<label class="f"><span>지금 비밀번호</span><input id="p0" type="password" autocomplete="current-password" required></label>') + '<label class="f"><span>새 비밀번호 (8자 이상)</span><input id="p1" type="password" autocomplete="new-password" required></label><label class="f"><span>새 비밀번호 한 번 더</span><input id="p2" type="password" autocomplete="new-password" required></label><p class="er" role="alert"></p><button class="b hot">' + (first ? '바꾸고 들어가기' : '바꾸기') + '</button></form>'; }
  function wirePw(el, first) {
    $('form', el).onsubmit = function (e) {
      e.preventDefault(); var a = $('#p0', el) ? $('#p0', el).value : st.typed, b = $('#p1', el).value, er = $('.er', el);
      if (b.length < 8) { er.textContent = '새 비밀번호를 8자 이상으로 적어 주세요.'; return; } if (b !== $('#p2', el).value) { er.textContent = '두 번 적은 새 비밀번호가 서로 달라요.'; return; } if (b === a) { er.textContent = '지금 비밀번호와 다른 것으로 해 주세요.'; return; }
      work($('form .hot', el), function () { return D.password(a, b, first).then(function () { st.typed = ''; toast('비밀번호를 바꿨어요.'); if (first) enter(); else location.hash = '#set'; }); }, er);
    };
  }
  var MAIN = { dept: '우리 부서', unit: '기수', show: true, first: 3, base: [true, false, false, true, true, true, true], names: ['주일예배', '', '', '수요예배', '목요예배', '금요예배', '토요예배'], off: {}, due: S.DUE, duex: {} };
  function enter() {
    var d = D;      // 기다리는 사이에 다른 쪽으로 옮기면 그만둬요
    return D.me().then(function (me) {
      if (d !== D) return;
      if (!me) { makeDept(); return; }
      if (me.off) { D.logout(); st.why = '이 계정은 볼 수 있는 권한이 없어요. 관리자에게 물어봐 주세요.'; return; }
      st.me = me;
      if (!me.changed) { $('#app').className = 'gate'; main.innerHTML = '<div class="door"><h1>새 비밀번호를 정해 주세요</h1><p>처음 받은 비밀번호는 한 번만 써요. 나만 아는 것으로 바꾸면 바로 들어가요.</p>' + pwForm(true) + '</div>'; wirePw(main, true); return; }
      st.typed = ''; if (!D.us) { remember('admin'); who(st.user.email); }
      return D.club().then(function (c) { return c.main && c.people ? c : admin() ? D.begin(Object.assign({}, MAIN, st.join ? { dept: st.join.dept, unit: st.join.unit } : null)).then(D.club) : { main: MAIN, people: {} }; }).then(function (c) { c.main.off = c.main.off || {}; c.main.names = c.main.names || []; if (d !== D) return; st.main = c.main; st.people = c.people; st.join = null;
        if (D.us && (!c.people[me.pid] || c.people[me.pid].e)) return D.names().then(function (l) { whoami(l); toast('명단에서 이름을 찾지 못했어요. 다시 적어 주세요.', 4600); });
        go(); });
    }).catch(function (e) {
      if (d !== D) return;
      if (e.code === 'login') return gate();
      if (D.us && e.code === 'denied') return gate('lost');
      main.innerHTML = '<div class="hush"><p>' + esc(say(e)) + '</p><button type="button" class="b" id="again">다시 해 보기</button></div>'; $('#again').onclick = enter;
    });
  }
  /* ---------- 관리자용과 부서원용 ---------- */
  var DEMO = /[?&]demo\b/.test(location.search), SIDE = 'qt-manage-side', shift = 0;
  function remember(w) { if (!DEMO) try { localStorage.setItem(SIDE, w); } catch (e) { } }
  /* 이 기기에 로그인한 관리자 이메일. 메뉴에 보여 주기만 해요. */
  function who(v) { try { if (v === undefined) return !DEMO && localStorage.getItem('qt-manage-who') || ''; if (DEMO) return; if (v) localStorage.setItem('qt-manage-who', v); else localStorage.removeItem('qt-manage-who'); } catch (e) { } return ''; }
  /* first = 주소를 막 열었을 때. 관리자 로그인이 없고 부서에 들어가 있으면 로그인 화면 대신 부서 화면을 열어요. */
  function side(w, hash, first) {
    var my = ++shift; D = window.QTSides[w];
    st = { marks: {}, claims: null, me: null, user: null, box: {} }; last = null; turn++; close();
    try { history.replaceState(history.state, '', location.pathname + '?' + (DEMO ? w === 'us' ? 'demo=us' : 'demo' : w) + (hash || '')); } catch (e) { }
    if (DEMO) tag.innerHTML = '예시 화면이에요. 이름과 기록은 지어낸 거예요. <button type="button" data-act="side" data-side="' + (w === 'us' ? 'admin">관리자용' : 'us">부서원용') + ' 보기</button>';
    $('#menu').hidden = true; main.innerHTML = '<p class="wait">불러오는 중…</p>';
    var pin = w === 'us' && (hash || '').match(/^#code\/([0-9A-Za-z]{6})$/);
    if (pin) { history.replaceState(history.state, '', location.pathname + location.search); pin = pin[1].toUpperCase(); }
    D.start(function (u) {
      if (my !== shift) return;
      if (w === 'admin' && !u) { who(''); if (first && !DEMO && inDept()) { side('us'); return; } } first = false;
      st.user = u; if (st.making) return;
      if (pin && (!u || D.code() !== pin)) { var p = pin, had = D.depts().filter(function (x) { return x.code === p; })[0]; pin = ''; if (had) D.hop(had.did); else pinGate('', p, !!u); return; }      // 안내 글 링크로 다른 부서에 들어온 경우
      pin = ''; if (u) enter(); else { gate(st.why); st.why = ''; }
    }).catch(function (e) { if (my !== shift) return; main.innerHTML = '<div class="hush"><p>' + esc(say(e)) + '</p><button type="button" class="b" onclick="location.reload()">다시 열기</button></div>'; });
  }
  if (!DEMO && !window.QT_FIREBASE) { main.innerHTML = '<div class="hush"><p>아직 서버와 이어지지 않았어요.</p><a class="b" href="?demo">예시 화면 보기</a></div>'; return; }
  if (DEMO) { var tag = document.createElement('p'); tag.className = 'demo'; $('#app').prepend(tag); }
  /* 주소에 적힌 쪽 → 지난번에 고른 쪽 → 부서원용 */
  side(/[?&](demo=)?us\b/.test(location.search) ? 'us' : DEMO || /[?&]admin\b/.test(location.search) ? 'admin' : (function () { try { return localStorage.getItem(SIDE) === 'admin' ? 'admin' : 'us'; } catch (e) { return 'us'; } })(), location.hash, true);
})();
