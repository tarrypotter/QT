/* QT & Life · 2026 refit: streak, week strip, quick actions, PWA */
(function () {
  'use strict';
  var DAY = 86400000;
  function dstr(d) { return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); }

  var toastEl = document.createElement('div');
  toastEl.className = 'ux-toast';
  toastEl.style.cssText = 'position:fixed;left:50%;transform:translate(-50%,8px);bottom:calc(96px + env(safe-area-inset-bottom));z-index:300;background:#1e3a2d;color:#fff;border-radius:12px;padding:11px 16px;font-size:12.5px;font-weight:700;opacity:0;pointer-events:none;transition:.2s;max-width:calc(100vw - 32px);text-align:center';
  document.body.appendChild(toastEl);
  var tt = null;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.style.opacity = 1; toastEl.style.transform = 'translate(-50%,0)';
    clearTimeout(tt); tt = setTimeout(function () { toastEl.style.opacity = 0; toastEl.style.transform = 'translate(-50%,8px)'; }, 2200);
  }
  window.uxToast = toast;

  function weekStats(dates) {
    var set = {};
    dates.forEach(function (d) { if (d) set[d] = true; });
    var names = ['일', '월', '화', '수', '목', '금', '토'];
    var today = new Date();
    var streak = 0;
    var cursor = new Date(today.getTime());
    if (!set[dstr(cursor)]) cursor = new Date(cursor.getTime() - DAY);
    while (set[dstr(cursor)]) { streak++; cursor = new Date(cursor.getTime() - DAY); }
    var cells = '';
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getTime() - i * DAY);
      var k = dstr(d);
      var on = !!set[k];
      cells += '<div class="wk-day' + (on ? ' on' : '') + (i === 0 ? ' today' : '') + '"><span>' + names[d.getDay()] + '</span>' +
        '<i>' + (on ? '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>' : '') + '</i></div>';
    }
    var weekCount = 0;
    for (var j = 0; j < 7; j++) { if (set[dstr(new Date(today.getTime() - j * DAY))]) weekCount++; }
    return { streak: streak, cells: cells, weekCount: weekCount };
  }

  function enhanceHome() {
    if (typeof route !== 'undefined' && route !== 'home') return;
    var view = document.getElementById('view');
    if (!view) return;
    var hero = view.querySelector('.hero');
    if (!hero) return;

    if (typeof all !== 'function') return;
    all('qtNotes').then(function (notes) {
      var dates = (notes || []).filter(function (n) { return n && n.localDate; }).map(function (n) { return n.localDate; });
      if (route !== 'home') return;
      var v = document.getElementById('view');
      var h = v && v.querySelector('.hero');
      if (!h) return;
      var st = weekStats(dates);

      if (!h.querySelector('.hero-streak')) {
        var chip = document.createElement('span');
        chip.className = 'hero-streak';
        chip.innerHTML = '🔥 ' + st.streak + '일 연속';
        h.appendChild(chip);
      } else {
        h.querySelector('.hero-streak').innerHTML = '🔥 ' + st.streak + '일 연속';
      }

      var week = v.querySelector('.qt-week');
      var html = '<div class="wk-head"><strong>이번 주 큐티</strong><span>주 ' + st.weekCount + '일 · 연속 <b>' + st.streak + '일</b></span></div><div class="wk-row">' + st.cells + '</div>';
      if (week) week.innerHTML = html;
      else h.insertAdjacentHTML('afterend', '<div class="qt-week">' + html + '</div>');

      /* make the three counters actionable */
      var minis = v.querySelectorAll('.grid3 .mini');
      var acts = ['openQTEditor()', "navigate('presentation')", "navigate('reviewList')"];
      minis.forEach(function (m, i) {
        if (m.dataset.ux) return;
        m.dataset.ux = '1';
        m.setAttribute('role', 'button');
        m.setAttribute('tabindex', '0');
        m.style.cursor = 'pointer';
        m.onclick = function () { eval(acts[i]); };
        m.insertAdjacentHTML('beforeend', '<span style="display:block;margin-top:8px;font-size:11px;font-weight:750;color:var(--brand)">+ 바로가기</span>');
      });

      /* bring the latest QT notes above the evening review prompt */
      var heads = v.querySelectorAll('h2.section');
      var reviewHead = null;
      heads.forEach(function (h) { if (h.textContent.indexOf('저녁에 돌아보기') >= 0) reviewHead = h; });
      var recent = v.querySelector('#recentNotes');
      var recentCard = recent && recent.closest('.card');
      if (reviewHead && recentCard) {
        var reviewCard = reviewHead.nextElementSibling;
        recentCard.insertAdjacentElement('afterend', reviewHead);
        if (reviewCard) reviewHead.insertAdjacentElement('afterend', reviewCard);
      }

      if (!v.querySelector('.quick')) {
        var grid = v.querySelector('.grid3');
        var quick = document.createElement('div');
        quick.className = 'quick';
        quick.innerHTML =
          '<button class="qa" onclick="openQTEditor()"><span class="em">📖</span><span>큐티 쓰기<small>말씀 묵상 기록</small></span></button>' +
          '<button class="qa" onclick="navigate(\'reviewList\')"><span class="em">🌙</span><span>하루 돌아보기<small>저녁 점검</small></span></button>' +
          '<button class="qa" onclick="navigate(\'presentation\')"><span class="em">🗂️</span><span>발표 준비<small>나눔 자료</small></span></button>' +
          '<button class="qa" onclick="navigate(\'growth\')"><span class="em">📈</span><span>성장 기록<small>이번 달 흐름</small></span></button>';
        if (grid && grid.parentNode) grid.insertAdjacentElement('afterend', quick);
        else h.insertAdjacentElement('afterend', quick);
      }
    }).catch(function () {});
  }

  function enhanceTopbar() {
    var bar = document.querySelector('.app-topbar');
    if (!bar) return;
    bar.classList.toggle('scrolled', (window.scrollY || 0) > 4);
  }
  window.addEventListener('scroll', enhanceTopbar, { passive: true });

  /* PWA */
  function pwa() {
    var chip = document.createElement('div');
    chip.className = 'ux-chip';
    chip.innerHTML = '<span>오프라인 · 기록은 이 기기에 안전하게 저장돼요</span>';
    document.body.appendChild(chip);
    function net() { chip.classList.toggle('offline', !navigator.onLine); chip.classList.toggle('on', !navigator.onLine); }
    window.addEventListener('online', net); window.addEventListener('offline', net); net();

    if ('serviceWorker' in navigator) {
      (function register() {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
          try { reg.update(); } catch (e) {}
          function watch(w) {
            w.addEventListener('statechange', function () {
              if (w.state === 'installed' && navigator.serviceWorker.controller) toast('새 버전이 준비됐어요. 새로고침하면 적용됩니다.');
            });
          }
          if (reg.installing) watch(reg.installing);
          reg.addEventListener('updatefound', function () { if (reg.installing) watch(reg.installing); });
        }).catch(function (e) { console.warn('SW', e); });
      })();
    }

    var deferred = null, btn = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); deferred = e;
      if (btn) return;
      btn = document.createElement('button');
      btn.className = 'ux-install';
      btn.innerHTML = '⬇ 홈 화면에 추가';
      btn.addEventListener('click', function () {
        if (!deferred) return;
        deferred.prompt();
        deferred.userChoice.finally(function () { deferred = null; if (btn) { btn.remove(); btn = null; } });
      });
      document.body.appendChild(btn);
    });
    window.addEventListener('appinstalled', function () { if (btn) { btn.remove(); btn = null; } });
  }


  /* ---------- global search ---------- */
  var KINDS = [
    { kind: 'qt', store: 'qtNotes', label: '큐티', icon: '📖' },
    { kind: 'thoughts', store: 'thoughtNotes', label: '생각', icon: '💭' },
    { kind: 'presentation', store: 'presentations', label: '발표', icon: '🗂️' },
    { kind: 'questions', store: 'qtQuestions', label: '질문', icon: '❓' },
    { kind: 'review', store: 'reflections', label: '돌아보기', icon: '🌙' },
    { kind: 'practice', store: 'practiceGoals', label: '실천', icon: '✅' }
  ];
  function buildSearch() {
    var wrap = document.createElement('div');
    wrap.className = 'ux-sheet';
    wrap.innerHTML = '<div class="ux-panel" role="dialog" aria-modal="true" aria-label="전체 검색">' +
      '<div class="ux-row-input"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
      '<input id="ux-q" type="search" placeholder="큐티·생각·발표·질문 검색" autocomplete="off"><button class="ux-x" aria-label="닫기">✕</button></div>' +
      '<div class="ux-body" id="ux-res"><p class="ux-tip">기록한 모든 내용에서 찾습니다.</p></div></div>';
    document.body.appendChild(wrap);
    var input = wrap.querySelector('#ux-q'), body = wrap.querySelector('#ux-res');
    var cache = null, loadPromise = null;
    function load() {
      if (cache) return Promise.resolve(cache);
      if (!loadPromise) {
        loadPromise = Promise.all(KINDS.map(function (k) { return all(k.store).catch(function () { return []; }); })).then(function (pack) {
          cache = pack.map(function (rows, i) {
            return (rows || []).filter(function (r) { return r && r.id; }).map(function (r) {
              var title = r.title || r.passageRef || r.goal || r.question || '';
              var text = '';
              try { text = JSON.stringify(r.note || r.body || r.content || r).replace(/[{}"\[\]]/g, ' '); } catch (e) { text = ''; }
              return { kind: KINDS[i].kind, icon: KINDS[i].icon, label: KINDS[i].label, id: r.id, date: r.localDate || r.date || '', title: title || '제목 없음', text: text };
            });
          });
          return cache;
        }).catch(function () { return []; });
      }
      return loadPromise;
    }
    function renderHits(q) {
      var ql = q.trim().toLowerCase();
      if (!ql) { body.innerHTML = '<p class="ux-tip">기록한 모든 내용에서 찾습니다.</p>'; return; }
      load().then(function (groups) {
        var hits = [];
        groups.forEach(function (g) { g.forEach(function (r) {
          if ((r.title + ' ' + r.text + ' ' + r.date).toLowerCase().indexOf(ql) >= 0) hits.push(r);
        }); });
        hits.sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
        if (!hits.length) { body.innerHTML = '<p class="ux-tip">찾는 기록이 없어요.</p>'; return; }
        body.innerHTML = hits.slice(0, 40).map(function (r) {
          return '<button class="ux-hit" data-kind="' + r.kind + '" data-id="' + r.id + '"><span class="ic">' + r.icon + '</span>' +
            '<span class="tx"><strong>' + esc(r.title) + '</strong><small>' + r.label + (r.date ? ' · ' + r.date : '') + '</small></span><span class="go">›</span></button>';
        }).join('');
      });
    }
    input.addEventListener('input', function () { renderHits(input.value); });
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.closest('.ux-x')) { wrap.classList.remove('on'); return; }
      var hit = e.target.closest('.ux-hit');
      if (hit) { wrap.classList.remove('on'); chooseRecord(hit.dataset.kind, hit.dataset.id); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') wrap.classList.remove('on');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    });
    function open() { wrap.classList.add('on'); input.value = ''; renderHits(''); setTimeout(function () { input.focus(); }, 40); load(); }
    return open;
  }
  var searchOpen = buildSearch();
  function addSearchButton() {
    var actions = document.querySelector('.topbar-actions');
    if (!actions || actions.querySelector('.ux-search-btn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'topbar-action ux-search-btn';
    b.setAttribute('aria-label', '전체 검색');
    b.title = '전체 검색 (Ctrl/⌘ K)';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
    b.addEventListener('click', function () { searchOpen(); });
    actions.insertBefore(b, actions.firstChild);
  }

  var origRender = window.render;
  if (typeof origRender === 'function') {
    window.render = function () {
      var p = origRender.apply(this, arguments);
      Promise.resolve(p).then(function () {
        setTimeout(function () { try { enhanceHome(); enhanceTopbar(); addSearchButton(); } catch (e) {} }, 30);
      });
      return p;
    };
  }
  function boot() {
    try { enhanceHome(); enhanceTopbar(); addSearchButton(); } catch (e) {}
    pwa();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 200); });
  else setTimeout(boot, 200);
})();
