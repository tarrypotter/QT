/* 예전 브라우저(크롬 105·사파리 16 이전)용 도우미.
   app.css는 칸 크기를 보고 모양을 바꾸는데(@container, cqh), 예전 태블릿 브라우저는 이 말을 몰라요.
   그런 브라우저에서만 app.css를 읽어, 칸 크기를 직접 재서 같은 규칙을 켜고 꺼요. 새 브라우저에서는 아무 일도 안 해요. */
(function () {
  'use strict';
  if (!window.ResizeObserver || !window.fetch || (window.CSS && CSS.supports && CSS.supports('font-size', '1cqw'))) return;
  var BOX = { script: '.script-panel', note: '#ws .note-panel', sheet: '.sheet-body', focus: '#focusDialog' };
  var UNIT = /(\d*\.?\d+)cq([hwib])/g;
  var parts = [], root = document.documentElement;

  function link() { return document.querySelector('link[rel="stylesheet"][href*="app.css"]'); }
  /* 맨 바깥 규칙만 차례로 나눠요 */
  function split(css) {
    var out = [], depth = 0, start = 0, head = '', q = '';
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (var i = 0; i < css.length; i++) {
      var c = css[i];
      if (q) { if (c === q && css[i - 1] !== '\\') q = ''; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === '{') { if (!depth++) { head = css.slice(start, i).trim(); start = i + 1; } }
      else if (c === '}') { if (!--depth) { out.push([head, css.slice(start, i)]); start = i + 1; } }
      else if (c === ';' && !depth) start = i + 1;
    }
    return out;
  }
  function px(text, name) {
    return text.replace(UNIT, function (_, n, u) { return 'calc(var(--cq-' + name + '-' + (u === 'h' || u === 'b' ? 'h' : 'w') + ', 0px) * ' + (n / 100) + ')'; });
  }
  function test(cond) {
    return new Function('w', 'h', 'return ' + cond.replace(/\((min|max)-(width|height):\s*([\d.]+)px\)/g, function (_, m, d, n) {
      return '(' + d[0] + (m === 'min' ? '>=' : '<=') + n + ')';
    }).replace(/\band\b/g, '&&').replace(/\bor\b/g, '||'));
  }
  function start(css) {
    var home = document.createDocumentFragment();
    split(css).forEach(function (r) {
      var head = r[0], m = /^@container\s+(\w+)\s+([\s\S]+)$/.exec(head), text, name = 'script';
      if (m) {
        if (!BOX[m[1]] || !/^[\s\d().:a-z-]+$/.test(m[2])) return;
        name = m[1]; text = px(r[1], name);
      } else if (head[0] !== '@' && /\dcqh/.test(r[1])) text = px(head + '{' + r[1] + '}', name);
      else return;
      var el = document.createElement('style');
      el.textContent = text;
      home.appendChild(el);
      if (m) { el.media = 'not all'; parts.push({ el: el, name: name, on: false, test: test(m[2]) }); }
    });
    document.head.appendChild(home);
    var seen = {}, ro = new ResizeObserver(measure);
    function measure() {
      Object.keys(BOX).forEach(function (name) {
        var el = document.querySelector(BOX[name]);
        if (el !== seen[name]) { if (seen[name]) ro.unobserve(seen[name]); if (el) ro.observe(el); seen[name] = el; }
        if (!el || !el.clientWidth) return;
        var cs = getComputedStyle(el);
        var w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        var h = el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        root.style.setProperty('--cq-' + name + '-w', w + 'px');
        root.style.setProperty('--cq-' + name + '-h', h + 'px');
        parts.forEach(function (p) {
          if (p.name !== name) return;
          var on = !!p.test(w, h);
          if (on !== p.on) { p.on = on; p.el.media = on ? 'all' : 'not all'; }
        });
      });
    }
    measure();
    if (window.MutationObserver) {
      var raf = 0;
      new MutationObserver(function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; measure(); }); })
        .observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden'] });
    }
  }
  var l = link();
  if (l) fetch(l.href).then(function (r) { return r.ok ? r.text() : ''; }).then(function (css) { if (css) start(css); }).catch(function () {});
})();
