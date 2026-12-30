/* 공유하는 표. 그림(긴 한 장)과 PDF(A4)를 같은 붓으로 그려요. 언제나 밝은 바탕이에요. */
(function(){
'use strict';
var Q=window.QC;
/* 성경책 가름끈에서 가져온 색. 기수마다 제 끈 색이 있고, 어느 장에서나 같아요 */
var DYE=['#a81f32','#1f5a48','#24407a','#c4922c','#6a2c5c','#2b7383','#8a4a2e','#5d6a2c'],SLATE='#4a535f';
var C={ink:'#1d2430',sub:'#5b6470',line:'#d9dee0',dot:'#bcc4c8',paper:'#f4f6f5',red:DYE[0]};
var SF='"QT Serif","Nanum Myeongjo","AppleMyungjo",serif',FF='"SUIT Variable","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/* 굵기 자리에 's'를 적으면 명조 */
function font(c,w,s){c.font=w==='s'?'500 '+s+'px '+SF:w+' '+s+'px '+FF}
function text(c,t,x,y,w,s,col,al){font(c,w,s);c.fillStyle=col;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function width(c,t,w,s){font(c,w,s);return c.measureText(t).width}
function fit(c,t,max,w,s){if(width(c,t,w,s)<=max)return t;while(t.length>1&&width(c,t+'…',w,s)>max)t=t.slice(0,-1);return t+'…'}
/* 문장은 되도록 한 줄에 두고, 넘치면 띄어쓰기에서 두 줄 길이가 비슷하게 나눠요 */
function wrap(c,t,max,w,s){var o=[],l='';
  function cut(x,m){var a=[],k='';x.split(' ').forEach(function(v){var n=k?k+' '+v:v;if(k&&width(c,n,w,s)>m){a.push(k);k=v}else k=n});if(k)a.push(k);return a}
  t.replace(/요\. /g,'요.\n').split('\n').forEach(function(x){var n=l?l+' '+x:x;if(width(c,n,w,s)<=max){l=n;return}if(l)o.push(l);l='';if(width(c,x,w,s)<=max){l=x;return}
    var k=cut(x,max).length,m=max;while(m>s*4&&cut(x,m-s).length===k)m-=s;o=o.concat(cut(x,m))});if(l)o.push(l);return o}
function rgb(h){return[1,3,5].map(function(i){return parseInt(h.substr(i,2),16)})}
function mix(a,b,t){a=rgb(a);b=rgb(b);return'#'+a.map(function(x,i){return('0'+Math.round(x+(b[i]-x)*t).toString(16)).slice(-2)}).join('')}
function lum(h){var a=rgb(h).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function on(h){var l=lum(h);return 1.05/(l+.05)>=(l+.05)/(lum(C.ink)+.05)?'#ffffff':C.ink}
/* 가름끈: 내려온 끈과 옆으로 누운 끈. 끝은 제비꼬리로 잘라요 */
function hang(c,x,y,w,h,col){var n=Math.min(w*.42,h*.5,34);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+w/2,y+h-n);c.lineTo(x,y+h);c.closePath();c.fill();if(w>=44)weave(c,x,y,w,h,n,col)}
/* 넓은 끈에는 가로로 도드라진 올과 양쪽 가장자리의 박음선 */
function weave(c,x,y,w,h,n,col){var d=mix(col,C.ink,.13),l=mix(col,'#ffffff',lum(col)>.3?.5:.34),e=Math.max(5,Math.min(11,w*.065)),t=w>150?2:1.5,i;
  c.save();c.clip();c.fillStyle=d;for(i=y+3;i<y+h;i+=6)c.fillRect(x,i,w,1.2);
  c.strokeStyle=l;c.lineWidth=t;c.lineJoin='miter';var k=e*2.1*n/(w/2);c.beginPath();c.moveTo(x+e,y);c.lineTo(x+e,y+h-n*e/(w/2)-e*.95-1);c.lineTo(x+w/2,y+h-n-e*1.25);c.lineTo(x+w-e,y+h-n*e/(w/2)-e*.95-1);c.lineTo(x+w-e,y);c.stroke();c.restore()}
/* 오른쪽 위에 걸리는 끈. 낸 비율이 적혀 있어요. k는 크기 */
function tag(c,xr,rate,col,k){var w=(rate===null?62:138)*k,h=(rate===null?206:236)*k;hang(c,xr-w,0,w,h,col);if(rate===null)return w;
  var o=on(col),b=String(rate),s=(b.length>2?42:54)*k,z=s*.58,bw=width(c,b,'s',s),pw=width(c,'%','s',z),x=xr-w/2-(bw+pw)/2,y=146*k;text(c,b,x,y,'s',s,o);text(c,'%',x+bw,y,'s',z,o);return w}
function lie(c,x,y,w,h,col){var n=Math.min(h*.42,w*.5);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-n,y+h/2);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill()}
/* 누운 끈의 위아래 박음선 */
function seam(c,x,y,w,h,col){var n=Math.min(h*.42,w*.5),e=h*.1,l=mix(col,'#ffffff',lum(col)>.3?.5:.34);c.strokeStyle=l;c.lineWidth=1.5;c.lineJoin='miter';c.beginPath();c.moveTo(x,y+e);c.lineTo(x+w-e*2.6,y+e);c.lineTo(x+w-n-e*1.3,y+h/2);c.lineTo(x+w-e*2.6,y+h-e);c.lineTo(x,y+h-e);c.stroke()}
/* 손으로 그은 듯 끝이 가늘어지는 체크 */
function tick(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x-s*.4,y+s*.02);c.quadraticCurveTo(x-s*.27,y-s*.06,x-s*.2,y-s*.02);c.quadraticCurveTo(x-s*.12,y+s*.1,x-s*.08,y+s*.2);c.quadraticCurveTo(x+s*.12,y-s*.2,x+s*.44,y-s*.42);c.quadraticCurveTo(x+s*.14,y-s*.04,x-s*.03,y+s*.38);c.quadraticCurveTo(x-s*.08,y+s*.44,x-s*.14,y+s*.38);c.quadraticCurveTo(x-s*.22,y+s*.16,x-s*.4,y+s*.02);c.closePath();c.fill()}
var GI={};
function dyes(S){var a=[],p=S.members.slice();S.weeks.forEach(function(w){p=p.concat(w.people)});GI={};a=Q.groups(p);a.forEach(function(g,i){GI[g]=g?i:a.length>1?-1:0})}
function di(g){g=g||'';if(GI[g]===undefined){var n=Object.keys(GI).length;GI[g]=g?n:n?-1:0}return GI[g]<0?-1:GI[g]%DYE.length}
function dye(g){var i=di(g);return i<0?SLATE:DYE[i]}

/* 줄 묶기: 조가 있으면 조 이름도 한 줄 */
function rows(w){var o=[],g=null,any=w.people.some(function(m){return m.g});
  Q.order(w.people).forEach(function(m){if(any&&m.g!==g){g=m.g;o.push({h:g||'그 밖',g:g})}o.push({m:m,g:m.g})});return o}
/* n칸으로 나누기: 조 이름만 칸 끝에 남지 않게, 이어지는 칸 위에는 조 이름을 다시 */
function split(list,n){var out=[],i=0;for(var k=0;k<n;k++){var left=n-k,rest=list.length-i,take=Math.ceil(rest/left),a=list.slice(i,i+take);
    while(a.length&&a[a.length-1].h&&k<n-1)a.pop();i+=a.length;
    if(k&&a.length&&!a[0].h&&a[0].g!==undefined&&list[0].h)a.unshift({h:a[0].g||'그 밖',g:a[0].g});out.push(a)}
  return out.filter(function(a){return a.length})}

function table(c,w,list,hd,x,y,W,rh,o){/* 표 한 칸. 높이를 돌려줘요. 모두 낸 사람은 끈 하나로 이어져요 */
  var n=hd.length,ts=o.ts,nw=o.nw,tw=Math.min((W-nw)/n,o.cap),tx=x+W-tw*n,th=Math.min(rh*.6,46),ds=Math.min(ts*.82,tw*.48);
  var short=width(c,'12.30',500,ds*.76)>tw-6,hw1=0;hd.forEach(function(h){hw1=Math.max(hw1,width(c,h.name,700,ds))});var hs=Math.max(ds*.68,Math.min(ds,ds*(tw-4)/hw1));
  hd.forEach(function(h,i){var cx=tx+tw*(i+.5);text(c,fit(c,h.name,tw-2,700,hs),cx,y+ds,700,hs,h.day==='주일'?C.red:C.ink,'center');text(c,short?h.num:h.date,cx,y+ds*2,500,ds*.76,C.sub,'center')});
  y+=ds*2+18;var y0=y;c.fillStyle=C.ink;c.fillRect(x,y-2,W,2);
  list.forEach(function(it,ix){
    if(it.h!==undefined){text(c,it.h,x,y+rh*.62+ts*.3,'s',ts*.98,dyeInk(it.g));y+=rh;c.fillStyle=C.line;c.fillRect(x,y-1,W,1.5);return}
    var m=it.m,k=Q.got(w,m.id),full=k===n,mid=y+rh/2-1,col=dye(m.g);
    text(c,fit(c,m.n,nw-ts*.35,full?700:500,ts),x,mid+ts*.36,full?700:500,ts,k?C.ink:C.sub);
    c.fillStyle=C.line;c.fillRect(x,y+rh-1,W,1.5);if(full){lie(c,tx,mid-th/2,tw*n,th,col);if(th>=24)seam(c,tx,mid-th/2,tw*n,th,col)}
    hd.forEach(function(h,i){var cx=tx+tw*(i+.5);if(full)tick(c,cx-(i===n-1?th*.2:0),mid,Math.min(th*.62,tw*.6),on(col));else if(Q.has(w,m.id,h.id))tick(c,cx,mid,Math.min(th*.74,tw*.66),C.ink);else{c.fillStyle=C.dot;c.beginPath();c.arc(cx,mid,Math.max(2.4,ts*.085),0,7);c.fill()}});
    y+=rh});
  return y-y0+ds*2+18}
function plain(){return Object.keys(GI).length<2&&!Object.keys(GI)[0]}
/* 글자로 쓸 때는 밝은 끈 색을 조금 어둡게 */
function dyeInk(g){var d=dye(g);while(1.05/(lum(d)+.05)<4.8)d=mix(d,C.ink,.12);return d}

function nameWidth(c,w,ts){var m=0;w.people.forEach(function(p){m=Math.max(m,width(c,p.n,700,ts))});return Math.min(Math.max(m,ts*2.6),ts*5.2)+ts*.6}

/* 몇 명이 얼마나 냈는지 한두 문장으로 */
function say(w,dept){var t=Q.stats(w),n=w.ser.length;
  if(t.all===t.n)return(dept?dept+' ':'')+t.n+'명이 설교 '+n+'편의 큐티를 '+(t.n>1?'모두 빠짐없이 냈어요.':'빠짐없이 냈어요.');
  return(dept?dept+' ':'')+t.n+'명 가운데 '+[['모두 낸 사람은 ',t.all],['일부 낸 사람은 ',t.part],['안 낸 사람은 ',t.none]].filter(function(a){return a[1]}).map(function(a){return a[0]+a[1]+'명'}).join(', ')+'이에요.'}
function head(c,w,dept,x,W,k){/* 제목과 문장, 오른쪽 위에 낸 비율이 적힌 끈 하나. k는 크기 */
  var a=Q.stats(w);tag(c,x+W,window.QT.pct(a.hit,a.max),C.red,k);var y=168*k,s=88*k,t=Q.range(w,true);while(width(c,t,'s',s)>W-180*k)s-=2;text(c,t,x-3*k,y,'s',s,C.ink);
  y+=18*k;wrap(c,say(w,dept),W-170*k,500,31*k).forEach(function(l){y+=46*k;text(c,l,x,y,500,31*k,C.sub)});return y}
function foot(c,w,x,y,W,k,pg){var st=Q.stats(w),t=Q.heads(w).map(function(h){return h.name+' '+st.by[h.id]+'명'}).join('    '),d=w.closed?new Date(w.closed):null,r=(d?(d.getMonth()+1)+'월 '+d.getDate()+'일 마감':'')+(pg||''),z=24*k,rw=width(c,r,500,z),s=z;
  while(width(c,t,600,s)>W-rw-30*k&&s>15*k)s-=k;text(c,t,x,y,600,s,C.ink);text(c,r,x+W,y,500,z,C.sub,'right')}

/* 배치만 먼저 계산 */
function plan(c,w){var hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>16,W=two&&n>6?1400:1080,P=72,cg=two?60:0,cols=two?split(ls,2):[ls],most=Math.max.apply(null,cols.map(function(a){return a.length}));
  var ts=two?(most>24?31:34):36,rh=two?(most>30?58:most>20?64:76):82,cw=(W-P*2-cg)/(two?2:1),nw=nameWidth(c,w,ts);if((cw-nw)/n<34)nw=Math.max(ts*3,cw-34*n);
  return{W:W,P:P,cg:cg,cols:cols,cw:cw,rh:rh,hd:hd,most:most,o:{ts:ts,nw:nw,cap:150}}}
function make(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function image(w,dept,scale){var g=make(8,8).getContext('2d'),p=plan(g,w),I=p.W-p.P*2,y1=head(g,w,dept,p.P,I,1)+64,H=Math.ceil(y1+80+p.most*p.rh+150);
  scale=Math.min(scale||2,Math.sqrt(15e6/(p.W*H)));var cv=make(Math.round(p.W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/p.W,cv.height/H);
  c.fillStyle=C.paper;c.fillRect(0,0,p.W,H);head(c,w,dept,p.P,I,1);
  p.cols.forEach(function(a,i){table(c,w,a,p.hd,p.P+(p.cw+p.cg)*i,y1,p.cw,p.rh,p.o)});
  foot(c,w,p.P,H-74,I,1);return cv}

/* A4 세로. 60명까지 한 쪽, 넘으면 다음 쪽 */
function count(w){return Math.max(1,Math.ceil(rows(w).length/64))}
function pages(w,dept,scale){var W=1240,H=1754,P=84,m=make(8,8).getContext('2d'),hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>30,out=[],pn=count(w),parts=split(ls,pn);
  scale=scale||2;
  parts.forEach(function(list,pi){var cv=make(W*scale,H*scale),c=cv.getContext('2d');c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    var y=head(c,w,dept,P,W-P*2,.95)+58,fy=H-92,cg=64,cols=two?split(list,2):[list],most=Math.max.apply(null,cols.map(function(a){return a.length})),cw=(W-P*2-(two?cg:0))/(two?2:1);
    var room=fy-y-46-74,rh=Math.min(two?52:58,room/most),ts=Math.min(28,rh*.58),nw=nameWidth(c,w,ts);if((cw-nw)/n<30)nw=Math.max(ts*3,cw-30*n);
    cols.forEach(function(a,i){table(c,w,a,hd,P+(cw+cg)*i,y,cw,rh,{ts:ts,nw:nw,cap:150})});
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
  return Promise.race([Promise.all([500,600,700].map(function(w){return f.load(w+' 40px "SUIT Variable"','가A1')}).concat(f.load('500 40px "QT Serif"','가A1'))),new Promise(function(r){setTimeout(r,4000)})]).catch(function(){})}
function base(w,dept){return'QT-Check-List_'+(dept?dept.replace(/[\\\/:*?"<>|\s]+/g,'')+'_':'')+Q.range(w).replace(/\s/g,'').replace('–','-')}
/* 여러 장을 차례로. list는 {name,png(),pdf:[쪽 그리기]}, step(몇 번째,모두)이 false면 그만둬요 */
function each(a,step,fn){return a.reduce(function(p,x,i){return p.then(function(){if(step&&step(i,a.length)===false)throw new Error('그만둠');return new Promise(function(r){setTimeout(r,0)})}).then(function(){return fn(x)})},Promise.resolve())}
function pngs(list,step){var o=[];return fonts().then(function(){return each(list,step,function(x){var cv=x.png();return blob(cv,'image/png').then(function(b){cv.width=cv.height=1;o.push({blob:b,name:x.name+'.png',type:'image/png'})})})}).then(function(){return{files:o,shots:o.map(function(f){return f.blob})}})}
function book(list,name,title,step){var js=[],shots=[],p=[];list.forEach(function(x){p=p.concat(x.pdf)});
  return fonts().then(function(){return each(p,step,function(f){var cv=f(),W=cv.width,H=cv.height;return blob(cv,'image/jpeg',.94).then(function(b){cv.width=cv.height=1;shots.push(b);return buf(b)}).then(function(a){js.push({b:new Uint8Array(a),w:W,h:H})})})}).then(function(){return{files:[{blob:pdf(js,title),name:name+'.pdf',type:'application/pdf'}],shots:shots}})}
/* 체크표 한 장 */
function sheet(w,dept,z){var ps=null,a=[];for(var i=0;i<count(w);i++)a.push(function(i){return function(){ps=ps||pages(w,dept,2*(z||1));return ps[i]}}(i));return{name:base(w,dept),png:function(){return image(w,dept,2*(z||1))},pdf:a}}
window.QS={image:image,pages:pages,pdf:pdf,rows:rows,split:split,fonts:fonts,pngs:pngs,book:book,sheet:sheet,dyes:dyes,pen:{C:C,DYE:DYE,text:text,width:width,fit:fit,wrap:wrap,hang:hang,lie:lie,tag:tag,tick:tick,mix:mix,on:on,di:di,dye:dye,dyeInk:dyeInk,plain:plain,make:make}};
})();
