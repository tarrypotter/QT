/* 공유하는 표. 그림(긴 한 장)과 PDF(A4)를 같은 붓으로 그려요. 언제나 흰 바탕이에요. */
(function(){
'use strict';
var Q=window.QC;
/* 색은 차분한 솔잎색 하나. 진하기만 바꿔 써요. 앱(app.css)과 같은 색이에요.
   top 가장 진한 것, main 막대와 선, low 옅은 것, part 체크한 칸, pale 머리줄, track 막대 자리, hair 구분선, grid 칸의 선 */
var C={ink:'#1f2a25',sub:'#5a6861',paper:'#ffffff',red:'#9a4f46',top:'#2f453b',main:'#567567',low:'#a9bfb3',part:'#c9d8cf',pale:'#f6f8f7',track:'#e9efeb',hair:'#dfe6e1',grid:'#cbd6cf'};
/* 선을 기수마다 하나씩 그을 때만 쓰는 색 */
var LINE=['#3a7359','#bd8f3c','#94473a','#5f86b8','#7d4f7c','#8c9444','#6b5644','#3f9aa0'];
var FF='"SUIT Variable","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/* 굵기 자리에 's'를 적으면 제목과 큰 숫자에 쓰는 굵은 글자. 자간을 좁혀요 */
function font(c,w,s){c.font=(w==='s'?800:w)+' '+s+'px '+FF;if('letterSpacing' in c)c.letterSpacing=(w==='s'?-s*.035:w>500?-s*.015:0).toFixed(2)+'px'}
function text(c,t,x,y,w,s,col,al){font(c,w,s);c.fillStyle=col;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function width(c,t,w,s){font(c,w,s);return c.measureText(t).width}
function fit(c,t,max,w,s){if(width(c,t,w,s)<=max)return t;while(t.length>1&&width(c,t+'…',w,s)>max)t=t.slice(0,-1);return t+'…'}
function rgb(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){a=rgb(a);b=rgb(b);return'#'+a.map(function(x,i){return('0'+Math.round(x+(b[i]-x)*t).toString(16)).slice(-2)}).join('')}
function lum(h){var a=rgb(h).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function on(h){var l=lum(h);return 1.05/(l+.05)>=(l+.05)/(lum(C.ink)+.05)?'#ffffff':C.ink}
/* 끈 모양은 로고(hang)와 '모두 냄' 줄(lie)에만 써요 */
function hang(c,x,y,w,h,col){var n=Math.min(w*.42,h*.5);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w/2,y+h-n);c.lineTo(x,y+h);c.closePath();c.fill()}
function lie(c,x,y,w,h,col){var n=h*.3;c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-n,y+h/2);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill()}
function round(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fill(c,x,y,w,h,r,col){if(w<=0||h<=0)return;c.fillStyle=col;round(c,x,y,w,h,r);c.fill()}
function box(c,x,y,w,h,r,col){c.strokeStyle=col||C.hair;c.lineWidth=2;round(c,x,y,w,h,r);c.stroke()}
/* 요약 줄: 칸마다 이름과 숫자 하나. k는 크기 */
function strip(c,o,x,y,W,k){var h=112*k,w=W/o.length;box(c,x,y,W,h,10*k);o.forEach(function(q,i){var x0=x+w*i,z=42*k,v=String(q.v);if(i){c.fillStyle=C.hair;c.fillRect(x0-1,y,2,h)}
  text(c,q.l,x0+24*k,y+40*k,500,24*k,C.sub);while(width(c,v,'s',z)+width(c,q.u,500,z*.62)>w-40*k&&z>20)z-=1;text(c,v,x0+23*k,y+88*k,'s',z,C.ink);text(c,q.u,x0+25*k+width(c,v,'s',z),y+88*k,500,z*.62,C.sub)});return h}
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
function high(list,rh,o){return o.ts*2.95+list.reduce(function(a,it){return a+(it.h!==undefined?rh*.72:rh)},0)}
function table(c,w,list,hd,x,y,W,rh,o){/* 표 한 칸. 선으로 칸을 모두 나누고, 모두 낸 사람만 끈 하나로 */
  var n=hd.length,ts=o.ts,nw=o.nw,sw=ts*2.1,tw=(W-nw-sw)/n,tx=x+nw,sx=x+W-sw,ds=Math.min(ts*.9,tw*.5),st=Q.stats(w),y0=y,H=high(list,rh,o),hh=ts*2.95,X=!!w.closed;
  function line(x1,y1,ww,h1,col){c.fillStyle=col||C.grid;c.fillRect(x1,y1,ww,h1)}
  c.save();round(c,x,y,W,H,10);c.clip();line(x,y,W,hh,C.pale);
  var short=width(c,'12.30',500,ds*.76)>tw-6,hw1=0;hd.forEach(function(h){hw1=Math.max(hw1,width(c,h.name,'s',ds))});var hs=Math.max(ds*.68,Math.min(ds,ds*(tw-6)/hw1));
  text(c,'이름',x+ts*.55,y+hh/2+ts*.27,600,ts*.76,C.sub);text(c,'합계',sx+sw/2,y+hh/2+ts*.27,600,ts*.76,C.sub,'center');
  hd.forEach(function(h,i){var cx=tx+tw*(i+.5);text(c,fit(c,h.name,tw-2,'s',hs),cx,y+ts*1.06,'s',hs,h.day==='주일'?C.red:C.ink,'center');text(c,short?h.num:h.date,cx,y+ts*1.82,500,ds*.76,C.sub,'center');text(c,String(st.by[h.id]),cx,y+ts*2.62,700,Math.min(ts*.8,tw*.5),C.ink,'center');line(tx+tw*i-1,y,2,hh,C.hair)});line(sx-1,y,2,hh);
  y+=hh;line(x,y-1,W,2);
  list.forEach(function(it){
    if(it.h!==undefined){var g=w.people.filter(function(p){return(p.g||'')===(it.g||'')}),gs=Q.stats(w,g),h1=rh*.72,by=y+h1/2+ts*.29;line(x,y,W,h1,C.pale);text(c,it.h,x+ts*.55,by,700,ts*.84,C.ink);text(c,g.length+'명',x+ts*.55+width(c,it.h,700,ts*.84)+ts*.35,by,500,ts*.76,C.sub);text(c,(window.QT.pct(gs.hit,gs.max)||0)+'%',sx+sw/2,by,600,ts*.7,C.sub,'center');y+=h1;line(x,y-1,W,2);return}
    var m=it.m,k=Q.got(w,m.id),full=k===n,mid=y+rh/2;
    text(c,fit(c,m.n,nw-ts*.8,full?700:600,ts),x+ts*.55,mid+ts*.36,full?700:600,ts,k?C.ink:C.sub);text(c,String(k),sx+sw/2,mid+ts*.34,full?800:600,ts*.92,k?C.ink:C.sub,'center');
    if(full)lie(c,tx+3,y+rh*.1,tw*n-7,rh*.8,C.main);
    hd.forEach(function(h,i){var got=Q.has(w,m.id,h.id),x0=tx+tw*i,cx=x0+tw/2,z;if(got&&!full)fill(c,x0+4,y+4,tw-8,rh-9,4,C.part);if(!full||!i)line(x0-1,y,2,rh);
      if(got)tick(c,cx-(full&&i===n-1?rh*.12:0),mid,Math.min(rh*.5,tw*.5),full?'#ffffff':C.top);else if(X){z=Math.min(rh*.13,tw*.14);c.strokeStyle=C.low;c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(cx-z,mid-z);c.lineTo(cx+z,mid+z);c.moveTo(cx+z,mid-z);c.lineTo(cx-z,mid+z);c.stroke()}});
    line(sx-1,y,2,rh);y+=rh;line(x,y-1,W,2)});
  c.restore();box(c,x,y0,W,H,10,C.grid);return H}

function nameWidth(c,w,ts){var m=0;w.people.forEach(function(p){m=Math.max(m,width(c,p.n,700,ts))});return Math.min(Math.max(m,ts*2.6),ts*5.2)+ts*1.1}

/* 머리: 팀 이름, 날짜, 요약 줄, 모두·일부·안 냄의 몫 */
function head(c,w,dept,x,W,k){var a=Q.stats(w),t=Q.range(w,true),s=54*k,y=62*k,bx=x,sum=a.all+a.part+a.none||1;
  text(c,fit(c,(dept?dept+'  ':'')+'큐티 체크표',W,600,26*k),x,y,600,26*k,C.sub);while(width(c,t,'s',s)>W)s-=2;y+=64*k;text(c,t,x-s*.03,y,'s',s,C.ink);y+=30*k;
  y+=strip(c,[{l:'제출률',v:window.QT.pct(a.hit,a.max)||0,u:'%'},{l:'모두 냄',v:a.all,u:'명'},{l:'일부',v:a.part,u:'명'},{l:'안 냄',v:a.none,u:'명'}],x,y,W,k)+16*k;
  c.save();round(c,x,y,W,9*k,5*k);c.clip();[[C.main,a.all],[C.low,a.part],[C.hair,a.none]].forEach(function(q){var bw=W*q[1]/sum;c.fillStyle=q[0];c.fillRect(bx,y,Math.max(0,bw-2),9*k);bx+=bw});c.restore();return y+9*k}
/* 로고 */
function mark(c,x,y,k){[20,14,23].forEach(function(h,i){hang(c,x+i*8.5*k,y-20*k,6*k,h*k,[C.main,C.low,C.top][i])})}
function foot(c,w,x,y,W,k,pg){var d=w.closed?new Date(w.closed):null,r=(d?(d.getMonth()+1)+'월 '+d.getDate()+'일 마감':'')+(pg||''),z=24*k;
  mark(c,x,y,k);text(c,'QT Check List',x+36*k,y,700,z,C.ink);text(c,r,x+W,y,600,z,C.sub,'right')}

/* 배치만 먼저 계산 */
function plan(c,w){var hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>18,W=two&&n>6?1480:two?1240:1080,P=56,cg=two?40:0,cols=two?split(ls,2):[ls],most=Math.max.apply(null,cols.map(function(a){return a.length}));
  var ts=two?26:29,rh=two?(most>30?46:52):60,cw=(W-P*2-cg)/(two?2:1),nw=nameWidth(c,w,ts);if((cw-nw-ts*2.1)/n<34)nw=Math.max(ts*3.2,cw-ts*2.1-34*n);
  return{W:W,P:P,cg:cg,cols:cols,cw:cw,rh:rh,hd:hd,o:{ts:ts,nw:nw}}}
function make(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function image(w,dept,scale){var g=make(8,8).getContext('2d'),p=plan(g,w),I=p.W-p.P*2,y1=head(g,w,dept,p.P,I,1)+24,H=Math.ceil(y1+Math.max.apply(null,p.cols.map(function(a){return high(a,p.rh,p.o)}))+100);
  scale=Math.min(scale||2,Math.sqrt(15e6/(p.W*H)));var cv=make(Math.round(p.W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/p.W,cv.height/H);
  c.fillStyle=C.paper;c.fillRect(0,0,p.W,H);head(c,w,dept,p.P,I,1);
  p.cols.forEach(function(a,i){table(c,w,a,p.hd,p.P+(p.cw+p.cg)*i,y1,p.cw,p.rh,p.o)});
  foot(c,w,p.P,H-40,I,1);return cv}

/* A4 세로. 60명까지 한 쪽, 넘으면 다음 쪽 */
function count(w){return Math.max(1,Math.ceil(rows(w).length/64))}
function pages(w,dept,scale){var W=1240,H=1754,P=84,m=make(8,8).getContext('2d'),hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>30,out=[],pn=count(w),parts=split(ls,pn);
  scale=scale||2;
  parts.forEach(function(list,pi){var cv=make(W*scale,H*scale),c=cv.getContext('2d');c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    var y=head(c,w,dept,P,W-P*2,1)+24,fy=H-62,cg=40,cols=two?split(list,2):[list],unit=Math.max.apply(null,cols.map(function(a){return high(a,1,{ts:0})})),cw=(W-P*2-(two?cg:0))/(two?2:1);
    var rh=Math.min(56,(fy-y-60)/(unit+1.7)),ts=Math.min(28,rh*.56),nw=nameWidth(c,w,ts);if((cw-nw-ts*2.1)/n<30)nw=Math.max(ts*3.2,cw-ts*2.1-30*n);
    cols.forEach(function(a,i){table(c,w,a,hd,P+(cw+cg)*i,y,cw,rh,{ts:ts,nw:nw})});
    foot(c,w,P,fy,W-P*2,.92,parts.length>1?'   '+(pi+1)+' / '+parts.length:'');out.push(cv)});return out}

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
  return Promise.race([Promise.all([500,600,700,800].map(function(w){return f.load(w+' 40px "SUIT Variable"','가A1')})),new Promise(function(r){setTimeout(r,4000)})]).catch(function(){})}
function base(w,dept){return'QT-Check-List_'+(dept?dept.replace(/[\\\/:*?"<>|\s]+/g,'')+'_':'')+Q.range(w).replace(/\s/g,'').replace('–','-')}
/* 여러 장을 차례로. list는 {name,png(),pdf:[쪽 그리기]}, step(몇 번째,모두)이 false면 그만둬요 */
function each(a,step,fn){return a.reduce(function(p,x,i){return p.then(function(){if(step&&step(i,a.length)===false)throw new Error('그만둠');return new Promise(function(r){setTimeout(r,0)})}).then(function(){return fn(x)})},Promise.resolve())}
function pngs(list,step){var o=[];return fonts().then(function(){return each(list,step,function(x){var cv=x.png();return blob(cv,'image/png').then(function(b){cv.width=cv.height=1;o.push({blob:b,name:x.name+'.png',type:'image/png'})})})}).then(function(){return{files:o,shots:o.map(function(f){return f.blob})}})}
function book(list,name,title,step){var js=[],shots=[],p=[];
  return fonts().then(function(){/* 쪽 나누기는 글자 폭을 재니까 글꼴을 읽은 뒤에 */list.forEach(function(x){p=p.concat(typeof x.pdf==='function'?x.pdf():x.pdf)});return each(p,step,function(f){var cv=f(),W=cv.width,H=cv.height;return blob(cv,'image/jpeg',.94).then(function(b){cv.width=cv.height=1;shots.push(b);return buf(b)}).then(function(a){js.push({b:new Uint8Array(a),w:W,h:H})})})}).then(function(){return{files:[{blob:pdf(js,title),name:name+'.pdf',type:'application/pdf'}],shots:shots}})}
/* 체크표 한 장 */
function sheet(w,dept,z){var ps=null,a=[];for(var i=0;i<count(w);i++)a.push(function(i){return function(){ps=ps||pages(w,dept,2*(z||1));return ps[i]}}(i));return{name:base(w,dept),png:function(){return image(w,dept,2*(z||1))},pdf:a}}
window.QS={image:image,pages:pages,pdf:pdf,rows:rows,split:split,fonts:fonts,pngs:pngs,book:book,sheet:sheet,dyes:dyes,pen:{C:C,text:text,width:width,fit:fit,line:line,mark:mark,tick:tick,mix:mix,on:on,di:di,make:make,round:round,fill:fill,box:box,strip:strip}};
})();
