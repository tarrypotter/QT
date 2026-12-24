/* 눈 내리기 효과 (2026 크리스마스, 2027-01-06까지)
   화면 위에 덮는 그림판(canvas)만 쓰고, 누르기·스크롤은 그대로 아래로 지나가요(pointer-events:none).
   스크롤 코드는 건드리지 않아요. 설정에서 끌 수 있고, '움직임 줄이기'를 켠 기기는 처음부터 꺼져 있어요. */
(function () {
  'use strict';
  var KEY = 'qtlife.snow';
  var UNTIL = new Date(2027, 0, 7);           // 1월 6일까지
  var STYLE = 'soft';                    // 'soft'(ver2) | 'crystal'(멀티노트)
  if (new Date() >= UNTIL) { window.QTSnow = { on: function () { return false; }, set: function () {} }; return; }

  var canvas = null, ctx = null, flakes = [], raf = 0, last = 0, W = 0, H = 0, dpr = 1;
  function wanted() {
    var v = null; try { v = localStorage.getItem(KEY); } catch (e) {}
    if (v === 'on') return true;
    if (v === 'off') return false;
    return !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function makeFlake(top) {
    var crystal = STYLE === 'crystal' && Math.random() < 0.35;
    return {
      x: Math.random() * W, y: top ? Math.random() * H : -12,
      r: crystal ? 5 + Math.random() * 4 : (STYLE === 'soft' ? 1.2 + Math.random() * 2.6 : 1 + Math.random() * 2.2),
      vy: (STYLE === 'soft' ? 14 : 18) + Math.random() * 26,
      sway: 8 + Math.random() * 18, phase: Math.random() * 6.28, speed: 0.4 + Math.random() * 0.8,
      a: 0.45 + Math.random() * 0.5, crystal: crystal, rot: Math.random() * 6.28
    };
  }
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.round(Math.min(70, Math.max(26, W * H / 16000)));
    while (flakes.length < want) flakes.push(makeFlake(true));
    flakes.length = want;
  }
  function drawCrystal(f) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
    ctx.strokeStyle = 'rgba(255,255,255,' + f.a + ')'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (var k = 0; k < 3; k++) {
      var an = k * Math.PI / 3, dx = Math.cos(an) * f.r, dy = Math.sin(an) * f.r;
      ctx.moveTo(-dx, -dy); ctx.lineTo(dx, dy);
    }
    ctx.stroke(); ctx.restore();
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += f.speed * dt; f.y += f.vy * dt; f.rot += dt * 0.5;
      var x = f.x + Math.sin(f.phase) * f.sway;
      if (f.y > H + 12) { flakes[i] = makeFlake(false); continue; }
      if (f.crystal) { var ox = f.x; f.x = x; drawCrystal(f); f.x = ox; continue; }
      ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,255,' + f.a + ')';
      ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
  }
  function start() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'qt-snow'; canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9998;' +
      (STYLE === 'soft' ? 'filter:drop-shadow(0 0 1px rgba(120,140,190,.55));' : 'filter:drop-shadow(0 0 1px rgba(40,80,60,.5));');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d'); flakes = []; resize();
    window.addEventListener('resize', resize);
    last = 0; raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (!canvas) return;
    cancelAnimationFrame(raf); window.removeEventListener('resize', resize);
    canvas.remove(); canvas = null; ctx = null; flakes = [];
  }
  document.addEventListener('visibilitychange', function () {
    if (!canvas) return;
    if (document.hidden) { cancelAnimationFrame(raf); } else { last = 0; raf = requestAnimationFrame(frame); }
  });
  window.QTSnow = {
    on: function () { return !!canvas; },
    set: function (on) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {} if (on) start(); else stop(); }
  };
  function boot() { if (wanted()) start(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
