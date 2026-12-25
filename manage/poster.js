/* 통계를 그림 한 장으로 그려요(그림, PDF, 인쇄가 모두 이것을 써요). 숫자는 화면과 똑같이 stats.js에서 나와요. 큐티 글, 사진, 관리자만 보는 자취는 넣지 않아요. */
(function () {
  'use strict';
  var S = window.QTStats, W = 432, X = 24, K = 2.5;
  var LOOK = {
    night: { ink: '#e9ecf8', head: '#ffffff', soft: '#b6c0e2', faint: '#93a0cd', line: '#4a588f', strong: '#8794c6', hot: '#ffd676', bad: '#ffb39a', band: '#202b55', text: '"Gowun Batang",serif', title: '"Song Myung",serif', tw: 400, bold: 700, big: 30 },
    chart: { ink: '#20302b', head: '#1c5a47', soft: '#4f6b61', faint: '#62796f', line: '#9dc0b3', strong: '#1c5a47', hot: '#1c5a47', bad: '#b3372d', band: '#edf5f1', text: '"IBM Plex Sans KR",sans-serif', title: '"IBM Plex Sans KR",sans-serif', tw: 700, bold: 600, big: 27 }
  };
  function draw(r, m, look, tool) {
    var L = LOOK[look], night = look === 'night', c = document.createElement('canvas'), g = c.getContext('2d'), y = 0, dry = true, seed = 7;
    function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; } function J(a) { return (rnd() - .5) * a; }
    function font(px, w, title) { g.font = (w || 400) + ' ' + px + 'px ' + (title ? L.title : L.text); }
    function txt(s, x, yy, o) { o = o || {}; font(o.px || 14, o.title ? L.tw : o.bold ? L.bold : 400, o.title); g.fillStyle = o.color || L.ink; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = o.title ? -(o.px || 14) * .035 + 'px' : '0px'; g.fillText(s, x, yy, o.max); return g.measureText(s).width; }
    function rule(x1, y1, x2, y2, col, w) { g.strokeStyle = col; g.lineWidth = w || 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    function box(x, yy, w, h, col) { g.fillStyle = col; g.fillRect(x, yy, w, h); }
    /* 띄어쓰기에서 줄을 바꿔 쓰고, 다 쓴 다음의 높이만큼 내려가요. */
    function para(parts, px, col, lh) {
      var x = X; y += lh;
      parts.forEach(function (p) { String(p.t).split(/(?<= )/).forEach(function (w) { font(px, p.b ? L.bold : 400); if ('letterSpacing' in g) g.letterSpacing = '0px'; var n = g.measureText(w).width; if (x > X && x + g.measureText(w.trim()).width > W - X) { x = X; y += lh; } g.fillStyle = p.b ? L.ink : col; g.textAlign = 'left'; g.fillText(w, x, y); x += n; }); });
      y += lh * .35;
    }
    function scribble(x, yy, w, h, col, gap) {
      var a = J(.25) + .9, up = true; g.save(); g.globalAlpha = .92; g.strokeStyle = col; g.lineWidth = gap * .88; g.lineJoin = g.lineCap = 'round'; g.beginPath();
      for (var t = -h * a + 1 + rnd() * 2, first = true; t < w - 1; t += gap + J(gap * .35)) {
        var p = [[t, h - 1.2 + J(1.2)], [t + h * a, 1.2 + J(1.2)]].map(function (q, i, l) { var X0 = q[0], Y0 = q[1], o = l[1 - i], lim = X0 < 1.3 ? 1.3 : X0 > w - 1.3 ? w - 1.3 : X0; if (lim !== X0) Y0 += (o[1] - Y0) * (lim - X0) / (o[0] - X0); return [x + lim, yy + Y0]; });
        if (!up) p.reverse(); up = !up; if (first) { g.moveTo(p[0][0], p[0][1]); first = false; } else g.lineTo(p[0][0], p[0][1]); g.lineTo(p[1][0], p[1][1]);
      }
      g.stroke(); g.restore();
    }
    function win(k, x, yy, w, h, glow) {
      var rr = function () { g.beginPath(); if (g.roundRect) g.roundRect(x, yy, w, h, Math.min(2, w / 6)); else g.rect(x, yy, w, h); };
      if (k === 'o') {
        var f = g.createLinearGradient(0, yy, 0, yy + h); f.addColorStop(0, '#ffe9a6'); f.addColorStop(1, '#ffc655'); g.save(); g.shadowColor = 'rgba(255,196,86,.55)'; g.shadowBlur = (glow || 9) * K; g.fillStyle = f; rr(); g.fill(); g.restore();
        if (w > 6) { box(x + w / 2 - .5, yy, 1, h, '#c98a2b'); box(x, yy + h * .45 - .5, w, 1, '#c98a2b'); }
      } else { if (k === 'x') { g.fillStyle = '#18213f'; rr(); g.fill(); if (w > 6) { box(x + w / 2 - .4, yy, .8, h, '#46558d'); box(x, yy + h * .45 - .4, w, .8, '#46558d'); } } g.strokeStyle = '#46558d'; g.lineWidth = .8; rr(); g.stroke(); }
    }
    function hatch(x, yy, w, h) { for (var t = 3.5; t < h; t += 4) rule(x, yy + t, x + w, yy + t, '#dbe9e3', .8); }
    function cell(k, x, yy, w, h, pen, gap) { if (night) win(k, x, yy, w, h, w < 16 ? 5 : 9); else if (k === 'o') scribble(x, yy, w, h, pen, gap || 3); else if (k === '-') hatch(x, yy, w, h); }
    function head(title, sub) { y = 30; y += L.big; txt(title, X, y, { px: L.big, title: true, color: L.head }); y += 22; txt((m.dept ? m.dept + ', ' : '') + sub, X, y, { px: 13.5, color: L.soft }); y += 10; }
    function say(parts) { var x = X; y += 26; parts.forEach(function (p) { x += txt(p.t, x, y, { px: p.b ? 21 : 16, bold: p.b, color: p.b ? L.hot : L.ink }) + (p.b ? 1 : 0); }); y += 8; }
    function due(w) { y += 18; txt(w.closed ? '마감됨' + (w.due ? '  ' + S.clock(w.due) : '') : '진행 중  ' + S.clock(w.due) + ' 마감', X, y, { px: 13, color: w.closed ? L.soft : L.hot }); y += 5; }
    var groups = function (rows) { return rows.reduce(function (a, x) { if (a.indexOf(x.p.g) < 0) a.push(x.p.g); return a; }, []); };
    function cohortCell(gn, x, yy, h, w) { var u = gn.match(/^(\d+)(기|조|반|목장|셀|팀)$/), n = u ? u[1] : gn, col = night ? '#fff' : tool.pen(gn); if (night) txt(gn, x, yy + 21, { px: 18, title: true, color: col, max: w }); else { txt(n, x + w / 2, yy + 23, { px: 20, bold: true, color: col, align: 'center', max: w - 4 }); if (n !== gn) txt(u[2], x + w / 2, yy + 37, { px: 11, color: L.soft, align: 'center' }); } }
    /* 이름이 왼쪽에 있는 표. cols = [{w, h1, h2}], paint(row, col번호, x, y, w, h) */
    function table(rows, cols, rh, paint, foot) {
      var co = 40, nm = 72, x0 = X, tw = W - 2 * X, xs = [], x = x0 + co + nm, rest = tw - co - nm, sum = cols.reduce(function (a, k) { return a + k.w; }, 0), top = y + 14, hh = 42, gs = groups(rows);
      cols.forEach(function (k) { xs.push(x); x += k.w / sum * rest; }); xs.push(x);
      var end = top + hh + rows.length * rh + (foot ? 36 : 0);
      if (night) box(0, top - 4, W, end - top + 10, L.band); else { box(x0, top, tw, hh, L.band); if (foot) box(x0, end - 36, tw, 36, L.band); }
      var hc = night ? L.soft : L.head; txt('이름', x0 + co + 7, top + 26, { px: 13, color: hc });
      cols.forEach(function (k, i) { var cx = (xs[i] + xs[i + 1]) / 2; if (k.h2) { txt(k.h1, cx, top + 18, { px: 13, align: 'center', color: hc }); txt(k.h2, cx, top + 33, { px: 11, align: 'center', color: L.faint }); } else txt(k.h1, cx, top + 26, { px: 12.5, align: 'center', color: hc }); });
      y = top + hh;
      gs.forEach(function (gn) {
        var rs = rows.filter(function (q) { return q.p.g === gn; }), y0 = y;
        rs.forEach(function (q, ri) {
          if (!night && ri) rule(x0 + co, y, x0 + tw, y, L.line, .8);
          txt(q.p.show, x0 + co + 7, y + rh / 2 + 5, { px: 14, bold: true, max: nm - 10 });
          cols.forEach(function (_, i) { paint(q, i, xs[i], y, xs[i + 1] - xs[i], rh); }); y += rh;
        });
        rule(x0, y0, x0 + tw, y0, night ? L.line : L.strong, night ? 1 : 1.6); cohortCell(gn, x0, y0, y - y0, co);
      });
      rule(x0, y, x0 + tw, y, L.strong, night ? 1 : 1.6);
      if (foot) { txt('요일별 완료', x0 + (night ? 0 : 8), y + 23, { px: 13.5, bold: true, color: night ? L.head : L.head }); foot(xs, y + 23); y += 36; }
      if (!night) { xs.slice(0, -1).forEach(function (v) { rule(v, top, v, foot && v === xs[cols.length - 1] ? y - 36 : y, L.line, .8); }); rule(x0 + co, top, x0 + co, foot ? y - 36 : y, L.strong, 1.6); g.strokeStyle = L.strong; g.lineWidth = 1.6; g.strokeRect(x0, top, tw, y - top); }
      y += 14;
    }
    var VIEW = {
      week: function () {
        var w = S.week(m, r.ws, r.g), by = function (k) { return w.kind(k); }, a = w.days[0], b = w.days[w.days.length - 1], end = w.closed;
        head('주간 큐티 체크리스트', a ? S.long(a, true) + ' ~ ' + S.long(b) : S.long(r.ws, true) + ' 주'); if (!a) return; due(w);
        say(night ? [{ t: '창문 ' + w.d + '개 가운데 ' }, { t: w.n + '개', b: 1 }, { t: '에 불이 켜졌습니다' }] : [{ t: w.d + '칸 가운데 ' }, { t: w.n + '칸', b: 1 }, { t: '을 칠했습니다' }]);
        table(w.rows, w.days.map(function (d) { return { w: 44, h1: S.wd(d), h2: S.md(d) }; }).concat({ w: 38, h1: '횟수' }, { w: 62, h1: '구분' }), 31, function (q, i, x, yy, cw, rh) {
          if (i < w.days.length) { if (night) cell(q.marks[i], x + cw / 2 - 13, yy + 4.5, 26, 22, ''); else cell(q.marks[i], x, yy, cw, rh, tool.pen(q.p.g)); }
          else if (i === w.days.length) txt(q.d ? q.n + '/' + q.d : '', x + cw / 2, yy + 20, { px: 13, align: 'center' });
          else txt({ full: q.d + '회 완료', part: '일부 완료', zero: '미제출', go: '진행 중', wait: '아직', none: '' }[q.kind], x + cw / 2, yy + 20, { px: 12, align: 'center', color: q.kind === 'zero' ? L.bad : q.kind === 'part' ? L.ink : L.faint, bold: q.kind === 'part' || q.kind === 'zero' });
        }, function (xs, yy) { w.perDay.forEach(function (v, i) { txt(v + '명', (xs[i] + xs[i + 1]) / 2, yy, { px: 13, bold: true, align: 'center', color: L.head }); }); txt(w.n + '/' + w.d + '회', (xs[w.days.length] + W - X) / 2, yy, { px: 13.5, bold: true, align: 'center', color: L.hot }); });
        para([{ t: w.days.length + '회 모두 완료 ', b: 1 }, { t: by('full').length + '명' }], 13.5, L.ink, 21);
        if (end && by('part').length) para([{ t: '일부 완료 ', b: 1 }, { t: by('part').map(function (q) { return q.p.show + '\u00a0' + q.n + '회'; }).join(', ') }], 13.5, L.ink, 21);
        if (end && by('zero').length) para([{ t: '미제출 ', b: 1 }, { t: by('zero').map(function (q) { return q.p.show; }).join(', ') }], 13.5, L.ink, 21);
        para([{ t: (night ? '불 켜진 창은 완료, ' : '칠한 칸은 완료, ') + (end ? (night ? '꺼진 창은 미완료입니다. ' : '빈칸은 미완료입니다. ') : (night ? '테두리만 있는 창은 아직 마감 전입니다. ' : '줄무늬 칸은 아직 마감 전입니다. ')) + S.offLine(m, w) }], 12.5, L.soft, 20);
      },
      month: function () {
        var s = S.month(m, r.ym, r.g), ch = S.change(s, S.month(m, S.ymAdd(r.ym, -1), r.g)), nm = S.monthName(r.ym);
        head(nm + ' 큐티', r.ym.split('-')[0] + '년 ' + nm + (r.g ? ' ' + r.g : '')); if (!s.days.length || !s.rows.length) return;
        var bx = X; y += 62; if (s.d) { bx += txt(String(S.pct(s.n, s.d)), X, y, { px: 66, title: true, color: L.hot }); bx += txt('%', bx + 1, y, { px: 34, title: true, color: L.hot }) + 16; }
        txt(s.d ? (night ? s.d + '번 가운데 ' + s.n + '번 켜졌습니다' : s.d + '칸 가운데 ' + s.n + '칸을 칠했습니다') : '지금까지 ' + s.got + (night ? '번 켜졌습니다' : '칸을 칠했습니다'), bx, y - 24, { px: 16 });
        txt(!s.d ? (s.open ? '아직 마감한 주가 없습니다' : '집계를 시작하기 전입니다') : ch == null ? '지난달 기록은 아직 없습니다' : ch ? '지난달보다 ' + Math.abs(ch) + '%p ' + (ch > 0 ? '올랐습니다' : '내렸습니다') : '지난달과 같습니다', bx, y - 3, { px: 13.5, color: L.soft });
        var ph = Math.max(6, Math.min(15, 270 / s.rows.length)), h = ph * s.rows.length, gap = 12, cw = Math.min(32, (W - 2 * X - gap * (s.weeks.length - 1)) / s.days.length), x = X, y0 = y + 26, bottom = y0 + h + 8; if (night) { box(0, y0 + h * .5, W, h * .5 + 54, '#1b2549'); }
        s.weeks.forEach(function (w) {
          var sx = x;
          w.days.forEach(function (d) {
            var j = s.days.indexOf(d), on = s.rows.filter(function (q) { return q.marks[j] === 'o'; }), t = s.rows.filter(function (q) { return q.marks[j] !== '-'; }).length;
            if (night) box(x + .8, y0, cw - 1.6, h + 8, '#2a3768');
            for (var i = 0; i < s.rows.length; i++) { var yy = bottom - 3 - (i + 1) * ph, k = i < on.length ? 'o' : i < t ? 'x' : '-'; if (night) { if (k === 'o') win('o', x + 2.6, yy + .8, cw - 5.2, ph - 1.8, 3); else box(x + 2.6, yy + .8, cw - 5.2, ph - 1.8, k === 'x' ? '#18213f' : '#33427a'); } else { cell(k, x, yy, cw, ph, k === 'o' ? tool.pen(on[i].p.g) : '', 2.3); rule(x, yy, x + cw, yy, '#cfe1da', .6); } }
            if (!night) { g.strokeStyle = L.line; g.lineWidth = .8; g.strokeRect(x, bottom - 3 - h, cw, h); } x += cw;
          });
          var mid = (sx + x) / 2; txt(S.md(w.days[0]) + (w.days.length > 2 ? '~' + S.dd(w.days[w.days.length - 1]) : ''), mid, bottom + 16, { px: 11, align: 'center', color: L.soft }); txt(w.d ? S.pct(w.n, w.d) + '%' : w.closed ? '' : w.ws > m.today ? '예정' : '진행 중', mid, bottom + 32, { px: 13, bold: true, align: 'center' }); x += gap;
        });
        y = bottom + 46; if (s.open) para([{ t: '진행 중인 주는 마감한 뒤 완료율에 들어갑니다.' }], 12.5, L.soft, 18);
        y += 4; para([{ t: '모두 낸 사람 ', b: 1 }, { t: s.full.length ? s.full.map(function (q) { return q.p.show; }).join(', ') : '아직 없습니다.' }], 14, L.ink, 22);
        table(s.rows, s.weeks.map(function (w) { return { w: 40, h1: S.md(w.days[0]), h2: '~' + S.dd(w.days[w.days.length - 1]) }; }).concat({ w: 48, h1: '완료율' }), 27, function (q, i, x, yy, cw) {
          var t = i < q.weeks.length ? q.weeks[i] : null, full = t ? t.may && t.got === t.may : q.d && q.n === q.d, go = t && !s.weeks[i].closed;
          txt(t ? (t.may ? t.got + '/' + t.may : '') : q.d ? S.pct(q.n, q.d) + '%' : '', x + cw / 2, yy + 18, { px: 13, align: 'center', bold: full, color: full ? L.hot : go ? L.faint : t && t.may && !t.got ? L.bad : L.ink });
        });
      },
      cohort: function () {
        var co = S.cohorts(m, r.ym), nm = S.monthName(r.ym), best = S.joinNames(co.best.map(function (q) { return q.g; }));
        head(nm + ' ' + (m.unit || '기수') + '별 큐티', r.ym.split('-')[0] + '년 ' + nm); if (!co.list.length || !co.list[0].s.days.length) return;
        y += 34; txt(best ? best + (night ? ' 창이 가장 환했습니다' : S.iga(best) + ' 가장 많이 칠했습니다') : co.list[0].s.open ? '아직 마감한 주가 없습니다' : '집계를 시작하기 전입니다', X, y, { px: 21, title: true, color: night ? L.hot : L.head, max: W - 2 * X });
        var days = co.list[0].s.days, wk = days.map(function (d) { return S.weekStart(d, m.first); }), chg = function (q) { return q.change == null ? '' : '지난달' + (q.change ? '보다 ' + Math.abs(q.change) + '%p ' + (q.change > 0 ? '올랐어요' : '내렸어요') : '과 같아요'); };
        if (night) {
          y += 48; g.fillStyle = '#2a3768'; g.beginPath(); [[0, 150], [0, 128], [88, 86], [172, 86], [172, 60], [215, 6], [258, 60], [258, 86], [342, 86], [430, 128], [430, 150]].forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](p[0] * W / 430, y + p[1]); }); g.fill();
          g.save(); g.shadowColor = 'rgba(255,214,118,.8)'; g.shadowBlur = 8 * K; box(W / 2 - 1.7, y - 27, 3.4, 32, '#ffd676'); box(W / 2 - 8, y - 17.7, 16, 3.4, '#ffd676'); g.restore();
          var f = g.createLinearGradient(0, y + 72, 0, y + 118); f.addColorStop(0, '#ffe9a6'); f.addColorStop(1, '#ffc655'); g.save(); g.shadowColor = 'rgba(255,196,86,.6)'; g.shadowBlur = 9 * K; g.fillStyle = f; g.beginPath(); g.arc(W / 2, y + 86, 14, Math.PI, 0); g.lineTo(W / 2 + 14, y + 118); g.lineTo(W / 2 - 14, y + 118); g.fill(); g.restore(); box(W / 2 - .5, y + 72, 1, 46, '#c98a2b'); box(W / 2 - 14, y + 93, 28, 1, '#c98a2b');
          y += 150;
          co.list.slice().reverse().forEach(function (q) {
            var x0 = 112, aw = W - X - x0, wg = 4, n = days.length, wc = wk.filter(function (v, i) { return i && v !== wk[i - 1]; }).length, s0 = Math.min(18, (aw - wg * wc) / n), h = Math.max(74, q.s.rows.length * 18 + 22), top = co.best.indexOf(q) >= 0;
            box(0, y, W, h, '#2a3768'); box(0, y, W, 2, '#1b2549'); var my = y + h / 2; txt(q.g, X, my - 8, { px: 23, title: true, color: '#fff' }); txt(q.s.d ? S.pct(q.s.n, q.s.d) + '%' : '', X, my + 15, { px: top ? 21 : 16, bold: top, color: top ? L.hot : L.soft }); chg(q).split(/(?<=보다|과) /).forEach(function (t, i) { txt(t, X, my + 32 + i * 14, { px: 11, color: L.faint, max: 84 }); });
            q.s.rows.forEach(function (p, i) { var x = x0, yy = my - q.s.rows.length * 9 + i * 18 + 2; p.marks.forEach(function (k, j) { if (j && wk[j] !== wk[j - 1]) x += wg; win(k, x, yy, s0 - 3, 14, 5); x += s0; }); }); y += h;
          });
          box(0, y, W, 9, '#1b2549'); y += 14;
        } else co.list.slice().sort(function (a, b) { return a.rank - b.rank; }).forEach(function (q) {
          var cw = Math.min(24, (W - 2 * X) / days.length), top = co.best.indexOf(q) >= 0, pen = tool.pen(q.g), aw = cw * days.length; y += 60; var tx = X + txt(q.g, X, y, { px: 38, title: true, color: pen }) + 12;
          txt(q.s.d ? q.s.d + '칸 중 ' + q.s.n + '칸' : '지금까지 ' + q.s.got + '칸', tx, y - 17, { px: 12, color: L.soft }); txt(chg(q), tx, y - 1, { px: 12, color: L.soft }); var rt = q.s.d ? S.pct(q.s.n, q.s.d) + '%' : ''; var rw = txt(rt, W - X - 10, y - 1, { px: 29, bold: true, align: 'right' });
          if (top) { g.strokeStyle = pen; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.ellipse(W - X - 10 - rw / 2, y - 12, rw / 2 + 14, 21, -.05, -2.7, 3.35); g.stroke(); }
          y += 10; box(X, y, aw, cw * q.s.rows.length, '#fff');
          q.s.rows.forEach(function (p, i) { p.marks.forEach(function (k, j) { cell(k, X + j * cw, y + i * cw, cw, cw, pen, 2.5); }); if (i) rule(X, y + i * cw, X + aw, y + i * cw, L.line, .8); });
          for (var j = 1; j < days.length; j++) { var bold = wk[j] !== wk[j - 1]; rule(X + j * cw, y, X + j * cw, y + cw * q.s.rows.length, bold ? L.strong : L.line, bold ? 1.5 : .8); } g.strokeStyle = L.strong; g.lineWidth = 1.6; g.strokeRect(X, y, aw, cw * q.s.rows.length); y += cw * q.s.rows.length;
        });
        y += 6; para([{ t: (night ? '창문 하나가 큐티 한 번, 한 층이 한 ' + (m.unit || '기수') + '입니다. ' : '큐티 한 번에 한 칸입니다. ') + (m.unit || '기수') + '마다 사람 수가 달라 완료율로 비교했습니다.' + (co.list[0].s.open ? ' 진행 중인 주는 마감한 뒤 완료율에 들어갑니다.' : '') }], 12.5, L.soft, 20);
      },
      person: function () {
        var p = m.people.filter(function (x) { return x.id === r.pid; })[0], z = S.person(m, p, r.ym), nm = S.monthName(r.ym), pen = tool.pen(p.g), d = r.ym + '-01', end = S.monthEnd(r.ym), cw = (W - 2 * X) / 7;
        head(p.g + ' ' + p.show, r.ym.split('-')[0] + '년 ' + nm);
        say(z.t.d ? [{ t: nm + ' ' + z.t.d + '번 가운데 ' }, { t: z.t.n + '번', b: 1 }, { t: ' 냈습니다' }] : [{ t: nm + '에 지금까지 ' }, { t: z.t.got + '번', b: 1 }, { t: ' 냈습니다' }]);
        if (z.streak.now > 1) { y += 16; txt('지금까지 ' + z.streak.now + '번을 이어서 냈습니다', X, y, { px: 13.5, color: L.soft }); y += 4; }
        y += 16; var top = y; if (!night) box(X, y, cw * 7, 26, L.band); S.WD.forEach(function (w, i) { txt(i ? w : '주일', X + cw * (i + .5), y + 18, { px: 12.5, align: 'center', color: night ? L.soft : L.head }); }); y += 26; d = S.add(d, -S.dow(d));
        while (d <= end) { for (var i = 0; i < 7; i++, d = S.add(d, 1)) if (d.slice(0, 7) === r.ym) { var svc = S.has(m, d) || m.done[p.id] && m.done[p.id][d]; txt(String(S.dd(d)), X + cw * (i + .5), y + 15, { px: 12, align: 'center', color: svc ? L.ink : L.faint }); if (svc) { if (night) cell(S.mark(m, p, d), X + cw * (i + .5) - 15, y + 22, 30, 25); else cell(S.mark(m, p, d), X + cw * i, y + 20, cw, 34, pen); } } if (!night) rule(X, y, X + cw * 7, y, L.line, .8); y += 54; }
        if (!night) { for (var v = 1; v < 7; v++) rule(X + v * cw, top, X + v * cw, y, L.line, .8); g.strokeStyle = L.strong; g.lineWidth = 1.6; g.strokeRect(X, top, cw * 7, y - top); }
        y += 34; txt('여섯 달', X, y, { px: 17, title: true, color: L.head }); y += 8;
        z.past.forEach(function (q) { var sw = Math.min(13, 260 / Math.max(1, q.t.marks.length)); txt(S.monthName(q.ym), X, y + 21, { px: 13.5, bold: true }); q.t.marks.forEach(function (k, j) { cell(k, X + 46 + j * sw, y + 8, night ? sw - 2 : sw, 16, pen, 2.3); if (!night) { g.strokeStyle = L.line; g.lineWidth = .6; g.strokeRect(X + 46 + j * sw, y + 8, sw, 16); } }); txt(q.t.d ? q.t.n + '/' + q.t.d : q.t.got ? q.t.got + '번' : '', W - X, y + 21, { px: 13, align: 'right', color: L.soft }); y += 32; rule(X, y, W - X, y, L.line, .8); }); y += 6;
      }
    };
    function paint() { seed = 7; y = 0; g.setTransform(K, 0, 0, K, 0, 0); if (!dry) { var h = c.height / K, f = '#fdfefd'; if (night) { f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#141c3b'); f.addColorStop(.78, '#26335f'); f.addColorStop(1, '#3a4675'); } g.fillStyle = f; g.fillRect(0, 0, W, h); } VIEW[r.v](); y += 24; }
    var say0 = '가나다라 0123456789 큐티 ' + m.dept + m.all.map(function (p) { return p.label; }).join('') + main();
    function main() { return '주간체크리스트월별기수별개별년월일창문개가운데에불이켜졌습니다칸을칠했가장환많모두완료부미제출진행중마감됨이름횟구분요수목금토화여섯달지난보다올랐내렸같아요%~()/:.,번명회냈예정조반목장셀팀'; }
    return Promise.race([Promise.all([L.text, L.title].concat(L.text).map(function (f, i) { return document.fonts.load((i === 1 ? L.tw : i ? L.bold : 400) + ' 20px ' + f, say0); })), new Promise(function (ok) { setTimeout(ok, 6000); })]).catch(function () { }).then(function () {
      c.width = 10; c.height = 10; paint(); var h = Math.ceil(y); dry = false; c.width = W * K; c.height = h * K; paint(); return c;   // 먼저 한 번 재어 보고 그 높이로 그려요
    });
  }
  window.QTPoster = { draw: draw };
})();
