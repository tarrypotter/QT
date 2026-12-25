/* 사진 줄이기, PDF를 쪽마다 사진으로 바꾸기, zip 묶기, 표 파일(CSV) 만들기, 저장·공유 */
(function () {
  'use strict';
  var EDGE = 1500, GOAL = 240 * 1024, MAX = 690000;

  /* 사진을 글씨가 읽힐 만큼만 줄여요. 새로 그려 담으니 찍은 곳(위치) 같은 정보는 남지 않아요. */
  function open(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return byTag(file); });
    return byTag(file);
  }
  function byTag(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); ok(im); };
      im.onerror = function () { URL.revokeObjectURL(u); var e = new Error('photo'); e.code = 'photo'; no(e); };
      im.src = u;
    });
  }
  /* less = {edge, goal}: 부서원이 올릴 때는 더 작게(모두가 매주 올려서 자리를 아껴요) */
  function shrink(file, turn, less) {
    var EDGE_ = less ? less.edge : EDGE, GOAL_ = less ? less.goal : GOAL, MAX_ = less ? 390000 : MAX;
    return open(file).then(function (im) {
      var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, EDGE_ / Math.max(w, h)), q = [.76, .66, .56, .46], i = 0;
      function go() {
        var a = Math.round(w * k), b = Math.round(h * k), side = turn % 2, c = document.createElement('canvas'), x = c.getContext('2d');
        c.width = side ? b : a; c.height = side ? a : b;
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
        x.translate(c.width / 2, c.height / 2); x.rotate(turn * Math.PI / 2); x.drawImage(im, -a / 2, -b / 2, a, b);
        return new Promise(function (ok, no) { c.toBlob(function (f) { f ? ok(f) : no(Object.assign(new Error('photo'), { code: 'photo' })); }, 'image/jpeg', q[i]); }).then(function (f) {
          if (f.size > GOAL_ && i < q.length - 1) { i++; return go(); }
          if (f.size > MAX_) { k *= .75; return go(); }
          var out = { w: c.width, h: c.height, blob: f }; c.width = c.height = 0;
          return f.arrayBuffer().then(function (buf) { out.bytes = new Uint8Array(buf); if (im.close) im.close(); return out; });
        });
      }
      return go();
    });
  }

  /* PDF를 쪽마다 사진(JPG)으로. 읽는 도구(pdf.js)는 PDF를 고른 때에만 받아 와요. most = 몇 쪽까지. {list, all: 전체 쪽수} */
  var tool = null, HERE = new URL('./vendor/', document.currentScript.src).href;
  function pages(file, most) {
    function bad(code) { return Object.assign(new Error(code), { code: code }); }
    tool = tool || import(HERE + 'pdf.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = HERE + 'pdf.worker.js'; return m; });
    return tool.catch(function () { tool = null; throw bad('net'); }).then(function (m) {
      return file.arrayBuffer().then(function (buf) { return m.getDocument({ data: buf, cMapUrl: HERE + 'cmaps/', cMapPacked: true, isEvalSupported: false }).promise; });
    }).then(function (doc) {
      var out = [], n = Math.min(most, doc.numPages), i = 1;
      function next() {
        if (i > n) { var all = doc.numPages; doc.destroy(); return { list: out, all: all }; }
        return doc.getPage(i++).then(function (pg) {
          var v = pg.getViewport({ scale: 1 }), c = document.createElement('canvas'); v = pg.getViewport({ scale: 1600 / Math.max(v.width, v.height) });
          c.width = Math.round(v.width); c.height = Math.round(v.height);
          return pg.render({ canvasContext: c.getContext('2d'), viewport: v, background: '#fff' }).promise.then(function () { return new Promise(function (ok, no) { c.toBlob(function (f) { c.width = c.height = 0; f ? ok(f) : no(bad('pdf')); }, 'image/jpeg', .92); }); });
        }).then(function (f) { out.push(f); return next(); });
      }
      return next();
    }).catch(function (e) { throw e.code === 'net' ? e : bad(e.name === 'PasswordException' ? 'lock' : 'pdf'); });
  }

  /* 압축 없이 묶는 zip (사진은 이미 줄어 있어요) */
  var T; function crc(b) {
    if (!T) { T = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xedb88320 : c >>> 1; T[i] = c; } }
    var v = -1; for (var j = 0; j < b.length; j++) v = T[(v ^ b[j]) & 255] ^ v >>> 8; return (v ^ -1) >>> 0;
  }
  function zip(list) {
    var enc = new TextEncoder(), parts = [], dir = [], pos = 0, d = new Date(), dt = (d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()), tm = d.getHours() << 11 | d.getMinutes() << 5;
    function head(sig, n) { var v = new DataView(new ArrayBuffer(n)); v.setUint32(0, sig, true); return v; }
    list.forEach(function (f) {
      var name = enc.encode(f.name), c = crc(f.bytes), h = head(0x04034b50, 30), e = head(0x02014b50, 46);
      [[h, 4], [e, 6]].forEach(function (x) { var v = x[0], o = x[1]; v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 6, tm, true); v.setUint16(o + 8, dt, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, f.bytes.length, true); v.setUint32(o + 18, f.bytes.length, true); v.setUint16(o + 22, name.length, true); });
      e.setUint16(4, 20, true); e.setUint32(42, pos, true);
      parts.push(h.buffer, name, f.bytes); dir.push(e.buffer, name); pos += 30 + name.length + f.bytes.length;
    });
    var size = dir.reduce(function (a, x) { return a + (x.byteLength || x.length); }, 0), end = head(0x06054b50, 22);
    end.setUint16(8, list.length, true); end.setUint16(10, list.length, true); end.setUint32(12, size, true); end.setUint32(16, pos, true);
    return new Blob(parts.concat(dir, [end.buffer]), { type: 'application/zip' });
  }

  /* 엑셀이 수식으로 읽을 수 있는 글(=, +, -, @로 시작)은 앞에 작은따옴표를 붙여 글로만 남겨요. */
  function cell(v) { var s = String(v == null ? '' : v).replace(/\r\n?/g, '\n'); if (/^[\s\u200b]*[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }
  function csv(rows) { return new Blob(['\ufeff' + rows.map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' }); }

  function save(blob, name) { var a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }
  /* 휴대폰이면 공유 창(사진첩에 저장·카톡), 아니면 내려받기 */
  function send(blob, name) {
    var f = null; try { f = new File([blob], name, { type: blob.type }); } catch (e) { }
    if (f && navigator.canShare && matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [f] })) {
      return navigator.share({ files: [f] }).then(function () { return 'share'; }, function (e) { if (e && e.name === 'AbortError') return 'cancel'; save(blob, name); return 'save'; });
    }
    save(blob, name); return Promise.resolve('save');
  }
  /* 그림 한 장을 그 크기 그대로 담은 PDF */
  function pdf(canvas) {
    return new Promise(function (ok) { canvas.toBlob(ok, 'image/jpeg', .93); }).then(function (b) { return b.arrayBuffer(); }).then(function (buf) {
      var img = new Uint8Array(buf), enc = new TextEncoder(), W = 595.28, H = Math.round(W * canvas.height / canvas.width * 100) / 100, parts = [], pos = 0, at = [];
      function put(x) { var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); pos += b.length; }
      function obj(i, x) { at[i] = pos; put(i + ' 0 obj\n' + x); }
      var draw = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /I Do Q';
      put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>\nendobj\n');
      obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Resources<</XObject<</I 5 0 R>>>>/Contents 4 0 R>>\nendobj\n');
      obj(4, '<</Length ' + draw.length + '>>stream\n' + draw + '\nendstream\nendobj\n');
      obj(5, '<</Type/XObject/Subtype/Image/Width ' + canvas.width + '/Height ' + canvas.height + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + img.length + '>>stream\n'); put(img); put('\nendstream\nendobj\n');
      var x = pos; put('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(function (i) { return ('000000000' + at[i]).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer<</Size 6/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
      return new Blob(parts, { type: 'application/pdf' });
    });
  }
  window.QTFiles = { shrink: shrink, pages: pages, zip: zip, csv: csv, save: save, send: send, pdf: pdf };
})();
