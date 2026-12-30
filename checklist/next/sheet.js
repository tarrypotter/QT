/* 공유하는 표. 그림(긴 한 장)과 PDF(A4)를 같은 붓으로 그려요. 언제나 밝은 바탕이에요. */
(function(){
'use strict';
var Q=window.QC;
/* 성경책 가름끈에서 가져온 색. 기수마다 제 끈 색이 있고, 어느 장에서나 같아요 */
var DYE=['#a81f32','#1f5a48','#24407a','#c4922c','#6a2c5c','#2b7383','#8a4a2e','#5d6a2c'],SLATE='#4a535f';
/* 끈 색마다 짝이 되는 밝은 색. 바탕은 밝은 색, 글자와 그림은 진한 색 */
var LITE=['#f9d5d1','#cde6d5','#cddbf7','#f9e3a3','#ecd1e6','#c6e6ea','#f4d7c3','#e3e9ba'],SLITE='#dee3e9';
var C={ink:'#1d2430',sub:'#5b6470',line:'#d9dee0',dot:'#bcc4c8',paper:'#f4f6f5',red:DYE[0]};
var FF='"SUIT Variable","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
/* 굵기 자리에 's'를 적으면 제목과 큰 숫자에 쓰는 굵은 글자. 자간을 좁혀요 */
function font(c,w,s){c.font=(w==='s'?800:w)+' '+s+'px '+FF;if('letterSpacing' in c)c.letterSpacing=(w==='s'?-s*.035:w>500?-s*.015:0).toFixed(2)+'px'}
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
function con(a,b){a=lum(a);b=lum(b);return a>b?(a+.05)/(b+.05):(b+.05)/(a+.05)}
function read(col,bg,to){while(con(col,bg)<4.6&&col!==to)col=mix(col,to,.12);return col}
/* 색 묶음. L 밝은 바탕, D 진한 바탕, W 흰 바탕 */
function pal(d,l,k){var i,t;if(k==='D'){t=con(l,d)>=4.6?l:'#241803';return{k:k,bg:d,ink:t,sub:read(mix(t,d,.22),d,t),soft:mix(d,t,.24),fill:l}}i=read(d,k==='L'?l:'#ffffff','#120c08');if(lum(d)>.3)i='#4d3403';return{k:k,bg:k==='L'?l:'#ffffff',ink:i,sub:read(mix(i,k==='L'?l:'#ffffff',.25),k==='L'?l:'#ffffff',i),soft:k==='L'?mix(l,d,.2):l,fill:d}}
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
function lie(c,x,y,w,h,col,q){var n=Math.min(h*(q||.36),w*.5);c.fillStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w-n,y+h/2);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath();c.fill()}
/* 누운 끈의 위아래 박음선 */
function seam(c,x,y,w,h,col){var n=Math.min(h*.36,w*.5),e=h*.1,l=mix(col,'#ffffff',lum(col)>.3?.5:.34);c.strokeStyle=l;c.lineWidth=1.5;c.lineJoin='miter';c.beginPath();c.moveTo(x,y+e);c.lineTo(x+w-e*2.6,y+e);c.lineTo(x+w-n-e*1.3,y+h/2);c.lineTo(x+w-e*2.6,y+h-e);c.lineTo(x,y+h-e);c.stroke()}
/* 손으로 그은 듯 끝이 가늘어지는 체크 */
function tick(c,x,y,s,col){c.fillStyle=col;c.beginPath();c.moveTo(x-s*.4,y+s*.02);c.quadraticCurveTo(x-s*.27,y-s*.06,x-s*.2,y-s*.02);c.quadraticCurveTo(x-s*.12,y+s*.1,x-s*.08,y+s*.2);c.quadraticCurveTo(x+s*.12,y-s*.2,x+s*.44,y-s*.42);c.quadraticCurveTo(x+s*.14,y-s*.04,x-s*.03,y+s*.38);c.quadraticCurveTo(x-s*.08,y+s*.44,x-s*.14,y+s*.38);c.quadraticCurveTo(x-s*.22,y+s*.16,x-s*.4,y+s*.02);c.closePath();c.fill()}
var GI={};
function dyes(S){var a=[],p=S.members.slice();S.weeks.forEach(function(w){p=p.concat(w.people)});GI={};a=Q.groups(p);a.forEach(function(g,i){GI[g]=g?i:a.length>1?-1:0})}
function di(g){g=g||'';if(GI[g]===undefined){var n=Object.keys(GI).length;GI[g]=g?n:n?-1:0}return GI[g]<0?-1:GI[g]%DYE.length}
function dye(g){var i=di(g);return i<0?SLATE:DYE[i]}
function lite(g){var i=di(g);return i<0?SLITE:LITE[i]}

/* 줄 묶기: 조가 있으면 조 이름도 한 줄 */
function rows(w){var o=[],g=null,any=w.people.some(function(m){return m.g});
  Q.order(w.people).forEach(function(m){if(any&&m.g!==g){g=m.g;o.push({h:g||'그 밖',g:g})}o.push({m:m,g:m.g})});return o}
/* n칸으로 나누기: 조 이름만 칸 끝에 남지 않게, 이어지는 칸 위에는 조 이름을 다시 */
function split(list,n){var out=[],i=0;for(var k=0;k<n;k++){var left=n-k,rest=list.length-i,take=Math.ceil(rest/left),a=list.slice(i,i+take);
    while(a.length&&a[a.length-1].h&&k<n-1)a.pop();i+=a.length;
    if(k&&a.length&&!a[0].h&&a[0].g!==undefined&&list[0].h)a.unshift({h:a[0].g||'그 밖',g:a[0].g});out.push(a)}
  return out.filter(function(a){return a.length})}

function table(c,w,list,hd,x,y,W,rh,o){/* 표 한 칸. 높이를 돌려줘요. 이어서 낸 날은 끈도 이어지고, 모두 낸 사람은 진한 끈 하나예요 */
  var n=hd.length,ts=o.ts,nw=o.nw,tw=Math.min((W-nw)/n,o.cap),tx=x+W-tw*n,th=Math.min(rh*.8,62),ds=Math.min(ts*.92,tw*.5),st=Q.stats(w);
  var short=width(c,'12.30',500,ds*.72)>tw-6,hw1=0;hd.forEach(function(h){hw1=Math.max(hw1,width(c,h.name,'s',ds))});var hs=Math.max(ds*.68,Math.min(ds,ds*(tw-4)/hw1));
  hd.forEach(function(h,i){var cx=tx+tw*(i+.5);text(c,fit(c,h.name,tw-2,'s',hs),cx,y+ds,'s',hs,h.day==='주일'?C.red:C.ink,'center');text(c,short?h.num:h.date,cx,y+ds*1.95,500,ds*.72,C.sub,'center')});
  y+=ds*1.95+ts*.5;var y0=y;
  list.forEach(function(it,ix){
    if(it.h!==undefined){var ps=w.people.filter(function(p){return(p.g||'')===(it.g||'')}),al=ps.filter(function(p){return Q.got(w,p.id)===n}).length,hy=y+rh*.66+ts*.3;text(c,it.h,x,hy,'s',ts*1.12,dyeInk(it.g));text(c,'모두 낸 사람 '+al+'/'+ps.length,x+W,hy,600,ts*.66,C.sub,'right');y+=rh;return}
    var m=it.m,k=Q.got(w,m.id),full=k===n,mid=y+rh/2,col=dye(m.g),li=lite(m.g),i,s0=-1;
    text(c,fit(c,m.n,nw-ts*.35,full?800:600,ts),x,mid+ts*.36,full?800:600,ts,k?C.ink:C.sub);
    if(full){lie(c,tx,mid-th/2,tw*n,th,col);if(th>=30)seam(c,tx,mid-th/2,tw*n,th,col)}
    else for(i=0;i<=n;i++){var o1=i<n&&Q.has(w,m.id,hd[i].id);if(o1&&s0<0)s0=i;if(!o1&&s0>=0){lie(c,tx+tw*s0,mid-th/2,tw*(i-s0)-4,th,li,.24);s0=-1}}
    hd.forEach(function(h,i){var cx=tx+tw*(i+.5),got=Q.has(w,m.id,h.id),end=got&&(i===n-1||!Q.has(w,m.id,hd[i+1].id));if(got)tick(c,cx-(end?th*.14:0),mid,Math.min(th*.56,tw*.56),full?on(col):dyeInk(m.g));else{c.fillStyle=C.dot;c.beginPath();c.arc(cx,mid,Math.max(2.6,ts*.09),0,7);c.fill()}});
    y+=rh});
  return y-y0+ds*1.95+ts*.5}
function plain(){return Object.keys(GI).length<2&&!Object.keys(GI)[0]}
/* 글자로 쓸 때는 밝은 끈 색을 조금 어둡게 */
function dyeInk(g){var d=dye(g);while(1.05/(lum(d)+.05)<4.8)d=mix(d,C.ink,.12);return d}

function nameWidth(c,w,ts){var m=0;w.people.forEach(function(p){m=Math.max(m,width(c,p.n,700,ts))});return Math.min(Math.max(m,ts*2.6),ts*5.2)+ts*.6}

/* 머리. 밝은 바탕에 날짜를 크게, 그 아래 세 숫자. 오른쪽 위에는 낸 비율이 적힌 끈. k는 크기 */
function head(c,w,dept,x,W,k,full){var a=Q.stats(w),Z=pal(DYE[0],LITE[0],'L'),H=430*k,t=Q.range(w,true),s=104*k,y=0,cx=x,L=[['모두 냄',a.all],['일부',a.part],['안 냄',a.none]];
  c.fillStyle=Z.bg;c.fillRect(0,0,full,H);tag(c,x+W,window.QT.pct(a.hit,a.max),Z.fill,k*1.12);
  text(c,fit(c,dept||'큐티 체크표',W-230*k,700,34*k),x,82*k,700,34*k,Z.ink);while(width(c,t,'s',s)>W-196*k)s-=2;text(c,t,x-s*.03,82*k+s*1.14,'s',s,Z.ink);
  L.forEach(function(l){var b=String(l[1]),z=92*k,bw=width(c,b,'s',z);text(c,b,cx-z*.03,H-48*k,'s',z,Z.ink);text(c,l[0],cx+bw+12*k,H-50*k,700,30*k,Z.sub);cx+=bw+12*k+width(c,l[0],700,30*k)+52*k});
  return H}
function foot(c,w,x,y,W,k,pg){var d=w.closed?new Date(w.closed):null,r=(d?(d.getMonth()+1)+'월 '+d.getDate()+'일 마감':'')+(pg||''),z=24*k;
  [20,14,23].forEach(function(h,i){hang(c,x+i*8.5*k,y-20*k,6*k,h*k,DYE[i])});text(c,'QT Check List',x+36*k,y,700,z,C.ink);text(c,r,x+W,y,600,z,C.sub,'right')}

/* 배치만 먼저 계산 */
function plan(c,w){var hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>16,W=two&&n>6?1400:1080,P=64,cg=two?56:0,cols=two?split(ls,2):[ls],most=Math.max.apply(null,cols.map(function(a){return a.length}));
  var ts=two?(most>24?31:34):36,rh=two?(most>30?56:most>20?62:72):84,cw=(W-P*2-cg)/(two?2:1),nw=nameWidth(c,w,ts);if((cw-nw)/n<34)nw=Math.max(ts*3,cw-34*n);
  return{W:W,P:P,cg:cg,cols:cols,cw:cw,rh:rh,hd:hd,most:most,o:{ts:ts,nw:nw,cap:hd.length<5?230:150}}}
function make(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function image(w,dept,scale){var g=make(8,8).getContext('2d'),p=plan(g,w),I=p.W-p.P*2,y1=head(g,w,dept,p.P,I,1,p.W)+52,H=Math.ceil(y1+82+p.most*p.rh+118);
  scale=Math.min(scale||2,Math.sqrt(15e6/(p.W*H)));var cv=make(Math.round(p.W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/p.W,cv.height/H);
  c.fillStyle='#ffffff';c.fillRect(0,0,p.W,H);head(c,w,dept,p.P,I,1,p.W);
  p.cols.forEach(function(a,i){table(c,w,a,p.hd,p.P+(p.cw+p.cg)*i,y1,p.cw,p.rh,p.o)});
  foot(c,w,p.P,H-52,I,1);return cv}

/* A4 세로. 60명까지 한 쪽, 넘으면 다음 쪽 */
function count(w){return Math.max(1,Math.ceil(rows(w).length/64))}
function pages(w,dept,scale){var W=1240,H=1754,P=84,m=make(8,8).getContext('2d'),hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>30,out=[],pn=count(w),parts=split(ls,pn);
  scale=scale||2;
  parts.forEach(function(list,pi){var cv=make(W*scale,H*scale),c=cv.getContext('2d');c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    var y=head(c,w,dept,P,W-P*2,1,W)+50,fy=H-60,cg=64,cols=two?split(list,2):[list],most=Math.max.apply(null,cols.map(function(a){return a.length})),cw=(W-P*2-(two?cg:0))/(two?2:1);
    var room=fy-y-60-56,rh=Math.min(two?52:58,room/most),ts=Math.min(28,rh*.58),nw=nameWidth(c,w,ts);if((cw-nw)/n<30)nw=Math.max(ts*3,cw-30*n);
    cols.forEach(function(a,i){table(c,w,a,hd,P+(cw+cg)*i,y,cw,rh,{ts:ts,nw:nw,cap:hd.length<5?230:150})});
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
window.QS={image:image,pages:pages,pdf:pdf,rows:rows,split:split,fonts:fonts,pngs:pngs,book:book,sheet:sheet,dyes:dyes,pen:{C:C,DYE:DYE,text:text,width:width,fit:fit,wrap:wrap,LITE:LITE,lite:lite,pal:pal,lum:lum,con:con,hang:hang,lie:lie,tag:tag,tick:tick,mix:mix,on:on,di:di,dye:dye,dyeInk:dyeInk,plain:plain,make:make}};
})();
