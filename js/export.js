/* 큐티노트 ver2 — 내보내기 (PDF / Word / 이미지)
   한글이 깨지지 않도록 PDF·이미지는 브라우저 캔버스로 그려 만들고,
   Word는 UTF-8 HTML 문서(.doc)로 만듭니다. */
window.QTExport = (function () {
  'use strict';

  var FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", "Helvetica Neue", sans-serif';
  var INK = '#212531';
  var MUTED = '#6a6e7c';
  var BRAND = '#213266';
  var LINE = '#dfe1e6';
  var PAPER = '#fbfaf6';

  var SECTIONS = [
    ['passageBody', '본문', '말씀 본문'],
    ['observation', '내용', '설교 내용과 깨달음'],
    ['summary', '요약', '말씀의 핵심'],
    ['reflection', '느낀점', '마음에 남은 것'],
    ['application', '적용점', '오늘의 행동'],
    ['prayer', '기도', '기도 제목'],
    ['thoughtNote', '생각노트', '더 생각해 볼 것']
  ];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dateLabel(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    return p[0] + '.' + p[1] + '.' + p[2];
  }

  function dateLongKo(iso) {
    if (!iso) return '';
    var p = String(iso).split('-').map(Number);
    if (p.length !== 3 || !p[0]) return iso;
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
    return p[0] + '년 ' + p[1] + '월 ' + p[2] + '일 (' + w + ')';
  }

  function clean(v) { return String(v == null ? '' : v).replace(/\r\n/g, '\n').trim(); }

  function docOf(note, sermon) {
    if (!note) throw new Error('내보낼 큐티가 없어요');
    var title = clean(note.title) || (sermon && clean(sermon.title)) || '오늘의 큐티';
    var secs = [];
    SECTIONS.forEach(function (s) {
      var body = clean(note[s[0]]);
      if (body) secs.push({ label: s[1], help: s[2], body: body });
    });
    if (!secs.length) throw new Error('먼저 큐티 내용을 적어 주세요');
    var meta = [];
    meta.push(dateLongKo(note.date));
    if (clean(note.passage)) meta.push(clean(note.passage));
    var linked = sermon ? [clean(sermon.title), clean(sermon.speaker)].filter(Boolean).join(' · ') : '';
    return {
      title: title,
      meta: meta.join('  ·  '),
      linked: linked,
      sections: secs,
      date: clean(note.date)
    };
  }

  /* ---------- text helpers ---------- */
  function font(ctx, size, weight) { ctx.font = (weight || 400) + ' ' + size + 'px ' + FONT; }

  function wrapText(ctx, text, maxWidth) {
    var out = [];
    String(text == null ? '' : text).split('\n').forEach(function (para) {
      if (!para.trim()) { out.push(''); return; }
      var line = '';
      var tokens = para.split(/(\s+)/);
      for (var i = 0; i < tokens.length; i++) {
        var tok = tokens[i];
        if (!tok) continue;
        var cand = line + tok;
        if (ctx.measureText(cand).width <= maxWidth || !line.trim()) {
          if (ctx.measureText(cand).width > maxWidth && !line.trim()) {
            // 한 단어가 폭을 넘는 경우 글자 단위로 자른다
            var chars = Array.from(tok);
            for (var c = 0; c < chars.length; c++) {
              if (ctx.measureText(line + chars[c]).width > maxWidth && line) {
                out.push(line); line = chars[c];
              } else line += chars[c];
            }
          } else line = cand;
        } else {
          out.push(line.replace(/\s+$/, ''));
          line = tok.replace(/^\s+/, '');
          if (ctx.measureText(line).width > maxWidth) {
            var cs = Array.from(line);
            line = '';
            for (var k = 0; k < cs.length; k++) {
              if (ctx.measureText(line + cs[k]).width > maxWidth && line) { out.push(line); line = cs[k]; }
              else line += cs[k];
            }
          }
        }
      }
      out.push(line.replace(/\s+$/, ''));
    });
    return out;
  }

  /* PDF용 A4 페이지(150dpi) */
  var PW = 1240, PH = 1754, PAD = 112;

  function renderPdfPages(doc) {
    var pages = [];
    var ctx = null;
    var y = 0;
    var pageIndex = 0;

    function newPage() {
      var c = document.createElement('canvas');
      c.width = PW; c.height = PH;
      var x = c.getContext('2d');
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, PW, PH);
      // 상단 얇은 브랜드 라인
      x.fillStyle = BRAND;
      x.fillRect(PAD, 58, 96, 8);
      font(x, 22, 700);
      x.fillStyle = MUTED;
      x.fillText('큐티노트 ver2', PAD + 112, 68);
      x.textAlign = 'right';
      x.fillText(dateLabel(doc.date), PW - PAD, 68);
      x.textAlign = 'left';
      pages.push(c);
      ctx = x;
      y = 130;
      pageIndex++;
    }

    function ensure(h) {
      if (y + h > PH - PAD - 30) newPage();
    }

    newPage();

    // 제목
    font(ctx, 52, 700);
    wrapText(ctx, doc.title, PW - PAD * 2).forEach(function (line) {
      ensure(72);
      ctx.fillStyle = INK;
      font(ctx, 52, 700);
      ctx.fillText(line, PAD, y + 46);
      y += 70;
    });

    // 날짜 · 구절
    y += 4;
    font(ctx, 27, 400);
    ctx.fillStyle = MUTED;
    wrapText(ctx, doc.meta, PW - PAD * 2).forEach(function (line) {
      ensure(42);
      font(ctx, 27, 400);
      ctx.fillStyle = MUTED;
      ctx.fillText(line, PAD, y + 26);
      y += 40;
    });
    if (doc.linked) {
      font(ctx, 23, 400);
      ctx.fillStyle = '#8b8f9a';
      wrapText(ctx, '설교 · ' + doc.linked, PW - PAD * 2).forEach(function (line) {
        ensure(36);
        font(ctx, 23, 400);
        ctx.fillStyle = '#8b8f9a';
        ctx.fillText(line, PAD, y + 22);
        y += 34;
      });
    }

    y += 26;
    ensure(10);
    ctx.fillStyle = LINE;
    ctx.fillRect(PAD, y, PW - PAD * 2, 2);
    y += 46;

    var bottom = PH - PAD - 30;
    var lineH = 46;

    function continuation(label, num) {
      font(ctx, 21, 700);
      ctx.fillStyle = '#8b8f9a';
      ctx.fillText(num + '  ' + label + ' · 이어서', PAD, y + 18);
      y += 38;
    }

    // 본문 섹션
    doc.sections.forEach(function (sec, i) {
      var lines;
      font(ctx, 27, 400);
      lines = wrapText(ctx, sec.body, PW - PAD * 2);

      // 제목과 첫 두 줄이 한 페이지에 들어가지 않으면 새 장에서 시작
      if (y + 56 + lineH * 2 > bottom) newPage();

      font(ctx, 27, 700);
      ctx.fillStyle = BRAND;
      var num = pad2(i + 1);
      ctx.fillText(num, PAD, y + 24);
      font(ctx, 31, 700);
      ctx.fillStyle = INK;
      ctx.fillText(sec.label, PAD + 56, y + 25);
      y += 56;

      for (var j = 0; j < lines.length; j++) {
        if (y + lineH > bottom) {
          newPage();
          continuation(sec.label, num);
        } else if (j > 0 && lines.length - j === 2 && y + lineH * 2 > bottom) {
          // 마지막 한 줄만 다음 장에 남지 않도록 두 줄을 함께 넘깁니다.
          newPage();
          continuation(sec.label, num);
        }
        font(ctx, 27, 400);
        ctx.fillStyle = '#2a2e3b';
        if (lines[j]) ctx.fillText(lines[j], PAD, y + 30);
        y += lineH;
      }
      y += 34;
    });

    // 바닥글
    pages.forEach(function (c, i) {
      var x = c.getContext('2d');
      x.fillStyle = LINE;
      x.fillRect(PAD, PH - 82, PW - PAD * 2, 1);
      font(x, 19, 400);
      x.fillStyle = '#8b8f9a';
      x.fillText('한 줄의 큐티가, 오늘의 삶을 바꿉니다.', PAD, PH - 50);
      x.textAlign = 'right';
      x.fillText((i + 1) + ' / ' + pages.length, PW - PAD, PH - 50);
      x.textAlign = 'left';
    });

    return pages;
  }

  function canvasToJpeg(canvas, quality) {
    var url = canvas.toDataURL('image/jpeg', quality || 0.92);
    var b64 = url.split(',')[1];
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function buildPdf(images) {
    var enc = new TextEncoder();
    var parts = [];
    var len = 0;
    function push(d) {
      var b = (typeof d === 'string') ? enc.encode(d) : d;
      parts.push(b); len += b.length;
    }
    push('%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n');
    var N = images.length;
    var total = 2 + 3 * N;
    var offsets = {};
    function obj(num) {
      offsets[num] = len;
      push(num + ' 0 obj\n');
      for (var i = 1; i < arguments.length; i++) push(arguments[i]);
      push('\nendobj\n');
    }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    var kids = [];
    for (var i = 0; i < N; i++) kids.push((3 + i * 3) + ' 0 R');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>');

    images.forEach(function (img, i) {
      var pn = 3 + i * 3, imn = 4 + i * 3, cn = 5 + i * 3;
      obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ' + imn + ' 0 R >> >> /Contents ' + cn + ' 0 R >>');
      obj(imn, '<< /Type /XObject /Subtype /Image /Width ' + img.w + ' /Height ' + img.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.data.length + ' >>\nstream\n',
        img.data, '\nendstream');
      var content = 'q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ';
      obj(cn, '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    });

    var xref = len;
    push('xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n');
    for (var n = 1; n <= total; n++) {
      push(String(offsets[n] || 0).padStart(10, '0') + ' 00000 n \n');
    }
    push('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');

    return new Blob(parts, { type: 'application/pdf' });
  }

  function pdfBlob(doc) {
    var pages = renderPdfPages(doc);
    var images = pages.map(function (c) {
      return { w: PW, h: PH, data: canvasToJpeg(c, 0.9) };
    });
    return buildPdf(images);
  }

  /* ---------- PNG (한 장) ---------- */
  function pngBlob(doc) {
    var W = 1000, PAD_X = 64;
    var contentW = W - PAD_X * 2;
    var measure = document.createElement('canvas').getContext('2d');

    // 높이 계산 (그리는 순서와 똑같이 계산해야 잘리지 않습니다)
    var y = 104;
    font(measure, 46, 700);
    y += wrapText(measure, doc.title, contentW).length * 62;
    y += 6;
    font(measure, 25, 400);
    y += wrapText(measure, doc.meta, contentW).length * 38;
    if (doc.linked) {
      font(measure, 22, 400);
      y += wrapText(measure, '설교 · ' + doc.linked, contentW).length * 34;
    }
    y += 24 + 44;
    doc.sections.forEach(function (sec) {
      y += 50;
      font(measure, 26, 400);
      y += wrapText(measure, sec.body, contentW).length * 44;
      y += 28;
    });
    y += 96;
    var H = Math.min(Math.max(Math.round(y), 600), 12000);

    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d', { alpha: false });
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16, 16, W - 32, H - 32);
    ctx.fillStyle = BRAND;
    ctx.fillRect(PAD_X, 52, 84, 7);
    font(ctx, 19, 700);
    ctx.fillStyle = MUTED;
    ctx.fillText('큐티노트 ver2', PAD_X + 98, 61);

    var cy = 104;
    font(ctx, 46, 700);
    wrapText(ctx, doc.title, contentW).forEach(function (line) {
      ctx.fillStyle = INK; font(ctx, 46, 700);
      ctx.fillText(line, PAD_X, cy + 40);
      cy += 62;
    });
    cy += 6;
    font(ctx, 25, 400);
    ctx.fillStyle = MUTED;
    wrapText(ctx, doc.meta, contentW).forEach(function (line) {
      ctx.fillStyle = MUTED; font(ctx, 25, 400);
      ctx.fillText(line, PAD_X, cy + 26);
      cy += 38;
    });
    if (doc.linked) {
      wrapText(ctx, '설교 · ' + doc.linked, contentW).forEach(function (line) {
        ctx.fillStyle = '#8b8f9a'; font(ctx, 22, 400);
        ctx.fillText(line, PAD_X, cy + 22);
        cy += 34;
      });
    }
    cy += 24;
    ctx.fillStyle = LINE;
    ctx.fillRect(PAD_X, cy, contentW, 2);
    cy += 44;

    doc.sections.forEach(function (sec, i) {
      ctx.fillStyle = BRAND; font(ctx, 24, 700);
      ctx.fillText(pad2(i + 1), PAD_X, cy + 20);
      ctx.fillStyle = INK; font(ctx, 29, 700);
      ctx.fillText(sec.label, PAD_X + 48, cy + 21);
      cy += 50;
      font(ctx, 26, 400);
      wrapText(ctx, sec.body, contentW).forEach(function (line) {
        ctx.fillStyle = '#2a2e3b'; font(ctx, 26, 400);
        if (line) ctx.fillText(line, PAD_X, cy + 28);
        cy += 44;
      });
      cy += 28;
    });

    ctx.fillStyle = LINE;
    ctx.fillRect(PAD_X, H - 62, contentW, 1);
    font(ctx, 18, 400);
    ctx.fillStyle = '#8b8f9a';
    ctx.fillText('한 줄의 큐티가, 오늘의 삶을 바꿉니다.', PAD_X, H - 34);
    ctx.textAlign = 'right';
    ctx.fillText(dateLabel(doc.date), W - PAD_X, H - 34);
    ctx.textAlign = 'left';

    // iOS 공유 시트는 클릭 직후(사용자 제스처 안)에 열려야 하므로 동기로 만듭니다.
    var url = c.toDataURL('image/png');
    var b64 = url.split(',')[1];
    var mime = (url.match(/^data:([^;]+)/) || [])[1] || 'image/png';
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /* ---------- Word (.doc, UTF-8) ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c];
    });
  }

  function wordBlob(doc) {
    var body = doc.sections.map(function (sec, i) {
      var paras = sec.body.split('\n').map(function (p) {
        return p.trim() ? '<p>' + esc(p).replace(/  +/g, ' &nbsp;') + '</p>' : '';
      }).join('');
      return '<div class="sec"><h2><span class="num">' + pad2(i + 1) + '</span>' + esc(sec.label) + '</h2>' + paras + '</div>';
    }).join('');

    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(doc.title) + '</title>' +
      '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom>' +
      '<w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->' +
      '<style>' +
      '@page{size:A4;margin:20mm 18mm}' +
      'body{font-family:"맑은 고딕","Malgun Gothic","Apple SD Gothic Neo",sans-serif;font-size:11pt;line-height:1.9;color:#212531}' +
      'h1{font-size:22pt;line-height:1.4;margin:0 0 8pt;font-weight:700}' +
      '.meta{font-size:10pt;color:#6a6e7c;margin:0 0 4pt}' +
      '.linked{font-size:9pt;color:#8b8f9a;margin:0 0 16pt}' +
      '.rule{border-top:1px solid #dfe1e6;margin:14pt 0 18pt}' +
      '.sec{margin:0 0 16pt}' +
      'h2{font-size:12pt;color:#213266;margin:0 0 6pt;font-weight:700}' +
      'h2 .num{color:#9a9da8;font-weight:400;margin-right:8pt}' +
      'p{margin:0 0 6pt}' +
      '.foot{border-top:1px solid #dfe1e6;margin-top:22pt;padding-top:8pt;font-size:8.5pt;color:#8b8f9a}' +
      '</style></head><body>' +
      '<h1>' + esc(doc.title) + '</h1>' +
      '<p class="meta">' + esc(doc.meta) + '</p>' +
      (doc.linked ? '<p class="linked">설교 · ' + esc(doc.linked) + '</p>' : '') +
      '<div class="rule"></div>' + body +
      '<div class="foot">한 줄의 큐티가, 오늘의 삶을 바꿉니다. · 세종월드교회 큐티노트 ver2</div>' +
      '</body></html>';

    return new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
  }

  function safeName(text) {
    return String(text || '').replace(/[\\/:*?"<>|#%&{}$!'@`+=\s]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  }

  function filename(note, sermon, ext) {
    var date = clean(note && note.date) || 'qt';
    var title = clean(note && note.title) || clean(sermon && sermon.title) || '큐티';
    return 'QT_' + date + '_' + (safeName(title) || 'note') + '.' + ext;
  }

  return {
    docOf: docOf,
    pdf: function (note, sermon) { return { blob: pdfBlob(docOf(note, sermon)), name: filename(note, sermon, 'pdf') }; },
    png: function (note, sermon) {
      return { blob: pngBlob(docOf(note, sermon)), name: filename(note, sermon, 'png') };
    },
    word: function (note, sermon) { return { blob: wordBlob(docOf(note, sermon)), name: filename(note, sermon, 'doc') }; },
    sections: SECTIONS
  };
})();
