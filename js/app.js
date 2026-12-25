/* 큐티노트 — 말씀과 큐티 노트
   로그인 없이 이 브라우저에만 저장되는 로컬 큐티 앱. (누른 큐티만 보내는 '큐티 제출'은 따로 켠 기기에서만) */
(function () {
  'use strict';

  /* ================= 공통 유틸 ================= */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 1.5.0: 이모지 대신 같은 굵기의 선 아이콘 한 벌을 써요. */
  var ICONS = {
    megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
    file: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
    back10: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    fwd10: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
  };
  function ic(name) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
  }
  function todayISO() {
    var d = new Date();
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    return p;
  }
  function fmtDot(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    return p.length === 3 ? p[0] + '.' + p[1] + '.' + p[2] : iso;
  }
  function fmtKo(iso) {
    if (!iso) return '';
    var p = String(iso).split('-').map(Number);
    if (p.length !== 3 || !p[0]) return iso;
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
    return p[0] + '년 ' + p[1] + '월 ' + p[2] + '일 (' + w + ')';
  }
  function monthLabel(iso) {
    if (!iso) return '';
    var p = String(iso).split('-').map(Number);
    return p[0] + '년 ' + p[1] + '월';
  }
  function clock(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function debounce(fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }
  function nowISO() { return new Date().toISOString(); }
  function hhmm(iso) {
    try {
      return new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' }).format(new Date(iso));
    } catch (e) { return ''; }
  }

  /* 예배 구분 — 멀티노트와 같이 설교 날짜의 요일로 나눕니다(수 3 · 목 4 · 금 5 · 토 6 · 주일 0). */
  var SERVICES = [
    { day: -1, label: '모든 예배', short: '전체' },
    { day: 3, label: '수요예배', short: '수요' },
    { day: 4, label: '목요예배', short: '목요' },
    { day: 5, label: '금요예배', short: '금요' },
    { day: 6, label: '토요예배', short: '토요' },
    { day: 0, label: '주일예배', short: '주일' }
  ];
  function weekdayOf(iso) {
    var d = new Date(String(iso || '') + 'T12:00:00+09:00');
    return isNaN(d.getTime()) ? -1 : d.getUTCDay();
  }
  function serviceOf(iso) {
    var w = weekdayOf(iso);
    if (w < 0) return null;
    for (var i = 1; i < SERVICES.length; i++) if (SERVICES[i].day === w) return SERVICES[i];
    return null;
  }

  var toastTimer;
  function toast(msg, ms) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.hidden = true; }, 220);
    }, ms || 2600);
  }

  /* ================= 저장소 ================= */
  var LS_KEY = 'qtlife.v2';
  var LS_SERMONS = 'qtlife.sermons';
  var state = {
    notes: [],
    prefs: {},
    sermons: [],
    route: { name: 'sermons' },
    editing: null
  };

  function isNote(n) { return n && typeof n === 'object' && typeof n.id === 'string' && n.id; }

  function loadStore() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && Array.isArray(d.notes)) state.notes = d.notes.filter(isNote);
      if (d && d.prefs && typeof d.prefs === 'object') state.prefs = d.prefs;
    } catch (e) {
      console.warn('저장된 기록을 읽지 못했어요', e);
    }
  }

  function persist(fromVault) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ version: 2, savedAt: nowISO(), notes: state.notes, prefs: state.prefs }));
      // 1.4.0: 코드 보관함을 켠 기기는 바뀐 큐티를 몇 초 뒤 보관함에도 올려요.
      if (!fromVault && typeof vaultSchedule === 'function' && vault) vaultSchedule();
      return true;
    } catch (e) {
      toast('저장 공간이 부족해요. 설정에서 JSON 백업 후 기록을 정리해 주세요.', 5000);
      return false;
    }
  }

  function newNote(extra) {
    var base = {
      id: uid(), sermonId: null, date: todayISO(), title: '', passage: '', passageBody: '',
      observation: '', summary: '', reflection: '', application: '', prayer: '', thoughtNote: '',
      createdAt: nowISO(), updatedAt: nowISO()
    };
    if (extra) Object.keys(extra).forEach(function (k) { base[k] = extra[k]; });
    return base;
  }

  var USER_CONTENT_FIELDS = ['title', 'passageBody', 'observation', 'summary', 'reflection', 'application', 'prayer', 'thoughtNote'];
  function isEmptyNote(n) {
    if (!n) return true;
    var hasContent = USER_CONTENT_FIELDS.some(function (k) { return String(n[k] || '').trim(); });
    if (hasContent) return false;
    if (!n.sermonId && String(n.passage || '').trim()) return false;
    return true;
  }

  function sortedNotes() {
    return state.notes.filter(function (n) { return !isEmptyNote(n); }).sort(function (a, b) {
      var da = String(a.date || ''), db = String(b.date || '');
      if (da !== db) return db.localeCompare(da);
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }
  function noteById(id) {
    for (var i = 0; i < state.notes.length; i++) if (state.notes[i].id === id) return state.notes[i];
    return null;
  }
  function noteForSermon(sermonId) {
    var list = state.notes.filter(function (n) { return n.sermonId === sermonId && !isEmptyNote(n); });
    list.sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); });
    return list[0] || null;
  }
  function noteCountForSermon(sermonId) {
    return state.notes.filter(function (n) { return n.sermonId === sermonId && !isEmptyNote(n); }).length;
  }

  function updateNavCount() {
    var el = $('#navCount');
    if (!el) return;
    var n = state.notes.filter(function (x) { return !isEmptyNote(x); }).length;
    el.textContent = n > 99 ? '99+' : String(n);
    el.hidden = n === 0;
  }

  /* ================= 테마 ================= */
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    var t = state.prefs.theme || 'system';
    var dark = t === 'dark' || (t === 'system' && darkQuery && darkQuery.matches);
    document.body.classList.toggle('dark', !!dark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#101624' : '#17234d');
    applyBrandMark(dark);
  }
  /* 멀티노트처럼 라이트·다크에 따라 로고를 바꿉니다. */
  function applyBrandMark(dark) {
    var img = document.getElementById('brandMark');
    if (!img) return;
    var want = dark ? './brand-dark.png?v=1.3.18' : './brand-light.png?v=1.3.18';
    if (img.getAttribute('src') !== want) img.setAttribute('src', want);
  }
  if (darkQuery) {
    var onScheme = function () { if ((state.prefs.theme || 'system') === 'system') applyTheme(); };
    if (darkQuery.addEventListener) darkQuery.addEventListener('change', onScheme);
    else if (darkQuery.addListener) darkQuery.addListener(onScheme);
  }

  /* ================= 설교 데이터 ================= */
  var loadingSermons = null;

  function normalizeSermons(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (s) { return s && s.videoId && s.title; }).map(function (s) {
      return {
        videoId: String(s.videoId),
        title: String(s.title || ''),
        date: String(s.date || ''),
        speaker: String(s.speaker || ''),
        passage: String(s.passage || ''),
        source_type: s.source_type === 'audio' ? 'audio' : 'youtube',
        url: s.url || '',
        media_url: s.media_url || '',
        notice: String(s.notice || ''),
        listen_url: String(s.listen_url || '')
      };
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }

  /* 1.10.0: 설교 목록·스크립트·단어 시간은 모두 이 저장소의 captions/에 있어요. 다른 주소에서 받아 오지 않아요. */
  var BUILD = ($('meta[name="qt-build"]') || {}).content || '';
  function loadSermons(force) {
    if (state.sermons.length && !force) return Promise.resolve(state.sermons);
    if (loadingSermons) return loadingSermons;
    loadingSermons = fetch('captions/index.json?v=' + encodeURIComponent(BUILD), { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (list) {
        state.sermons = normalizeSermons(list);
        if (!state.sermons.length) throw new Error('설교 목록이 비어 있어요');
        try { localStorage.setItem(LS_SERMONS, JSON.stringify({ at: Date.now(), list: state.sermons })); } catch (e) {}
        return state.sermons;
      })
      .catch(function (err) {
        try {
          var cached = JSON.parse(localStorage.getItem(LS_SERMONS) || 'null');
          if (cached && Array.isArray(cached.list) && cached.list.length) {
            state.sermons = cached.list;
            toast('목록을 새로 받지 못해 기기에 있던 목록을 보여드려요.', 3600);
            return state.sermons;
          }
        } catch (e) {}
        throw err;
      })
      .then(function (v) { loadingSermons = null; syncNotices(v); return v; }, function (e) { loadingSermons = null; throw e; });
    return loadingSermons;
  }

  /* ================= 라우터 ================= */
  function parseHash() {
    var h = String(location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(Boolean);
    if (parts[0] === 'sermon' && parts[1]) return { name: 'sermon', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'note' && parts[1]) return { name: 'note', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'notes') return { name: 'notes' };
    return { name: 'sermons' };
  }

  function markNav() {
    var name = state.route.name === 'sermon' ? 'sermons' : (state.route.name === 'note' || state.route.name === 'notes') ? 'notes' : 'sermons';
    $$('.main-nav a[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function teardown() {
    if (window.QTPlayer) QTPlayer.destroy();
    state.editing = null;
  }

  function flushEditing() {
    if (state.editing && typeof state.editing.flush === 'function') {
      try { state.editing.flush(); } catch (e) {}
    }
  }

  var YOUTUBE_URL = 'https://www.youtube.com/@poongyo_church';

  function setTitle(text) {
    document.title = text ? text + ' · 세종월드교회 큐티노트' : '세종월드교회 큐티노트';
  }

  /* ---------- 뒤로 가기 (1.8.9) ----------
     머리띠 왼쪽 위 단추와 휴대폰의 뒤로 가기가 같은 일을 해요.
     화면마다 '몇 번째 화면인지'(history.state.qi)를 적어 두고, 앞 화면이 있으면 그리로, 없으면 목록으로 가요. */
  var backAt = -1, backReplacing = false, backStaying = null;
  function trackHistory() {
    var st = history.state, qi = st && st.qi;
    if (typeof qi !== 'number') {
      qi = backReplacing ? Math.max(0, backAt) : backAt + 1;
      try { history.replaceState({ qi: qi }, ''); } catch (e) {}
    }
    backReplacing = false;
    return qi;
  }
  function syncBack() {
    var b = $('#backBtn');
    if (!b) return;
    var inside = state.route.name === 'sermon' || state.route.name === 'note';
    var hub = !inside && typeof window.sejongLeave === 'function';
    b.hidden = !inside && !hub;
    $('span', b).textContent = hub ? '앱 모음' : '뒤로';
    b.setAttribute('aria-label', hub ? '세종월드교회 앱 모음으로 돌아가기' : '뒤로 가기');
    b.parentNode.classList.toggle('has-back', !b.hidden);
  }
  function goBack() {
    var inside = state.route.name === 'sermon' || state.route.name === 'note';
    if (!inside) { if (window.sejongLeave) window.sejongLeave(); return; }
    flushEditing();
    if (backAt > 0) { history.back(); return; }
    backReplacing = true;
    location.replace(state.route.name === 'note' ? '#/notes' : '#/sermons');
  }
  /* 창(크게 쓰기·설정 등)이 열린 채 휴대폰에서 뒤로 가면 창만 닫고 그 화면에 그대로 있어요. */
  function onHashChange() {
    takePin();
    if (backStaying) { clearTimeout(backStaying); backStaying = null; return; }
    var qi = trackHistory();
    var focus = $('#focusDialog'), sheet = $('#sheet');
    var open = (focus && focus.open) || (sheet && sheet.open);
    if (focus && focus.open) closeFocus();
    if (sheet && sheet.open) closeSheet();
    if (open && qi === backAt - 1) {
      flushEditing();
      backStaying = setTimeout(function () { backStaying = null; backAt = trackHistory(); render(); }, 900);
      history.forward();
      return;
    }
    backAt = qi;
    render();
  }

  function render() {
    flushEditing();
    teardown();
    var main = $('#main');
    if (!main) return;
    var r = parseHash();
    var prev = state.route;
    state.route = r;
    markNav();
    syncBack();
    setTitle(r.name === 'notes' ? '나의 큐티' : (r.name === 'sermon' || r.name === 'note') ? '큐티 작성' : '');
    if (!(prev.name === r.name && prev.id === r.id)) main.scrollTop = 0;

    Promise.resolve()
      .then(function () {
        if (r.name === 'sermon') return renderSermon(main, r.id);
        if (r.name === 'notes') return renderLibrary(main);
        if (r.name === 'note') return renderNotePage(main, r.id);
        return renderHome(main);
      })
      .catch(function (e) {
        console.error(e);
        main.innerHTML = '<div class="library"><div class="empty-state"><strong>화면을 열지 못했어요</strong>' +
          esc(e && e.message ? e.message : '알 수 없는 오류') +
          '<div style="margin-top:14px"><a class="btn quiet small" href="#/sermons">설교 목록으로</a></div></div></div>';
      });
  }

  /* ================= 홈(설교 목록) ================= */
  /* 1.3.4: 설교 카드 그림. 유튜브는 영상 그림, 음성은 '새벽 하늘' 그림. */
  var MIC_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  /* 1.7.0: 날짜는 그림 위가 아니라 제목 위 글자로 보여요(그림 속 글자와 겹치지 않게). */
  function sermonThumb(s) {
    if (s.source_type === 'audio') {
      /* 1.3.16: 유튜브 설교 그림처럼 제목·본문·설교자를 적은 음성 설교 그림 (배경은 '새벽 하늘') */
      var svc = serviceLabelOf(s);
      return '<span class="thumb dawn audio-card" aria-hidden="true"><span class="dawn-sun"></span>' +
        '<span class="ac-svc"><span class="ac-mic">' + MIC_SVG + '</span>' + esc(svc) + '</span>' +
        '<span class="ac-title">' + esc(s.title || '') + '</span>' +
        (s.passage ? '<span class="ac-passage">' + esc(s.passage) + '</span>' : '') +
        '<span class="ac-speaker">' + esc(s.speaker || '임헌규 담임목사') + '</span>' +
        '</span>';
    }
    var id = String(s.videoId || '');
    if (!/^[\w-]{11}$/.test(id)) {
      return '<span class="thumb dawn" aria-hidden="true"><span class="dawn-sun"></span></span>';
    }
    return '<span class="thumb yt" aria-hidden="true"><img src="https://i.ytimg.com/vi/' + id + '/mqdefault.jpg" alt="" loading="lazy" decoding="async" width="320" height="180" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"></span>';
  }

  function sermonCard(s) {
    var p = String(s.date || '').split('-');
    var has = noteCountForSermon(s.videoId);
    var search = [s.title, s.speaker, s.passage, s.date].join(' ').toLowerCase();
    var service = serviceOf(s.date);
    return '<a class="sermon-card" href="#/sermon/' + encodeURIComponent(s.videoId) + '" data-search="' + esc(search) + '" data-weekday="' + weekdayOf(s.date) + '">' +
      sermonThumb(s) +
      '<span class="card-body">' +
      '<span class="card-when">' +
      (p[1] && p[2] ? '<span class="card-date">' + esc(p[1] + '.' + p[2]) + '</span>' : '') +
      (service ? '<span>' + esc(service.label) + '</span>' : '') +
      '<span>' + (s.source_type === 'audio' ? (s.media_url ? '음성' : '스크립트') : '유튜브') + '</span></span>' +
      '<strong>' + esc(s.title) + '</strong>' +
      '<span class="card-meta">' + esc([s.passage, s.speaker].filter(Boolean).join(' · ') || fmtDot(s.date)) + '</span>' +
      (has ? '<span class="card-tags"><span class="tag recorded">' + ic('pen') + '큐티 ' + has + '</span></span>' : '') +
      '</span></a>';
  }

  /* 홈 화면에서 고른 예배 구분(-1 = 모든 예배). 화면을 다시 그려도 유지합니다. */
  var homeService = -1;
  /* 1.3.19: 설교가 많아지면 멀티노트처럼 12편씩 쪽(1, 2, 3 …)으로 나눠 보여요. */
  var HOME_PAGE_SIZE = 12;
  var homePage = 1;

  function renderHome(main) {
    var cached = state.sermons;
    /* 1.4.0: 처음 불러오는 동안 글자 대신 설교 카드 모양 뼈대를 보여 줘요. */
    var skeleton = '<div class="home"><div class="sermon-grid" aria-busy="true" aria-label="설교 목록을 불러오는 중">' +
      new Array(7).join('<div class="skeleton-card" aria-hidden="true"><div class="sk-thumb"></div><div class="sk-line"></div><div class="sk-line short"></div></div>') +
      '</div></div>';
    var body = cached.length ? homeHtml(cached) : skeleton;
    main.innerHTML = body;
    if (cached.length) bindHome(main, cached);

    return loadSermons().then(function (list) {
      if (state.route.name !== 'sermons') return;
      var changed = !cached.length || cached.length !== list.length || cached[0].videoId !== list[0].videoId;
      if (changed) {
        main.innerHTML = homeHtml(list);
        bindHome(main, list);
      }
    }).catch(function (e) {
      if (state.route.name !== 'sermons') return;
      main.innerHTML = homeHtml([]) +
        '<div class="home" style="padding-top:0"><div class="empty-state"><strong>설교 목록을 불러오지 못했어요</strong>' +
        '네트워크를 확인한 뒤 다시 시도해 주세요.<br><button type="button" class="btn quiet small" style="margin-top:12px" data-retry>다시 불러오기</button></div></div>';
      var retry = $('[data-retry]', main);
      if (retry) retry.onclick = function () { state.sermons = []; render(); };
    });
  }

  function homeHtml(list) {
    var months = {};
    list.forEach(function (s) { if (s.date) months[String(s.date).slice(0, 7)] = true; });
    var monthOpts = Object.keys(months).sort().reverse().map(function (m) {
      return '<option value="' + m + '">' + monthLabel(m + '-01') + '</option>';
    }).join('');

    return '<div class="home">' +
      noticeBannerHtml() +
      '<p class="home-sub">설교 스크립트를 따라가며 큐티를 적어 보세요. 로그인 없이 저장되고, 코드 보관함으로 다른 기기와 맞출 수 있어요.</p>' +
      '<div class="filters">' +
      '<span class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>' +
      '<input id="sermonSearch" type="search" placeholder="제목 · 설교자 · 본문 검색" aria-label="설교 검색"></span>' +
      '<select id="sermonMonth" class="quiet-select" aria-label="기간 선택"><option value="">전체 기간</option>' + monthOpts + '</select>' +
      '</div>' +
      '<div class="service-filter" id="serviceFilter" role="group" aria-label="예배 구분">' +
      SERVICES.map(function (s) {
        return '<button type="button" class="service-chip" data-service="' + s.day + '" aria-label="' + s.label + '" aria-pressed="' +
          (homeService === s.day ? 'true' : 'false') + '"><span class="lg">' + s.label + '</span><span class="sm">' + s.short + '</span></button>';
      }).join('') +
      '</div>' +
      '<div class="list-head"><h2>설교</h2><span class="count" id="sermonCount">' + list.length + '편</span></div>' +
      '<div class="sermon-grid" id="sermonGrid">' + (list.length ? list.map(sermonCard).join('') :
        '<div class="empty-state"><strong>아직 등록된 설교가 없어요</strong>저장소에 설교 자막이 올라오면 이곳에 나타납니다.</div>') + '</div>' +
      '<nav class="pager" id="sermonPager" aria-label="설교 목록 쪽"></nav>' +
      (vault ? '<p class="privacy-note">큐티는 이 브라우저와 코드 보관함에 함께 저장돼요. 다른 기기에서는 설정 → 코드 보관함에 코드를 넣으면 같은 큐티가 보여요.</p>'
        : '<p class="privacy-note">기록은 이 브라우저에만 저장됩니다. 다른 기기에서도 쓰려면 설정의 <b>코드 보관함</b>이나 JSON 백업을 이용해 주세요.</p>') +
      '</div>';
  }

  function bindHome(main, list) {
    var q = $('#sermonSearch', main);
    var month = $('#sermonMonth', main);
    var grid = $('#sermonGrid', main);
    bindNoticeCard(main);
    if (!grid) return;

    function apply(keepPage) {
      if (!keepPage) homePage = 1;
      var term = (q && q.value || '').trim().toLowerCase();
      var m = (month && month.value) || '';
      var shown = 0, matchedCards = [];
      $$('.sermon-card', grid).forEach(function (card) {
        var okText = !term || (card.getAttribute('data-search') || '').indexOf(term) !== -1;
        var href = card.getAttribute('href') || '';
        var id = decodeURIComponent(href.split('/').pop());
        var matched = list.filter(function (s) { return s.videoId === id; })[0];
        var okMonth = !m || (matched && String(matched.date).slice(0, 7) === m);
        var okService = homeService === -1 || Number(card.getAttribute('data-weekday')) === homeService;
        var ok = okText && okMonth && okService;
        if (ok) { shown++; matchedCards.push(card); }
        else card.classList.add('hidden');
      });
      var pages = Math.max(1, Math.ceil(shown / HOME_PAGE_SIZE));
      homePage = Math.max(1, Math.min(homePage, pages));
      matchedCards.forEach(function (card, i) {
        card.classList.toggle('hidden', Math.floor(i / HOME_PAGE_SIZE) + 1 !== homePage);
      });
      var cnt = $('#sermonCount', main);
      if (cnt) cnt.textContent = shown + '편';
      var pager = $('#sermonPager', main);
      if (pager) {
        var html = '';
        if (pages > 1) {
          html += '<button type="button" class="pager-btn" data-page="' + (homePage - 1) + '"' + (homePage === 1 ? ' disabled' : '') + ' aria-label="이전 쪽">' + ic('left') + '</button>';
          for (var n = 1; n <= pages; n++) {
            html += '<button type="button" class="pager-btn' + (n === homePage ? ' on' : '') + '" data-page="' + n + '"' + (n === homePage ? ' aria-current="page"' : '') + '>' + n + '</button>';
          }
          html += '<button type="button" class="pager-btn" data-page="' + (homePage + 1) + '"' + (homePage === pages ? ' disabled' : '') + ' aria-label="다음 쪽">' + ic('right') + '</button>';
        }
        pager.innerHTML = html;
        pager.hidden = pages <= 1;
      }
    }

    var pagerEl = $('#sermonPager', main);
    if (pagerEl) pagerEl.addEventListener('click', function (e) {
      var b = e.target.closest('[data-page]');
      if (!b || b.disabled) return;
      homePage = Number(b.getAttribute('data-page'));
      apply(true);
      var head = $('.list-head', main);
      if (head) try { head.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) { head.scrollIntoView(); }
    });

    if (q) q.addEventListener('input', function () { apply(); });
    if (month) month.addEventListener('change', function () { apply(); });

    var filter = $('#serviceFilter', main);
    if (filter) {
      $$('.service-chip', filter).forEach(function (chip) {
        chip.addEventListener('click', function () {
          var v = Number(chip.getAttribute('data-service'));
          homeService = homeService === v ? -1 : v;
          $$('.service-chip', filter).forEach(function (c) {
            c.setAttribute('aria-pressed', String(Number(c.getAttribute('data-service')) === homeService));
          });
          apply();
          try { chip.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {}
        });
      });
    }

    apply(true);
  }

  /* ================= 스크립트(자막) ================= */
  function normalizeCues(data) {
    var arr = Array.isArray(data) ? data : (data && Array.isArray(data.segments) ? data.segments : []);
    var out = [];
    arr.forEach(function (s) {
      if (!s) return;
      var start = Number(s.start), end = Number(s.end);
      var text = String(s.text == null ? '' : s.text).replace(/\s+/g, ' ').trim();
      if (!text || !isFinite(start)) return;
      if (!isFinite(end) || end <= start) end = start + Math.max(1.2, text.length * 0.16);
      var words = null;
      if (Array.isArray(s.words) && s.words.length === text.split(' ').length) {
        var ws = [];
        for (var k = 0; k < s.words.length; k++) {
          var w = s.words[k] || {};
          var wt = Number(w.t != null ? w.t : w.start);
          var we = Number(w.e != null ? w.e : w.end);
          if (!isFinite(wt)) { ws = null; break; }
          ws.push({ t: wt, e: (isFinite(we) && we > wt) ? we : wt + 0.25 });
        }
        words = ws;
      }
      out.push({ start: start, end: end, text: text, words: words });
    });
    out.sort(function (a, b) { return a.start - b.start; });
    return out;
  }

  function cueHtml(cue, i) {
    var words = cue.text.split(' ');
    var spans = words.map(function (w, wi) {
      return '<span class="w" data-i="' + i + '" data-w="' + wi + '">' + esc(w) + '</span>';
    }).join(' ');
    return '<div class="cue" data-idx="' + i + '">' +
      '<button type="button" class="cue-text" data-cue="' + i + '"><span class="t">' + clock(cue.start) + '</span><span class="words">' + spans + '</span></button>' +
      '<button type="button" class="quote" data-quote="' + i + '" aria-label="이 문장을 큐티에 인용" title="큐티에 인용">＋</button>' +
      '</div>';
  }

  function transcriptHtml(cues) {
    if (!cues.length) return '';
    var html = '';
    var currentMinute = -1;
    cues.forEach(function (cue, i) {
      var m = Math.floor(cue.start / 60);
      if (m !== currentMinute) {
        if (currentMinute !== -1) html += '</div>';
        currentMinute = m;
        html += '<div class="minute" data-minute-box="' + m + '">' +
          '<button type="button" class="minute-head" data-minute="' + m + '">' + clock(m * 60) + '</button>';
      }
      html += cueHtml(cue, i);
    });
    if (currentMinute !== -1) html += '</div>';
    return html;
  }

  /* ================= 설교 화면 ================= */
  function renderSermon(main, id) {
    if (!state.sermons.length) {
      main.innerHTML = '<div class="library"><div class="empty-state">설교를 준비하는 중…</div></div>';
    }
    return loadSermons().then(function (list) {
      var sermon = list.filter(function (s) { return s.videoId === id; })[0];
      if (!sermon) {
        main.innerHTML = '<div class="library"><div class="empty-state"><strong>설교를 찾지 못했어요</strong>' +
          '목록에 없는 설교예요. <a href="#/sermons">설교 목록으로</a></div></div>';
        return;
      }
      var note = noteForSermon(id);
      var isNew = false;
      if (!note) {
        note = newNote({ sermonId: id, date: sermon.date || todayISO(), passage: sermon.passage || '' });
        isNew = true;
      }
      setTitle(sermon.title);

      var hasVideo = sermon.source_type !== 'audio' && !!sermon.videoId;
      var scriptOnly = sermon.source_type === 'audio' && !sermon.media_url;
      var isAudioMedia = sermon.source_type === 'audio' && !!sermon.media_url;  /* 2026-12-25: 음성 설교도 영상처럼 접기 단추를 보여요 */

      main.innerHTML = '<div class="workspace" id="ws">' +
        '<aside class="script-panel"><div class="script-inner"><div class="script-top">' +
        '<div class="script-head"><div class="titles"><h2>' + esc(sermon.title) + '</h2>' +
        '<p class="sub">' + esc(fmtDot(sermon.date)) + (sermon.speaker ? ' · ' + esc(sermon.speaker) : '') + (sermon.passage ? ' · ' + esc(sermon.passage) : '') + '</p></div></div>' +
        '<div class="player" id="playerHost"></div></div>' +
        '<div class="player-bar"' + (scriptOnly ? ' hidden' : '') + '>' +
        '<button type="button" class="play-btn" id="playBtn" aria-label="재생">▶</button>' +
        '<button type="button" class="jump-btn" data-jump="-10" aria-label="10초 전">' + ic('back10') + '10</button>' +
        '<button type="button" class="jump-btn" data-jump="10" aria-label="10초 후">10' + ic('fwd10') + '</button>' +
        '<button type="button" class="jump-btn" id="jumpMore" aria-expanded="false" aria-controls="jumpGrid" title="30·60초 이동과 글자 크기">도구</button>' +
        '<input type="range" class="seek" id="seek" min="0" max="0" step="1" value="0" aria-label="재생 위치">' +
        '<output class="time" id="timeLabel">0:00 / --:--</output>' +
        '<button type="button" class="video-toggle" id="videoToggle" aria-controls="playerHost" aria-expanded="true"' + ((hasVideo || isAudioMedia) ? '' : ' hidden') + '>' + (isAudioMedia ? '음성' : '영상') + ' 접기</button>' +
        '<select class="rate" id="rate" aria-label="재생 속도"><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select>' +
        '</div>' +
        '<div id="playerStatus" hidden></div>' +
        '<div class="jump-grid" id="jumpGrid" hidden>' +
        '<button type="button" class="jump-btn" data-jump="-30" aria-label="30초 전">' + ic('back10') + '30초</button>' +
        '<button type="button" class="jump-btn" data-jump="-60" aria-label="60초 전">' + ic('back10') + '60초</button>' +
        '<button type="button" class="jump-btn" data-jump="30" aria-label="30초 후">30초' + ic('fwd10') + '</button>' +
        '<button type="button" class="jump-btn" data-jump="60" aria-label="60초 후">60초' + ic('fwd10') + '</button>' +
        '<span class="jump-sep" aria-hidden="true"></span>' +
        '<span class="jump-label">글자</span>' +
        '<button type="button" class="jump-btn size-btn" id="fontMinus" aria-label="스크립트 글자 작게" title="글자 작게">가−</button>' +
        '<button type="button" class="jump-btn size-btn" id="fontPlus" aria-label="스크립트 글자 크게" title="글자 크게">가+</button>' +
        '</div>' +
        '<div class="script-tools"><span class="seg-label">스크립트 <strong id="segCount">0</strong></span><span class="grow"></span>' +
        '<button type="button" class="chip-btn ws-note-full" id="noteFullBtn" aria-pressed="false" title="스크립트를 접고 큐티노트를 넓게 봅니다">큐티 크게</button>' +
        '<button type="button" class="chip-btn" id="followBtn" aria-pressed="true" title="재생 중인 문장을 자동으로 따라갑니다">따라가기</button>' +
        '<button type="button" class="chip-btn" id="searchBtn" aria-expanded="false">검색</button></div>' +
        '<div class="script-search" id="searchBar" hidden><input type="search" id="searchInput" placeholder="스크립트에서 찾기" aria-label="스크립트 검색">' +
        '<button type="button" id="searchClose" aria-label="검색 닫기">' + ic('close') + '</button></div>' +
        '<div class="transcript" id="transcript" tabindex="0" role="region" aria-label="설교 스크립트"><div class="transcript-empty">스크립트를 불러오는 중…</div></div>' +
        '</div></aside>' +
        '<div class="divider" id="wsDivider">' +
        '<button type="button" class="note-toggle" id="noteToggle" aria-controls="notePanel" aria-expanded="true"><span class="nt-ic" aria-hidden="true">' + ic('pen') + '</span><span class="nt-label">큐티노트 접기</span></button>' +
        '<div class="drag-grip" id="splitGrip" role="separator" tabindex="0" aria-controls="notePanel" aria-label="스크립트와 큐티노트 높이 조절" aria-orientation="horizontal" aria-valuemin="20" aria-valuemax="80" aria-valuenow="55" aria-valuetext="스크립트 55%, 큐티노트 45%"><span aria-hidden="true">⌄</span></div>' +
        '<div class="split-control" id="splitControl">' +
        '<button type="button" class="preset-btn" data-split-preset="30" title="스크립트 3 : 큐티노트 7">3:7</button>' +
        '<button type="button" class="preset-btn" data-split-preset="50" title="스크립트 5 : 큐티노트 5">5:5</button>' +
        '<label class="visually-hidden" for="splitSize">화면 비율</label>' +
        '<input id="splitSize" type="range" min="20" max="80" step="1" value="55" aria-valuetext="스크립트 55%, 큐티노트 45%">' +
        '<output id="splitValue" for="splitSize">55 : 45</output>' +
        '</div>' +
        '</div>' +
        '<section class="note-panel" id="notePanel">' +
        '<div class="wide-split" id="wideSplit">' +
        '<label class="visually-hidden" for="wideSplitSize">화면 비율</label>' +
        '<input id="wideSplitSize" type="range" min="20" max="78" step="1" value="31" aria-valuetext="스크립트 31%, 큐티노트 69%">' +
        '<output id="wideSplitValue" for="wideSplitSize">31 : 69</output>' +
        '</div>' +
        editorHtml(note, { standalone: false, isNew: isNew, sermon: sermon }) + '</section>' +
        '</div>';

      var ctx = bindEditor($('#notePanel'), note, { isNew: isNew, sermon: sermon });
      state.editing = ctx;

      wireWorkspace(sermon, note, ctx);
    });
  }

  function wireWorkspace(sermon, note, editorCtx) {
    var transcript = $('#transcript');
    var cues = [];
    var cueEls = [];
    var activeIndex = -1;
    var activeWords = [];
    var activeWord = -1;
    var follow = state.prefs.follow !== false;
    var followBtn = $('#followBtn');
    var seeking = false;
    var scriptOnly = sermon.source_type === 'audio' && !sermon.media_url;
    var isAudioMedia = sermon.source_type === 'audio' && !!sermon.media_url;

    /* save=false: 손으로 스크립트를 넘겨 잠시 끈 것은 저장하지 않아요(다음에 열면 다시 켜져 있어요). */
    function setFollow(on, save) {
      follow = on;
      if (followBtn) followBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (save !== false) { state.prefs.follow = on; persist(); }
    }
    if (followBtn) {
      followBtn.setAttribute('aria-pressed', follow ? 'true' : 'false');
      followBtn.addEventListener('click', function () {
        setFollow(!follow);
        /* 다시 켜면 다음 문장을 기다리지 않고 바로 지금 문장으로 가요. */
        if (follow) followNow(true);
      });
    }

    /* --- 재생기 --- */
    var host = $('#playerHost');
    var statusEl = $('#playerStatus');
    function showStatus(html) {
      if (!statusEl) return;
      statusEl.className = 'player-status';
      statusEl.innerHTML = html;
      statusEl.hidden = false;
    }
    /* 2026-12-25: 음성 파일이 없고 클로바노트 공유 링크(listen_url)만 있는 설교는 영상 자리에 클로바노트를 띄워요.
       끄려면 CLOVA_ON을 false로 바꾸면 돼요(안내와 새 창 링크만 보여요). 음성 파일(media_url)이 붙으면 저절로 원래 재생기가 나와요.
       아이폰에서는 클로바노트의 다음 화면이 하얗게 비는 일이 있어서 '새 창에서 듣기'를 늘 같이 보여 줘요.
       재생 시간은 알 수 없어서 스크립트가 소리를 따라가지는 못해요. 주소에 ?clova=test 를 붙이면 배치 확인용으로 앱 모음을 띄워요. */
    var CLOVA_ON = true;
    var clovaTest = /[?&]clova=test(&|$)/.test(location.search);
    var clovaOn = CLOVA_ON && scriptOnly && !!host && /^https:\/\/clovanote\.naver\.com\/s\/[\w-]+/.test(sermon.listen_url || '');
    function mountClova() {
      var box = $('#ws');
      box.classList.add('has-clova');
      host.innerHTML = '<div class="frame clova-frame"><iframe title="클로바노트" allow="autoplay; fullscreen"></iframe></div>';
      host.querySelector('iframe').src = clovaTest ? 'https://tarrypotter.github.io/sejong/' : sermon.listen_url;
      showStatus('<span>이번 설교는 클로바노트로 들어요. 화면이 하얗게 비면 새 창에서 들어 주세요.</span>' +
        '<a class="btn small" href="' + esc(sermon.listen_url) + '" target="_blank" rel="noopener noreferrer">새 창에서 듣기 ↗</a>');
      /* 소리를 따라갈 수 없으니 '따라가기' 자리에 접기 단추를 둬요. 접어도 화면만 숨기고 닫지 않아요(닫으면 소리가 끊겨요). */
      followBtn.hidden = true;
      followBtn.insertAdjacentHTML('afterend', '<button type="button" class="chip-btn" id="clovaToggle" aria-expanded="true" aria-controls="playerHost">클로바 접기</button>');
      $('#clovaToggle').addEventListener('click', function () {
        var folded = box.classList.toggle('clova-folded');
        this.textContent = folded ? '클로바 펼치기' : '클로바 접기';
        this.setAttribute('aria-expanded', String(!folded));
      });
    }
    QTPlayer.mount(host, sermon, {
      onTime: function (t, d) { onTick(t, d); },
      onState: function (playing) {
        var b = $('#playBtn');
        if (b) { b.textContent = playing ? '❚❚' : '▶'; b.setAttribute('aria-label', playing ? '일시정지' : '재생'); }
      },
      onError: function (msg) {
        var linkUrl = sermon.url || sermon.media_url;
        var label = sermon.url ? '유튜브에서 열기 ↗' : '음성 파일 열기 ↗';
        var link = linkUrl ? ' <a href="' + esc(linkUrl) + '" target="_blank" rel="noopener">' + label + '</a>' : '';
        showStatus(esc(msg) + link);
      }
    });
    if (scriptOnly) {
      /* 1.8.7: 음성 파일이 아직 없어 스크립트로만 올린 설교. 1.8.8: 클로바노트 공유 링크로 바로 듣기 */
      var listenNote = esc(sermon.notice || '음성 파일이 아직 없어 스크립트로만 먼저 올려 드려요. 원본 음성이 확보되면 추가할 예정입니다.');
      if (sermon.listen_url) listenNote += ' <a href="' + esc(sermon.listen_url) + '" target="_blank" rel="noopener noreferrer">클로바노트에서 듣기 ↗</a>';
      if (clovaOn) mountClova(); else showStatus(listenNote);
    } else if (!QTPlayer.hasPlayer()) {
      var openUrl = sermon.url || sermon.media_url;
      showStatus(openUrl
        ? '이 설교의 영상을 앱에서 열 수 없어요. <a href="' + esc(openUrl) + '" target="_blank" rel="noopener">' + (sermon.url ? '유튜브에서 열기 ↗' : '음성 파일 열기 ↗') + '</a>'
        : '재생할 수 있는 영상·음성 주소가 없어요.');
    }

    var playBtn = $('#playBtn');
    if (playBtn) playBtn.addEventListener('click', function () { QTPlayer.toggle(); });

    $$('[data-jump]').forEach(function (b) {
      b.addEventListener('click', function () {
        QTPlayer.seek(QTPlayer.getTime() + Number(b.getAttribute('data-jump')), true);
      });
    });

    /* 30초·60초 이동 판 열기/닫기 */
    var jumpMore = $('#jumpMore');
    var jumpGrid = $('#jumpGrid');
    if (jumpMore && jumpGrid) {
      jumpMore.addEventListener('click', function () {
        var open = jumpGrid.hidden;
        jumpGrid.hidden = !open;
        jumpMore.setAttribute('aria-expanded', String(open));
        jumpMore.setAttribute('aria-pressed', String(open));
        if (ws) ws.classList.toggle('tools-open', open);
      });
    }

    /* 스크립트 글자 크기 (기기에 저장) */
    function applyScriptSize(px, save) {
      px = Math.max(12, Math.min(22, Number(px) || 15));
      document.documentElement.style.setProperty('--script-size', px + 'px');
      if (save) { state.prefs.scriptSize = px; persist(); }
      var minus = $('#fontMinus'), plus = $('#fontPlus');
      if (minus) minus.disabled = px <= 12;
      if (plus) plus.disabled = px >= 22;
    }
    applyScriptSize(Number(state.prefs.scriptSize) || 15, false);
    var fontMinus = $('#fontMinus'), fontPlus = $('#fontPlus');
    if (fontMinus) fontMinus.addEventListener('click', function () { applyScriptSize((Number(state.prefs.scriptSize) || 15) - 1, true); });
    if (fontPlus) fontPlus.addEventListener('click', function () { applyScriptSize((Number(state.prefs.scriptSize) || 15) + 1, true); });

    /* 1.7.0: 막대에서 지난 만큼 색을 채워요(모양만, 값은 그대로). */
    function paintRange(el) {
      if (!el) return;
      var lo = Number(el.min) || 0, hi = Number(el.max) || 0;
      var pct = hi > lo ? (Number(el.value) - lo) / (hi - lo) * 100 : 0;
      el.style.setProperty('--p', Math.max(0, Math.min(100, pct)).toFixed(2) + '%');
    }
    var seek = $('#seek');
    if (seek) {
      seek.addEventListener('input', function () {
        seeking = true;
        paintRange(seek);
        var t = Number(seek.value) || 0;
        var label = $('#timeLabel');
        if (label) label.textContent = clock(t) + ' / ' + clock(QTPlayer.getDuration());
      });
      seek.addEventListener('change', function () {
        QTPlayer.seek(Number(seek.value) || 0, false);
        seeking = false;
      });
    }
    var rate = $('#rate');
    if (rate) rate.addEventListener('change', function () { QTPlayer.setRate(rate.value); });

    /* --- 스크립트 --- */
    function paintTranscript() {
      transcript.innerHTML = transcriptHtml(cues);
      cueEls = $$('.cue', transcript);
      activeIndex = -1;
      activeWords = [];
      var seg = $('#segCount');
      if (seg) seg.textContent = String(cues.length);
    }

    function emptyScript(message) {
      transcript.innerHTML = '<div class="transcript-empty"><span class="q" aria-hidden="true">“</span>' +
        esc(message) + '<br>영상·음성을 들으며 큐티노트에 기록해 보세요.</div>';
      var seg = $('#segCount');
      if (seg) seg.textContent = '0';
    }

    /* 음성·유튜브를 들으며 맞춘 '단어별 진짜 시간'(captions/word-timings/)이 있으면 함께 받아요.
       없거나 못 받으면 글자 수로 짐작해요. */
    function wordTimings(id) {
      var base = 'captions/word-timings/';
      return fetch(base + 'index.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .then(function (cat) {
          if (!cat || !cat[id]) return null;
          return fetch(base + encodeURIComponent(id) + '.json?v=' + encodeURIComponent(cat[id]))
            .then(function (r) { return r.ok ? r.json() : null; });
        })
        .then(function (d) { return d && Array.isArray(d.segments) ? d.segments : null; })
        .catch(function () { return null; });
    }
    function attachWordTimings(data, rows) {
      if (!rows || !data || !Array.isArray(data.segments)) return data;
      var byKey = {};
      rows.forEach(function (row) { if (row && Array.isArray(row.words)) byKey[row.start + '|' + row.text] = row.words; });
      data.segments.forEach(function (seg) {
        var ws = byKey[seg.start + '|' + seg.text];
        if (ws && ws.length && !seg.words) seg.words = ws.map(function (w) { return { start: w.start, end: w.end }; });
      });
      return data;
    }

    Promise.all([
      fetch('captions/' + encodeURIComponent(sermon.videoId) + '.json', { cache: 'no-cache' }),
      wordTimings(sermon.videoId)
    ])
      .then(function (got) {
        var r = got[0];
        if (r.status === 404) return null; // 아직 자막이 등록되지 않은 설교
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json().then(function (data) { return attachWordTimings(data, got[1]); });
      })
      .then(function (data) {
        if (data === null) { emptyScript('이 설교의 스크립트가 아직 없어요.'); return; }
        cues = normalizeCues(data);
        if (!cues.length) { emptyScript('이 설교의 스크립트가 아직 없어요.'); return; }
        paintTranscript();
        onTick(QTPlayer.getTime(), QTPlayer.getDuration());
      })
      .catch(function () {
        emptyScript('이 설교의 스크립트를 불러오지 못했어요.');
      });

    function findCue(t) {
      var lo = 0, hi = cues.length - 1, ans = -1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (cues[mid].start <= t + 0.15) { ans = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      return ans;
    }

    function scrollToCue(el) {
      if (!el || !transcript) return;
      var box = transcript.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      var top = transcript.scrollTop + r.top - box.top - transcript.clientHeight * 0.3;
      transcript.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }

    /* 지금 말하는 단어(없으면 문장)가 스크립트 칸 밖에 있으면 다시 데려와요.
       문장이 바뀔 때만이 아니라, 긴 문장·재생 위치 이동·따라가기 다시 켜기 때도 따라가요. */
    function followNow(force) {
      if (!follow || !transcript) return;
      var el = (activeWords[activeWord]) || cueEls[activeIndex];
      if (!el) return;
      if (force) { scrollToCue(el); return; }
      var box = transcript.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      if (r.top < box.top || r.bottom > box.bottom) scrollToCue(el);
    }

    function cueWords(cue) {
      if (!cue) return null;
      if (cue.words && cue.words.length && cue.words.length === cue.text.split(' ').length) return cue.words;
      return null;
    }

    function wordAt(words, t) {
      var lo = 0, hi = words.length - 1, ans = -1;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (words[mid].t <= t + 0.12) { ans = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      return ans;
    }

    /* 단어 시간이 없는 자막(음성 설교 등)은 멀티노트처럼 '글자 수'로 단어 시간을 나눠요.
       (예전엔 단어 개수로 나눠서 긴 단어·짧은 단어가 섞이면 파란 강조가 늦거나 빨랐어요.)
       반환: 각 단어가 시작하는 비율(0~1), 띄어쓰기는 빼고 셉니다. */
    function charStarts(cue) {
      if (cue._cs) return cue._cs;
      var ws = cue.text.split(' ');
      var total = 0;
      ws.forEach(function (w) { total += w.length; });
      total = Math.max(1, total);
      var used = 0;
      cue._cs = ws.map(function (w) { var f = used / total; used += w.length; return f; });
      return cue._cs;
    }

    function lastCueEnd() {
      return cues.length ? cues[cues.length - 1].end : 0;
    }

    function onTick(t, d) {
      /* 오디오 메타데이터가 아직 없어도(d=0) 자막으로 총 길이를 추정해 진행바를 살려 둔다. */
      var total = d > 0 ? d : lastCueEnd();
      var label = $('#timeLabel');
      if (label) label.textContent = total > 0 ? (clock(t) + ' / ' + clock(total)) : clock(t);
      if (seek && !seeking) {
        if (total > 0) {
          if (seek.max !== String(Math.floor(total))) seek.max = String(Math.floor(total));
        }
        var sv = String(Math.min(Math.floor(t), Number(seek.max) || 0));
        if (seek.value !== sv) seek.value = sv;
        paintRange(seek);
      }
      if (!cues.length) return;
      var i = findCue(t);
      if (i < 0) i = 0;
      if (i !== activeIndex) {
        if (activeWords[activeWord]) activeWords[activeWord].classList.remove('speaking');
        if (cueEls[activeIndex]) {
          cueEls[activeIndex].classList.remove('active');
          cueEls[activeIndex].classList.remove('resting');
        }
        activeIndex = i;
        var el = cueEls[i];
        if (el) {
          el.classList.add('active');
          activeWords = $$('.w', el);
          activeWord = -1;
          if (follow) scrollToCue(el);
        }
      }
      var cue = cues[activeIndex];
      if (!cue) return;
      var next = cues[activeIndex + 1];
      var end = Math.min(cue.end, next ? next.start : cue.end);
      var n = activeWords.length;
      if (!n) return;
      var wi = -1;
      var resting = false;
      var words = cueWords(cue);
      if (words) {
        wi = wordAt(words, t);
        if (wi < 0) {
          resting = true;
        } else if (t > words[wi].e + 0.4) {
          /* 단어가 끝나고 다음 단어·다음 문장까지 공백이면 하이라이트를 끈다 */
          resting = true;
        }
      } else {
        var span = Math.max(0.6, end - cue.start);
        var frac = Math.min(0.999, Math.max(0, (t - cue.start) / span));
        var cs = charStarts(cue);
        wi = 0;
        for (var k = 1; k < cs.length && k < n; k++) { if (cs[k] <= frac) wi = k; else break; }
        if (t > end + 0.4) resting = true;
      }
      if (resting) {
        if (activeWords[activeWord]) activeWords[activeWord].classList.remove('speaking');
        activeWord = -1;
        if (cueEls[activeIndex]) cueEls[activeIndex].classList.add('resting');
        return;
      }
      if (cueEls[activeIndex]) cueEls[activeIndex].classList.remove('resting');
      if (wi !== activeWord) {
        if (activeWords[activeWord]) activeWords[activeWord].classList.remove('speaking');
        if (activeWords[wi]) activeWords[wi].classList.add('speaking');
        activeWord = wi;
        if (QTPlayer.isPlaying()) followNow(false);
      }
    }

    transcript.addEventListener('click', function (e) {
      var quoteBtn = e.target.closest('[data-quote]');
      if (quoteBtn) {
        quote(Number(quoteBtn.getAttribute('data-quote')));
        return;
      }
      if (scriptOnly) { toast(clovaOn ? '이번 설교는 스크립트를 눌러도 소리가 움직이지 않아요. 클로바노트에서 옮겨 주세요.' : '음성 파일이 아직 없어 스크립트로만 볼 수 있어요.'); return; }
      var w = e.target.closest('.w');
      if (w) {
        var i = Number(w.getAttribute('data-i'));
        var wi = Number(w.getAttribute('data-w'));
        var cue = cues[i];
        if (!cue) return;
        var wl = cueWords(cue);
        if (wl && wl[wi]) { QTPlayer.seek(wl[wi].t, true); return; }
        /* 누른 단어로 이동할 때도 강조와 같은 '글자 수' 기준을 써서, 누른 단어에 바로 파란 강조가 와요. */
        var nextCue = cues[i + 1];
        var endT = Math.min(cue.end, nextCue ? nextCue.start : cue.end);
        var spanT = Math.max(0.6, endT - cue.start);
        var startFrac = charStarts(cue)[wi] || 0;
        QTPlayer.seek(cue.start + spanT * startFrac + 0.05, true);
        return;
      }
      var minuteBtn = e.target.closest('[data-minute]');
      if (minuteBtn) { QTPlayer.seek(Number(minuteBtn.getAttribute('data-minute')) * 60, true); return; }
      var cueBtn = e.target.closest('[data-cue]');
      if (cueBtn) {
        var c = cues[Number(cueBtn.getAttribute('data-cue'))];
        if (c) QTPlayer.seek(c.start, true);
      }
    });

    /* 사용자가 스크립트를 직접 넘기면 따라가기를 잠시 멈춥니다. */
    var manual = function () {
      if (!follow) return;
      if (!QTPlayer.isPlaying()) return;
      setFollow(false, false);
    };
    transcript.addEventListener('touchmove', manual, { passive: true });
    transcript.addEventListener('wheel', manual, { passive: true });

    /* 멀티노트처럼 마지막 보던 자막 스크롤 위치 저장·복원 */
    var scriptScrollKey = sermon && sermon.id ? 'qtlife.scriptScroll.' + sermon.id : '';
    var saveScriptScroll = debounce(function () {
      if (!scriptScrollKey || !transcript.clientHeight) return;
      var box = transcript.getBoundingClientRect();
      var cueEls = transcript.querySelectorAll('.cue[data-cue]');
      var topCue = null;
      for (var ci = 0; ci < cueEls.length; ci++) {
        if (cueEls[ci].getBoundingClientRect().bottom > box.top + 2) { topCue = cueEls[ci]; break; }
      }
      var data = {
        idx: topCue ? Number(topCue.getAttribute('data-cue')) : null,
        offset: topCue ? (topCue.getBoundingClientRect().top - box.top) : 0,
        top: transcript.scrollTop
      };
      lsSet(scriptScrollKey, JSON.stringify(data));
    }, 200);
    transcript.addEventListener('scroll', saveScriptScroll, { passive: true });
    if (scriptScrollKey) {
      try {
        var savedScr = JSON.parse(lsGet(scriptScrollKey) || 'null');
        if (savedScr && typeof savedScr.top === 'number') {
          requestAnimationFrame(function () {
            if (!transcript.clientHeight) return;
            var el = Number.isInteger(savedScr.idx) ? transcript.querySelector('.cue[data-cue="' + savedScr.idx + '"]') : null;
            if (el) transcript.scrollTop += el.getBoundingClientRect().top - transcript.getBoundingClientRect().top - (savedScr.offset || 0);
            else transcript.scrollTop = savedScr.top;
          });
        }
      } catch (e) {}
    }

    function quote(i) {
      var cue = cues[i];
      if (!cue) return;
      var ta = $('#notePanel') && $('#notePanel').querySelector('[data-field="observation"]');
      if (!ta) return;
      var text = '“' + cue.text + '” (' + clock(cue.start) + ')\n\n';
      var start = ta.selectionStart || 0, end = ta.selectionEnd || 0;
      var before = ta.value.slice(0, start);
      var sep = before && !/\n\s*$/.test(before) ? '\n' : '';
      ta.value = before + sep + text + ta.value.slice(end);
      var pos = (before + sep + text).length;
      try { ta.selectionStart = ta.selectionEnd = pos; } catch (e) {}
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      var wsEl = $('#ws');
      if (wsEl && wsEl.classList.contains('collapsed')) {
        toast('내용에 인용했어요. 아래 큐티노트에서 이어서 적어 보세요.');
      } else {
        if (wsEl && wsEl.classList.contains('note-collapsed')) setNoteCollapsed(false, true);
        toast('내용에 인용했어요.');
        ta.focus({ preventScroll: true });
      }
    }

    /* --- 스크립트 검색 --- */
    var searchBtn = $('#searchBtn');
    var searchBar = $('#searchBar');
    var searchInput = $('#searchInput');
    function openSearch(open) {
      if (!searchBar) return;
      searchBar.hidden = !open;
      if (searchBtn) searchBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && searchInput) setTimeout(function () { searchInput.focus(); }, 30);
      if (!open && searchInput) { searchInput.value = ''; filterScript(''); }
    }
    if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(searchBar.hidden); });
    var searchClose = $('#searchClose');
    if (searchClose) searchClose.addEventListener('click', function () { openSearch(false); });

    function filterScript(term) {
      term = (term || '').trim().toLowerCase();
      var hits = 0;
      cueEls.forEach(function (el, i) {
        var ok = !term || cues[i].text.toLowerCase().indexOf(term) !== -1;
        el.classList.toggle('hidden', !ok);
        if (ok && term) hits++;
      });
      $$('.minute', transcript).forEach(function (box) {
        var visible = $$('.cue', box).some(function (c) { return !c.classList.contains('hidden'); });
        box.classList.toggle('hidden', !visible);
      });
      var seg = $('#segCount');
      if (seg) seg.textContent = term ? hits + '개 문장' : String(cues.length);
    }
    if (searchInput) searchInput.addEventListener('input', debounce(function () { filterScript(searchInput.value); }, 140));

    /* --- 화면 분할 · 영상/큐티노트 접기 (멀티노트와 같은 조작) --- */
    var ws = $('#ws');
    function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function lsSet(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

    /* 1.6.0: 기기 이름이나 폭 하나가 아니라 '지금 쓸 수 있는 가로·세로'로 배치를 정해요.
       side = 좌우로 나란히, stack = 위아래. CSS는 #ws의 data-layout만 따라가요. */
    var SCRIPT_MIN = 240, NOTE_MIN = 280;      // 좌우로 둘 때 각 칸의 최소 폭
    var boxW = 0, boxH = 0, layout = 'stack', fold = null;
    var coarseQuery = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
    function narrow() { return layout === 'stack'; }
    function dividerSize() {
      if (narrow()) return boxH < 420 ? 40 : 48;
      return coarseQuery && coarseQuery.matches ? 24 : 14;
    }
    function isTyping() {
      var a = document.activeElement;
      return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'range' && a.type !== 'checkbox'));
    }
    /* 반쯤 접은 화면: 브라우저가 접힌 자리를 알려 주면(지원하는 기기만) 그 자리에 경계를 맞춰요. */
    function readFold() {
      var segs = null;
      try { segs = (window.viewport && window.viewport.segments) || (window.visualViewport && window.visualViewport.segments); } catch (e) {}
      if (!segs || segs.length !== 2 || !ws) return null;
      var a = segs[0], b = segs[1], box = ws.getBoundingClientRect();
      if (b.left >= a.right) return { side: true, at: (a.right + b.left) / 2 - box.left };
      if (b.top >= a.bottom) return { side: false, at: (a.bottom + b.top) / 2 - box.top };
      return null;
    }
    function pickLayout(w, h) {
      if (fold) return fold.side ? 'side' : 'stack';
      if (w >= 768) return 'side';
      return w >= 540 && w >= h * 0.95 ? 'side' : 'stack';
    }
    function splitRange() {
      if (narrow()) return [20, 80];
      var span = Math.max(1, boxW - dividerSize());
      var lo = Math.max(20, Math.ceil(SCRIPT_MIN / span * 100));
      var hi = Math.min(78, Math.floor((span - NOTE_MIN) / span * 100));
      return [lo, Math.max(lo, hi)];
    }
    function clampSplit(n) {
      n = Math.round(Number(n));
      if (!isFinite(n)) n = narrow() ? 66 : 31;
      var r = splitRange();
      return Math.max(r[0], Math.min(r[1], n));
    }
    /* 영상까지 넣으면 스크립트가 거의 안 보이는 높이면 영상만 잠시 접어요(소리는 계속). */
    var VIDEO_MIN_H = 240;
    function scriptHeight(n) { return narrow() ? (boxH - dividerSize()) * n / 100 : boxH; }

    function applySplit(value, save) {
      if (!ws) return;
      var n = clampSplit(value);
      var expr = 'calc(' + n + '% - ' + (n * dividerSize() / 100).toFixed(2) + 'px)';
      ws.style.setProperty('--divider-size', dividerSize() + 'px');
      ws.style.setProperty('--split-top', expr);   // 위아래 비율
      ws.style.setProperty('--split-left', expr);  // 좌우 비율
      var text = '스크립트 ' + n + '%, 큐티노트 ' + (100 - n) + '%';
      var range = splitRange();
      ['#splitSize', '#wideSplitSize'].forEach(function (sel) {
        var el = $(sel);
        if (!el) return;
        el.min = String(range[0]); el.max = String(range[1]);
        el.value = String(n);
        el.setAttribute('aria-valuetext', text);
        paintRange(el);
      });
      var out = $('#splitValue');
      if (out) out.textContent = n + ' : ' + (100 - n);
      var outWide = $('#wideSplitValue');
      if (outWide) outWide.textContent = n + ' : ' + (100 - n);
      var gripEl = $('#splitGrip');
      if (gripEl) {
        gripEl.setAttribute('aria-valuemin', String(range[0]));
        gripEl.setAttribute('aria-valuemax', String(range[1]));
        gripEl.setAttribute('aria-valuenow', String(n));
        gripEl.setAttribute('aria-valuetext', text);
        gripEl.setAttribute('aria-orientation', narrow() ? 'horizontal' : 'vertical');
      }
      if (save && !fold) lsSet(narrow() ? 'qtlife.split.mobile.v2' : 'qtlife.split.wide', String(n));
      /* 스크립트 칸이 너무 낮으면 영상이 스크립트를 가리지 않도록 먼저 접어 둡니다. */
      ws.classList.toggle('video-squeeze', scriptHeight(ws.classList.contains('note-collapsed') ? 100 : n) < VIDEO_MIN_H);
      syncVideoButton();
    }

    function syncDivider() {
      if (!ws) return;
      var toggle = $('#noteToggle');
      var label = toggle && toggle.querySelector('.nt-label');
      var scriptOff = ws.classList.contains('collapsed');
      var noteOff = ws.classList.contains('note-collapsed');
      if (label) label.textContent = scriptOff ? '스크립트 보기' : noteOff ? '큐티노트 펼치기' : '큐티노트 접기';
      if (toggle) toggle.setAttribute('aria-expanded', noteOff ? 'false' : 'true');
      var chev = $('#splitGrip span');
      if (chev) chev.textContent = (noteOff || scriptOff) ? '⌃' : '⌄';
      var control = $('#splitControl');
      if (control) control.hidden = noteOff || scriptOff;
      var fullBtn = $('#noteFullBtn');
      if (fullBtn) fullBtn.setAttribute('aria-pressed', scriptOff ? 'true' : 'false');
    }

    var noteScrollBeforeCollapse = null;
    function setNoteCollapsed(on, save) {
      if (!ws) return;
      var panel = $('#notePanel');
      if (on && panel) noteScrollBeforeCollapse = panel.scrollTop;
      if (on && ws.classList.contains('collapsed')) setScriptCollapsed(false, false);
      ws.classList.toggle('note-collapsed', !!on);
      if (save) lsSet('qtlife.note.collapsed', on ? '1' : '0');
      resqueeze();
      syncDivider();
      if (panel && !on) {
        panel.scrollTop = noteScrollBeforeCollapse !== null ? noteScrollBeforeCollapse : 0;
      }
    }

    function resqueeze() { applySplit(Number($('#splitSize') && $('#splitSize').value), false); }

    function setScriptCollapsed(on) {
      if (!ws) return;
      if (on && ws.classList.contains('note-collapsed')) ws.classList.remove('note-collapsed');
      ws.classList.toggle('collapsed', !!on);
      if (on) lsSet('qtlife.note.collapsed', '0');
      resqueeze();
      syncDivider();
      var panel = $('#notePanel');
      if (panel && on) panel.scrollTop = 0;
    }

    function setVideoCollapsed(on, save) {
      if (!ws) return;
      ws.classList.toggle('video-collapsed', !!on);
      syncVideoButton();
      if (save) lsSet('qtlife.video.collapsed', on ? '1' : '0');
    }

    function videoHidden() {
      return !!ws && (ws.classList.contains('video-collapsed') || ws.classList.contains('video-squeeze'));
    }

    function syncVideoButton() {
      var btn = $('#videoToggle');
      if (!btn) return;
      var hidden = videoHidden();
      /* 2026-12-25: 음성 설교(♫ 칸)도 유튜브 영상처럼 같은 단추로 접어요. 소리는 그대로 나와요. */
      var label = isAudioMedia ? '음성' : '영상';
      btn.textContent = hidden ? label + ' 펼치기' : label + ' 접기';
      btn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    }

    function toggleScriptOrNote() {
      if (!ws) return;
      if (ws.classList.contains('collapsed')) { setScriptCollapsed(false); return; }
      setNoteCollapsed(!ws.classList.contains('note-collapsed'), true);
    }

    var noteToggle = $('#noteToggle');
    if (noteToggle) noteToggle.addEventListener('click', toggleScriptOrNote);

    var noteFullBtn = $('#noteFullBtn');
    if (noteFullBtn) {
      noteFullBtn.addEventListener('click', function () {
        setScriptCollapsed(!(ws && ws.classList.contains('collapsed')));
      });
    }

    var videoToggle = $('#videoToggle');
    if (videoToggle) {
      videoToggle.addEventListener('click', function () {
        if (!ws) return;
        if (!videoHidden()) { setVideoCollapsed(true, true); return; }
        setVideoCollapsed(false, true);
        if (!ws.classList.contains('video-squeeze')) return;
        var need = narrow() ? Math.ceil(VIDEO_MIN_H / Math.max(1, boxH - dividerSize()) * 100) : 101;
        if (need <= 80) applySplit(need, true);
        else toast((isAudioMedia ? '화면이 낮아서 음성은' : '화면이 낮아서 영상은') + ' 접어 뒀어요. 소리는 그대로 나와요.');
      });
    }

    var splitInput = $('#splitSize');
    if (splitInput) splitInput.addEventListener('input', function () { applySplit(splitInput.value, true); });
    $$('[data-split-preset]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = Number(b.getAttribute('data-split-preset'));
        applySplit(v, true);
        var wide = $('#wideSplitSize');
        if (wide) wide.value = String(v);
      });
    });
    var wideInput = $('#wideSplitSize');
    if (wideInput) wideInput.addEventListener('input', function () { applySplit(wideInput.value, true); });

    /* 가운데 손잡이: 끌면 비율, 톡 치면 접기/펼치기 */
    var grip = $('#splitGrip');
    if (grip) {
      var drag = null;
      grip.addEventListener('pointerdown', function (e) {
        if (!ws || ws.classList.contains('collapsed') || ws.classList.contains('note-collapsed')) return;
        drag = { moved: false, wide: !narrow() };
        try { grip.setPointerCapture(e.pointerId); } catch (err) {}
        grip.classList.add('dragging');
        e.preventDefault();
      });
      grip.addEventListener('pointermove', function (e) {
        if (!drag || !ws) return;
        drag.moved = true;
        var box = ws.getBoundingClientRect();
        var span = (drag.wide ? box.width : box.height) - dividerSize();
        if (span <= 0) return;
        var ratio = drag.wide ? (e.clientX - box.left) / span * 100 : (e.clientY - box.top) / span * 100;
        applySplit(ratio, true);
      });
      grip.addEventListener('pointerup', function () {
        if (!drag) return;
        var tapped = !drag.moved;
        drag = null;
        grip.classList.remove('dragging');
        if (tapped) toggleScriptOrNote();
      });
      grip.addEventListener('pointercancel', function () {
        drag = null;
        grip.classList.remove('dragging');
      });
      grip.addEventListener('keydown', function (e) {
        var back = !narrow() ? 'ArrowLeft' : 'ArrowUp';
        var fwd = !narrow() ? 'ArrowRight' : 'ArrowDown';
        if (e.key !== back && e.key !== fwd) return;
        e.preventDefault();
        var current = Number($('#splitSize') && $('#splitSize').value) || (narrow() ? 66 : 31);
        applySplit(current + (e.key === fwd ? 5 : -5), true);
      });
    }

    /* 저장된 비율·접기 상태 되살리기 */
    function savedSplit() {
      if (fold) return fold.at / Math.max(1, fold.side ? boxW : boxH) * 100;
      var raw = lsGet(narrow() ? 'qtlife.split.mobile.v2' : 'qtlife.split.wide');
      var fallback = narrow() ? 66 : 31;
      return (raw === null || raw === '') ? fallback : Number(raw);
    }
    /* 돌리기·접기·펼치기·화면 나누기: 화면을 다시 그리지 않고 배치만 바꿔서
       쓰던 글, 보던 위치, 설교 재생이 그대로 이어져요. */
    function relayout() {
      if (!ws) return;
      var cs = getComputedStyle(ws);
      var w = ws.clientWidth;
      var h = ws.clientHeight - (parseFloat(cs.paddingBottom) || 0);
      if (!w || !h) return;
      /* 글을 쓰는 동안 폭은 그대로인데 높이만 줄었으면 키보드가 올라온 거라 배치를 바꾸지 않아요. */
      if (isTyping() && w === boxW && h < boxH && !readFold()) return;
      boxW = w; boxH = h;
      fold = readFold();
      layout = pickLayout(w, h);
      ws.setAttribute('data-layout', layout);
      ws.classList.toggle('short', h < 460);
      applySplit(savedSplit(), false);
      syncDivider();
    }
    relayout();
    setVideoCollapsed(lsGet('qtlife.video.collapsed') === '1', false);
    syncDivider();
    if (lsGet('qtlife.note.collapsed') === '1') setNoteCollapsed(true, false);

    keepReadingPlace(transcript, '.cue');
    keepReadingPlace($('#notePanel'), '.note-top, .note-title, .note-meta, .note-form section');
    watchSize(ws, relayout);
  }

  /* 칸 크기가 바뀔 때마다 부르고, 화면이 사라지면 스스로 멈춰요. */
  function watchSize(el, fn) {
    if (!el) return;
    var stop = function () {};
    function run() {
      if (!document.body.contains(el)) { stop(); return; }
      fn();
    }
    var posture = navigator.devicePosture;
    window.addEventListener('resize', run);
    if (posture && posture.addEventListener) posture.addEventListener('change', run);
    var ro = window.ResizeObserver ? new ResizeObserver(run) : null;
    if (ro) ro.observe(el);
    stop = function () {
      window.removeEventListener('resize', run);
      if (posture && posture.removeEventListener) posture.removeEventListener('change', run);
      if (ro) ro.disconnect();
    };
  }

  /* 폭이 바뀌면 줄 수가 달라져서 같은 스크롤 값이라도 다른 글이 보여요.
     맨 위에 보이던 항목을 기억해 두었다가 크기가 바뀌면 그 자리로 돌려놓아요. */
  function keepReadingPlace(box, selector) {
    if (!box || !window.ResizeObserver) return;
    var w = box.clientWidth, h = box.clientHeight, mark = null;
    function remember() {
      if (!box.clientHeight || box.clientWidth !== w || box.clientHeight !== h) return;
      if (box.scrollTop < 2) { mark = null; return; }
      var top = box.getBoundingClientRect().top;
      var items = box.querySelectorAll(selector);
      for (var i = 0; i < items.length; i++) {
        var r = items[i].getBoundingClientRect();
        if (r.height && r.bottom > top + 2) { mark = { el: items[i], part: (top - r.top) / r.height }; return; }
      }
    }
    var raf = 0;
    box.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; remember(); });
    }, { passive: true });
    watchSize(box, function () {
      if (!box.clientHeight) return;
      var changed = box.clientWidth !== w || box.clientHeight !== h;
      w = box.clientWidth; h = box.clientHeight;
      if (!changed || !mark || !mark.el.isConnected) return;
      var m = mark;
      function put() {
        if (!m.el.isConnected) return;
        var r = m.el.getBoundingClientRect();
        if (!r.height) return;
        var was = box.style.scrollBehavior;
        box.style.scrollBehavior = 'auto';
        box.scrollTop += r.top + r.height * m.part - box.getBoundingClientRect().top;
        box.style.scrollBehavior = was;
      }
      put();
      requestAnimationFrame(put);   // 입력칸 높이가 다시 맞춰진 다음 한 번 더
    });
  }

  /* ================= 큐티 편집기 ================= */
  var FIELDS = [
    { key: 'passageBody', label: '본문', num: '01', help: '오늘 묵상할 말씀 본문을 적어 주세요.', ph: '성경 말씀 본문을 입력하세요.' },
    { key: 'observation', label: '내용', num: '02', help: '설교를 들으며 떠오른 생각을 자유롭게 기록하세요.', ph: '말씀의 내용과 깨달음을 적어 보세요.', tall: true },
    { key: 'summary', label: '요약', num: '03', help: '핵심을 내 언어로 짧게 정리해 보세요.', ph: '오늘 말씀의 핵심을 요약해 주세요.' },
    { key: 'reflection', label: '느낀점', num: '04', help: '말씀 앞에서 어떤 마음이 들었나요?', ph: '느낀 점을 적어 주세요.' },
    { key: 'application', label: '적용점', num: '05', help: '오늘 삶에서 해 볼 작은 행동을 적어 주세요.', ph: '오늘 실천할 적용점을 적어 주세요.' },
    { key: 'prayer', label: '기도', num: '06', help: '말씀을 붙잡고 기도로 응답해 보세요.', ph: '기도 제목을 적어 주세요.' },
    { key: 'thoughtNote', label: '생각노트', num: '07', help: '더 생각해 보고 싶은 질문이나 메모를 남겨 보세요.', ph: '자유롭게 적어 주세요.' }
  ];

  function editorHtml(note, opts) {
    opts = opts || {};
    var linked = '';
    if (opts.sermon) {
      linked = '<span class="linked">설교 · ' + esc(opts.sermon.title) + ' (' + esc(fmtDot(opts.sermon.date)) + ')</span>';
    }
    return '<div class="note-top">' +
      '<span class="eyebrow">' + (opts.standalone ? '나의 큐티' : '오늘의 큐티') + '</span>' +
      '<span class="save-status" id="saveStatus">' + (opts.isNew ? '새 큐티' : '저장됨') + '</span>' +
      '<span class="note-acts"><button type="button" class="btn quiet small" data-export>저장 · 공유</button>' +
      '<button type="button" class="btn small" data-share-text aria-label="큐티를 글로 바로 공유">' + ic('share') + '공유</button>' +
      (SUBMIT_ON ? '<button type="button" class="btn small submit-btn" data-submit' + (submitReady() ? '' : ' hidden') + '>제출</button>' : '') + '</span>' +
      '</div>' +
      '<input id="noteTitle" class="note-title" type="text" value="' + esc(note.title || '') + '" placeholder="' + esc((opts.sermon && opts.sermon.title) || '제목') + '" maxlength="140" aria-label="큐티 제목">' +
      '<div class="note-meta">' +
      '<input type="date" id="noteDate" value="' + esc(note.date || todayISO()) + '" aria-label="큐티 날짜">' +
      '<span aria-hidden="true">·</span>' +
      '<input type="text" id="notePassage" value="' + esc(note.passage || '') + '" placeholder="말씀 구절을 적어 주세요" aria-label="말씀 구절" maxlength="80">' +
      '</div>' +
      (linked ? '<p class="verse-hint">' + linked + '</p>' : '') +
      '<form class="note-form" id="noteForm" autocomplete="off">' +
      FIELDS.map(function (f) {
        return '<section><div class="section-head"><label for="f_' + f.key + '"><span class="num">' + f.num + '</span>' + f.label + '</label>' +
          '<button type="button" class="write-big" data-focus="' + f.key + '" aria-label="' + esc(f.label) + ' 크게 쓰기">' + ic('expand') + '크게 쓰기</button></div>' +
          '<textarea id="f_' + f.key + '" data-field="' + f.key + '"' + (f.tall ? ' class="tall"' : '') +
          ' placeholder="' + esc(f.ph) + '" rows="' + (f.tall ? 8 : 4) + '">' + esc(note[f.key] || '') + '</textarea></section>';
      }).join('') +
      '</form>' +
      '<footer class="note-foot"><span></span><span id="charCount">0자</span></footer>';
  }

  /* 1.3.1: 입력칸이 글만큼 늘어나요. 입력칸 안에 스크롤이 따로 생기지 않아서
     큐티 칸 하나만 부드럽게 움직여요(손가락이 입력칸 위에 있어도 걸리지 않음). */
  function growTextarea(t) {
    if (!t || !t.isConnected || !t.offsetParent) return;
    var panel = t.closest ? t.closest('.note-panel') : null;
    var keep = panel ? panel.scrollTop : 0;
    t.style.height = 'auto';
    var b = t.offsetHeight - t.clientHeight;
    t.style.height = (t.scrollHeight + b) + 'px';
    if (panel && panel.scrollTop !== keep) panel.scrollTop = keep;
  }
  function wireAutoGrow(root) {
    var list = $$('textarea[data-field]', root);
    if (!list.length) return;
    list.forEach(function (t) { t.classList.add('autogrow'); });
    var growAll = function () { list.forEach(growTextarea); };
    requestAnimationFrame(growAll);
    setTimeout(growAll, 120);
    /* 화면 폭이 바뀌거나 접었던 큐티 칸을 다시 펼 때(폭 0 → 보임) 다시 맞춰요. */
    var form = list[0].closest ? list[0].closest('form') : null;
    if (form && window.ResizeObserver) {
      var lastW = -1;
      new ResizeObserver(function () {
        var w = form.clientWidth;
        if (w && w !== lastW) { lastW = w; growAll(); }
      }).observe(form);
    }
  }

  function bindEditor(root, note, opts) {
    opts = opts || {};
    /* 모바일: 입력칸 직접 타이핑 대신 탭 → 포커스 모드 전체화면 */
    var areas = $$('textarea[data-field]', root);
    function syncTapMode() {
      var on = focusTapOn();
      areas.forEach(function (t) {
        if (t === document.activeElement && !t.readOnly) return;   // 지금 쓰는 칸은 건드리지 않아요
        t.readOnly = on;
        if (on) { t.setAttribute('aria-haspopup', 'dialog'); t.setAttribute('aria-controls', 'focusDialog'); }
        else { t.removeAttribute('aria-haspopup'); t.removeAttribute('aria-controls'); }
      });
    }
    syncTapMode();
    watchSize(root, syncTapMode);
    root.addEventListener('focusout', function () { setTimeout(syncTapMode, 0); });
    var status = $('#saveStatus', root);
    var charEl = $('#charCount', root);
    var timer = null;
    var saved = !opts.isNew;
    var isNew = !!opts.isNew;

    function fieldVal(sel) { var el = $(sel, root); return el ? el.value : ''; }

    function collect() {
      note.title = fieldVal('#noteTitle');
      var d = fieldVal('#noteDate');
      if (d) note.date = d;
      note.passage = fieldVal('#notePassage');
      FIELDS.forEach(function (f) { note[f.key] = fieldVal('[data-field="' + f.key + '"]'); });
      note.updatedAt = nowISO();
    }

    function countChars() {
      var n = FIELDS.reduce(function (a, f) { return a + (note[f.key] || '').length; }, 0);
      if (charEl) charEl.textContent = n.toLocaleString('ko-KR') + '자';
    }
    countChars();

    function setStatus(text, ok) {
      if (!status) return;
      status.textContent = text;
      status.classList.toggle('saved', !!ok);
    }

    var doPersist = debounce(function () {
      persist();
      updateNavCount();
      setStatus('저장됨 ' + hhmm(nowISO()), true);
    }, 550);

    function onChange() {
      collect();
      countChars();
      if (isNew) {
        if (isEmptyNote(note)) return;
        isNew = false;
        saved = true;
        state.notes.push(note);
      }
      setStatus('저장 중…', false);
      doPersist();
    }

    root.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !(t.id === 'noteTitle' || t.id === 'notePassage' || t.id === 'noteDate' || (t.getAttribute && t.getAttribute('data-field')))) return;
      if (t.tagName === 'TEXTAREA') growTextarea(t);
      onChange();
    });
    wireAutoGrow(root);
    root.addEventListener('click', function (e) {
      var big = e.target.closest ? e.target.closest('[data-focus]') : null;
      if (big) {
        e.preventDefault();
        openFocus(big.getAttribute('data-focus'), root);
        return;
      }
      /* 모바일에서는 입력칸을 누르면 바로 포커스 모드(전체화면)로 열립니다. */
      var ta = e.target.closest ? e.target.closest('textarea[data-field]') : null;
      if (ta && ta.readOnly && Date.now() - focusClosedAt > 600) {
        e.preventDefault();
        openFocus(ta.getAttribute('data-field'), root);
      }
    });
    root.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'noteDate') onChange();
    });

    var exportBtn = $('[data-export]', root);
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        collect();
        if (isNew && isEmptyNote(note)) { toast('먼저 큐티 내용을 적어 주세요.'); return; }
        openExportSheet(note, opts.sermon);
      });
    }

    /* 1.8.0 공유: 화면에 지금 적힌 그대로 글로 보내요. 저장된 기록은 건드리지 않아요. */
    var shareBtn = $('[data-share-text]', root);
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var now = { title: fieldVal('#noteTitle'), date: fieldVal('#noteDate') || note.date, passage: fieldVal('#notePassage') };
        FIELDS.forEach(function (f) { now[f.key] = fieldVal('[data-field="' + f.key + '"]'); });
        shareNoteText(now, opts.sermon);
      });
    }

    /* 1.11.0 제출: 누른 이 큐티만 관리자에게 보내요. 먼저 저장해 두니 실패하거나 마감돼도 글이 남아요. */
    var submitBtn = $('[data-submit]', root);
    if (submitBtn) {
      var markSubmit = function () { submitBtn.textContent = submitLabel(note, opts.sermon); };
      markSubmit();
      root.addEventListener('input', function () { setTimeout(markSubmit, 0); });
      submitBtn.addEventListener('click', function () {
        ctx.flush();
        if (!submitText(note)) { toast('먼저 큐티 내용을 적어 주세요.'); return; }
        openSubmit(note, opts.sermon, markSubmit);
      });
    }

    var ctx = {
      note: note,
      get isNew() { return isNew; },
      flush: function () {
        var hadContent = !isEmptyNote(note);
        collect();
        if (isNew) {
          if (isEmptyNote(note)) { return; }
          isNew = false;
          state.notes.push(note);
        }
        if (!hadContent && isEmptyNote(note)) return;
        persist();
        updateNavCount();
      }
    };
    return ctx;
  }

  /* ================= 나의 큐티 ================= */
  function noteRow(n) {
    var p = String(n.date || '').split('-');
    var excerpt = (n.observation || n.reflection || n.summary || n.application || n.passageBody || '아직 내용이 없어요.').replace(/\s+/g, ' ');
    var sermon = n.sermonId ? state.sermons.filter(function (s) { return s.videoId === n.sermonId; })[0] : null;
    var displayTitle = n.title || (sermon ? sermon.title : '') || '제목 없는 큐티';
    var meta = [n.passage, (n.title && sermon) ? sermon.title : ''].filter(Boolean).join(' · ');
    var search = [n.title, n.passage, n.observation, n.summary, n.reflection, n.application, n.prayer, n.thoughtNote, n.date, sermon ? sermon.title : ''].join(' ').toLowerCase();
    return '<article class="note-row" data-id="' + esc(n.id) + '" data-search="' + esc(search) + '">' +
      '<div class="when"><b>' + esc(p[2] || '') + '</b>' + esc(p[1] ? Number(p[1]) + '월' : '') + '<br>' + esc(p[0] || '') + '</div>' +
      '<div class="body"><a href="#/note/' + encodeURIComponent(n.id) + '"><strong>' + esc(displayTitle) + '</strong></a>' +
      '<p>' + esc(excerpt.slice(0, 140)) + '</p>' +
      (meta ? '<div class="meta">' + esc(meta) + '</div>' : '') +
      (SUBMIT_ON ? '<span class="submit-tag"' + (submitReady() && submitWas(n.id) ? '' : ' hidden') + '>제출함</span>' : '') +
      '</div>' +
      '<div class="actions"><button type="button" class="btn quiet small" data-note-export="' + esc(n.id) + '">저장</button>' +
      '<button type="button" class="btn ghost small" data-note-del="' + esc(n.id) + '">삭제</button></div>' +
      '</article>';
  }

  function renderLibrary(main) {
    // 설교 목록을 아직 못 받았으면(나의 큐티로 바로 들어온 경우) 받은 뒤 다시 그려서 설교 제목이 보이게 합니다.
    if (!state.sermons.length) loadSermons().then(function () { if (state.route.name === 'notes') render(); }).catch(function () {});
    var notes = sortedNotes().filter(function (n) { return !isEmptyNote(n); });
    var today = todayISO();
    var thisMonth = today.slice(0, 7);
    var days = {};
    notes.forEach(function (n) { days[n.date] = true; });
    var monthCount = notes.filter(function (n) { return String(n.date || '').slice(0, 7) === thisMonth; }).length;

    main.innerHTML = '<div class="library">' +
      '<div class="library-head"><div><h1>나의 큐티</h1></div><span class="spacer"></span>' +
      '<button type="button" class="btn small" data-new-note>' + ic('plus') + '새 큐티</button></div>' +
      '<div class="stats">' +
      '<div class="stat"><strong>' + notes.length + '</strong><span>남긴 기록</span></div>' +
      '<div class="stat"><strong>' + Object.keys(days).length + '</strong><span>큐티한 날</span></div>' +
      '<div class="stat"><strong>' + monthCount + '</strong><span>이번 달 기록</span></div>' +
      '</div>' +
      '<details class="cal-card" id="calCard">' +
      '<summary><span class="cal-ic" aria-hidden="true">' + ic('calendar') + '</span>달력으로 찾기<span class="cal-chev" aria-hidden="true">⌄</span></summary>' +
      '<div class="cal-head"><button type="button" data-cal-nav="-1" aria-label="이전 달">' + ic('left') + '</button>' +
      '<strong id="calMonth"></strong>' +
      '<button type="button" data-cal-nav="1" aria-label="다음 달">' + ic('right') + '</button></div>' +
      '<div class="cal-week" aria-hidden="true"><span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>' +
      '<div class="cal-grid" id="calGrid"></div>' +
      '<div class="cal-foot"><span class="cal-legend">● 큐티한 날</span><button type="button" class="btn ghost small" data-cal-clear>날짜 선택 해제</button></div>' +
      '</details>' +
      '<div class="library-filters">' +
      '<span class="search-field"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>' +
      '<input id="noteSearch" type="search" placeholder="제목 · 구절 · 내용으로 찾기" aria-label="큐티 검색"></span>' +
      '<select id="noteSort" class="quiet-select" aria-label="정렬"><option value="new">최신순</option><option value="old">오래된순</option></select>' +
      '</div>' +
      '<div class="list-head"><h2 id="noteListTitle">모든 큐티</h2><span class="count" id="noteListCount"></span></div>' +
      '<div class="note-list" id="noteList">' + (notes.length ? notes.map(noteRow).join('') :
        '<div class="empty-state"><strong>아직 큐티 기록이 없어요</strong>설교를 골라 첫 큐티를 남겨 보세요.<div style="margin-top:14px"><a class="btn small" href="#/sermons">설교 보러 가기</a></div></div>') +
      '</div></div>';

    var list = $('#noteList', main);
    var search = $('#noteSearch', main);
    var sort = $('#noteSort', main);
    var calGrid = $('#calGrid', main);
    var calMonth = thisMonth;
    var calDate = '';

    function dayLabel(iso) {
      var p = String(iso).split('-').map(Number);
      if (p.length !== 3) return iso;
      return p[1] + '월 ' + p[2] + '일';
    }

    function renderCal() {
      if (!calGrid) return;
      var p = calMonth.split('-').map(Number);
      var firstDow = new Date(p[0], p[1] - 1, 1).getDay();
      var last = new Date(p[0], p[1], 0).getDate();
      var perDay = {};
      notes.forEach(function (n) {
        var d = String(n.date || '');
        if (d.slice(0, 7) === calMonth) perDay[d] = (perDay[d] || 0) + 1;
      });
      var html = '';
      for (var i = 0; i < firstDow; i++) html += '<span class="cal-cell blank" aria-hidden="true"></span>';
      for (var d = 1; d <= last; d++) {
        var iso = calMonth + '-' + (d < 10 ? '0' : '') + d;
        var cnt = perDay[iso] || 0;
        html += '<button type="button" class="cal-cell' + (cnt ? ' has' : '') + (calDate === iso ? ' sel' : '') +
          (iso === today ? ' today' : '') + '" data-cal-day="' + iso + '" aria-pressed="' + (calDate === iso) +
          '" aria-label="' + dayLabel(iso) + (cnt ? ', 큐티 ' + cnt + '개' : '') + '">' + d +
          (cnt ? '<i aria-hidden="true"></i>' : '') + '</button>';
      }
      calGrid.innerHTML = html;
      var label = $('#calMonth', main);
      if (label) label.textContent = p[0] + '년 ' + p[1] + '월';
    }

    function apply() {
      var term = (search && search.value || '').trim().toLowerCase();
      var shown = 0;
      $$('.note-row', list).forEach(function (row) {
        var okText = !term || (row.getAttribute('data-search') || '').indexOf(term) !== -1;
        var n = noteById(row.getAttribute('data-id'));
        var okDate = !calDate || (n && String(n.date || '') === calDate);
        var ok = okText && okDate;
        row.classList.toggle('hidden', !ok);
        if (ok) shown++;
      });
      var cnt = $('#noteListCount', main);
      if (cnt) cnt.textContent = shown ? shown + '개' : '';
      var title = $('#noteListTitle', main);
      if (title) title.textContent = calDate ? dayLabel(calDate) + ' 큐티' : (term ? '검색 결과' : '모든 큐티');
      if (!shown) {
        var empty = $('#noteEmpty', main);
        if (!empty) {
          var div = document.createElement('div');
          div.id = 'noteEmpty';
          div.className = 'empty-state';
          div.innerHTML = '<strong>조건에 맞는 큐티가 없어요</strong>다른 날짜나 검색어로 찾아보세요.';
          list.parentNode.insertBefore(div, list.nextSibling);
        }
      } else {
        var e2 = $('#noteEmpty', main);
        if (e2) e2.remove();
      }
    }

    renderCal();

    if (calGrid) {
      calGrid.addEventListener('click', function (e) {
        var cell = e.target.closest('[data-cal-day]');
        if (!cell) return;
        var iso = cell.getAttribute('data-cal-day');
        calDate = calDate === iso ? '' : iso;
        renderCal();
        apply();
      });
    }
    $$('[data-cal-nav]', main).forEach(function (b) {
      b.addEventListener('click', function () {
        var step = Number(b.getAttribute('data-cal-nav'));
        var p = calMonth.split('-').map(Number);
        var d = new Date(p[0], p[1] - 1 + step, 1);
        calMonth = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
        renderCal();
      });
    });
    var calClear = $('[data-cal-clear]', main);
    if (calClear) calClear.addEventListener('click', function () { calDate = ''; renderCal(); apply(); });

    if (search) search.addEventListener('input', apply);
    if (sort) sort.addEventListener('change', function () {
      var rows = $$('.note-row', list);
      var old = sort.value === 'old';
      rows.sort(function (a, b) {
        var na = noteById(a.getAttribute('data-id')) || {}, nb = noteById(b.getAttribute('data-id')) || {};
        return old ? String(na.date).localeCompare(String(nb.date)) : String(nb.date).localeCompare(String(na.date));
      });
      rows.forEach(function (r) { list.appendChild(r); });
    });

    var newBtn = $('[data-new-note]', main);
    if (newBtn) newBtn.addEventListener('click', createStandaloneNote);

    /* 1.8.1 칸 어디를 눌러도 열려요. 글을 끌어 고르던 중이면(또는 고른 것을 푸는 누르기면) 열지 않아요. */
    var picking = false;
    function hasPick() {
      var sel = window.getSelection ? window.getSelection() : null;
      return !!(sel && !sel.isCollapsed && String(sel).trim() && list.contains(sel.anchorNode));
    }
    list.addEventListener('pointerdown', function () { picking = hasPick(); });

    list.addEventListener('click', function (e) {
      var del = e.target.closest('[data-note-del]');
      if (del) {
        var id = del.getAttribute('data-note-del');
        var n = noteById(id);
        var ns = n && n.sermonId ? state.sermons.filter(function (s) { return s.videoId === n.sermonId; })[0] : null;
        var delName = (n && (n.title || (ns ? ns.title : '') || '제목 없는 큐티')) || '';
        confirmSheet({ title: '큐티를 삭제할까요?', message: '“' + delName + '” 기록을 이 기기에서 지웁니다. 되돌릴 수 없어요.', okLabel: '삭제', danger: true })
          .then(function (ok) {
            if (!ok) return;
            if (n && n.legacy) {
              // 이전 버전에서 가져온 기록은 다시 저절로 되살아나지 않게 합니다.
              state.prefs.legacyDeleted = state.prefs.legacyDeleted || {};
              state.prefs.legacyDeleted[id] = true;
            }
            state.notes = state.notes.filter(function (x) { return x.id !== id; });
            persist(); updateNavCount(); render(); toast('삭제했어요.');
          });
        return;
      }
      var exp = e.target.closest('[data-note-export]');
      if (exp) {
        var nn = noteById(exp.getAttribute('data-note-export'));
        if (!nn) return;
        var s = nn.sermonId ? state.sermons.filter(function (x) { return x.videoId === nn.sermonId; })[0] : null;
        openExportSheet(nn, s);
        return;
      }
      var row = e.target.closest('.note-row');
      if (!row || e.target.closest('a, button')) return;
      if (picking || hasPick()) { picking = false; return; }
      var link = $('.body a', row);
      if (!link) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) window.open(link.href, '_blank', 'noopener');
      else location.hash = link.getAttribute('href');
    });
  }

  function createStandaloneNote() {
    pendingNewNote = newNote({ date: todayISO() });
    location.hash = '#/note/' + encodeURIComponent(pendingNewNote.id);
  }
  var pendingNewNote = null;

  function renderNotePage(main, id) {
    var note = noteById(id) || (pendingNewNote && pendingNewNote.id === id ? pendingNewNote : null);
    if (!note) {
      main.innerHTML = '<div class="library"><div class="empty-state"><strong>기록을 찾지 못했어요</strong>' +
        '이 기기에 없는 큐티예요. <a href="#/notes">나의 큐티로</a></div></div>';
      return Promise.resolve();
    }
    setTitle(note.title || '큐티 작성');

    var ready = (note.sermonId && !state.sermons.length)
      ? loadSermons().catch(function () { return []; })
      : Promise.resolve(state.sermons);

    return ready.then(function () {
      if (state.route.name !== 'note' || state.route.id !== id) return;
      var sermon = note.sermonId ? state.sermons.filter(function (s) { return s.videoId === note.sermonId; })[0] : null;

      main.innerHTML = '<div class="library" style="max-width:820px">' +
        '<section class="note-panel" style="height:auto;overflow:visible;padding:0">' +
        editorHtml(note, { standalone: true, isNew: note === pendingNewNote, sermon: sermon }) +
        '</section></div>';

      var ctx = bindEditor($('.note-panel', main), note, { isNew: note === pendingNewNote, sermon: sermon });
      ctx.standalone = true;
      state.editing = ctx;
      if (note === pendingNewNote) pendingNewNote = null;
      if (sermon) {
        var hint = $('.verse-hint', main);
        if (hint) {
          var a = document.createElement('a');
          a.href = '#/sermon/' + encodeURIComponent(sermon.videoId);
          a.textContent = '설교와 함께 보기';
          a.className = 'hint-link';
          hint.appendChild(a);
        }
      }
    });
  }

  /* ================= 시트(모달) ================= */
  var sheetResolve = null;

  function openSheet(opts) {
    var dlg = $('#sheet');
    if (!dlg) return;
    $('#sheetEyebrow').textContent = opts.eyebrow || '';
    $('#sheetTitle').textContent = opts.title || '';
    var body = $('#sheetBody');
    body.innerHTML = opts.body || '';
    if (opts.onMount) opts.onMount(body);
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    dlg._onClose = opts.onClose || null;
    return body;
  }

  function closeSheet() {
    var dlg = $('#sheet');
    if (dlg && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  function confirmSheet(opts) {
    return new Promise(function (resolve) {
      var done = false;
      var finish = function (v) { if (done) return; done = true; resolve(v); };
      openSheet({
        eyebrow: '확인',
        title: opts.title || '확인',
        body: '<p>' + esc(opts.message || '') + '</p><div class="sheet-actions">' +
          '<button type="button" class="btn ghost" data-cancel>취소</button>' +
          '<button type="button" class="btn ' + (opts.danger ? 'danger' : '') + '" data-ok>' + esc(opts.okLabel || '확인') + '</button></div>',
        onMount: function (body) {
          $('[data-ok]', body).addEventListener('click', function () { closeSheet(); finish(true); });
          $('[data-cancel]', body).addEventListener('click', function () { closeSheet(); finish(false); });
        },
        onClose: function () { finish(false); }
      });
    });
  }

  /* ================= 홈 공지사항 (접고 펼치기 · 안쪽 아코디언) ================= */
  function accItem(icon, title, bodyHtml) {
    return '<details class="notice-acc"><summary>' +
      '<span class="acc-ic" aria-hidden="true">' + ic(icon) + '</span>' +
      '<span class="acc-t">' + title + '</span>' +
      '<span class="acc-chev" aria-hidden="true">⌄</span></summary>' +
      '<div class="acc-body">' + bodyHtml + '</div></details>';
  }

  function noticeBannerHtml() {
    var open = false;
    return '<section class="notice-card' + (open ? ' open' : '') + '" id="noticeCard">' +
      '<button type="button" class="notice-summary" data-notice-toggle aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="noticeBody">' +
      '<span class="notice-ic" aria-hidden="true">' + ic('megaphone') + '</span>' +
      '<span class="notice-line"><strong>큐티노트</strong> 공지 · 사용 안내</span>' +
      '<span class="notice-tag">' + (open ? '접기' : '펼치기') + '</span>' +
      '<span class="notice-chev" aria-hidden="true">' + (open ? '⌃' : '⌄') + '</span>' +
      '</button>' +
      '<div class="notice-body" id="noticeBody"' + (open ? '' : ' hidden') + '>' +
      accItem('play', '예배 안내 · 교회 유튜브 함께해 주세요',
        '<p>주일·수요·금요 예배 말씀은 <b>유튜브 영상</b>으로, 목요·토요 예배 말씀은 <b>음성 설교</b>로 큐티노트에 올라옵니다. 놓친 말씀도 언제든 편하게 다시 들어 보세요.</p>' +
        '<p>교회 유튜브 채널에서 <b>좋아요, 구독, 알림 설정</b>까지 꼭 눌러 주시고, 평소에도 영상을 자주 열어 함께 시청해 주세요.</p>' +
        '<p>가족분들이나 주변 지인분들께도 채널을 소개해 주시고, 옆 사람에게도 좋아요·구독·알림 설정을 꼭 부탁해 주세요. 혹시 같은 교인인데 아직 안 눌러 두셨다면, 웃으면서 따끔하게(?) 한마디 전해 주세요!</p>' +
        '<a class="mini-link" href="' + YOUTUBE_URL + '" target="_blank" rel="noopener">교회 유튜브 채널 바로가기 ↗</a>') +


      accItem('key', '새 기능 · PC에서 쓰다가 휴대폰으로 이어 쓰기 (코드 보관함)',
        '<p>로그인 없이 <b>코드 하나</b>로 PC·휴대폰·태블릿에서 같은 큐티를 이어서 쓸 수 있어요.</p>' +
        '<p><b>처음 한 번만 하면 돼요</b></p>' +
        '<ol class="notice-steps">' +
        '<li><b>PC</b>에서 <b>설정 → 코드 보관함 → 코드 만들기</b>를 눌러요. <b>QT-XXXX-XXXX-XXXX</b> 코드가 나오고, 지금까지 쓴 큐티가 보관함에 올라가요</li>' +
        '<li><b>복사</b>를 눌러 코드를 메모장이나 카톡 ‘나와의 채팅’에 적어 두세요</li>' +
        '<li><b>휴대폰</b>에서 큐티노트를 열고 <b>설정 → 코드 보관함</b>에 그 코드를 넣고 <b>코드 넣기</b>를 눌러요. PC 큐티가 한 번에 들어와요</li>' +
        '</ol>' +
        '<p><b>그다음부터는 저절로 맞춰져요</b></p>' +
        '<ul><li>PC에서 큐티를 쓰면 손을 멈추고 <b>5초 뒤</b> 보관함에 올라가요 (창을 닫거나 다른 탭으로 가도 바로 올라가요)</li>' +
        '<li>휴대폰에서 앱을 <b>열면</b> PC에서 쓴 큐티를 받아 와요</li>' +
        '<li>앱을 열어 둔 채였다면 <b>설정 → 코드 보관함 → 지금 맞추기</b>를 누르면 바로 받아 와요</li>' +
        '<li>반대로 휴대폰에서 쓰고 PC로 가도 똑같아요. 같은 큐티를 양쪽에서 고쳤다면 <b>나중에 고친 쪽</b>이 남아요</li></ul>' +
        '<p>코드는 꼭 적어 두시고, <b>다른 사람에게는 알려 주지 마세요.</b> 코드를 아는 사람은 내 큐티를 볼 수 있어요. 코드가 새어 나갔다면 <b>새 코드로 바꾸기</b>를 누르세요. JSON 백업도 그대로 쓸 수 있어요.</p>' +
        '<button type="button" class="mini-link" data-open-settings>설정에서 코드 만들기 →</button>') +

      accItem('save', '기기 바꾸기 전, 딱 하나만 하세요',
        '<p>가장 쉬운 방법은 <b>코드 보관함</b>이에요(위 안내). 파일로 옮기고 싶으면 아래처럼 하세요.</p>' +
        '<ul><li><b>설정 → JSON 백업 저장</b> → 파일 하나로 내려받기</li>' +
        '<li>새 기기에서 <b>설정 → JSON 불러오기</b> (병합 / 덮어쓰기 선택)</li></ul>' +
        '<p>브라우저 기록·캐시를 지우거나 앱을 삭제하면 그 기록도 같이 사라져요. 아이폰은 파일 앱, 안드로이드는 다운로드 폴더에 저장됩니다.</p>') +

      accItem('file', '큐티, 카톡으로 바로 보내기',
        '<p>큐티 화면 위의 <b>공유</b>를 누르면 쓴 큐티가 글 그대로 바로 보내져요. 파일로 나누려면 <b>저장 · 공유</b>에서 골라요.</p>' +
        '<ul><li><b>PDF</b> — 인쇄물처럼 보관, 카톡 문서로 전송</li>' +
        '<li><b>Word(.doc)</b> — 한글·워드에서 열어 수정</li>' +
        '<li><b>이미지(PNG)</b> — 카톡·문자로 바로 보내기</li>' +
        '<li><b>옵시디언 · 구글 문서</b> — 내 노트 앱으로 바로 보내기</li></ul>' +
        '<p>공유 창이 없는 브라우저에서는 글은 복사되고, 파일은 저장돼요.</p>') +

      accItem('phone', '앱처럼 편하게 쓰기 (홈 화면 추가)',
        '<p><b>아이폰(Safari)</b> — 하단 <b>공유</b> → <b>홈 화면에 추가</b></p>' +
        '<p><b>안드로이드(Chrome)</b> — 우측 상단 <b>⋮</b> → <b>앱 설치</b> / <b>홈 화면에 추가</b></p>' +
        '<p>홈 화면에 추가하면 주소창 없이 열리고, 아이폰에서도 아래 알림을 켤 수 있어요.</p>') +

      accItem('bell', '새 설교 올라오면 알림 받기',
        '<p>헤더의 <b>종 모양 알림 버튼</b>을 눌러 <b>알림 켜기</b>만 하면, 앱을 닫아 둬도 새 설교가 등록될 때 알려드려요. 누르면 그 설교가 바로 열립니다.</p>' +
        '<p>아이폰은 <b>홈 화면에 추가한 뒤</b>에 알림이 와요. 알림이 온 뒤 앱을 열면 종 아이콘에 안 읽은 소식 배지가 남습니다.</p>') +

      accItem('headphones', '새 설교는 언제 올라오나요?',
        '<p>유튜브 설교는 <b>주일 · 수요 · 금요</b>, 음성 설교는 <b>목요 · 토요</b>에 올라와요.</p>' +
        '<p>스크립트가 준비되면 이 목록에 나타나고, <b>알림 목록</b>에도 소식이 쌓입니다. 스크립트의 단어나 문장을 누르면 그 지점으로 이동해요.</p>') +

      '</div></section>';
  }

  function bindNoticeCard(main) {
    var card = $('#noticeCard', main);
    if (!card) return;
    var sum = $('[data-notice-toggle]', card);
    if (!sum) return;
    sum.addEventListener('click', function () {
      var open = !card.classList.contains('open');
      card.classList.toggle('open', open);
      var body = $('.notice-body', card);
      if (body) body.hidden = !open;
      sum.setAttribute('aria-expanded', String(open));
      var tag = $('.notice-tag', card);
      if (tag) tag.textContent = open ? '접기' : '펼치기';
      var chev = $('.notice-chev', card);
      if (chev) chev.textContent = open ? '⌃' : '⌄';
      state.prefs.noticeOpen = open;
      persist();
    });
    var openSet = $('[data-open-settings]', card);
    if (openSet) openSet.addEventListener('click', function () {
      openSettings();
      setTimeout(function () { var b = document.getElementById('vaultBox'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
    });
  }

  /* 설정의 '안내 보기' → 홈 공지 펼치기 */
  function expandNotice() {
    closeSheet();
    if (state.route.name !== 'sermons') location.hash = '#/sermons';
    setTimeout(function () {
      var card = $('#noticeCard');
      if (!card) return;
      if (!card.classList.contains('open')) {
        var sum = $('[data-notice-toggle]', card);
        if (sum) sum.click();
      }
      try { card.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
    }, 60);
  }

  /* ================= 새 설교 알림 (기기 저장 · 읽음) ================= */
  var LS_NOTIFY = 'qtlife.notify.v1';
  var notices = { known: [], items: [], prefs: { push: false, inApp: true }, seededAt: null };

  function loadNotices() {
    try {
      var raw = localStorage.getItem(LS_NOTIFY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (Array.isArray(d.known)) notices.known = d.known.filter(Boolean).slice(0, 400);
      if (Array.isArray(d.items)) notices.items = d.items.filter(function (n) { return n && n.videoId; }).slice(0, 60);
      if (d.prefs && typeof d.prefs === 'object') {
        notices.prefs.push = !!d.prefs.push;
        notices.prefs.inApp = d.prefs.inApp !== false;
      }
      notices.seededAt = d.seededAt || null;
    } catch (e) { console.warn('알림 기록을 읽지 못했어요', e); }
  }

  function saveNotices() {
    try {
      localStorage.setItem(LS_NOTIFY, JSON.stringify({
        version: 1, savedAt: nowISO(),
        known: notices.known.slice(0, 400),
        items: notices.items.slice(0, 60),
        prefs: notices.prefs, seededAt: notices.seededAt
      }));
    } catch (e) {}
  }

  function unreadCount() {
    return notices.items.filter(function (n) { return !n.read; }).length;
  }

  function updateBell() {
    var badge = $('#bellBadge');
    var btn = $('[data-notify]');
    var n = unreadCount();
    if (badge) {
      badge.textContent = n > 9 ? '9+' : String(n);
      badge.hidden = n === 0;
    }
    if (btn) {
      btn.setAttribute('aria-label', n ? '알림 · 새 소식 ' + n + '개' : '알림');
      btn.classList.toggle('has-unread', n > 0);
    }
  }

  function serviceLabelOf(sermon) {
    var sv = serviceOf(sermon.date);
    return sv ? sv.label : '설교';
  }

  /* 받아 온 설교 목록과 기기에 남긴 기록을 비교해 새 소식을 쌓습니다. */
  function syncNotices(list, opts) {
    opts = opts || {};
    if (!Array.isArray(list) || !list.length) return;
    var known = {};
    notices.known.forEach(function (id) { known[id] = true; });

    if (!notices.seededAt) {
      // 첫 실행: 지금 있던 설교는 '이미 본 소식'으로 두고 알림을 만들지 않습니다.
      notices.known = list.map(function (s) { return s.videoId; }).slice(0, 400);
      notices.seededAt = nowISO();
      saveNotices();
      updateBell();
      return;
    }

    var fresh = list.filter(function (s) { return !known[s.videoId]; });
    if (!fresh.length) return;
    fresh.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    fresh.forEach(function (s) {
      notices.items.unshift({
        id: s.videoId, videoId: s.videoId, title: s.title, date: s.date,
        passage: s.passage || '', service: serviceLabelOf(s), at: nowISO(), read: false
      });
      notices.known.unshift(s.videoId);
    });
    notices.known = notices.known.slice(0, 400);
    notices.items = notices.items.slice(0, 60);
    saveNotices();
    updateBell();
    if (notices.prefs.inApp !== false && !opts.silent) {
      var top = fresh[fresh.length - 1];
      toast('새 설교가 등록됐어요 · ' + top.title, 4200);
    }
  }

  function markRead(videoId) {
    var changed = false;
    notices.items.forEach(function (n) { if (n.videoId === videoId && !n.read) { n.read = true; changed = true; } });
    if (changed) { saveNotices(); updateBell(); }
  }

  function markAllRead() {
    var changed = false;
    notices.items.forEach(function (n) { if (!n.read) { n.read = true; changed = true; } });
    if (changed) { saveNotices(); updateBell(); }
  }

  /* ================= 웹 푸시 (Cloudflare Worker) ================= */
  var PUSH_API = 'https://qt-push.albajangbu-xh16.workers.dev';
  var PUSH_VAPID = 'BOtGTdpRYV3vos9O3X1T0dpQdpVXZ0cybDzBsB8Rj33fMCzSTZ6-x4QV8BUc-xZ_DhjV8oM4R5AIkDsefBm6YEs';

  function pushSupported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }
  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function b64ToBytes(b64) {
    var s = String(b64).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var raw = atob(s);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function swReady() {
    if (!('serviceWorker' in navigator)) return Promise.reject(new Error('이 브라우저는 서비스워커를 지원하지 않아요'));
    return navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(function (reg) {
        /* 구버전 서비스워커가 남아 push 이벤트를 놓치지 않도록 매번 갱신을 시도합니다. */
        try { var p = reg.update(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
        return navigator.serviceWorker.ready;
      })
      .then(function (reg) {
        try { var p = reg.update(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
        return reg;
      });
  }
  function currentSubscription() {
    if (!pushSupported()) return Promise.resolve(null);
    return navigator.serviceWorker.ready
      .then(function (reg) { return reg.pushManager.getSubscription(); })
      .catch(function () { return null; });
  }
  function subJson(sub) {
    var j = sub && sub.toJSON ? sub.toJSON() : sub;
    return { endpoint: j.endpoint, keys: j.keys };
  }

  function enablePush() {
    if (!pushSupported()) {
      toast('이 브라우저는 앱 알림을 지원하지 않아요.', 4200);
      return Promise.resolve(false);
    }
    if (isIOS() && !isStandalone()) {
      toast('아이폰은 홈 화면에 추가한 뒤에 알림을 켤 수 있어요. 공유 → 홈 화면에 추가를 먼저 해 주세요.', 6200);
      return Promise.resolve(false);
    }
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') {
        toast(perm === 'denied'
          ? '알림이 차단돼 있어요. 브라우저 설정에서 이 사이트 알림을 허용해 주세요.'
          : '알림을 허용하지 않아 켜지 못했어요.', 5200);
        return false;
      }
      return swReady().then(function (reg) {
        return reg.pushManager.getSubscription().then(function (existing) {
          if (existing) return existing;
          return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(PUSH_VAPID) });
        });
      }).then(function (sub) {
        return fetch(PUSH_API + '/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subscription: subJson(sub), app: 'qt-ver2' })
        }).then(function (r) {
          if (!r.ok) throw new Error('구독 등록 실패 (' + r.status + ')');
          return sub;
        });
      }).then(function () {
        notices.prefs.push = true;
        saveNotices();
        toast('이 기기에서 새 설교 알림을 켰어요.', 3800);
        return true;
      }).catch(function (err) {
        console.warn(err);
        toast('알림을 켜지 못했어요. ' + (err && err.message ? err.message : '잠시 뒤 다시 시도해 주세요.'), 5200);
        return false;
      });
    });
  }

  function disablePush() {
    return currentSubscription().then(function (sub) {
      if (!sub) return;
      var endpoint = sub.endpoint;
      return sub.unsubscribe().then(function () {
        return fetch(PUSH_API + '/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: endpoint })
        }).catch(function () {});
      });
    }).then(function () {
      notices.prefs.push = false;
      saveNotices();
      toast('새 설교 알림을 껐어요.', 3200);
    });
  }

  function sendTestPush(body) {
    var stateEl = body ? $('#pushState', body) : null;
    var setLine = function (text) { if (stateEl) stateEl.textContent = text; };
    return swReady().then(function (reg) {
      /* 구버전 서비스워커가 남아 push를 놓치지 않도록 보내기 전에 갱신 */
      try { var p = reg.update(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      return currentSubscription();
    }).then(function (sub) {
      if (!sub) throw new Error('먼저 알림을 켜 주세요.');
      setLine('테스트 알림을 보내는 중…');
      return fetch(PUSH_API + '/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: subJson(sub) })
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok || d.ok === false) throw new Error('발송 실패 (' + (d.status || r.status) + ')');
        setLine('테스트 알림을 보냈어요 · 폰 알림창을 확인해 보세요');
        toast('테스트 알림을 보냈어요. 몇 초 안에 알림창에 도착해요.', 4600);
      });
    }).catch(function (e) {
      setLine('테스트 알림을 보내지 못했어요. ' + (e && e.message ? e.message : ''));
      toast(e && e.message ? '테스트 알림을 보내지 못했어요. ' + e.message : '테스트 알림을 보내지 못했어요.', 4600);
    });
  }

  /* ================= 알림 시트 ================= */
  function pushCardHtml() {
    return '<div class="push-card">' +
      '<div class="push-head"><span class="push-dot" id="pushDot" aria-hidden="true"></span>' +
      '<div><div class="label">앱을 닫아도 알림 받기</div><div class="desc" id="pushState">확인 중…</div></div></div>' +
      '<div class="push-actions">' +
      '<button type="button" class="btn small" data-push-toggle aria-pressed="false">알림 켜기</button>' +
      '<button type="button" class="btn test-btn small" data-push-test disabled title="알림을 켜면 보낼 수 있어요">테스트 알림 보내기</button>' +
      '</div>' +
      '<p class="push-note" id="pushNote">새 설교가 등록되면 기기 알림창에 알려드리고, 누르면 그 설교가 열립니다.</p>' +
      '<div class="push-guide" id="pushGuide" hidden></div>' +
      '</div>';
  }

  function refreshPushUi(body) {
    if (!body) return;
    var dot = $('#pushDot', body);
    var stateEl = $('#pushState', body);
    var toggle = $('[data-push-toggle]', body);
    var test = $('[data-push-test]', body);
    var guide = $('#pushGuide', body);
    if (!toggle) return;

    if (!pushSupported()) {
      if (dot) dot.className = 'push-dot off';
      if (stateEl) stateEl.textContent = '이 브라우저는 알림을 지원하지 않아요. 홈 화면에 추가하거나 다른 브라우저로 열어 주세요.';
      toggle.hidden = true;
      if (test) test.hidden = true;
      return;
    }
    if (guide) {
      var iosHint = isIOS() && !isStandalone();
      guide.hidden = !iosHint;
      if (iosHint) guide.innerHTML = '<b>아이폰은 홈 화면에 추가한 뒤에 알림이 와요.</b><br>Safari 하단 <b>공유</b> → <b>홈 화면에 추가</b> 후 이 앱을 홈 화면에서 열고 다시 켜 주세요.';
    }
    return fetch(PUSH_API + '/', { cache: 'no-store' })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; })
      .then(function (alive) {
        if (!alive) {
          if (dot) dot.className = 'push-dot off';
          if (stateEl) stateEl.textContent = '알림 서버를 준비하고 있어요 · 새 설교 소식은 앱을 열면 이 목록에 쌓여요';
          toggle.disabled = true;
          toggle.textContent = '곧 열려요';
          if (test) test.hidden = true;
          return { dead: true };
        }
        return currentSubscription().then(function (s) { return { sub: s }; });
      })
      .then(function (box) {
      if (box.dead) return;
      var sub = box.sub;
      var on = !!sub;
      var denied = ('Notification' in window) && Notification.permission === 'denied';
      if (dot) dot.className = 'push-dot ' + (on ? 'on' : (denied ? 'off' : 'off'));
      if (stateEl) {
        stateEl.textContent = on
          ? '켜짐 · 새 설교가 오면 알려드려요'
          : (denied ? '알림이 차단돼 있어요 · 브라우저 설정에서 허용해 주세요' : '꺼짐 · 앱을 닫으면 알림이 오지 않아요');
      }
      toggle.textContent = on ? '알림 끄기' : '알림 켜기';
      toggle.setAttribute('aria-pressed', String(on));
      toggle.disabled = false;
      toggle.hidden = false;
      if (test) {
        test.hidden = false;
        test.disabled = false;
        test.title = on ? '이 기기로 테스트 알림을 보냅니다' : '먼저 알림을 켜 주세요';
      }
      var note = $('#pushNote', body);
      if (note) {
        note.innerHTML = on
          ? '<b>테스트 알림 보내기</b>를 눌러 폰 알림창에 도착하는지 확인해 보세요. (아이폰은 홈 화면에 추가한 앱에서만 와요.)'
          : '새 설교가 등록되면 기기 알림창에 알려드리고, 누르면 그 설교가 열립니다.';
      }
      notices.prefs.push = on;
      saveNotices();
    }).catch(function () {
      if (stateEl) stateEl.textContent = '알림 상태를 확인하지 못했어요';
    });
  }

  function openNotifications() {
    var unread = unreadCount();
    var items = notices.items;
    var body = '';

    if (!items.length) {
      body += '<div class="notify-empty"><span aria-hidden="true">' + ic('bell') + '</span><strong>아직 새 소식이 없어요</strong>' +
        '새 설교가 등록되면 이곳과 종 아이콘에 표시돼요.</div>';
    } else {
      body += '<div class="notify-top"><span class="notify-sum">' +
        (unread ? '<b>' + unread + '</b>개의 새 소식' : '모두 읽었어요') + '</span>' +
        (unread ? '<button type="button" class="btn ghost small" data-read-all>모두 읽음</button>' : '') +
        '</div>' +
        '<ul class="notify-list">' + items.map(function (n) {
          return '<li class="notify-item' + (n.read ? '' : ' unread') + '">' +
            '<button type="button" data-open-sermon="' + esc(n.videoId) + '">' +
            '<span class="notify-ic" aria-hidden="true">' + ic(n.read ? 'file' : 'bell') + '</span>' +
            '<span class="notify-copy"><span class="notify-svc">' + esc(n.service || '설교') + '</span>' +
            '<strong>' + esc(n.title) + '</strong>' +
            '<span class="notify-meta">설교가 등록되었습니다 · ' + esc(fmtDot(n.date)) + '</span></span>' +
            '<span class="notify-go" aria-hidden="true">' + ic('right') + '</span></button></li>';
        }).join('') + '</ul>';
    }

    body += pushCardHtml();

    openSheet({
      eyebrow: '',
      title: '새 설교 알림',
      body: body,
      onMount: function (el) {
        var all = $('[data-read-all]', el);
        if (all) all.addEventListener('click', function () { markAllRead(); openNotifications(); });

        $$('[data-open-sermon]', el).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var vid = btn.getAttribute('data-open-sermon');
            markRead(vid);
            closeSheet();
            location.hash = '#/sermon/' + encodeURIComponent(vid);
          });
        });

        var toggle = $('[data-push-toggle]', el);
        if (toggle) {
          toggle.addEventListener('click', function () {
            var on = toggle.getAttribute('aria-pressed') === 'true';
            toggle.disabled = true;
            toggle.textContent = on ? '끄는 중…' : '켜는 중…';
            Promise.resolve(on ? disablePush() : enablePush())
              .then(function () { refreshPushUi(el); }, function () { refreshPushUi(el); });
          });
        }
        var test = $('[data-push-test]', el);
        if (test) test.addEventListener('click', function () { sendTestPush(el); });

        refreshPushUi(el);
      }
    });
  }

  /* ================= 포커스 모드 (크게 쓰기) ================= */
  var focusKey = null;
  var focusClosedAt = 0;
  var focusPosMap = {};
  var focusUndoStacks = {};
  var focusLastSnap = {};
  var focusLastSnapAt = 0;
  try { focusPosMap = JSON.parse(localStorage.getItem('qtlife_focus_pos_v1') || '{}') || {}; } catch (e) { focusPosMap = {}; }

  function updateFocusUndoBtn() {
    var btn = $('#focusUndo');
    if (!btn || !focusKey) return;
    var st = focusUndoStacks[focusPosKey(focusKey)];
    btn.disabled = !(st && st.length);
  }

  function pushFocusUndo(val, cursor) {
    if (!focusKey) return;
    var k = focusPosKey(focusKey);
    var st = focusUndoStacks[k] || (focusUndoStacks[k] = []);
    if (st.length && st[st.length - 1].val === val) return;
    st.push({ val: val, pos: cursor });
    if (st.length > 40) st.shift();
    updateFocusUndoBtn();
  }

  function focusPosKey(key) {
    var r = parseHash();
    return (r && r.id ? r.id : '') + ':' + (key || '');
  }

  function saveFocusPos() {
    if (!focusKey) return;
    var ta = $('#focusContent');
    if (!ta) return;
    if (ta.clientWidth === focusW && ta.scrollHeight > ta.clientHeight) focusPart = ta.scrollTop / (ta.scrollHeight - ta.clientHeight);
    var k = focusPosKey(focusKey);
    focusPosMap[k] = {
      start: typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length,
      end: typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length,
      scroll: ta.scrollTop || 0
    };
    try { localStorage.setItem('qtlife_focus_pos_v1', JSON.stringify(focusPosMap)); } catch (e) {}
  }

  function focusTapOn() {
    try {
      if (window.matchMedia('(max-width: 767px)').matches) return true;
      if (window.matchMedia('(hover: none) and (pointer: coarse)').matches) return true;
    } catch (e) {}
    return window.innerWidth <= 767;
  }

  function openFocus(key, root) {
    var dlg = $('#focusDialog');
    var ta = $('#focusContent');
    var src = $('[data-field="' + key + '"]', root || document);
    if (!dlg || !ta || !src) return;
    var meta = null;
    FIELDS.forEach(function (f) { if (f.key === key) meta = f; });
    if (!meta) return;
    focusKey = key;
    var title = $('#focusTitle');
    if (title) title.textContent = meta.label + ' 작성';
    ta.setAttribute('placeholder', meta.ph || '');
    ta.value = src.value || '';
    var uk = focusPosKey(key);
    focusLastSnap[uk] = { val: ta.value, pos: ta.value.length };
    focusLastSnapAt = Date.now();
    updateFocusUndoBtn();
    var count = $('#focusCount');
    if (count) count.textContent = (ta.value.length).toLocaleString('ko-KR') + '자';
    var saved = focusPosMap[focusPosKey(key)];
    var len = ta.value.length;
    var posStart = saved && typeof saved.start === 'number' ? Math.min(saved.start, len) : len;
    var posEnd = saved && typeof saved.end === 'number' ? Math.min(saved.end, len) : posStart;
    var posScroll = saved && typeof saved.scroll === 'number' ? saved.scroll : 0;
    if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } }
    /* 탭 직후 바로 키보드가 올라오도록, 사용자 동작 흐름 안에서 바로 focus */
    syncFocusViewport();
    try { ta.focus(); } catch (e) {}
    function restoreCursor() {
      syncFocusViewport();
      try {
        ta.focus();
        ta.setSelectionRange(posStart, posEnd);
        if (saved) {
          ta.scrollTop = posScroll;
          /* 키보드로 높이가 줄어들었을 때 맨 끝 근처면 마지막 줄이 보이게 맞춤 */
          if (posStart >= len - 20 && ta.scrollHeight > ta.clientHeight) {
            ta.scrollTop = Math.max(posScroll, ta.scrollHeight - ta.clientHeight);
          }
        } else if (ta.scrollHeight > ta.clientHeight) {
          ta.scrollTop = ta.scrollHeight - ta.clientHeight;
        }
      } catch (e) {}
    }
    setTimeout(restoreCursor, 60);
    setTimeout(restoreCursor, 260);
  }

  var focusW = 0, focusPart = 1;
  function syncFocusViewport() {
    var dlg = $('#focusDialog');
    if (!dlg || !dlg.open) return;
    var vv = window.visualViewport;
    if (!vv) return;
    var ta = $('#focusContent');
    var h = ta ? ta.clientHeight : 0;
    dlg.style.height = Math.round(vv.height) + 'px';
    dlg.style.maxHeight = Math.round(vv.height) + 'px';
    dlg.style.top = Math.round(vv.offsetTop || 0) + 'px';
    if (!ta || (focusW === ta.clientWidth && h === ta.clientHeight)) return;
    var turned = focusW && focusW !== ta.clientWidth;
    focusW = ta.clientWidth;
    if (ta.selectionStart >= ta.value.length - 20) ta.scrollTop = ta.scrollHeight;
    else if (turned) ta.scrollTop = focusPart * (ta.scrollHeight - ta.clientHeight);
  }

  function closeFocus() {
    saveFocusPos();
    focusW = 0;
    var closingKey = focusKey;
    var dlg = $('#focusDialog');
    if (dlg) {
      dlg.style.height = '';
      dlg.style.maxHeight = '';
      dlg.style.top = '';
    }
    if (dlg && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
    focusKey = null;
    focusClosedAt = Date.now();
    try { var ta = $('#focusContent'); if (ta) ta.blur(); } catch (e) {}
    /* 멀티노트처럼 크게쓰기 닫을 때 방금 적던 항목 위치로 분할 화면 스크롤 복원 */
    if (closingKey) {
      requestAnimationFrame(function () {
        var panel = $('#notePanel');
        var src = $('[data-field="' + closingKey + '"]');
        var sec = src && src.closest ? src.closest('.field') : null;
        if (panel && sec) {
          panel.scrollTop += sec.getBoundingClientRect().top - panel.getBoundingClientRect().top - 8;
        }
      });
    }
  }

  function wireFocus() {
    var dlg = $('#focusDialog');
    var ta = $('#focusContent');
    if (!dlg || !ta) return;
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncFocusViewport);
      window.visualViewport.addEventListener('scroll', syncFocusViewport);
    }
    ta.addEventListener('input', function () {
      var count = $('#focusCount');
      if (count) count.textContent = (ta.value.length).toLocaleString('ko-KR') + '자';
      if (focusKey) {
        var uk = focusPosKey(focusKey);
        var prev = focusLastSnap[uk];
        var now = Date.now();
        if (prev && prev.val !== ta.value && (now - focusLastSnapAt > 450 || Math.abs(ta.value.length - prev.val.length) >= 4)) {
          pushFocusUndo(prev.val, prev.pos);
          focusLastSnap[uk] = { val: ta.value, pos: typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length };
          focusLastSnapAt = now;
        }
      }
      saveFocusPos();
      if (!focusKey) return;
      var src = $('[data-field="' + focusKey + '"]');
      if (!src) return;
      src.value = ta.value;
      try { src.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
    });
    ['keyup', 'mouseup', 'touchend', 'scroll'].forEach(function (ev) {
      ta.addEventListener(ev, saveFocusPos, { passive: true });
    });
    var undoBtn = $('#focusUndo');
    if (undoBtn) {
      undoBtn.addEventListener('click', function () {
        if (!focusKey) return;
        var uk = focusPosKey(focusKey);
        var st = focusUndoStacks[uk];
        if (!st || !st.length) return;
        var snap = st.pop();
        ta.value = snap.val;
        focusLastSnap[uk] = { val: snap.val, pos: snap.pos };
        focusLastSnapAt = Date.now();
        updateFocusUndoBtn();
        var count = $('#focusCount');
        if (count) count.textContent = (ta.value.length).toLocaleString('ko-KR') + '자';
        try {
          ta.focus();
          var p = Math.min(snap.pos || 0, ta.value.length);
          ta.setSelectionRange(p, p);
        } catch (e) {}
        saveFocusPos();
        var src = $('[data-field="' + focusKey + '"]');
        if (src) {
          src.value = ta.value;
          try { src.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
        }
      });
    }
    dlg.addEventListener('close', function () { saveFocusPos(); focusKey = null; focusClosedAt = Date.now(); });
    $$('[data-focus-done]', dlg).forEach(function (b) { b.addEventListener('click', closeFocus); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeFocus(); });
  }

  /* ================= 설정 ================= */
  function openSettings() {
    var theme = state.prefs.theme || 'system';
    var lastBackup = state.prefs.lastBackupAt ? hhmm(state.prefs.lastBackupAt) : '';
    var total = state.notes.filter(function (n) { return !isEmptyNote(n); }).length;

    openSheet({
      eyebrow: '',
      title: '설정',
      body:
        '<div class="field-row"><div><div class="label">내 이름</div><div class="desc">PDF·Word·이미지와 글 공유에 ‘작성 · 이름’으로 들어가요</div></div>' +
        '<input id="authorInput" class="author-input" type="text" maxlength="20" placeholder="예: 11기 홍길동" value="' + esc(state.prefs.author || '') + '"></div>' +
        '<div class="field-row"><div><div class="label">화면 모드</div><div class="desc">밤에 눈이 편한 어두운 화면</div></div>' +
        '<select id="themeSelect"><option value="system"' + (theme === 'system' ? ' selected' : '') + '>기기 설정에 맞춤</option>' +
        '<option value="light"' + (theme === 'light' ? ' selected' : '') + '>라이트</option>' +
        '<option value="dark"' + (theme === 'dark' ? ' selected' : '') + '>다크</option></select></div>' +

        (window.QTSnow && window.QTSnow.set ? '<div class="field-row"><div><div class="label">눈 내리기</div><div class="desc">화면에 눈이 살살 내려요 (1월 6일까지)</div></div>' +
        '<label class="snow-switch"><input type="checkbox" id="snowToggle"' + (window.QTSnow.on() ? ' checked' : '') + '><span></span></label></div>' : '') +
        '<h3>기록 백업</h3>' +
        '<p>이 기기에 저장된 큐티 <b>' + total + '개</b>' + (lastBackup ? ' · 마지막 백업 ' + lastBackup : '') + '</p>' +
        '<div class="sheet-actions" style="justify-content:flex-start;margin-top:10px">' +
        '<button type="button" class="btn quiet" data-backup>JSON 백업 저장</button>' +
        '<button type="button" class="btn quiet" data-import>JSON 불러오기</button></div>' +
        '<input type="file" id="importFile" accept=".json,application/json" hidden>' +

        '<h3>코드 보관함</h3>' + vaultSectionHtml() +

        '<h3>앱</h3>' +
        '<div class="field-row"><div><div class="label">홈 화면 추가</div><div class="desc">아이폰 공유 → 홈 화면에 추가 / 안드로이드 ⋮ → 앱 설치</div></div>' +
        '<button type="button" class="btn quiet small" data-install>안내 보기</button></div>' +
        '<div class="field-row"><div><div class="label">다른 교회 앱</div><div class="desc">이 개발자가 만든 다른 세종월드교회 앱 모아보기</div></div>' +
        '<a class="btn quiet small" href="https://tarrypotter.github.io/sejong/" target="_blank" rel="noopener">보러 가기 ↗</a></div>' +
        '<h3>업데이트 내역</h3>' +
        '<details class="changelog"><summary>버전별로 바뀐 점 보기 (지금 1.13.2)</summary><ul class="cl-list">' + '<li><b>1.13.2</b> <span class="cl-date">2026.12.25</span><ul><li>설정의 기록 백업에서 필요 없는 안내 한 줄을 뺐어요</li></ul></li>' + (SUBMIT_ON ? '<li><b>1.13.1</b> <span class="cl-date">2026.12.25</span><ul><li>부서를 만들 때 넣는 코드 이름이 ‘입장 코드’가 됐어요. 로그인만으로는 들어갈 수 없고, 코드가 맞아야 해요</li></ul></li><li><b>1.13.0</b> <span class="cl-date">2026.12.25</span><ul><li>위쪽 메뉴에 ‘제출’이 생겼어요. 부서 PIN을 넣고, 이번 주에 낸 것과 아직 안 낸 큐티를 한곳에서 봐요. 설정에 있던 ‘큐티 제출’은 이리로 옮겼어요</li><li>누가 냈는지 보는 화면이 관리자용과 부서원용으로 나뉘었어요. 부서원도 그 화면에서 바로 PIN을 넣고 들어가요</li><li>이름을 눌러서 고르고, 낸 큐티에는 ‘제출함’이 보여요</li></ul></li><li><b>1.12.0</b> <span class="cl-date">2026.12.25</span><ul><li>큐티 제출을 여러 부서가 쓸 수 있어요. 로그인 없이 부서 PIN만 넣으면 내 부서에 내고, 누가 냈는지 현황도 볼 수 있어요. 큐티 글은 다른 부서원에게 안 보여요</li></ul></li><li><b>1.11.0</b> <span class="cl-date">2026.12.25</span><ul><li>쓴 큐티를 부서 관리자에게 바로 내는 ‘큐티 제출’이 생겼어요. 큐티 쓰기, 공유, 백업은 그대로예요</li></ul></li>' : '') + '<li><b>1.10.0</b> <span class="cl-date">2026.12.25</span><ul><li>앱 이름이 ‘큐티노트’로 간단해졌어요. 이제 교회 큐티 앱은 큐티노트 하나예요</li><li>설교 목록과 스크립트를 큐티노트가 직접 보관해요. 새 설교 알림도 이 목록을 보고 와요</li><li>11월 음성 설교 3편(구하라 · 맹렬히 타는 풀무불 · 시험을 이겨라)에도 스크립트가 보여요</li></ul></li><li><b>1.9.0</b> <span class="cl-date">2026.12.25</span><ul><li>음성 설교 재생기의 ♫ 칸을 유튜브 영상처럼 접고 펼칠 수 있어요. 접어도 소리는 그대로 나오고 스크립트·큐티 칸이 넓어져요</li></ul></li><li><b>1.8.9</b> <span class="cl-date">2026.12.25</span><ul><li>뒤로 가기가 화면 왼쪽 위로 왔어요. 설교나 큐티를 보다가 누르면 바로 앞 화면으로 가요. 휴대폰의 뒤로 가기도 똑같이 움직이고, 쓰던 큐티는 저장돼요</li><li>앱 모음에서 열었을 때 왼쪽 가장자리에 있던 손잡이 대신, 첫 화면 왼쪽 위에 ‘앱 모음’이 보여요</li></ul></li><li><b>1.8.8</b> <span class="cl-date">2026.12.24</span><ul><li>음성 파일이 아직 없어 스크립트로만 올린 설교는 안내에서 ‘클로바노트에서 듣기’로 바로 갈 수 있어요. 새 창에서 들으면서 큐티를 적어 보세요</li></ul></li><li><b>1.8.7</b> <span class="cl-date">2026.12.24</span><ul><li>음성 파일 없이 스크립트만 먼저 올린 설교를 재생기 없이 깔끔하게 볼 수 있어요. 왜 음성이 없는지 안내가 함께 보여요</li></ul></li><li><b>1.8.6</b> <span class="cl-date">2026.12.24</span><ul><li>예전 ‘TW HUB’ 링크로 열었을 때 닫기 버튼이 없는 주소로 가던 것을 고쳤어요. 이제 세종월드교회 앱 모음으로 가요</li></ul></li><li><b>1.8.5</b> <span class="cl-date">2026.12.24</span><ul><li>앱 모음에서 열었을 때 보이는 ‘앱 모음’ 손잡이를 처음부터 가늘게 보여 줘요. 큐티 칸 글자를 가리지 않아요</li></ul></li><li><b>1.8.3</b> <span class="cl-date">2026.12.24</span><ul><li>앱을 켤 때 뜨는 첫 화면이 더 매끄럽게 이어져요. 한 번 켤 때 한 번만 뜨고, 화면이 준비되면 바로 넘어가요</li></ul></li><li><b>1.8.2</b> <span class="cl-date">2026.12.24</span><ul><li>세종월드교회 앱 모음에서 큐티노트를 열면 왼쪽 아래에 ‘앱 모음’ 손잡이가 생겨요. 누르면 앱 모음으로 바로 돌아가요. 쓰던 큐티는 저장된 뒤에 넘어가요</li><li>큐티노트를 따로 열 때는 보이지 않아요</li></ul></li><li><b>1.8.1</b> <span class="cl-date">2026.12.24</span><ul><li>나의 큐티에서 제목 글자를 눌러야만 열리던 것을 고쳤어요. 이제 날짜·내용·빈 곳 어디를 눌러도 바로 열려요</li><li>‘저장’과 ‘삭제’ 단추는 전과 똑같아요</li></ul></li><li><b>1.8.0</b> <span class="cl-date">2026.12.24</span><ul><li>큐티 화면 위에 ‘공유’ 버튼이 생겼어요. 누르면 쓴 큐티가 파일이 아닌 글로 카톡·문자 같은 곳에 바로 보내져요. 적지 않은 칸은 빠져요</li><li>공유 창이 없는 브라우저에서는 글이 복사돼요. 보낼 곳에 붙여넣으면 돼요</li><li>PDF·Word·이미지·옵시디언·구글 문서는 전처럼 ‘저장 · 공유’에 있어요</li></ul></li><li><b>1.7.0</b> <span class="cl-date">2026.12.24</span><ul><li>화면을 더 차분하고 고급스럽게 다듬었어요. 기능은 그대로예요</li><li>큐티 쓰는 칸이 줄 노트 모양이 됐고, 글자가 조금 커졌어요</li><li>설교 목록은 상자 대신 가는 줄로 나누고, 제목은 명조 글꼴로 보여요. 날짜는 그림 위가 아니라 제목 위에 있어요</li><li>재생 막대가 길어져서 원하는 곳으로 옮기기 쉬워요</li><li>PC에서 큐티 제목 줄이 왼쪽으로 어긋나 있던 것, 어두운 화면에서 공유 단추 글자가 흐리던 것을 고쳤어요</li></ul></li><li><b>1.6.0</b> <span class="cl-date">2026.12.24</span><ul><li>어떤 화면에도 맞게 바뀌어요: 접는 폰(접었을 때·펼쳤을 때), 태블릿, 화면 나누기, 눕힌 휴대폰, PC</li><li>설교와 큐티가 화면 모양에 따라 위아래 또는 좌우로 놓여요. 낮은 화면에서는 영상 옆에 제목이 와서 스크립트가 더 많이 보여요</li><li>큐티를 쓰다가 휴대폰을 돌리거나 펼쳐도 쓰던 글, 보던 자리, 설교 재생이 그대로 이어져요</li><li>‘큐티 크게’로 스크립트를 접는 기능을 좌우 화면에서도 쓸 수 있어요</li><li>PC에서 창을 좁혔다가 넓히면 입력칸에 바로 글이 안 써지던 것을 고쳤어요</li></ul></li><li><b>1.5.1</b> <span class="cl-date">2026.12.24</span><ul><li>설정의 ‘다른 교회 앱’을 누르면 404가 뜨던 것을 고쳤어요. 이제 세종월드교회 앱 모음이 바로 열려요</li></ul></li><li><b>1.5.0</b> <span class="cl-date">2026.12.23</span><ul><li>화면을 더 차분하게 다듬었어요: 한글이 또렷한 글꼴(Pretendard)로 바뀌고, 단어 중간에서 줄이 끊기지 않아요</li><li>공지·알림·저장 창의 이모지를 같은 모양의 선 아이콘으로 바꿨어요</li><li>카드 테두리 대신 바탕색 차이로 칸을 나눠 더 깔끔해요</li><li>휴대폰에서 예배 고르기(전체·수요·목요·금요·토요·주일)가 한 줄에 다 보여요</li><li>영어 작은 제목(MY QUIET TIME 등)을 뺐어요. 기능은 그대로예요</li></ul></li><li><b>1.4.2</b> <span class="cl-date">2026.12.23</span><ul><li>홈 공지의 코드 보관함 안내를 ‘PC에서 쓰다가 휴대폰으로 이어 쓰기’ 순서로 쉽게 바꿨어요</li></ul></li><li><b>1.4.1</b> <span class="cl-date">2026.12.23</span><ul><li>홈 공지에 ‘코드 보관함’ 사용법을 넣었어요. 공지의 버튼을 누르면 설정의 코드 보관함으로 바로 가요</li></ul></li><li><b>1.4.0</b> <span class="cl-date">2026.12.23</span><ul><li>🔑 코드 보관함: 설정에서 ‘코드 만들기’를 누르면 QT-로 시작하는 코드가 나와요. 다른 휴대폰·브라우저에서 이 코드를 넣으면 지금까지 쓴 큐티가 한 번에 들어와요. 로그인은 필요 없어요</li><li>코드를 넣은 기기에서는 큐티를 고치거나 지우면 몇 초 뒤 보관함에도 저절로 맞춰져요. JSON 백업·옵시디언 보내기는 그대로 있어요</li><li>앱을 켤 때 ‘새벽 하늘’ 첫 화면이 잠깐 떠요</li><li>인터넷이 끊기면 화면 아래에 알려 줘요. 설교 목록을 불러오는 동안에는 카드 모양 뼈대가 보여요</li><li>새 버전으로 바뀌면 무엇이 바뀌었는지 한 번 알려 줘요</li></ul></li><li><b>1.3.23</b> <span class="cl-date">2026.12.23</span><ul><li>홈 공지 맨 위에 ‘예배 안내 · 교회 유튜브 함께해 주세요’를 넣었어요. 주일·수요·금요 예배는 유튜브 영상, 목요·토요 예배는 음성 설교로 함께 올라온다는 안내와 교회 유튜브 좋아요·구독·알림 설정 부탁을 담았어요</li></ul></li><li><b>1.3.22</b> <span class="cl-date">2026.12.18</span><ul><li>설정 → 앱에 ‘다른 교회 앱’을 넣었어요. 이 개발자가 만든 다른 세종월드교회 앱(카페 주문·실 예약·말씀 암송·3층 3D 체험)을 모아 둔 곳으로 가요</li></ul></li><li><b>1.3.21</b> <span class="cl-date">2026.12.17</span><ul><li>큐티 쓰는 화면을 열어 둔 채 JSON을 불러오면, 열려 있던 예전 글이 불러온 기록을 다시 덮던 것 고침. 이제 어느 화면에서 불러와도 돼요</li></ul></li><li><b>1.3.20</b> <span class="cl-date">2026.12.17</span><ul><li>JSON 불러오기(병합)가 이미 있던 기록을 고친 것도 알려 줘요. 전에는 새 기록만 세어서 내용이 바뀌어도 ‘0개’로 보였어요</li><li>같은 기록은 더 최근에 고친 쪽을 남겨요 (예전 백업이 새 글을 덮지 않아요)</li></ul></li><li><b>1.3.19</b> <span class="cl-date">2026.12.11</span><ul><li>설교 목록을 멀티노트처럼 12편씩 쪽(1, 2, 3 …)으로 나눠 보여요. 검색·예배·기간을 고르면 1쪽부터 다시 보여요</li></ul></li><li><b>1.3.18</b> <span class="cl-date">2026.12.11</span><ul><li>왼쪽 위 작은 로고도 파란 교회 그림으로 바꿨어요</li></ul></li><li><b>1.3.17</b> <span class="cl-date">2026.12.11</span><ul><li>❄️ 화면에 눈이 살살 내려요 (1월 6일까지). 설정에서 끌 수 있어요</li></ul></li><li><b>1.3.16</b> <span class="cl-date">2026.12.11</span><ul><li>🎄 앱 아이콘을 세종월드교회를 그린 파란 크리스마스 그림으로 바꿨어요 (지붕에 눈, 화환, 트리)</li><li>음성 설교 그림에 예배 이름·제목·본문·설교자가 들어가요 (유튜브 설교 그림처럼)</li></ul></li><li><b>1.3.15</b> <span class="cl-date">2026.12.11</span><ul><li>🎄 앱 아이콘이 눈 내리는 파란 크리스마스 아이콘으로 바뀌었어요. 처음 들어오면 한 번 알려 드려요 (안드로이드는 저절로, 아이폰은 백업 후 홈 화면에 다시 추가하면 바뀌어요)</li></ul></li><li><b>1.3.14</b> <span class="cl-date">2026.12.11</span><ul><li>음성 설교도 멀티노트가 맞춘 ‘단어별 진짜 시간’을 받아 와서, 파란 강조가 목소리에 딱 맞게 따라가요</li><li>음성 설교 스크립트가 1분짜리 긴 문단 대신 문장 크기 줄로 보여요 (12월 10일 ‘깨어있으라’부터)</li></ul></li><li><b>1.3.13</b> <span class="cl-date">2026.12.11</span><ul><li>음성 설교의 파란 단어 강조가 목소리를 더 잘 따라가요: 단어 개수 대신 글자 수로 시간을 나눠요(멀티노트와 같게). 단어를 누르면 바로 그 단어부터 강조돼요</li></ul></li><li><b>1.3.12</b> <span class="cl-date">2026.12.11</span><ul><li>1.3.11에서 넣은 ‘앱을 열 때 휴대폰 알림’을 뺐어요. 새 설교 알림이 두 번 뜰 수 있었어요. 새 설교 알림은 전처럼 앱을 닫아 둬도 한 번 와요</li></ul></li><li><b>1.3.10</b> <span class="cl-date">2026.12.11</span><ul><li>재생 따라가기를 멀티노트처럼 더 잘 따라가요: 긴 문장도 말하는 단어를 따라 내려가고, 따라가기를 다시 켜면 바로 지금 문장으로 가요</li><li>스크립트를 손으로 넘겨 꺼진 따라가기는 다음에 설교를 열면 다시 켜져 있어요</li></ul></li><li><b>1.3.9</b> <span class="cl-date">2026.12.10</span><ul><li>설정의 ‘이전 로컬 앱(v5.5)’과 ‘이전 버전 기록 가져오기’를 내렸어요. 이미 가져온 큐티는 그대로 있어요</li></ul></li><li><b>1.3.8</b> <span class="cl-date">2026.12.10</span><ul><li>큐티 쓰는 화면을 깔끔하게: ‘오늘, 말씀에 머무르다’, ‘말씀을 듣는 순간의 마음을…’, 각 칸 아래 안내 문구를 뺐어요</li></ul></li><li><b>1.3.7</b> <span class="cl-date">2026.12.10</span><ul><li>옵시디언 보내기: 긴 큐티도 내용이 그대로 새 노트에 들어가요 (전에는 파일 이름만 들어가던 것 고침)</li><li>PDF·Word·이미지에 설교 제목이 두 번 나오던 것 고침: ‘설교자 · 이름’만 보여요</li></ul></li><li><b>1.3.6</b> <span class="cl-date">2026.12.10</span><ul><li>홈 화면 공지사항을 다시 보여 줘요. 제목은 ‘큐티노트 사용 안내’로 바꿨어요</li><li>홈 화면의 ‘말씀을 듣고, 오늘을 기록합니다’ 문구를 뺐어요</li></ul></li><li><b>1.3.5</b> <span class="cl-date">2026.12.10</span><ul><li>PDF·Word·이미지에서 ‘한 줄의 큐티가, 오늘의 삶을 바꿉니다’ 문구와 ‘이어서’ 표시를 뺐어요</li></ul></li><li><b>1.3.4</b> <span class="cl-date">2026.12.10</span><ul><li>설교 목록에 유튜브 영상 그림, 음성 설교는 ‘새벽 하늘’ 그림</li><li>저장 · 공유에 ‘다른 앱으로’ 추가: 옵시디언 · 구글 문서로 보내기</li><li>‘바로 공유’ 버튼 글자가 안 보이던 문제 고침</li></ul></li><li><b>1.3.3</b> <span class="cl-date">2026.12.10</span><ul><li>홈 화면의 공지사항을 내렸어요 (홈 화면 추가 안내는 설정 → 안내 보기에 있어요)</li></ul></li><li><b>1.3.2</b> <span class="cl-date">2026.12.10</span><ul><li>처음 들어오면 이름을 물어봐요. 저장·공유한 PDF·Word·이미지에 ‘작성 · 이름’이 들어가요 (설정 → 내 이름에서 바꾸기)</li><li>이미지 저장·공유를 PDF처럼 쪽마다 여러 장으로 나눠 보기 편하게</li><li>저장·공유한 파일에서 ‘큐티노트 ver2’ 문구를 뺐어요</li></ul></li><li><b>1.3.1</b> <span class="cl-date">2026.12.10</span><ul><li>큐티 입력칸이 글만큼 저절로 늘어나요. 입력칸 안에서 따로 스크롤되지 않아 휴대폰에서 큐티 칸이 매끄럽게 내려가요</li></ul></li><li><b>1.3.0</b> <span class="cl-date">2026.12.10</span><ul><li>새 옷 ‘새벽 하늘’: 남색 머리띠와 금색 포인트, 둥근 버튼으로 바뀌었어요 (기능은 그대로예요)</li><li>멀티노트와 기능·설교·백업은 같고, 겉모습만 서로 달라요</li></ul></li><li><b>1.2.10</b> <span class="cl-date">2026.12.10</span><ul><li>멀티노트(ver1) JSON 백업도 불러올 수 있어요 (여기서 저장한 백업은 멀티노트에서도 불러와져요)</li><li>멀티노트에 새로 올라온 설교도 이 앱 목록에 함께 보여요</li><li>나의 큐티로 바로 들어오면 ‘제목 없는 큐티’로 보이던 것 고침</li><li>설정에 업데이트 내역 추가</li></ul></li><li><b>1.2.9</b> <span class="cl-date">2026.12.10</span><ul><li>스크립트 따라가기에서 이전 문장 단어 강조가 남던 것 고침</li></ul></li><li><b>1.2.8</b> <span class="cl-date">2026.12.10</span><ul><li>큐티 제목을 비워 두면 설교 제목으로 보여요</li><li>저장·공유 창을 저장 / 공유 두 줄로 나눔</li><li>크게 쓰기에 되돌리기 버튼</li></ul></li><li><b>1.2.7</b> <span class="cl-date">2026.12.10</span><ul><li>설교를 열기만 해서는 빈 큐티가 생기지 않아요</li><li>휴대폰 스크립트 칸을 넓힘</li><li>공지는 처음에 접혀 있어요</li></ul></li><li><b>1.2.6</b> <span class="cl-date">2026.12.10</span><ul><li>스크립트 위치·큐티 접기·크게 쓰기 위치를 기억해요</li></ul></li><li><b>1.2.5</b> <span class="cl-date">2026.12.10</span><ul><li>아이폰 키보드가 입력칸을 가리던 것 고침</li></ul></li><li><b>1.2.4</b> <span class="cl-date">2026.12.10</span><ul><li>새 버전이 나오면 자동으로 바뀌어요</li><li>다크 모드에서 자막을 누르면 하얀 칸이 남던 것 고침</li><li>아이폰 휴대폰 알림이 열리지 않던 것 고침</li></ul></li><li><b>1.2.1~1.2.3</b> <span class="cl-date">2026.12.10</span><ul><li>음성 설교 단어별 자막(말하는 단어를 따라 강조)</li><li>휴대폰 알림(새 설교) 켜기·테스트</li></ul></li><li><b>1.2.0</b> <span class="cl-date">2026.12.10</span><ul><li>🔔 알림과 새 설교 알림함</li><li>접고 펴는 공지사항</li><li>크게 쓰기(포커스 모드)</li><li>나의 큐티 달력, 화면 비율 3:7·5:5, 글자 크기 도구</li></ul></li><li><b>1.1.x</b> <span class="cl-date">2026.12.10</span><ul><li>영상·큐티노트 접기와 비율 조절</li><li>홈에서 예배별로 고르기</li><li>다크 모드 글자색 정리</li></ul></li><li><b>1.0</b> <span class="cl-date">2026.12.10</span><ul><li>큐티노트 ver2 첫 공개: 로그인 없이 이 기기에 저장</li><li>PDF·Word·이미지로 저장·공유, JSON 백업</li><li>이전 QT 앱(v5.5) 기록 가져오기</li></ul></li></ul></details>' +
        (vault ? '<p class="export-note">큐티는 이 브라우저와 코드 보관함에 함께 있어요. 코드를 잃어버리면 찾을 수 없으니 적어 두세요.</p>'
          : '<p class="export-note">기록은 이 브라우저에만 있어요. 브라우저 기록 삭제·기기 변경 전에는 JSON 백업이나 코드 보관함을 써 주세요.</p>'),

      onMount: function (body) {
        var snowCb = $('#snowToggle', body);
        if (snowCb) snowCb.addEventListener('change', function () { window.QTSnow.set(snowCb.checked); });
        var author = $('#authorInput', body);
        author.addEventListener('input', function () { setAuthor(author.value); });
        var sel = $('#themeSelect', body);
        sel.addEventListener('change', function () {
          state.prefs.theme = sel.value;
          persist();
          applyTheme();
        });
        $('[data-backup]', body).addEventListener('click', downloadBackup);
        var file = $('#importFile', body);
        $('[data-import]', body).addEventListener('click', function () { file.click(); });
        file.addEventListener('change', function () {
          if (file.files && file.files[0]) handleImportFile(file.files[0]);
        });
        $('[data-install]', body).addEventListener('click', function () { expandNotice(); });
        wireVault($('#vaultBox', body));
      }
    });
  }

  /* ================= 코드 보관함 (1.4.0) =================
     로그인 없이 '코드' 하나로 여러 기기·브라우저의 큐티를 맞춰요.
     코드는 열쇠일 뿐이고, 큐티는 클라우드플레어 D1(qt-vault 워커)에 저장돼요.
     알림 워커(qt-push)의 KV와는 따로라 알림 용량을 쓰지 않아요.
     - 앱을 열 때 한 번 받고, 큐티를 고치면 5초 쉬었다가 바뀐 글만 올려요.
     - 서버가 막혀도 큐티는 먼저 이 기기에 저장돼요. */
  var VAULT_API = 'https://qt-vault.albajangbu-xh16.workers.dev';
  var LS_VAULT = 'qtlife.vault';
  var VAULT_CHUNK = 250;
  var vault = loadVault();
  var vaultBusy = false, vaultAgain = false, vaultLastPull = 0, vaultShowCode = false;

  function loadVault() {
    try {
      var v = JSON.parse(localStorage.getItem(LS_VAULT) || 'null');
      if (v && typeof v.code === 'string' && v.code) { v.sent = v.sent && typeof v.sent === 'object' ? v.sent : {}; return v; }
    } catch (e) {}
    return null;
  }
  function saveVault() {
    try { if (vault) localStorage.setItem(LS_VAULT, JSON.stringify(vault)); else localStorage.removeItem(LS_VAULT); } catch (e) {}
  }
  function noteSig(n) { return String(n.updatedAt || '') + '|' + JSON.stringify(n).length; }
  function editingNoteId() { return state.editing && state.editing.note ? state.editing.note.id : null; }

  function vaultPending() {
    if (!vault) return { notes: [], deleted: [] };
    var present = {};
    var notes = state.notes.filter(function (n) {
      if (isEmptyNote(n)) return false;
      present[n.id] = true;
      return vault.sent[n.id] !== noteSig(n);
    });
    var deleted = Object.keys(vault.sent).filter(function (id) { return !present[id]; });
    return { notes: notes, deleted: deleted };
  }

  function vaultCall(path, body) {
    function once() {
      return fetch(VAULT_API + path, {
        method: 'POST', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      }).then(function (r) {
        return r.json().catch(function () { return { ok: false, error: 'bad_response' }; }).then(function (d) {
          if (!r.ok || !d.ok) { var e = new Error(d.error || 'error'); e.code = d.error || 'error'; throw e; }
          return d;
        });
      });
    }
    // 잠깐 끊긴 경우를 위해 한 번만 다시 해 봐요.
    return once().catch(function (e) {
      if (e.code === 'unknown_code' || e.code === 'vault_full' || e.code === 'too_large') throw e;
      return new Promise(function (res) { setTimeout(res, 1500); }).then(once);
    });
  }

  function applyVaultNotes(list) {
    var changed = 0, skipped = false, editingId = editingNoteId();
    (list || []).forEach(function (r) {
      if (!r || !r.id) return;
      var cur = noteById(r.id);
      if (r.id === editingId) { skipped = true; return; }
      if (r.deleted) {
        if (cur && String(cur.updatedAt || '') <= String(r.updatedAt || '')) {
          state.notes = state.notes.filter(function (x) { return x.id !== r.id; });
          changed++;
        }
        delete vault.sent[r.id];
        return;
      }
      var n = sanitizeNote(r.note);
      if (!n) return;
      if (!cur) { state.notes.push(n); vault.sent[n.id] = noteSig(n); changed++; return; }
      if (String(n.updatedAt || '') > String(cur.updatedAt || '')) {
        Object.keys(n).forEach(function (k) { cur[k] = n[k]; });
        vault.sent[cur.id] = noteSig(cur);
        changed++;
      } else if (String(n.updatedAt || '') === String(cur.updatedAt || '')) {
        vault.sent[cur.id] = noteSig(cur);
      }
      // 이 기기 것이 더 최근이면 그대로 두고, 다음에 올려요.
    });
    if (changed) {
      persist(true);
      updateNavCount();
      if (!editingId && (state.route.name === 'notes' || state.route.name === 'sermons')) render();
    }
    return { changed: changed, skipped: skipped };
  }

  function vaultSync(force) {
    if (!vault) return Promise.resolve(null);
    if (vault.error === 'unknown' && !force) return Promise.resolve(null);
    if (navigator.onLine === false) { vault.error = 'offline'; saveVault(); refreshVaultUI(); return Promise.resolve(null); }
    if (vaultBusy) { vaultAgain = true; return Promise.resolve(null); }
    vaultBusy = true;
    refreshVaultUI();
    var code = vault.code;
    var p = vaultPending();
    var sendNotes = p.notes.slice(0, VAULT_CHUNK);
    var sendDel = p.deleted.slice(0, Math.max(0, VAULT_CHUNK - sendNotes.length));
    if (p.notes.length + p.deleted.length > sendNotes.length + sendDel.length) vaultAgain = true;
    var sigs = {};
    sendNotes.forEach(function (n) { sigs[n.id] = noteSig(n); });
    var at = nowISO();
    vaultLastPull = Date.now();
    return vaultCall('/vault/sync', {
      code: code, since: vault.since || 0,
      notes: sendNotes, deleted: sendDel.map(function (id) { return { id: id, at: at }; })
    }).then(function (d) {
      if (!vault || vault.code !== code) return null;
      sendNotes.forEach(function (n) { vault.sent[n.id] = sigs[n.id]; });
      sendDel.forEach(function (id) { delete vault.sent[id]; });
      var res = applyVaultNotes(d.notes);
      // 쓰는 중인 큐티에 다른 기기의 새 글이 오면, 다음에 다시 받을 수 있게 위치를 그대로 둬요.
      if (!res.skipped) vault.since = d.now;
      if (d.more) vaultAgain = true;
      vault.at = nowISO();
      vault.error = '';
      saveVault();
      return res;
    }).catch(function (e) {
      if (!vault) return null;
      if (e.code === 'unknown_code') {
        vault.error = 'unknown';
        toast('보관함 코드를 찾지 못했어요. 다른 기기에서 새 코드로 바꿨다면 설정에서 새 코드를 넣어 주세요.', 5600);
      } else if (e.code === 'vault_full') {
        vault.error = 'full';
      } else {
        vault.error = 'net';
      }
      saveVault();
      return null;
    }).then(function (res) {
      vaultBusy = false;
      refreshVaultUI();
      if (vaultAgain && vault && !vault.error) { vaultAgain = false; setTimeout(function () { vaultSync(); }, 400); }
      else vaultAgain = false;
      return res;
    });
  }

  var vaultSchedule = debounce(function () {
    if (!vault || vault.error === 'unknown') return;
    var p = vaultPending();
    if (p.notes.length || p.deleted.length) vaultSync();
  }, 5000);

  function vaultTimeText() {
    if (!vault) return '';
    if (vaultBusy) return '맞추는 중…';
    if (vault.error === 'unknown') return '코드를 찾지 못했어요. 새 코드를 넣어 주세요';
    if (vault.error === 'full') return '보관함이 가득 찼어요 (큐티 5,000개까지)';
    if (vault.error === 'offline') return '인터넷이 연결되면 맞춰요';
    if (vault.error === 'net') return '지금은 서버에 닿지 않아요. 큐티는 이 기기에 저장돼 있어요';
    var p = vaultPending();
    var wait = p.notes.length + p.deleted.length;
    if (wait) return '올릴 큐티 ' + wait + '개 남음';
    return vault.at ? '맞춤 ' + hhmm(vault.at) : '';
  }

  function maskCode(code) {
    var s = String(code || '');
    return vaultShowCode ? s : s.replace(/^(QT-)(\w{4})-(\w{4})-(\w{4})$/, '$1••••-••••-$4');
  }

  function vaultSectionHtml() {
    if (!vault) {
      return '<div id="vaultBox">' +
        '<p>코드 하나로 다른 휴대폰·브라우저에서도 같은 큐티를 써요. 로그인은 필요 없어요.</p>' +
        '<div class="sheet-actions" style="justify-content:flex-start;margin-top:8px">' +
        '<button type="button" class="btn quiet" data-vault-new>코드 만들기</button></div>' +
        '<div class="vault-join"><input id="vaultCodeIn" class="author-input" type="text" maxlength="24" placeholder="QT-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="보관함 코드 입력">' +
        '<button type="button" class="btn quiet small" data-vault-join>코드 넣기</button></div>' +
        '<p class="export-note" style="margin-top:6px">다른 기기에서 만든 코드를 넣으면, 이 기기 큐티와 보관함 큐티가 합쳐져요. 같은 큐티는 더 최근에 고친 쪽을 남겨요.</p>' +
        '</div>';
    }
    return '<div id="vaultBox">' +
      '<div class="vault-code"><code id="vaultCodeText">' + esc(maskCode(vault.code)) + '</code>' +
      '<button type="button" class="btn quiet small" data-vault-show>' + (vaultShowCode ? '가리기' : '보기') + '</button>' +
      '<button type="button" class="btn quiet small" data-vault-copy>복사</button></div>' +
      '<p class="vault-status' + (vault.error && vault.error !== 'offline' ? ' err' : '') + '" id="vaultStatus">' + esc(vaultTimeText()) + '</p>' +
      '<div class="sheet-actions" style="justify-content:flex-start;margin-top:8px">' +
      '<button type="button" class="btn quiet small" data-vault-sync>지금 맞추기</button>' +
      '<button type="button" class="btn quiet small" data-vault-renew>새 코드로 바꾸기</button>' +
      '<button type="button" class="btn quiet small" data-vault-leave>이 기기 연결 끊기</button>' +
      '<button type="button" class="btn quiet small vault-danger" data-vault-wipe>보관함 지우기</button></div>' +
      '<p class="export-note" style="margin-top:6px">큐티를 고치면 저절로 보관함에 올라가요. 이 코드를 아는 사람은 내 큐티를 볼 수 있으니 다른 사람에게 알려 주지 마세요.</p>' +
      '</div>';
  }

  function refreshVaultUI() {
    var st = document.getElementById('vaultStatus');
    if (st) { st.textContent = vaultTimeText(); st.classList.toggle('err', !!(vault && vault.error && vault.error !== 'offline' && !vaultBusy)); }
  }

  function redrawVault() {
    var box = document.getElementById('vaultBox');
    if (!box) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = vaultSectionHtml();
    var fresh = wrap.firstChild;
    box.parentNode.replaceChild(fresh, box);
    wireVault(fresh);
  }

  function vaultErrorText(e) {
    if (e && e.code === 'unknown_code') return '이 코드를 찾지 못했어요. 글자를 다시 확인해 주세요.';
    if (navigator.onLine === false) return '인터넷에 연결된 뒤 다시 해 주세요.';
    return '지금은 서버에 닿지 않아요. 잠시 뒤 다시 해 주세요.';
  }

  function startVault(code, joined) {
    flushEditing();
    vault = { code: code, since: 0, sent: {}, at: '', error: '' };
    saveVault();
    redrawVault();
    var before = state.notes.filter(function (n) { return !isEmptyNote(n); }).length;
    var total = 0;
    (function loop() {
      vaultSync(true).then(function (res) {
        if (res) total += res.changed;
        if (vaultBusy || vaultAgain) return setTimeout(loop, 700);
        var p = vaultPending();
        if (vault && !vault.error && (p.notes.length || p.deleted.length)) return setTimeout(loop, 400);
        redrawVault();
        if (!vault || vault.error) { toast('보관함에 아직 다 올리지 못했어요. 인터넷이 되면 이어서 올려요.', 4600); return; }
        toast(joined
          ? '보관함과 맞췄어요. 보관함에서 ' + total + '개를 받았고, 이 기기 큐티 ' + before + '개도 함께 올렸어요.'
          : '코드를 만들고 큐티 ' + before + '개를 보관함에 올렸어요. 다른 기기에서 이 코드를 넣어 보세요.', 5600);
      });
    })();
  }

  function wireVault(box) {
    if (!box) return;
    var q = function (s) { return box.querySelector(s); };
    var btnNew = q('[data-vault-new]');
    if (btnNew) btnNew.addEventListener('click', function () {
      btnNew.disabled = true;
      vaultCall('/vault/new', {}).then(function (d) {
        vaultShowCode = true;
        startVault(d.code, false);
      }).catch(function (e) { btnNew.disabled = false; toast(vaultErrorText(e), 4200); });
    });
    var btnJoin = q('[data-vault-join]');
    if (btnJoin) btnJoin.addEventListener('click', function () {
      var raw = String(q('#vaultCodeIn').value || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
      if (raw.indexOf('QT') === 0 && raw.length === 14) raw = raw.slice(2);
      if (raw.length !== 12) { toast('코드는 QT- 뒤에 12글자예요. 예: QT-AB2C-D3EF-G4HJ', 4200); return; }
      var code = 'QT-' + raw.slice(0, 4) + '-' + raw.slice(4, 8) + '-' + raw.slice(8);
      btnJoin.disabled = true;
      // 먼저 코드가 있는지만 확인해요(아무것도 올리지 않음).
      vaultCall('/vault/sync', { code: code, since: Date.now() }).then(function () {
        startVault(code, true);
      }).catch(function (e) { btnJoin.disabled = false; toast(vaultErrorText(e), 4200); });
    });
    var btnShow = q('[data-vault-show]');
    if (btnShow) btnShow.addEventListener('click', function () { vaultShowCode = !vaultShowCode; redrawVault(); });
    var btnCopy = q('[data-vault-copy]');
    if (btnCopy) btnCopy.addEventListener('click', function () {
      var code = vault ? vault.code : '';
      var done = function () { toast('코드를 복사했어요. 다른 사람에게는 알려 주지 마세요.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done, function () { vaultShowCode = true; redrawVault(); toast('복사가 안 돼요. 보이는 코드를 적어 두세요.'); });
      else { vaultShowCode = true; redrawVault(); toast('보이는 코드를 적어 두세요.'); }
    });
    var btnSync = q('[data-vault-sync]');
    if (btnSync) btnSync.addEventListener('click', function () {
      flushEditing();
      vault.error = '';
      vaultSync(true).then(function (res) {
        redrawVault();
        if (vault && !vault.error) toast(res && res.changed ? '다른 기기의 큐티 ' + res.changed + '개를 받았어요.' : '보관함과 같아요.');
        else toast(vaultTimeText(), 4200);
      });
    });
    var btnRenew = q('[data-vault-renew]');
    if (btnRenew) btnRenew.addEventListener('click', function () {
      confirmSheet({ title: '새 코드로 바꿀까요?', message: '지금 코드는 더 이상 쓸 수 없어요. 다른 기기에서도 새 코드를 다시 넣어야 해요. 큐티는 그대로 있어요.', okLabel: '새 코드로 바꾸기' })
        .then(function (ok) {
          if (!ok) return openSettings();
          vaultCall('/vault/renew', { code: vault.code }).then(function (d) {
            vault.code = d.code; vault.error = ''; saveVault();
            vaultShowCode = true; openSettings();
            toast('새 코드로 바꿨어요. 다른 기기에도 새 코드를 넣어 주세요.', 4600);
          }).catch(function (e) { openSettings(); toast(vaultErrorText(e), 4200); });
        });
    });
    var btnLeave = q('[data-vault-leave]');
    if (btnLeave) btnLeave.addEventListener('click', function () {
      confirmSheet({ title: '이 기기 연결을 끊을까요?', message: '이 기기의 큐티와 보관함은 그대로 있어요. 앞으로 이 기기에서 쓴 큐티만 보관함에 올라가지 않아요. 코드를 다시 넣으면 다시 이어져요.', okLabel: '연결 끊기' })
        .then(function (ok) {
          if (ok) { vault = null; vaultShowCode = false; saveVault(); toast('이 기기 연결을 끊었어요.'); }
          openSettings();
        });
    });
    var btnWipe = q('[data-vault-wipe]');
    if (btnWipe) btnWipe.addEventListener('click', function () {
      confirmSheet({ title: '보관함을 지울까요?', message: '서버 보관함의 큐티를 모두 지우고 코드도 없앱니다. 이 기기의 큐티는 그대로 남아요. 다른 기기는 더 이상 맞춰지지 않아요. 되돌릴 수 없어요.', okLabel: '보관함 지우기', danger: true })
        .then(function (ok) {
          if (!ok) return openSettings();
          vaultCall('/vault/delete', { code: vault.code }).then(function () {
            vault = null; vaultShowCode = false; saveVault(); openSettings();
            toast('보관함을 지웠어요. 이 기기의 큐티는 그대로예요.', 4200);
          }).catch(function (e) { openSettings(); toast(vaultErrorText(e), 4200); });
        });
    });
  }

  function bootVault() {
    if (!vault) return;
    setTimeout(function () { vaultSync(); }, 1500);
    document.addEventListener('visibilitychange', function () {
      if (!vault) return;
      if (document.hidden) {
        var p = vaultPending();
        if (p.notes.length || p.deleted.length) vaultSync();
      } else if (Date.now() - vaultLastPull > 60000) {
        vaultSync();
      }
    });
    window.addEventListener('online', function () {
      if (vault && vault.error !== 'unknown') { vault.error = ''; vaultSync(); }
    });
  }

  /* ================= 큐티 제출 (1.11.0) =================
     누른 큐티 한 편만 부서 관리자에게 보내요. 주고받는 일은 js/submit-api.js, 권한은 submit-firebase/firestore.rules.
     - js/submit-config.js의 설정값이 비어 있으면 화면 어디에도 제출이 보이지 않아요.
     - 부서 PIN을 넣고 이름을 고른 기기에만 '제출' 단추가 생겨요(로그인 없음). 들어가는 곳은 머리띠의 '제출'(openSubmitHub)이고, 부서 현황은 manage/?us가 보여 줘요.
     - 여기 적는 것(LS_SUBMIT)은 큐티, JSON 백업, 코드 보관함과 따로예요. */
  var SUBMIT_ON = !!(window.QT_FIREBASE && window.QTSubmit);
  var LS_SUBMIT = 'qtlife.submit';
  var SUBMIT_MAX = 20000;
  function readSubmit() {
    try {
      var v = JSON.parse(localStorage.getItem(LS_SUBMIT) || 'null');
      if (v && typeof v === 'object') { v.sent = v.sent && typeof v.sent === 'object' ? v.sent : {}; return v; }
    } catch (e) {}
    return { sent: {} };
  }
  var submit = readSubmit();
  if (SUBMIT_ON) QTSubmit.use(submit.did);
  function saveSubmit() { try { localStorage.setItem(LS_SUBMIT, JSON.stringify(submit)); } catch (e) {} }
  function submitReady() { return !!(SUBMIT_ON && submit.did && submit.code && submit.who); }
  function submitWho() { return submit.who ? submit.who.g + ' ' + submit.who.n : ''; }
  /* 이 부서에 낸 기록만. 부서를 옮기면 전에 다른 부서에 낸 것은 세지 않아요. */
  function submitWas(id) { var w = submit.sent[id]; return w && w.did === submit.did ? w : null; }
  function submitClub(m) { ['dept', 'unit', 'show', 'base', 'off', 'first', 'due', 'duex', 'shut'].forEach(function (k) { submit[k] = m[k]; }); saveSubmit(); }
  /* 마감: 한 주(보통 수~화)의 첫날 0시(한국)부터 due분. 화면에 알려 주는 용도이고, 실제로 막는 건 서버 시각을 보는 보안 규칙이에요. */
  function submitAdd(iso, k) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + k); return d.toISOString().slice(0, 10); }
  function submitWeek(iso) { return submitAdd(iso, -((weekdayOf(iso) - (submit.first == null ? 3 : submit.first) + 7) % 7)); }
  function submitDue(iso) {
    if (!iso || submit.due == null) return Infinity;
    var t = Date.parse(submitWeek(iso) + 'T00:00:00Z'), k = t / 864e5, x = (submit.duex || {})[k];
    return x == null && k < (submit.shut || 0) ? 0 : t + (x == null ? submit.due : x) * 60000 - 9 * 36e5;
  }
  function submitClosed(iso) { return Date.now() >= submitDue(iso); }
  function submitClock(t) { var x = new Date(t + 9 * 36e5).toISOString(); return +x.slice(5, 7) + '월 ' + +x.slice(8, 10) + '일(' + '일월화수목금토'.charAt(new Date(t + 9 * 36e5).getUTCDay()) + ') ' + x.slice(11, 16); }
  function submitLeft(t) {
    var n = Math.floor((t - Date.now()) / 60000), d = Math.floor(n / 1440), h = Math.floor(n % 1440 / 60);
    return n < 1 ? '1분도 안 남았어요' : (d ? d + '일' + (h ? ' ' + h + '시간' : '') : h ? h + '시간' + (n % 60 ? ' ' + n % 60 + '분' : '') : n + '분') + ' 남았어요';
  }
  /* 그날 예배가 있는지. 모르면(아직 못 받았으면) 있다고 봐요. */
  function submitDay(iso) {
    if (submit.off && Object.prototype.hasOwnProperty.call(submit.off, iso)) return !submit.off[iso];
    return !submit.base || !submit.base.length || !!submit.base[weekdayOf(iso)];
  }

  function submitParts(note) {
    return QTExport.sections.filter(function (x) { return String(note[x[0]] || '').trim(); });
  }
  function submitText(note) {
    return submitParts(note).map(function (x) { return '[' + x[1] + ']\n' + String(note[x[0]]).replace(/\r\n/g, '\n').trim(); }).join('\n\n');
  }
  function submitTitle(note, sermon) { return (String(note.title || '').trim() || (sermon && sermon.title) || '').slice(0, 200); }
  function submitSig(note, sermon) {
    var t = [submit.who && submit.who.id, note.date, note.passage, submitTitle(note, sermon), submitText(note)].join('\u0001'), h = 5381;
    for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
    return t.length + '.' + h.toString(36);
  }
  function submitLabel(note, sermon) {
    var was = submitWas(note.id);
    if (was && was.sig === submitSig(note, sermon)) return '제출함';
    return submitClosed(note.date) ? '마감됨' : was ? '다시 제출' : '제출';
  }
  function submitErrorText(code) {
    if (navigator.onLine === false) return '인터넷에 연결된 뒤 다시 눌러 주세요. 쓴 큐티는 그대로 있어요.';
    return {
      code: 'PIN이 맞지 않아요. 받은 PIN을 다시 확인해 주세요.',
      wait: '아직 준비하는 중이에요. 잠시 뒤 다시 해 주세요.',
      full: '오늘 보낼 수 있는 양이 다 찼어요. 쓴 큐티는 그대로 있으니 내일 다시 내 주세요.',
      'long': '큐티가 너무 길어요. ' + SUBMIT_MAX.toLocaleString('ko-KR') + '자까지 낼 수 있어요.',
      denied: '큐티를 받지 못했어요. 마감이 지났을 수 있어요. 휴대폰 시각이 맞는지 보고, 그래도 안 되면 관리자에게 알려 주세요. 쓴 큐티는 그대로 있어요.'
    }[code] || '냈는지 확인하지 못했어요. 쓴 큐티는 그대로 있어요. 다시 눌러도 두 번 들어가지 않아요.';
  }

  /* 부서 현황(누가 냈는지)이나 내 기록만. 관리자가 정해요. */
  function submitStatsLink(cls) { return '<a class="' + cls + '" href="./manage/?us">' + (submit.show === false ? '내 제출 기록' : '부서 현황 보기') + '</a>'; }
  function submitWd(d) { return weekdayOf(d) === 0 ? '주일' : '일월화수목금토'.charAt(weekdayOf(d)); }
  function submitWins(days, lit, now) {
    return '<div class="submit-wins">' + days.map(function (d) { return '<div><i class="' + (d === now ? 'now' : lit[d] ? 'lit' : '') + '"></i><span>' + submitWd(d) + '</span></div>'; }).join('') + '</div>';
  }

  /* ---------- 머리띠의 '제출' (1.13.0) ----------
     부서에 들어가기 전에는 PIN 넣기, 들어간 뒤에는 이번 주에 낸 것과 아직 안 낸 큐티, 부서 현황 */
  function openSubmitHub(pin, say) {
    flushEditing();
    if (!submitReady() || pin && pin !== submit.code) { openSubmitPin(pin, say); return; }
    var today = todayISO(), start = submitWeek(today), days = [], lit = {}, was = submit.who.id;
    for (var i = 0; i < 7; i++) if (submitDay(submitAdd(start, i))) days.push(submitAdd(start, i));
    Object.keys(submit.sent).forEach(function (k) { var o = submit.sent[k]; if (o.did === submit.did && o.pid === was) lit[o.date] = 1; });
    var list = sortedNotes().filter(function (n) { return n.date && n.date <= today && !submitClosed(n.date) && submitText(n); }).slice(0, 14), due = submitDue(start);
    var count = function () { var c = days.filter(function (d) { return lit[d]; }).length; return !days.length ? '이번 주에는 예배가 없어요.' : c === days.length ? '이번 주 큐티를 모두 냈어요.' : '이번 주 ' + days.length + '번 가운데 <b>' + c + '번</b> 냈어요.'; };
    openSheet({
      title: '큐티 제출',
      body: '<div class="submit-me"><span>' + esc((submit.dept ? submit.dept + ' ' : '') + submitWho()) + '</span><button type="button" class="linkish" data-submit-name>이름 바꾸기</button></div>' +
        '<div class="submit-night small"><div data-wins>' + submitWins(days, lit) + '</div><p><span data-count>' + count() + '</span>' + (due < Infinity && !submitClosed(start) ? '<br>마감 ' + submitClock(due) : '') + '</p></div>' + submitStatsLink('btn quiet submit-wide') +
        '<h3 class="submit-h">쓴 큐티</h3>' + (list.length ? '<ul class="submit-list">' + list.map(function (n) {
          var sm = submitSermon(n), l = submitLabel(n, sm);
          return '<li><div><b>' + esc(submitTitle(n, sm) || '제목 없는 큐티') + '</b><small>' + (+n.date.slice(5, 7)) + '월 ' + (+n.date.slice(8)) + '일(' + submitWd(n.date) + ')</small></div>' + (l === '제출함' ? '<span class="submit-ok">제출함</span>' : '<button type="button" class="btn small" data-submit-note="' + esc(n.id) + '">' + l + '</button>') + '</li>';
        }).join('') + '</ul>' : '<p class="submit-none">이번 주에 쓴 큐티가 아직 없어요. 큐티를 쓰면 여기서 바로 낼 수 있어요.</p>') +
        '<div class="submit-foot"><button type="button" class="linkish" data-submit-leave>부서에서 나가기</button></div><p class="vault-status err" id="submitMsg" role="alert"></p>',
      onMount: function (body) {
        $$('[data-submit-note]', body).forEach(function (b) {
          b.addEventListener('click', function () { var n = state.notes.filter(function (x) { return x.id === b.getAttribute('data-submit-note'); })[0]; if (n) openSubmit(n, submitSermon(n), refreshSubmitted); });
        });
        var name = $('[data-submit-name]', body);
        name.addEventListener('click', function () { name.disabled = true; loadSubmitNames(function () { openSubmitHub(); }); });
        var leave = $('[data-submit-leave]', body);
        leave.addEventListener('click', function () {
          if (!leave.hasAttribute('data-sure')) { leave.setAttribute('data-sure', ''); leave.textContent = '한 번 더 누르면 나가요'; return; }
          submit = { sent: submit.sent }; saveSubmit(); refreshSubmitted();
          QTSubmit.use(''); try { localStorage.removeItem('qt-us-marks'); } catch (e) {}
          closeSheet(); toast('이 기기에서 부서를 나갔어요. 이미 낸 큐티는 관리자에게 그대로 있어요.', 4200);
        });
        // 다른 기기에서 냈거나 관리자가 올린 것까지 맞춰요. 못 받으면 이 기기에서 낸 것만 보여요.
        QTSubmit.mine(was).then(function (o) {
          if (!body.isConnected || !$('[data-wins]', body)) return;
          Object.keys(o).forEach(function (d) { lit[d] = 1; });
          $('[data-wins]', body).innerHTML = submitWins(days, lit); $('[data-count]', body).innerHTML = count();
        }, function (e) { if (e.code === 'denied' && $('[data-wins]', body)) submitLost(); });
      }
    });
  }
  function submitSermon(n) { return state.sermons.filter(function (s) { return s.videoId === n.sermonId; })[0]; }
  function openSubmitPin(pin, say) {
    openSheet({
      title: '우리 부서에 큐티 내기',
      body: '<p style="margin-top:0">부서 PIN을 넣으면 쓴 큐티를 바로 내고, 누가 냈는지도 볼 수 있어요. 로그인은 없어요.</p>' +
        '<label class="submit-pin"><span>부서 PIN 6자리</span><input id="submitCodeIn" type="text" maxlength="14" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="submitMsg"></label>' +
        '<p class="vault-status err" id="submitMsg" role="alert">' + esc(say || '') + '</p>' +
        '<button type="button" class="btn submit-wide" data-submit-join>PIN 넣기</button>' +
        '<p class="submit-none">PIN은 부서 관리자에게 받아요. 부서 관리자라면 <a href="./manage/?admin">관리자용</a>으로 가요.</p>',
      onMount: function (body) {
        var join = $('[data-submit-join]', body), input = $('#submitCodeIn', body), msg = $('#submitMsg', body), tried = '';
        var go = function () {
          var code = input.value;
          if (!code) { input.focus(); msg.textContent = '부서 PIN을 적어 주세요.'; return; }
          if (code.length < 6) { input.focus(); msg.textContent = 'PIN은 영어와 숫자 6자리예요.'; return; }
          if (join.disabled) return;
          tried = code; join.disabled = true; join.textContent = '확인 중…'; msg.textContent = '';
          QTSubmit.join(code).then(function (d) {
            if (input.isConnected) openSubmitName(d.people, null, { did: d.did, code: code, main: d.main }); else QTSubmit.use(submit.did);
          }).catch(function (e) {
            join.disabled = false; join.textContent = 'PIN 넣기';
            msg.textContent = /^(code|wait|full)$/.test(e.code) ? submitErrorText(e.code) : '지금은 서버에 닿지 않아요. 잠시 뒤 다시 해 주세요.';
          });
        };
        join.addEventListener('click', go);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        input.addEventListener('input', function (e) {
          var raw = input.value.normalize('NFC'), han = /[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(raw), v = raw.replace(/[^0-9A-Za-z]/g, '').toUpperCase().slice(0, 6);
          msg.textContent = han ? '한글 자판이에요. 영어로 바꿔서 적어 주세요.' : /[01ILO]/.test(v) ? 'PIN에는 숫자 0, 1과 영어 I, L, O가 없어요. 다시 봐 주세요.' : '';
          if (e.isComposing && han) return;
          if (v !== input.value) input.value = v;
          if (v.length === 6 && v !== tried && !msg.textContent) go();
        });
        if (pin) { input.value = pin; go(); }
      }
    });
  }
  /* 관리자가 보낸 링크(#/pin/PIN). 주소에서는 바로 지우고 PIN 창을 열어요. */
  function takePin() {
    var m = location.hash.match(/^#\/pin\/([0-9A-Za-z]{6})$/);
    if (!m) return;
    try { history.replaceState(history.state, '', '#/sermons'); } catch (e) { return; }
    if (!SUBMIT_ON) return;
    (function wait() { if ($('#launch')) setTimeout(wait, 120); else openSubmitHub(m[1].toUpperCase()); })();
  }
  function loadSubmitNames(after) {
    QTSubmit.names().then(function (d) { submitClub(d.main); openSubmitName(d.people, after); })
      .catch(function (e) {
        if (e.code === 'denied') { submitLost(); return; }
        if (!after) closeSheet();
        var b = $('#sheet [data-submit-name], #sheet [data-submit-change]'); if (b) b.disabled = false;
        toast('지금은 서버에 닿지 않아요. 잠시 뒤 다시 해 주세요.', 4200);
      });
  }
  /* 관리자가 PIN을 바꿨으면 새 PIN을 다시 받아요. */
  function submitLost() {
    submit.code = ''; saveSubmit(); refreshSubmitted();
    openSubmitPin('', '부서 PIN이 바뀌었어요. 새 PIN을 넣어 주세요.');
  }
  /* 이름 고르기. fresh = 방금 PIN으로 찾은 부서({did, code, main}). 이름까지 골라야 적어 둬요. */
  function openSubmitName(people, after, fresh) {
    var groups = [], unit = (fresh ? fresh.main.unit : submit.unit) || '기수', dept = (fresh ? fresh.main.dept : submit.dept) || '', done = false, back = function () { if (fresh && !done) QTSubmit.use(submit.did); };
    people.forEach(function (p) { if (groups.indexOf(p.g) < 0) groups.push(p.g); });
    if (!people.length) {
      openSheet({ title: '아직 명단이 없어요', body: '<p style="margin-top:0">' + (dept ? esc(dept) + ' ' : '') + '관리자가 명단에 이름을 넣은 뒤 다시 해 주세요.</p>', onClose: back });
      return;
    }
    var mine = submit.who && (!fresh || fresh.did === submit.did) ? people.filter(function (p) { return p.id === submit.who.id; })[0] : null, at = mine ? mine.g : groups[0];
    openSheet({
      title: '내 이름 고르기',
      body: '<p style="margin-top:0">' + (dept ? '<b>' + esc(dept) + '</b> 명단이에요. ' : '') + '한 번만 고르면 이 기기에서는 계속 이 이름으로 내요.</p>' +
        '<div class="submit-gs" role="group" aria-label="' + unit + '"' + (groups.length < 2 ? ' hidden' : '') + '>' + groups.map(function (g) { return '<button type="button" data-g="' + esc(g) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
        '<div class="submit-ns" id="submitNames"></div>' +
        '<p class="submit-warn" id="submitWarn" role="alert" hidden>이 이름은 다른 기기에서 이미 쓰고 있어요. 내 이름이 맞으면 한 번 더 눌러 주세요. 관리자에게는 새 기기로 보여요.</p>' +
        '<p class="vault-status err" id="submitErr" role="alert"></p>' +
        '<button type="button" class="btn submit-wide" data-submit-save disabled>이름을 골라 주세요</button>',
      onClose: back,
      onMount: function (body) {
        var ns = $('#submitNames', body), ok = $('[data-submit-save]', body), warn = $('#submitWarn', body), err = $('#submitErr', body), sure = '', pick = mine || null, busy = false;
        var label = function () { ok.disabled = !pick; ok.textContent = pick ? pick.n + ' 이름으로 하기' : '이름을 골라 주세요'; };
        var draw = function () {
          $$('[data-g]', body).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-g') === at)); });
          ns.innerHTML = people.filter(function (p) { return p.g === at; }).map(function (p) { return '<button type="button" data-p="' + esc(p.id) + '" aria-pressed="' + (p === pick) + '">' + esc(p.n) + '</button>'; }).join('');
          label();
        };
        draw();
        [$('.submit-gs', body), ns].forEach(function (box) { box.onclick = function (e) {
          var g = e.target.closest('[data-g]'), n = e.target.closest('[data-p]');
          if (busy || !g && !n) return;
          if (g) { at = g.getAttribute('data-g'); if (pick && pick.g !== at) pick = null; } else pick = people.filter(function (p) { return p.id === n.getAttribute('data-p'); })[0];
          warn.hidden = true; err.textContent = ''; draw();
          var f = g ? $('[data-g="' + CSS.escape(at) + '"]', body) : $('[data-p="' + CSS.escape(pick.id) + '"]', body); if (f) f.focus({ preventScroll: true });
        }; });
        ok.addEventListener('click', function () {
          var p = pick;
          if (!p || ok.disabled) return;
          busy = true; ok.disabled = true; ok.textContent = '확인 중…'; err.textContent = '';
          var free = function () { busy = false; label(); };
          (sure === p.id || mine && mine.id === p.id && !fresh ? Promise.resolve(false) : QTSubmit.taken(p.id)).then(function (other) {
            if (other) { sure = p.id; warn.hidden = false; free(); return; }
            return QTSubmit.pick(fresh ? fresh.code : submit.code, p.id).then(function () {
              done = true;
              if (fresh) { submit.did = fresh.did; submit.code = fresh.code; submitClub(fresh.main); }
              submit.who = { id: p.id, g: p.g, n: p.n }; saveSubmit(); refreshSubmitted();
              if (!ok.isConnected) return;
              if (after) after(); else { openSubmitHub(); toast(submitWho() + ' 이름으로 정했어요.', 3200); }
            });
          }).catch(function (e) { free(); err.textContent = e.code === 'full' ? submitErrorText('full') : '지금은 서버에 닿지 않아요. 잠시 뒤 다시 해 주세요.'; });
        });
      }
    });
  }
  /* 다른 창(부서원용 화면)에서 들어가거나 나갔으면 여기도 맞춰요. */
  function syncSubmit() { submit = readSubmit(); QTSubmit.use(submit.did); refreshSubmitted(); }
  if (SUBMIT_ON) {
    window.addEventListener('storage', function (e) { if (e.key === LS_SUBMIT) syncSubmit(); });
    window.addEventListener('pageshow', function (e) { if (e.persisted) syncSubmit(); });
  }
  /* 단추와 '제출함' 표시를 지금 상태로 */
  function refreshSubmitted() {
    refreshSubmitButton();
    $$('#main .note-row').forEach(function (el) { var t = $('.submit-tag', el); if (t) t.hidden = !(submitReady() && submitWas(el.getAttribute('data-id'))); });
  }
  /* 큐티를 쓰는 중에 부서에 들어가거나 나가면, 쓰던 화면은 그대로 두고 단추만 맞춰요. */
  function refreshSubmitButton() {
    var acts = $('#main .note-acts'), have = $('#main [data-submit]');
    if (!acts || !have) return;
    have.hidden = !submitReady();
    if (submitReady() && state.editing) {
      var note = state.editing.note;
      have.textContent = submitLabel(note, state.sermons.filter(function (s) { return s.videoId === note.sermonId; })[0]);
    }
  }

  function openSubmit(note, sermon, done, fresh) {
    var was = submitWas(note.id), same = was && was.sig === submitSig(note, sermon), late = note.date > todayISO(), due = submitDue(note.date), shut = submitClosed(note.date), key = (was && was.key) || note.id;
    // 관리자가 마감을 늦추거나 당겼을 수 있으니, 열 때마다 새로 받아서 달라졌으면 다시 보여 줘요.
    var renew = function (el) {
      if (fresh) return;
      QTSubmit.plan().then(function (m) { submitClub(m); if (done) done(); if (el.isConnected && !el.querySelector('[data-busy]') && submitDue(note.date) !== due) openSubmit(note, sermon, done, true); }, function () { });
    };
    if (shut) {
      openSheet({
        title: '마감됨',
        body: '<p style="margin-top:0">' + esc(fmtKo(note.date)) + ' 큐티는 ' + (due ? '<b>' + submitClock(due) + '</b>에 ' : '이미 ') + '마감돼서 이제 낼 수 없어요. 쓴 큐티는 이 기기에 그대로 있어요.</p>' +
          (was ? '<p class="export-note">' + (same ? '마감 전에 잘 냈어요.' : '마감 전에 낸 글은 관리자에게 그대로 있고, 그 뒤에 고친 글은 가지 않았어요.') + '</p>' : '<p class="export-note">날짜가 잘못됐으면 큐티 위쪽에서 고친 뒤 다시 눌러 주세요.</p>') +
          '<div class="sheet-actions"><button type="button" class="btn" data-submit-cancel>확인</button></div>',
        onMount: function (body) { $('[data-submit-cancel]', body).addEventListener('click', closeSheet); renew($('[data-submit-cancel]', body).parentNode.parentNode.firstElementChild); }
      });
      return;
    }
    // 마감한 주에 냈던 큐티의 날짜를 새 주로 고쳤으면, 전에 낸 것은 그대로 두고 새로 내요.
    if (was && was.date !== note.date && submitClosed(was.date)) { key = note.id + '_' + note.date; was = null; same = false; }
    openSheet({
      title: was ? '다시 낼까요?' : '이 큐티를 낼까요?',
      body: '<p style="margin-top:0"><b>' + esc(submitTitle(note, sermon) || '제목 없는 큐티') + '</b> 한 편을 <b>' + esc(submit.dept || '부서') + ' 관리자</b>에게 보내요. 다른 큐티는 보내지 않아요.' + (submit.show === false ? '' : ' 부서원에게는 냈다는 것만 보여요.') + '</p>' +
        '<dl class="submit-info"><div><dt>이름</dt><dd>' + esc(submitWho()) + ' <button type="button" class="linkish" data-submit-change>바꾸기</button></dd></div>' +
        '<div><dt>예배 날짜</dt><dd>' + esc(fmtKo(note.date)) + '</dd></div>' +
        (due < Infinity && !late ? '<div><dt>마감</dt><dd>' + submitClock(due) + '<br><span class="submit-left">' + submitLeft(due) + '</span></dd></div>' : '') +
        '<div><dt>보내는 칸</dt><dd>' + esc(submitParts(note).map(function (x) { return x[1]; }).join(', ')) + '</dd></div></dl>' +
        (late ? '<p class="submit-warn">아직 오지 않은 날짜라 낼 수 없어요. 큐티 위쪽에서 날짜를 고쳐 주세요.</p>'
          : submitDay(note.date) ? '' : '<p class="submit-warn">예배가 없는 날이라 관리자에게 가지만 횟수에는 안 들어가요. 날짜가 다르면 큐티 위쪽에서 고쳐 주세요.</p>') +
        (was ? '<p class="export-note">' + esc(hhmm(was.at)) + '에 냈어요. ' + (same ? '그 뒤로 바뀐 글이 없어요.' : '다시 내면 전에 낸 글이 지금 글로 바뀌어요.') + '</p>' : '') +
        '<p class="vault-status err" id="submitErr" role="alert"></p>' +
        '<div class="sheet-actions"><button type="button" class="btn quiet" data-submit-cancel>취소</button>' +
        '<button type="button" class="btn" data-submit-go' + (late ? ' disabled' : '') + '>' + (was ? '다시 제출' : '제출') + '</button></div>',
      onMount: function (body) {
        renew($('.submit-info', body));
        var go = $('[data-submit-go]', body), err = $('#submitErr', body), label = go.textContent, busy = false;
        $('[data-submit-cancel]', body).addEventListener('click', closeSheet);
        $('[data-submit-change]', body).addEventListener('click', function (e) {
          if (busy) return;
          e.target.disabled = true;
          loadSubmitNames(function () { openSubmit(note, sermon, done); });
        });
        go.addEventListener('click', function () {
          if (busy) return;
          var n = { key: key, pid: submit.who.id, date: note.date, title: submitTitle(note, sermon), passage: String(note.passage || '').slice(0, 120), text: submitText(note) }, sig = submitSig(note, sermon);
          if (n.text.length > SUBMIT_MAX) { err.textContent = submitErrorText('long'); return; }
          busy = true; go.disabled = true; $('.submit-info dt', body).setAttribute('data-busy', ''); go.textContent = '보내는 중…'; err.textContent = '';
          var keepOld = !!was && Object.keys(submit.sent).some(function (k) { var o = submit.sent[k]; return k !== note.id && o.did === was.did && o.pid === was.pid && o.date === was.date && o.uid === was.uid; });
          QTSubmit.send(n, was || null, keepOld).then(function (d) {
            submit.sent[note.id] = { sig: sig, at: nowISO(), pid: n.pid, date: n.date, uid: d.uid, key: key, did: submit.did }; saveSubmit();
            if (done) done();
            if (body.isConnected && $('#sheet').open && go.isConnected) showSubmitDone(body, n, d.again);
            else toast(d.again ? '고친 큐티로 바꿔 냈어요.' : '큐티를 냈어요.', 4200);
          }).catch(function (e) {
            busy = false; if (body.querySelector('[data-busy]')) body.querySelector('[data-busy]').removeAttribute('data-busy');
            var here = go.isConnected && $('#sheet').open;
            if (here) { go.disabled = false; go.textContent = label; }
            if (e.code !== 'denied') { if (here) err.textContent = submitErrorText(e.code); else toast(submitErrorText(e.code), 5600); return; }
            // 막혔으면 까닭을 알아봐요: PIN이 바뀌었는지, 명단에서 빠졌는지
            QTSubmit.names().then(function (c) {
              submitClub(c.main);
              if (submitClosed(n.date)) { if (here) openSubmit(note, sermon, done); else toast('마감됐어요. 쓴 큐티는 그대로 있어요.', 5600); return; }
              if (c.people.some(function (p) { return p.id === n.pid; })) { if (here) err.textContent = submitErrorText('denied'); else toast(submitErrorText('denied'), 5600); return; }
              toast('명단에서 이 이름을 찾지 못했어요. 이름을 다시 골라 주세요.', 4600);
              openSubmitName(c.people, function () { openSubmit(note, sermon, done); });
            }, function (x) { if (x.code === 'denied') submitLost(); else if (here) err.textContent = submitErrorText(x.code); });
          });
        });
      }
    });
  }
  /* 내고 나면 이번 주 내 창문 가운데 그날 창에 불이 켜져요. 이 기기에서 낸 것만 보여 줘요. */
  function showSubmitDone(body, n, again) {
    var add = submitAdd, start = submitWeek(n.date), days = [], lit = {};
    for (var i = 0; i < 7; i++) if (submitDay(add(start, i)) || add(start, i) === n.date) days.push(add(start, i));
    Object.keys(submit.sent).forEach(function (k) { if (submit.sent[k].did === submit.did && submit.sent[k].pid === n.pid) lit[submit.sent[k].date] = 1; });
    var count = days.filter(function (d) { return lit[d]; }).length, day = weekdayOf(n.date) === 0 ? '주일' : '일월화수목금토'.charAt(weekdayOf(n.date)) + '요일';
    $('#sheetTitle').textContent = again ? '고친 큐티로 바꿨어요' : '큐티를 냈어요';
    body.innerHTML = '<div class="submit-night" role="img" aria-label="' + esc(day + ' 창에 불이 켜졌어요. 이 주 ' + days.length + '개 가운데 ' + count + '개') + '">' + submitWins(days, lit, n.date) +
      '</div><p class="submit-say"><b>' + day + ' 창에 불이 켜졌어요.</b> ' + (count === days.length ? '이 주 창이 모두 환해요.' : '이 주 ' + days.length + '개 가운데 ' + count + '개째예요.') + '</p>' +
      '<div class="sheet-actions">' + submitStatsLink('btn quiet') + '<button type="button" class="btn" data-submit-ok>확인</button></div>';
    var ok = $('[data-submit-ok]', body);
    ok.addEventListener('click', closeSheet); ok.focus({ preventScroll: true });
  }

  /* ================= 백업 / 불러오기 ================= */
  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
  }

  function downloadBackup() {
    var data = {
      app: 'qt-life', version: 2, exportedAt: nowISO(),
      notes: state.notes, prefs: { theme: state.prefs.theme || 'system', author: getAuthor() }
    };
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    downloadBlob(blob, 'qt-life-backup-' + todayISO() + '.json');
    state.prefs.lastBackupAt = nowISO();
    persist();
    toast('JSON 백업 파일을 내려받았어요. 파일 앱에 보관해 주세요.', 4200);
  }

  function fromLegacyQtNote(r, id) {
    var q = r.note || {};
    var content = q.content != null ? q.content : [q.observation, q.interpretation].filter(Boolean).join('\n\n');
    return {
      id: id || ('legacy-' + (r.id || uid())),
      sermonId: null,
      date: r.localDate || (r.createdAt ? String(r.createdAt).slice(0, 10) : todayISO()),
      title: String(r.title || ''),
      passage: String(r.passageRef || ''),
      passageBody: String(r.passageText || r.passageBody || ''),
      observation: String(content || ''),
      summary: String(q.summary || ''),
      reflection: String(q.feelings || q.reflection || ''),
      application: String(q.application || ''),
      prayer: String(q.prayer || ''),
      thoughtNote: String(q.thoughtNote || ''),
      createdAt: r.createdAt || nowISO(),
      updatedAt: r.updatedAt || r.createdAt || nowISO(),
      legacy: true
    };
  }

  function sanitizeNote(n) {
    if (!isNote(n)) return null;
    // 예전 멀티노트 백업: 정리노트(kind=presentation)는 큐티노트에 없어서 건너뜁니다.
    if (n.kind === 'presentation') return null;
    var out = newNote({});
    Object.keys(out).forEach(function (k) { if (n[k] != null && typeof n[k] !== 'object') out[k] = String(n[k]); });
    if (n.sermonId) out.sermonId = String(n.sermonId);
    // 예전 멀티노트 백업은 설교를 source.videoId 로 기억해요.
    else if (n.source && typeof n.source === 'object' && n.source.videoId) out.sermonId = String(n.source.videoId);
    // 멀티노트는 제목 칸에 설교 제목을 미리 넣어 둬요. 큐티노트는 빈 제목이면 설교 제목을 보여 주므로 비워 둡니다.
    if (n.source && typeof n.source === 'object' && n.source.name && out.title === String(n.source.name)) out.title = '';
    // 멀티노트로 보냈다가 돌아온 기록은 원래 ID(v2Id)로 되돌려 겹치지 않게 합니다.
    out.id = String(n.v2Id || n.id);
    if (isEmptyNote(out)) return null;
    return out;
  }

  function handleImportFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result || '')); }
      catch (e) { toast('JSON 파일을 읽지 못했어요. 파일이 깨졌거나 JSON이 아니에요.', 4200); return; }

      var incoming = [];
      if (data && Array.isArray(data.notes)) {
        incoming = data.notes.map(sanitizeNote).filter(Boolean);
      } else if (data && data.stores && Array.isArray(data.stores.qtNotes)) {
        incoming = data.stores.qtNotes.map(function (r) { return fromLegacyQtNote(r); }).filter(isNote);
      }
      if (!incoming.length) { toast('이 파일에서 큐티 기록을 찾지 못했어요.', 4200); return; }
      askImport(incoming);
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요.'); };
    reader.readAsText(file, 'utf-8');
  }

  function askImport(incoming) {
    openSheet({
      eyebrow: '',
      title: 'JSON 불러오기',
      body: '<div class="import-summary">큐티 <b>' + incoming.length + '개</b>를 찾았어요.<br>지금 이 기기에는 <b>' + state.notes.length + '개</b>가 저장돼 있어요.</div>' +
        '<p><b>병합</b>은 새 기록은 추가하고, 같은 기록은 더 최근에 고친 쪽으로 맞춰요. 파일 이름은 바꿔도 괜찮아요.<br><b>덮어쓰기</b>는 지금 기록을 모두 지우고 파일 기록으로 바꿔요.</p>' +
        '<div class="sheet-actions"><button type="button" class="btn ghost" data-cancel>취소</button>' +
        '<button type="button" class="btn quiet" data-over>덮어쓰기</button>' +
        '<button type="button" class="btn" data-merge>병합</button></div>',
      onMount: function (body) {
        var done = function () { closeSheet(); render(); updateNavCount(); };
        /* 1.3.21: 큐티 쓰는 화면을 열어 둔 채 불러오면, 화면을 다시 그릴 때 열려 있던 옛 글이
           방금 불러온 기록을 다시 덮었어요. 불러오기 전에 지금 글을 먼저 저장하고 화면과의 연결을 끊어요. */
        var releaseEditor = function () { flushEditing(); state.editing = null; };
        $('[data-cancel]', body).addEventListener('click', closeSheet);
        $('[data-merge]', body).addEventListener('click', function () {
          releaseEditor();
          /* 1.3.20: 같은 기록이 이미 있으면 더 최근에 고친 쪽을 남기고, 몇 개를 추가·고쳤는지 모두 알려 줘요.
             (전에는 '새 기록'만 세어서, 이미 있던 기록을 고쳐도 '0개'로 보였어요.) */
          var byId = {};
          state.notes.forEach(function (n) { byId[n.id] = n; });
          var added = 0, updated = 0, same = 0, keptNewer = 0;
          var FIELDS = ['date', 'title', 'passage', 'passageBody', 'observation', 'summary', 'reflection', 'application', 'prayer', 'thoughtNote', 'sermonId'];
          incoming.forEach(function (n) {
            var cur = byId[n.id];
            if (!cur) { state.notes.push(n); byId[n.id] = n; added++; return; }
            var differs = FIELDS.some(function (k) { return String(cur[k] || '') !== String(n[k] || ''); });
            if (!differs) { same++; return; }
            if (String(cur.updatedAt || '') > String(n.updatedAt || '')) { keptNewer++; return; }
            Object.keys(n).forEach(function (k) { cur[k] = n[k]; });
            updated++;
          });
          persist(); done();
          var parts = [];
          if (added) parts.push('새 기록 ' + added + '개 추가');
          if (updated) parts.push('기록 ' + updated + '개 내용 바꿈');
          if (same) parts.push(same + '개는 이미 같아요');
          if (keptNewer) parts.push(keptNewer + '개는 이 기기 것이 더 최근이라 그대로 둠');
          toast('불러왔어요. ' + (parts.join(' · ') || '바뀐 기록이 없어요') + '.', 5200);
        });
        $('[data-over]', body).addEventListener('click', function () {
          confirmSheet({ title: '정말 덮어쓸까요?', message: '지금 이 기기의 큐티 ' + state.notes.length + '개가 지워지고 파일의 기록 ' + incoming.length + '개로 바뀝니다.', okLabel: '덮어쓰기', danger: true })
            .then(function (ok) {
              if (!ok) return;
              releaseEditor();
              state.notes = incoming.slice();
              persist(); done();
              toast('파일 기록으로 바꿨어요.', 3200);
            });
        });
      }
    });
  }

  /* ---- 이전 버전(IndexedDB) 기록 ---- */
  function openLegacyDB() {
    return new Promise(function (resolve) {
      if (!('indexedDB' in window)) return resolve(null);
      var req;
      try { req = indexedDB.open('malssumdaero_qt_life'); } catch (e) { return resolve(null); }
      var settled = false;
      req.onupgradeneeded = function () {
        // DB가 없다는 뜻이므로 새로 만들지 않고 취소합니다.
        try { req.transaction.abort(); } catch (e) {}
      };
      req.onsuccess = function () {
        if (settled) return;
        settled = true;
        var db = req.result;
        if (!db.objectStoreNames.contains('qtNotes')) { db.close(); return resolve(null); }
        resolve(db);
      };
      req.onerror = function () { if (!settled) { settled = true; resolve(null); } };
      req.onblocked = function () { if (!settled) { settled = true; resolve(null); } };
      setTimeout(function () { if (!settled) { settled = true; resolve(null); } }, 2500);
    });
  }

  function readLegacyNotes(db) {
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction('qtNotes', 'readonly');
        var rq = tx.objectStore('qtNotes').getAll();
        rq.onsuccess = function () { resolve(Array.isArray(rq.result) ? rq.result : []); };
        rq.onerror = function () { resolve([]); };
      } catch (e) { resolve([]); }
    });
  }

  function importLegacyRecords(manual) {
    return openLegacyDB().then(function (db) {
      if (!db) {
        state.prefs.legacyCheckedAt = nowISO();
        persist();
        return 0;
      }
      return readLegacyNotes(db).then(function (rows) {
        try { db.close(); } catch (e) {}
        var added = 0;
        var dismissed = state.prefs.legacyDeleted || {};
        var skipped = 0;
        rows.forEach(function (r) {
          if (!r) return;
          var id = 'legacy-' + (r.id || uid());
          if (state.notes.some(function (n) { return n.id === id; }) || dismissed[id]) { skipped++; return; }
          var n = fromLegacyQtNote(r, id);
          if (isEmptyNote(n)) return;
          state.notes.push(n);
          added++;
        });
        if (added) { persist(); updateNavCount(); }
        state.prefs.legacyCheckedAt = nowISO();
        persist();
        if (manual) {
          if (added) { render(); toast('이전 버전 큐티 ' + added + '개를 가져왔어요.', 3600); }
          else if (skipped) toast('이미 모두 가져온 기록이에요.');
          else toast('가져올 이전 기록이 없어요.');
        }
        return added;
      });
    }).catch(function (e) {
      console.warn('이전 기록을 가져오지 못했어요', e);
      if (manual) toast('이전 기록을 가져오지 못했어요. 브라우저 저장 공간을 확인해 주세요.', 4200);
      return 0;
    });
  }

  /* ================= 내보내기 ================= */
  function shareOrDownload(blob, name, title) {
    var file = null;
    try { file = new File([blob], name, { type: blob.type }); } catch (e) { file = null; }
    var canShare = false;
    try {
      canShare = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
    } catch (e) { canShare = false; }
    if (canShare) {
      return navigator.share({ files: [file], title: title || name }).then(function () {
        toast('공유 창을 열었어요. 보낼 곳을 골라 주세요.');
      }).catch(function (err) {
        if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) {
          toast('공유를 취소했어요.');
          return;
        }
        downloadBlob(blob, name);
        toast('공유를 열지 못해 파일로 저장했어요. 다운로드 폴더를 확인해 주세요.', 4200);
      });
    }
    downloadBlob(blob, name);
    toast('이 브라우저는 공유 창을 지원하지 않아 파일로 저장했어요.', 4200);
    return Promise.resolve();
  }

  /* ================= 글로 바로 공유 (1.8.0) =================
     파일을 만들지 않고 큐티를 글 그대로 보내요. 공유 창은 누른 그 순간에 열려야 해서 기다리는 일 없이 바로 불러요. */
  function shareNoteText(note, sermon) {
    var text;
    try { text = QTExport.text(note, sermon, getAuthor()); }
    catch (e) { toast('먼저 큐티 내용을 적어 주세요.'); return; }
    var data = { text: text };
    var canShare = false;
    try { canShare = !!navigator.share && (!navigator.canShare || navigator.canShare(data)); } catch (e) { canShare = false; }
    if (!canShare) { copyNoteText(text, '이 브라우저는 공유 창을 지원하지 않아 큐티를 복사했어요. 보낼 곳에 붙여넣어 주세요.'); return; }
    navigator.share(data).catch(function (err) {
      if (err && err.name === 'AbortError') { toast('공유를 취소했어요.'); return; }
      if (err && err.name === 'InvalidStateError') return;   // 공유 창이 이미 열려 있어요
      copyNoteText(text, '공유 창을 열지 못해 큐티를 복사했어요. 보낼 곳에 붙여넣어 주세요.');
    });
  }
  function copyNoteText(text, okMsg) {
    var copied;
    try { copied = navigator.clipboard.writeText(text).then(function () { return true; }, function () { return copyFallbackText(text); }); }
    catch (e) { copied = Promise.resolve(copyFallbackText(text)); }
    copied.then(function (ok) {
      if (ok) { toast(okMsg, 5000); return; }
      openSheet({
        eyebrow: '',
        title: '큐티 글 복사',
        body: '<p style="margin-top:0">저절로 복사하지 못했어요. 아래 글을 길게 눌러 복사한 뒤 보낼 곳에 붙여넣어 주세요.</p>' +
          '<textarea class="share-text" readonly rows="10" aria-label="공유할 큐티 글">' + esc(text) + '</textarea>'
      });
    });
  }
  function copyFallbackText(text) {
    var before = document.activeElement;
    var box = document.createElement('textarea');
    box.value = text;
    box.readOnly = true;
    box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px';
    document.body.appendChild(box);
    var ok = false;
    try { box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch (e) {}
    box.remove();
    if (before && before.focus) { try { before.focus({ preventScroll: true }); } catch (e) {} }
    return ok;
  }

  /* ================= 내 이름 (1.3.2) =================
     큐티를 저장·공유할 때 파일에 '작성 · 이름'으로 들어가요. 이 기기에만 저장돼요. */
  function getAuthor() { return String(state.prefs.author || '').trim(); }
  function setAuthor(v) {
    state.prefs.author = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    persist();
  }
  function askAuthor(fromExport) {
    openSheet({
      eyebrow: '',
      title: '이름을 알려 주세요',
      body: '<p style="margin-top:0">큐티를 저장하거나 공유할 때 파일에 <b>‘작성 · 이름’</b>으로 들어가요. 누가 쓴 큐티인지 보여서 나누기 좋아요.</p>' +
        '<input id="askAuthorInput" class="author-input wide" type="text" maxlength="20" placeholder="예: 11기 홍길동" value="' + esc(getAuthor()) + '" autocomplete="name">' +
        '<p class="export-note">이 기기에만 저장되고, 설정 → 내 이름에서 언제든 바꿀 수 있어요.</p>' +
        '<div class="sheet-actions"><button type="button" class="btn quiet" data-later>나중에</button>' +
        '<button type="button" class="btn" data-save-author>저장</button></div>',
      onMount: function (body) {
        var input = $('#askAuthorInput', body);
        var save = function () {
          if (!input.value.trim()) { input.focus(); toast('이름을 적어 주세요.'); return; }
          setAuthor(input.value);
          closeSheet();
          toast(fromExport ? '이름을 저장했어요. 다시 저장·공유를 눌러 주세요.' : '이름을 저장했어요.');
        };
        $('[data-save-author]', body).addEventListener('click', save);
        $('[data-later]', body).addEventListener('click', closeSheet);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
      }
    });
  }
  /* 처음 들어오면 한 번만 물어봐요. 다른 창이 떠 있으면 닫힐 때까지 기다려요. */
  function maybeAskAuthor() {
    if (getAuthor() || state.prefs.authorAsked) return;
    var tries = 0;
    (function wait() {
      var dlg = $('#sheet'), focus = $('#focusDialog');
      if ((dlg && dlg.open) || (focus && focus.open)) {
        if (++tries < 40) setTimeout(wait, 1500);
        return;
      }
      state.prefs.authorAsked = true;
      persist();
      askAuthor(false);
    })();
  }

  /* ================= 앱 아이콘 바뀜 안내 (1.3.15, 2026 크리스마스) =================
     앱에 들어오면 한 번만 알려 줘요. 웹 앱은 홈 화면 아이콘을 직접 바꿀 수 없어서
     안드로이드는 저절로, 아이폰은 다시 추가해야 바뀐다고 안내해요. */
  var ICON_NOTICE = 'church-xmas-2026';
  function isIOS() {
    var ua = navigator.userAgent || '';
    return /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }
  function showIconNotice() {
    var ios = isIOS();
    var how = ios
      ? '<p style="margin:0 0 6px"><b>아이폰</b>은 이미 홈 화면에 있는 아이콘이 그대로예요. 바꾸려면 아래 순서로 해 주세요.</p>' +
        '<ol class="icon-steps"><li><b>설정 → JSON 백업 저장</b>으로 큐티를 먼저 저장 (꼭!)</li>' +
        '<li>홈 화면에서 큐티노트 아이콘을 길게 눌러 지우기</li>' +
        '<li>사파리에서 다시 열고 <b>공유 → 홈 화면에 추가</b></li>' +
        '<li>설정 → JSON 백업 불러오기</li></ol>' +
        '<p class="export-note">아이폰은 홈 화면 앱을 지우면 그 안의 큐티도 지워질 수 있어서, 백업이 먼저예요. 안 바꿔도 앱은 그대로 잘 돼요.</p>'
      : '<p style="margin:0 0 6px"><b>안드로이드</b>는 홈 화면 아이콘이 며칠 안에 저절로 바뀌어요. 따로 할 일은 없어요.</p>' +
        '<p class="export-note">아이폰은 홈 화면에 다시 추가해야 바뀌어요(백업 먼저).</p>';
    openSheet({
      eyebrow: '성탄 인사',
      title: '앱 아이콘이 바뀌었어요',
      body: '<div class="icon-notice"><img src="./icon-192.png?v=1.3.16" alt="새 크리스마스 아이콘" width="96" height="96"></div>' +
        '<p style="margin-top:0;text-align:center">세종월드교회를 그린 <b>파란 크리스마스 아이콘</b>이에요.</p>' + how +
        '<div class="sheet-actions">' + (ios ? '<button type="button" class="btn quiet" data-icon-backup>백업하러 가기</button>' : '') +
        '<button type="button" class="btn" data-icon-ok>확인</button></div>',
      onMount: function (body) {
        $('[data-icon-ok]', body).addEventListener('click', closeSheet);
        var b = $('[data-icon-backup]', body);
        if (b) b.addEventListener('click', function () { closeSheet(); setTimeout(openSettings, 250); });
      }
    });
  }
  /* 다른 창(이름 묻기 등)이 떠 있으면 닫힐 때까지 기다렸다가 한 번만 보여 줘요. */
  function maybeShowIconNotice() {
    if (state.prefs.iconNotice === ICON_NOTICE) return;
    var tries = 0;
    (function wait() {
      var dlg = $('#sheet'), focus = $('#focusDialog');
      if ((dlg && dlg.open) || (focus && focus.open) || (!getAuthor() && !state.prefs.authorAsked)) {
        if (++tries < 80) setTimeout(wait, 1500);
        return;
      }
      state.prefs.iconNotice = ICON_NOTICE;
      persist();
      showIconNotice();
    })();
  }

  function shareOrDownloadFiles(list, title) {
    if (list.length === 1) return shareOrDownload(list[0].blob, list[0].name, title);
    var files = null;
    try { files = list.map(function (f) { return new File([f.blob], f.name, { type: f.blob.type }); }); } catch (e) { files = null; }
    var canShare = false;
    try { canShare = !!(files && navigator.canShare && navigator.share && navigator.canShare({ files: files })); } catch (e) { canShare = false; }
    if (canShare) {
      return navigator.share({ files: files, title: title || list[0].name }).then(function () {
        toast('이미지 ' + list.length + '장을 공유 창에 담았어요. 보낼 곳을 골라 주세요.');
      }).catch(function (err) {
        if (err && (err.name === 'AbortError' || err.name === 'NotAllowedError')) { toast('공유를 취소했어요.'); return; }
        downloadFiles(list);
        toast('공유를 열지 못해 이미지 ' + list.length + '장을 파일로 저장했어요.', 4200);
      });
    }
    downloadFiles(list);
    toast('이 브라우저는 공유 창을 지원하지 않아 이미지 ' + list.length + '장을 파일로 저장했어요.', 4200);
    return Promise.resolve();
  }
  function downloadFiles(list) {
    list.forEach(function (f, i) { setTimeout(function () { downloadBlob(f.blob, f.name); }, i * 400); });
  }

  /* 1.3.4: 옵시디언 · 구글 문서로 보내기 (멀티노트와 같은 방식) */
  function sendToObsidian(note, sermon, say) {
    var md = QTExport.markdown(note, sermon, getAuthor());
    var base = 'obsidian://new?name=' + encodeURIComponent(md.name);
    // 1.3.7: 큐티 내용을 복사해 두고, 옵시디언이 '복사한 내용'으로 새 노트를 만들게 해요(길어도 잘려 나가지 않아요).
    var copied = (navigator.clipboard && navigator.clipboard.writeText)
      ? navigator.clipboard.writeText(md.text).then(function () { return true; }, function () { return false; })
      : Promise.resolve(false);
    copied.then(function (ok) {
      if (ok) {
        location.href = base + '&clipboard';
        say('옵시디언에 새 노트로 보냈어요. 옵시디언이 열리지 않으면 앱이 설치되어 있는지 확인해 주세요.');
        return;
      }
      var uri = base + '&content=' + encodeURIComponent(md.text);
      if (uri.length <= 7000) {
        location.href = uri;
        say('옵시디언에 새 노트로 보냈어요. 옵시디언이 열리지 않으면 앱이 설치되어 있는지 확인해 주세요.');
        return;
      }
      downloadBlob(new Blob([md.text], { type: 'text/markdown' }), md.name + '.md');
      say('내용을 복사하지 못해 .md 파일로 저장했어요. 옵시디언 보관함 폴더에 넣으면 노트로 보여요.');
    });
  }

  function sendToGoogleDocs(note, sermon, say) {
    // 휴대폰: Word 파일을 공유 창으로 보내요. 'Docs(구글 문서)'나 'Drive'를 고르면 구글 문서로 열려요.
    if (focusTapOn()) {
      var w = QTExport.word(note, sermon, getAuthor()), file = null;
      try { file = new File([w.blob], w.name, { type: w.blob.type || 'application/msword' }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        say('공유 목록에서 Docs(구글 문서) 또는 Drive를 골라 주세요. 목록에 없으면 ‘더 보기’를 눌러 보세요.');
        navigator.share({ files: [file], title: w.name }).catch(function (e) {
          if (e && e.name !== 'AbortError') say('공유 창을 열지 못했어요. ‘Word 저장’으로 받은 파일을 구글 문서 앱에서 열어 주세요.');
        });
        return;
      }
    }
    // PC: 서식 있는 내용을 복사하고 새 구글 문서를 열어요. 열린 문서에 붙여넣기만 하면 돼요.
    var h = QTExport.html(note, sermon, getAuthor());
    var copied;
    try {
      copied = navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([h.html], { type: 'text/html' }),
        'text/plain': new Blob([h.text], { type: 'text/plain' })
      })]).then(function () { return true; }, function () { return copyFallbackHtml(h.html); });
    } catch (e) { copied = Promise.resolve(copyFallbackHtml(h.html)); }
    var win = window.open('https://docs.new', '_blank');
    Promise.resolve(copied).then(function (ok) {
      var key = /Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘V' : 'Ctrl+V';
      say(ok ? '큐티를 복사했어요. 새로 열린 구글 문서에 ' + key + '로 붙여넣어 주세요.' + (win ? '' : ' (새 창이 막혔다면 docs.new 를 직접 열어 주세요)')
        : '복사하지 못했어요. ‘Word 저장’으로 받은 파일을 구글 드라이브에 올려 주세요.');
    });
  }

  function copyFallbackHtml(html) {
    var box = document.createElement('div');
    box.contentEditable = 'true';
    box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    box.innerHTML = html;
    document.body.appendChild(box);
    var range = document.createRange(); range.selectNodeContents(box);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    sel.removeAllRanges(); box.remove();
    return ok;
  }

  function openExportSheet(note, sermon) {
    var doc;
    try { doc = QTExport.docOf(note, sermon); }
    catch (e) { toast(e.message || '먼저 큐티 내용을 적어 주세요.'); return; }

    openSheet({
      eyebrow: '',
      title: '큐티 저장 · 공유',
      body: '<p class="export-doc">“' + esc(doc.title) + '” · ' + esc(fmtKo(note.date)) +
        (getAuthor() ? ' · 작성 ' + esc(getAuthor()) : '') + '</p>' +
        (getAuthor() ? '' : '<p class="author-hint">이름을 설정하면 파일에 ‘작성 · 이름’이 들어가요. <button type="button" class="link-btn" data-set-author>이름 설정</button></p>') +
        '<div class="export-section-label">' + ic('download') + '파일 저장</div>' +
        '<div class="export-grid">' +
        '<button type="button" class="btn quiet" data-act="pdf" data-share="0">PDF 저장</button>' +
        '<button type="button" class="btn quiet" data-act="word" data-share="0">Word 저장</button>' +
        '<button type="button" class="btn quiet" data-act="png" data-share="0">이미지 저장</button>' +
        '</div>' +
        '<div class="export-section-label">' + ic('share') + '바로 공유</div>' +
        '<div class="export-grid share-row">' +
        '<button type="button" class="btn share-btn" data-act="pdf" data-share="1">PDF 공유</button>' +
        '<button type="button" class="btn share-btn" data-act="word" data-share="1">Word 공유</button>' +
        '<button type="button" class="btn share-btn" data-act="png" data-share="1">이미지 공유</button>' +
        '</div>' +
        '<div class="export-section-label">' + ic('link') + '다른 앱으로</div>' +
        '<div class="export-grid apps-row">' +
        '<button type="button" class="btn quiet" data-app="obsidian">옵시디언</button>' +
        '<button type="button" class="btn quiet" data-app="gdocs">구글 문서</button>' +
        '</div>' +
        '<p class="export-note" data-app-status hidden></p>' +
        '<p class="export-note">한글이 깨지지 않도록 PDF·이미지는 글자를 그림으로 그려 만들고(서버 없이 이 기기에서), Word는 .doc 파일로 저장돼요. 공유 창이 없는 브라우저에서는 파일로 저장되고 안내가 떠요.</p>',
      onMount: function (body) {
        var setA = $('[data-set-author]', body);
        if (setA) setA.addEventListener('click', function () { askAuthor(true); });
        var appStatus = $('[data-app-status]', body);
        var say = function (msg) { if (appStatus) { appStatus.hidden = false; appStatus.textContent = msg; } toast(msg, 5000); };
        $$('[data-app]', body).forEach(function (btn) {
          btn.addEventListener('click', function () {
            try {
              if (btn.getAttribute('data-app') === 'obsidian') sendToObsidian(note, sermon, say);
              else sendToGoogleDocs(note, sermon, say);
            } catch (err) { say(err && err.message ? err.message : '보내지 못했어요.'); }
          });
        });
        $$('[data-act]', body).forEach(function (btn) {
          btn.addEventListener('click', function () {
            var kind = btn.getAttribute('data-act');
            var share = btn.getAttribute('data-share') === '1';
            var label = btn.textContent;
            btn.disabled = true;
            btn.setAttribute('aria-busy', 'true');
            btn.textContent = '만드는 중…';
            var restore = function () { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = label; };
            // 공유 시트는 클릭한 그 순간(사용자 제스처) 안에서 열려야 하므로 동기로 만듭니다.
            try {
              var out, who = getAuthor();
              if (kind === 'png') {
                out = QTExport.png(note, sermon, who);
                if (!out || !out.files || !out.files.length) throw new Error('이미지를 만들지 못했어요');
                if (share) { Promise.resolve(shareOrDownloadFiles(out.files, doc.title)).then(restore, restore); return; }
                downloadFiles(out.files);
                toast('이미지 ' + out.files.length + '장을 저장했어요. 사진·다운로드 폴더를 확인해 주세요.', 4000);
                restore();
                return;
              }
              if (kind === 'pdf') out = QTExport.pdf(note, sermon, who);
              else out = QTExport.word(note, sermon, who);
              if (!out || !out.blob) throw new Error('파일을 만들지 못했어요');
              if (share) {
                Promise.resolve(shareOrDownload(out.blob, out.name, doc.title)).then(restore, restore);
                return;
              }
              downloadBlob(out.blob, out.name);
              toast(kind === 'png' ? '이미지를 저장했어요. 사진·다운로드 폴더를 확인해 주세요.' : '파일을 저장했어요. 다운로드 폴더를 확인해 주세요.', 4000);
              restore();
            } catch (err) {
              toast(err && err.message ? err.message : '파일을 만들지 못했어요.', 4200);
              restore();
            }
          });
        });
      }
    });
  }

  /* ================= 전역 바인딩 ================= */
  function bindGlobal() {
    window.addEventListener('hashchange', onHashChange);
    var backBtn = $('#backBtn');
    if (backBtn) backBtn.addEventListener('click', goBack);

    document.addEventListener('click', function (e) {
      var bell = e.target.closest('[data-notify]');
      if (bell) { e.preventDefault(); openNotifications(); return; }
      var settings = e.target.closest('[data-settings]');
      if (settings) { e.preventDefault(); openSettings(); return; }
      if (e.target.closest('[data-submit-hub]')) { e.preventDefault(); openSubmitHub(); return; }
      var closeBtn = e.target.closest('[data-sheet-close]');
      if (closeBtn) { e.preventDefault(); closeSheet(); }
    });

    var dlg = $('#sheet');
    if (dlg) {
      dlg.addEventListener('close', function () {
        var cb = dlg._onClose;
        dlg._onClose = null;
        if (cb) cb();
      });
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) closeSheet();
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && dlg && dlg.open) { /* dialog가 스스로 닫고 close 이벤트 */ }
    });
  }

  /* 1.4.0 새 버전으로 바뀌면 한 번만 무엇이 바뀌었는지 알려 줘요 (처음 온 사람에게는 안 띄워요). */
  var UPDATE_NOTES = {
    '1.4.0': '새 버전 1.4.0 · 코드 하나로 다른 기기에서도 같은 큐티를 쓰는 ‘코드 보관함’이 생겼어요 (설정)',
    '1.4.1': '코드 하나로 다른 기기에서도 같은 큐티를 쓰는 ‘코드 보관함’이 생겼어요. 홈 공지에서 사용법을 보세요',
    '1.8.1': '나의 큐티에서 칸 어디를 눌러도 큐티가 바로 열려요',
    '1.8.0': '큐티 화면 위에 ‘공유’ 버튼이 생겼어요. 쓴 큐티를 카톡 같은 곳에 글로 바로 보내요',
    '1.7.0': '화면을 더 차분하게 다듬었어요. 큐티 쓰는 칸이 줄 노트가 됐어요. 기능은 그대로예요',
    '1.6.0': '접는 폰·태블릿·눕힌 화면에서도 보기 좋게 화면이 저절로 맞춰져요',
    '1.4.2': 'PC에서 쓰다가 휴대폰으로 이어 쓰는 ‘코드 보관함’이 생겼어요. 홈 공지에서 쉬운 사용법을 보세요'
  };
  function maybeShowUpdated() {
    var meta = document.querySelector('meta[name="qt-build"]');
    var build = meta ? meta.getAttribute('content') : '';
    if (!build) return;
    var last = state.prefs.lastBuild;
    var hadNotes = state.notes.some(function (n) { return !isEmptyNote(n); }) || state.prefs.authorAsked;
    if (last === build) return;
    state.prefs.lastBuild = build;
    persist(true);
    if (!hadNotes || !UPDATE_NOTES[build]) return;
    toast(UPDATE_NOTES[build], 6500);
  }

  /* 1.4.0 인터넷이 끊기면 아래에 알려 줘요. 큐티는 이 기기에 그대로 저장돼요. */
  function bootOffline() {
    var bar = document.createElement('div');
    bar.className = 'offline-bar';
    bar.setAttribute('role', 'status');
    bar.setAttribute('aria-live', 'polite');
    bar.innerHTML = '<div class="offline-bar-text"><strong>인터넷 연결이 끊겼어요</strong>쓰는 큐티는 이 기기에 저장돼요. 설교 영상·음성은 연결되면 다시 나와요.</div>' +
      '<button type="button">다시 확인</button>';
    document.body.appendChild(bar);
    var wasOff = false;
    function update() {
      var off = navigator.onLine === false;
      bar.classList.toggle('show', off);
      if (!off && wasOff) toast('인터넷이 다시 연결됐어요.');
      wasOff = off;
    }
    bar.querySelector('button').addEventListener('click', function () {
      if (navigator.onLine === false) toast('아직 연결되지 않았어요. 와이파이나 데이터를 확인해 주세요.', 3600);
      else { update(); if (state.route.name === 'sermons' && !state.sermons.length) render(); }
    });
    window.addEventListener('offline', update);
    window.addEventListener('online', function () { update(); if (state.route.name === 'sermons' && !state.sermons.length) render(); });
    update();
  }

  function boot() {
    loadStore();
    bootOffline();
    loadNotices();
    applyTheme();
    bindGlobal();
    wireFocus();
    keepReadingPlace($('#main'), '.home > :not(.sermon-grid), .sermon-card, .library > :not(.note-list), .note-row, .note-form section');
    updateBell();
    if (SUBMIT_ON) $('[data-submit-hub]').hidden = false;
    takePin();
    if (!location.hash) {
      try { history.replaceState(history.state, '', '#/sermons'); } catch (e) { location.hash = '#/sermons'; }
    }
    updateNavCount();
    backAt = trackHistory();
    render();
    bootVault();
    setTimeout(maybeShowUpdated, 2800);
    setTimeout(maybeAskAuthor, 900);
    setTimeout(maybeShowIconNotice, 1600);

    // 서비스워커가 푸시를 받으면 앱을 열어 둔 상태에서도 배지·토스트를 맞춥니다.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (ev) {
        var d = ev.data || {};
        if (d.type === 'qt-nav' && d.url) {
          try { var u = new URL(d.url); if (u.hash) location.hash = u.hash; } catch (e) {}
          return;
        }
        if (d.type !== 'qt-push' || !d.sermon) return;
        var s = d.sermon;
        notices.items.unshift({
          id: s.videoId, videoId: s.videoId, title: s.title, date: s.date,
          passage: s.passage || '', service: s.service || '설교', at: nowISO(), read: false
        });
        notices.items = notices.items.slice(0, 60);
        if (notices.known.indexOf(s.videoId) === -1) notices.known.unshift(s.videoId);
        notices.known = notices.known.slice(0, 400);
        saveNotices();
        updateBell();
      });
    }

    // 앱을 열어 둔 동안에도 새 설교를 5분마다 확인합니다(목록은 캐시 우회).
    setInterval(function () {
      if (document.hidden) return;
      loadSermons(true).catch(function () {});
    }, 300000);

    // 1.3.9: 이전 버전(v5.5) 기록 가져오기는 내렸어요. 이미 가져온 큐티는 그대로 있어요.
    if (false) {
      setTimeout(function () {
        importLegacyRecords(false).then(function (n) {
          if (n > 0) {
            toast('이전 버전에 저장한 큐티 ' + n + '개를 가져왔어요.', 4200);
            if (state.route.name === 'sermons' || state.route.name === 'notes') render();
          }
        });
      }, 1200);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
