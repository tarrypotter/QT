/* 앱 모음과 같은 움직임: 고른 칸 뒤의 배경이 새 칸으로 미끄러지고(slide), 화면은 가는 쪽에서 살짝 밀려 들어와요(view).
   slide(살필 곳, [[칸을 담은 상자, 고른 칸, {x, y: 안쪽 여백, line: 밑줄 두께, pad: 글자 폭에 맞추기}]]). 상자를 다시 그려도 앞자리에서 이어져요. */
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function put(s, at, still) {
    s.style.transition = still || calm.matches ? 'none' : '';
    s.style.transform = 'translate(' + at[0] + 'px,' + at[1] + 'px)'; s.style.width = at[2] + 'px'; s.style.height = at[3] + 'px'; s.style.opacity = 1;
    s.fxAt = at.join();
  }
  function slide(root, rules) {
    if (!root || !window.MutationObserver) return;
    var live = {}, ro = window.ResizeObserver ? new ResizeObserver(function () { run(true); }) : null;
    function run(still) {
      var now = {};
      rules.forEach(function (r) {
        var o = r[2] || {}, boxes = r[0] ? root.querySelectorAll(r[0]) : [root];
        [].forEach.call(boxes, function (box) {
          var a = box.querySelector(r[1]), s = box.fxS && box.fxS.parentNode === box ? box.fxS : null;
          if (!a || !a.offsetWidth) { if (s) { s.style.opacity = 0; s.fxAt = ''; } return; }
          var x = (o.x || 0) + (o.pad ? parseFloat(getComputedStyle(a).paddingLeft) || 0 : 0), y = o.y || 0;
          var at = [a.offsetLeft + x, a.offsetTop + y, a.offsetWidth - 2 * x, a.offsetHeight - 2 * y];
          if (o.line) { at[1] = a.offsetTop + a.offsetHeight - o.line; at[3] = o.line; }
          var key = r[0] + [].map.call(box.querySelectorAll('a,button'), function (c) { return c.textContent.replace(/[\d\s]+/g, ''); }).join('|');
          now[key] = at;
          if (!s) {
            s = document.createElement('span'); s.className = 'fx-s'; s.setAttribute('aria-hidden', 'true');
            box.appendChild(s); box.fxS = s; box.classList.add('fx-on'); if (ro) ro.observe(box);
            put(s, live[key] || at, true);
          }
          if (s.fxAt === at.join()) return;
          var jump = still || !s.fxAt; if (!jump) s.getBoundingClientRect();
          put(s, at, jump);
        });
      });
      live = now;
    }
    new MutationObserver(function () { run(); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-current', 'aria-selected', 'aria-pressed'] });
    run(true);
  }
  function view(el, dir) {
    if (!el || !dir || calm.matches || !el.animate) return;
    el.animate([{ opacity: 0, transform: 'translateX(' + (dir > 0 ? 28 : -28) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' });
  }
  document.addEventListener('touchstart', function () {}, { passive: true });   // 아이폰에서도 누르는 동안의 모양이 보이게
  window.FX = { slide: slide, view: view };
})();
