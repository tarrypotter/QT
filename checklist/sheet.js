/* 공유하는 표. 그림(긴 한 장)과 PDF(A4)를 같은 붓으로 그려요. 언제나 흰 바탕이에요. */
(function(){
'use strict';
var Q=window.QC;
/* 인쇄한 보고서처럼: 먹색 글자, 얇은 줄, 여백. 색은 하나(point)만 가장 높은 값과 체크 표시에 아껴 써요.
   ink 글자와 굵은 줄, sub 주석, hair 구역을 나누는 줄, vert 표의 세로줄, bar 강조하지 않는 막대, track 막대 자리, tint 모두 낸 줄의 음영 */
var C={ink:'#191c1a',sub:'#69706b',paper:'#ffffff',point:'#1f4538',hair:'#d9ddd8',vert:'#eaedea',bar:'#c5cac5',track:'#f1f3f0',tint:'#eef1ee',miss:'#b3b9b4'};
/* 로고의 끈 세 가닥 */
var LOGO=['#567567','#a9bfb3','#2f453b'];
/* 선을 기수마다 하나씩 그을 때만 쓰는 색 */
var LINE=['#3a7359','#bd8f3c','#94473a','#5f86b8','#7d4f7c','#8c9444','#6b5644','#3f9aa0'];
var FF='"SUIT Variable","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/* 굵기 자리에 's'를 적으면 제목과 큰 숫자에 쓰는 굵은 글자. 자간을 좁혀요 */
function font(c,w,s){c.font=(w==='s'?800:w)+' '+s+'px '+FF;if('letterSpacing' in c)c.letterSpacing=(w==='s'?-s*.035:w>500?-s*.015:0).toFixed(2)+'px'}
function text(c,t,x,y,w,s,col,al){font(c,w,s);c.fillStyle=col;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function width(c,t,w,s){font(c,w,s);return c.measureText(t).width}
function fit(c,t,max,w,s){if(width(c,t,w,s)<=max)return t;while(t.length>1&&width(c,t+'…',w,s)>max)t=t.slice(0,-1);return t+'…'}
/* 숫자 폭 맞추기: 숫자마다 같은 너비의 자리에 놓아서, 위아래 줄의 자릿수가 딱 맞아요 */
function cells(c,t,w,s){font(c,w,s);if('letterSpacing' in c)c.letterSpacing='0px';var d=c.measureText('8').width*.985,W=0,a=(String(t).match(/\d|[^\d]+/g)||[]).map(function(q){var n=/\d/.test(q),z=c.measureText(q).width,o={t:q,x:W+(n?(d-z)/2:0)};W+=n?d:z;return o});return{a:a,w:W}}
function fig(c,t,x,y,w,s,col,al){var q=cells(c,t,w,s),x0=x-(al==='right'?q.w:al==='center'?q.w/2:0);c.fillStyle=col;c.textAlign='left';c.textBaseline='alphabetic';q.a.forEach(function(o){c.fillText(o.t,x0+o.x,y)});return q.w}
function figw(c,t,w,s){return cells(c,t,w,s).w}
function rule(c,x,y,w,col,h){c.fillStyle=col||C.hair;c.fillRect(x,y,w,h||1.5)}
function rgb(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){a=rgb(a);b=rgb(b);return'#'+a.map(function(x,i){return('0'+Math.round(x+(b[i]-x)*t).toString(16)).slice(-2)}).join('')}
/* 끈 모양은 로고에만 써요 */
function hang(c,x,y,w,h,col){var n=Math.min(w*.42,h*.5);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w/2,y+h-n);c.lineTo(x,y+h);c.closePath();c.fill()}
/* 머리: 왼쪽에 팀과 제목, 오른쪽에 큰 숫자 하나, 그 아래 나머지 수치 한 줄. 굵은 먹색 줄로 닫아요.
   o는 {dept,name,title,cap,big,line:[{l,v}],diff}. 줄이 끝나는 자리를 돌려줘요 */
function mast(c,o,x,W,k){var y=64*k,b=y+118*k,s=60*k,z=120*k,dw=o.dept?width(c,o.dept,700,25*k)+14*k:0,bw,q=24*k,cx=x,dot=' · ',n;
  if(o.dept)text(c,o.dept,x,y,700,25*k,C.ink);text(c,fit(c,o.name,W*.6-dw,400,25*k),x+dw,y,400,25*k,C.sub);text(c,o.cap,x+W,y,400,25*k,C.sub,'right');
  while((bw=width(c,o.big,'s',z))>W*.45)z-=2;text(c,o.big,x+W-bw,b,'s',z,C.ink);
  while(width(c,o.title,'s',s)>W-bw-44*k&&s>26*k)s-=1;text(c,o.title,x-s*.03,b,'s',s,C.ink);
  b+=56*k;n=o.line.reduce(function(a,r,i){return a+width(c,(i?dot:'')+r.l+' ',400,24*k)+width(c,r.v,600,24*k)},0)+(o.diff?width(c,o.diff,400,24*k)+30*k:0);if(n>W)q*=W/n;
  o.line.forEach(function(r,i){var t=(i?dot:'')+r.l+' ';text(c,t,cx,b,400,q,C.sub);cx+=width(c,t,400,q);text(c,r.v,cx,b,600,q,C.ink);cx+=width(c,r.v,600,q)});
  if(o.diff)text(c,o.diff,x+W,b,400,q,C.sub,'right');b+=30*k;rule(c,x,b,W,C.ink,2.5*k);return b+2.5*k}
/* 손으로 그은 듯 끝이 가늘어지는 체크 */
function tick(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x-s*.4,y+s*.02);c.quadraticCurveTo(x-s*.27,y-s*.06,x-s*.2,y-s*.02);c.quadraticCurveTo(x-s*.12,y+s*.1,x-s*.08,y+s*.2);c.quadraticCurveTo(x+s*.12,y-s*.2,x+s*.44,y-s*.42);c.quadraticCurveTo(x+s*.14,y-s*.04,x-s*.03,y+s*.38);c.quadraticCurveTo(x-s*.08,y+s*.44,x-s*.14,y+s*.38);c.quadraticCurveTo(x-s*.22,y+s*.16,x-s*.4,y+s*.02);c.closePath();c.fill()}
var GI={};
function dyes(S){var a=[],p=S.members.slice();S.weeks.forEach(function(w){p=p.concat(w.people)});GI={};a=Q.groups(p);a.forEach(function(g,i){GI[g]=g?i:a.length>1?-1:0})}
function di(g){g=g||'';if(GI[g]===undefined){var n=Object.keys(GI).length;GI[g]=g?n:n?-1:0}return GI[g]<0?-1:GI[g]%LINE.length}
function line(g){var i=di(g);return i<0?C.sub:LINE[i]}

/* 줄 묶기: 조가 있으면 조 이름도 한 줄 */
function rows(w){var o=[],g=null,any=w.people.some(function(m){return m.g});
  Q.order(w.people).forEach(function(m){if(any&&m.g!==g){g=m.g;o.push({h:g||'그 밖',g:g})}o.push({m:m,g:m.g})});return o}
/* n칸으로 나누기: 조 이름만 칸 끝에 남지 않게, 이어지는 칸 위에는 조 이름을 다시 */
function split(list,n){var out=[],i=0;for(var k=0;k<n;k++){var left=n-k,rest=list.length-i,take=Math.ceil(rest/left),a=list.slice(i,i+take);
    while(a.length&&a[a.length-1].h&&k<n-1)a.pop();i+=a.length;
    if(k&&a.length&&!a[0].h&&a[0].g!==undefined&&list[0].h)a.unshift({h:a[0].g||'그 밖',g:a[0].g});out.push(a)}
  return out.filter(function(a){return a.length})}

/* 표의 높이: 머리줄과 조 이름 줄은 낮아요 */
function high(list,rh,o){return o.ts*3.5+list.reduce(function(a,it){return a+(it.h!==undefined?rh*.8:rh)},0)}
function table(c,w,list,hd,x,y,W,rh,o){/* 표 한 칸. 가로줄로만 나누고 세로줄은 아주 옅게. 모두 낸 줄은 옅은 음영 */
  var n=hd.length,ts=o.ts,nw=o.nw,sw=ts*2.3,tw=(W-nw-sw)/n,tx=x+nw,sx=x+W-sw,ds=Math.min(ts*.92,tw*.5),st=Q.stats(w),hh=ts*3.5,X=!!w.closed,y0=y,H=high(list,rh,o),pd=ts*.3,sr=x+W-pd;
  var short=figw(c,'12.30',400,ds*.76)>tw-6,hw1=0;hd.forEach(function(h){hw1=Math.max(hw1,width(c,h.name,700,ds))});var hs=Math.max(ds*.68,Math.min(ds,ds*(tw-6)/hw1));
  /* 음영을 먼저 깔고 세로줄, 글자 차례로 */
  var yy=y+hh;list.forEach(function(it){if(it.h!==undefined){yy+=rh*.8;return}if(Q.got(w,it.m.id)===n){c.fillStyle=C.tint;c.fillRect(x,yy,W,rh)}hd.forEach(function(h,i){rule(c,tx+tw*i-.75,yy,1.5,C.vert,rh)});rule(c,sx-.75,yy,1.5,C.vert,rh);yy+=rh});
  text(c,'이름',x+pd,y+ts*1.2,400,ts*.8,C.sub);text(c,'합계',sr,y+ts*1.2,400,ts*.8,C.sub,'right');
  hd.forEach(function(h,i){var cx=tx+tw*(i+.5);text(c,fit(c,h.name,tw-2,700,hs),cx,y+ts*1.2,700,hs,C.ink,'center');fig(c,short?h.num:h.date,cx,y+ts*2.02,400,ds*.76,C.sub,'center');fig(c,st.by[h.id],cx,y+ts*3,600,Math.min(ts*.78,tw*.5),C.ink,'center')});
  text(c,'낸 사람',x+pd,y+ts*3,400,ts*.8,C.sub);fig(c,Q.stats(w).hit,sr,y+ts*3,600,ts*.78,C.ink,'right');
  y+=hh;rule(c,x,y-1.5,W,C.ink);
  list.forEach(function(it,j){
    if(it.h!==undefined){var g=w.people.filter(function(p){return(p.g||'')===(it.g||'')}),gs=Q.stats(w,g),h1=rh*.8,by=y+h1/2+ts*.42;text(c,it.h,x+pd,by,'s',ts*.88,C.ink);text(c,g.length+'명',x+pd+width(c,it.h,'s',ts*.88)+ts*.35,by,400,ts*.76,C.sub);fig(c,(window.QT.pct(gs.hit,gs.max)||0)+'%',sr,by,400,ts*.76,C.sub,'right');y+=h1;rule(c,x,y-1.5,W,C.hair);return}
    var m=it.m,k=Q.got(w,m.id),full=k===n,mid=y+rh/2;
    text(c,fit(c,m.n,nw-ts*.7,full?700:500,ts),x+pd,mid+ts*.36,full?700:500,ts,k?C.ink:C.sub);fig(c,k,sr,mid+ts*.35,full?800:500,ts*.94,full?C.point:k?C.ink:C.sub,'right');
    hd.forEach(function(h,i){var got=Q.has(w,m.id,h.id),cx=tx+tw*(i+.5),z;
      if(got)tick(c,cx,mid,Math.min(rh*.46,tw*.48),C.point);else if(X){z=Math.min(rh*.105,tw*.12);c.strokeStyle=C.miss;c.lineWidth=2;c.lineCap='butt';c.beginPath();c.moveTo(cx-z,mid-z);c.lineTo(cx+z,mid+z);c.moveTo(cx+z,mid-z);c.lineTo(cx-z,mid+z);c.stroke()}});
    y+=rh;rule(c,x,y-1.5,W,j===list.length-1||list[j+1].h!==undefined?C.ink:C.hair)});
  return y0+H-y0}

function nameWidth(c,w,ts){var m=0;w.people.forEach(function(p){m=Math.max(m,width(c,p.n,700,ts))});return Math.min(Math.max(m,ts*2.6),ts*5.2)+ts*1.1}

/* 머리: 팀과 그 주, 제출률 하나를 크게, 나머지는 한 줄 */
function head(c,w,dept,x,W,k){var a=Q.stats(w);return mast(c,{dept:dept,name:'큐티 체크표',title:Q.range(w,true),cap:'제출률',big:(window.QT.pct(a.hit,a.max)||0)+'%',line:[{l:'낸 큐티',v:a.hit+'/'+a.max},{l:'모두 냄',v:a.all+'명'},{l:'일부',v:a.part+'명'},{l:'안 냄',v:a.none+'명'}],diff:w.closed?'':'체크 중'},x,W,k)}
/* 로고 */
function mark(c,x,y,k){[20,14,23].forEach(function(h,i){hang(c,x+i*8.5*k,y-20*k,6*k,h*k,LOGO[i])})}
/* 발: 얇은 줄 아래 로고와 마감한 날 */
function feet(c,x,y,W,k,r){rule(c,x,y-46*k,W,C.hair);mark(c,x,y,k*.9);text(c,'QT Check List',x+33*k,y,600,21*k,C.ink);text(c,r,x+W,y,400,21*k,C.sub,'right')}
function foot(c,w,x,y,W,k,pg){var d=w.closed?new Date(w.closed):null;feet(c,x,y,W,k,(d?(d.getMonth()+1)+'월 '+d.getDate()+'일 마감':'')+(pg||''))}

/* 배치만 먼저 계산 */
function plan(c,w){var hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>18,W=two&&n>6?1480:two?1240:1080,P=64,cg=two?64:0,cols=two?split(ls,2):[ls],most=Math.max.apply(null,cols.map(function(a){return a.length}));
  var ts=two?26:29,rh=two?(most>30?46:52):60,cw=(W-P*2-cg)/(two?2:1),nw=nameWidth(c,w,ts);if((cw-nw-ts*2.3)/n<34)nw=Math.max(ts*3.2,cw-ts*2.3-34*n);
  return{W:W,P:P,cg:cg,cols:cols,cw:cw,rh:rh,hd:hd,o:{ts:ts,nw:nw}}}
function make(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function image(w,dept,scale){var g=make(8,8).getContext('2d'),p=plan(g,w),I=p.W-p.P*2,y1=head(g,w,dept,p.P,I,1)+8,H=Math.ceil(y1+Math.max.apply(null,p.cols.map(function(a){return high(a,p.rh,p.o)}))+122);
  scale=Math.min(scale||2,Math.sqrt(15e6/(p.W*H)));var cv=make(Math.round(p.W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/p.W,cv.height/H);
  c.fillStyle=C.paper;c.fillRect(0,0,p.W,H);head(c,w,dept,p.P,I,1);
  p.cols.forEach(function(a,i){table(c,w,a,p.hd,p.P+(p.cw+p.cg)*i,y1,p.cw,p.rh,p.o)});
  foot(c,w,p.P,H-40,I,1);return cv}

/* A4 세로. 60명까지 한 쪽, 넘으면 다음 쪽 */
function count(w){return Math.max(1,Math.ceil(rows(w).length/64))}
function pages(w,dept,scale){var W=1240,H=1754,P=73,m=make(8,8).getContext('2d'),hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>30,out=[],pn=count(w),parts=split(ls,pn);
  scale=scale||2;
  parts.forEach(function(list,pi){var cv=make(W*scale,H*scale),c=cv.getContext('2d');c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    var y=head(c,w,dept,P,W-P*2,1.148)+10,fy=H-60,cg=60,cols=two?split(list,2):[list],unit=Math.max.apply(null,cols.map(function(a){return high(a,1,{ts:0})})),cw=(W-P*2-(two?cg:0))/(two?2:1);
    var rh=Math.min(58,(fy-y-80)/(unit+2)),ts=Math.min(28,rh*.56),nw=nameWidth(c,w,ts);if((cw-nw-ts*2.3)/n<30)nw=Math.max(ts*3.2,cw-ts*2.3-30*n);
    cols.forEach(function(a,i){table(c,w,a,hd,P+(cw+cg)*i,y,cw,rh,{ts:ts,nw:nw})});
    foot(c,w,P,fy,W-P*2,1.148,parts.length>1?'   '+(pi+1)+' / '+parts.length:'');out.push(cv)});return out}

function blob(cv,type,q){return new Promise(function(ok,no){try{cv.toBlob(function(b){b?ok(b):no(new Error('그림을 만들지 못했어요'))},type,q)}catch(e){no(e)}})}
function buf(b){return b.arrayBuffer?b.arrayBuffer():new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=no;r.readAsArrayBuffer(b)})}
/* 그림을 쪽마다 한 장씩 담은 PDF. 글자까지 그림이라 어떤 기기에서도 한글이 그대로 보여요 */
function pdf(jpgs,title){var enc=new TextEncoder(),parts=[],len=0,off=[],n=jpgs.length;
  function put(x){var u=typeof x==='string'?enc.encode(x):x;parts.push(u);len+=u.length}
  function obj(i,s){off[i]=len;put(i+' 0 obj\n'+s+'\nendobj\n')}
  function hex(t){var s='FEFF';for(var i=0;i<t.length;i++)s+=('000'+t.charCodeAt(i).toString(16)).slice(-4).toUpperCase();return'<'+s+'>'}
  put('%PDF-1.4\n');put(new Uint8Array([37,226,227,207,211,10]));
  obj(1,'<</Type/Catalog/Pages 2 0 R/Lang(ko-KR)/ViewerPreferences<</DisplayDocTitle true>>>>');
  obj(2,'<</Type/Pages/Count '+n+'/Kids['+jpgs.map(function(_,i){return(4+i*3)+' 0 R'}).join(' ')+']>>');
  obj(3,'<</Title'+hex(title)+'/Creator(QT Check List)>>');
  jpgs.forEach(function(j,i){var a=4+i*3,s='q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(a,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I '+(a+2)+' 0 R>>>>/Contents '+(a+1)+' 0 R>>');
    obj(a+1,'<</Length '+s.length+'>>\nstream\n'+s+'\nendstream');
    off[a+2]=len;put((a+2)+' 0 obj\n<</Type/XObject/Subtype/Image/Width '+j.w+'/Height '+j.h+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.b.length+'>>\nstream\n');put(j.b);put('\nendstream\nendobj\n')});
  var x=len,t=off.length;put('xref\n0 '+t+'\n0000000000 65535 f \n');for(var i=1;i<t;i++)put(('000000000'+off[i]).slice(-10)+' 00000 n \n');
  put('trailer\n<</Size '+t+'/Root 1 0 R/Info 3 0 R>>\nstartxref\n'+x+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}

function fonts(){var f=document.fonts;if(!f||!f.load)return Promise.resolve();
  return Promise.race([Promise.all([400,500,600,700,800].map(function(w){return f.load(w+' 40px "SUIT Variable"','가A1')})),new Promise(function(r){setTimeout(r,4000)})]).catch(function(){})}
function base(w,dept){return'QT-Check-List_'+(dept?dept.replace(/[\\\/:*?"<>|\s]+/g,'')+'_':'')+Q.range(w).replace(/\s/g,'').replace('–','-')}
/* 여러 장을 차례로. list는 {name,png(),pdf:[쪽 그리기]}, step(몇 번째,모두)이 false면 그만둬요 */
function each(a,step,fn){return a.reduce(function(p,x,i){return p.then(function(){if(step&&step(i,a.length)===false)throw new Error('그만둠');return new Promise(function(r){setTimeout(r,0)})}).then(function(){return fn(x)})},Promise.resolve())}
function pngs(list,step){var o=[];return fonts().then(function(){return each(list,step,function(x){var cv=x.png();return blob(cv,'image/png').then(function(b){cv.width=cv.height=1;o.push({blob:b,name:x.name+'.png',type:'image/png'})})})}).then(function(){return{files:o,shots:o.map(function(f){return f.blob})}})}
function book(list,name,title,step){var js=[],shots=[],p=[];
  return fonts().then(function(){/* 쪽 나누기는 글자 폭을 재니까 글꼴을 읽은 뒤에 */list.forEach(function(x){p=p.concat(typeof x.pdf==='function'?x.pdf():x.pdf)});return each(p,step,function(f){var cv=f(),W=cv.width,H=cv.height;return blob(cv,'image/jpeg',.94).then(function(b){cv.width=cv.height=1;shots.push(b);return buf(b)}).then(function(a){js.push({b:new Uint8Array(a),w:W,h:H})})})}).then(function(){return{files:[{blob:pdf(js,title),name:name+'.pdf',type:'application/pdf'}],shots:shots}})}
/* 체크표 한 장 */
function sheet(w,dept,z){var ps=null,a=[];for(var i=0;i<count(w);i++)a.push(function(i){return function(){ps=ps||pages(w,dept,2*(z||1));return ps[i]}}(i));return{name:base(w,dept),png:function(){return image(w,dept,2*(z||1))},pdf:a}}
window.QS={image:image,pages:pages,pdf:pdf,rows:rows,split:split,fonts:fonts,pngs:pngs,book:book,sheet:sheet,dyes:dyes,pen:{C:C,text:text,width:width,fit:fit,line:line,mark:mark,tick:tick,mix:mix,di:di,make:make,fig:fig,figw:figw,rule:rule,mast:mast,feet:feet}};
})();
