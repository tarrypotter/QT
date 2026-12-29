/* 공유하는 표. 그림(긴 한 장)과 PDF(A4)를 같은 붓으로 그려요. 언제나 밝은 바탕이에요. */
(function(){
'use strict';
var Q=window.QC,C={ink:'#17181a',sub:'#6d7278',line:'#e6e8eb',empty:'#eef0f2',part:'#ffd3bd',partInk:'#b23c08',full:'#ff5c1a',num:'#d9430a'};
var FF='"SUIT Variable","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
function font(c,w,s){c.font=w+' '+s+'px '+FF}
function text(c,t,x,y,w,s,col,al){font(c,w,s);c.fillStyle=col;c.textAlign=al||'left';c.textBaseline='alphabetic';c.fillText(t,x,y)}
function width(c,t,w,s){font(c,w,s);return c.measureText(t).width}
function fit(c,t,max,w,s){if(width(c,t,w,s)<=max)return t;while(t.length>1&&width(c,t+'…',w,s)>max)t=t.slice(0,-1);return t+'…'}
function rr(c,x,y,w,h,a,b,d,e){/* 모서리 넷: 왼위 오위 오아래 왼아래 */
  c.beginPath();c.moveTo(x+a,y);c.lineTo(x+w-b,y);c.arcTo(x+w,y,x+w,y+b,b);c.lineTo(x+w,y+h-d);c.arcTo(x+w,y+h,x+w-d,y+h,d);c.lineTo(x+e,y+h);c.arcTo(x,y+h,x,y+h-e,e);c.lineTo(x,y+a);c.arcTo(x,y,x+a,y,a);c.closePath()}
function tick(c,x,y,s,col){c.strokeStyle=col;c.lineWidth=s*.17;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(x-s*.34,y+s*.03);c.lineTo(x-s*.09,y+s*.27);c.lineTo(x+s*.36,y-s*.25);c.stroke()}
function mark(c,x,y,s,a,b){var u=s/64;[[8,9,48,1],[8,25.5,31,1],[43,25.5,13,0],[8,42,13,0],[25,42,31,1]].forEach(function(r){c.fillStyle=r[3]?a||C.full:b||'#ffb494';rr(c,x+r[0]*u,y+r[1]*u,r[2]*u,13*u,4.5*u,4.5*u,4.5*u,4.5*u);c.fill()})}

/* 줄 묶기: 조가 있으면 조 이름도 한 줄 */
function rows(w){var o=[],g=null,any=w.people.some(function(m){return m.g});
  Q.order(w.people).forEach(function(m){if(any&&m.g!==g){g=m.g;o.push({h:g||'그 밖',g:g})}o.push({m:m,g:m.g})});return o}
/* n칸으로 나누기: 조 이름만 칸 끝에 남지 않게, 이어지는 칸 위에는 조 이름을 다시 */
function split(list,n){var out=[],i=0;for(var k=0;k<n;k++){var left=n-k,rest=list.length-i,take=Math.ceil(rest/left),a=list.slice(i,i+take);
    while(a.length&&a[a.length-1].h&&k<n-1)a.pop();i+=a.length;
    if(k&&a.length&&!a[0].h&&a[0].g!==undefined&&list[0].h)a.unshift({h:a[0].g||'그 밖'});out.push(a)}
  return out.filter(function(a){return a.length})}

function table(c,w,list,hd,x,y,W,rh,o){/* 표 한 칸. 높이를 돌려줘요 */
  var n=hd.length,ts=o.ts,nw=o.nw,tw=Math.min((W-nw)/n,o.cap),tx=x+W-tw*n,gap=Math.min(6,tw*.1),th=rh-Math.max(10,rh*.18),r=Math.min(th*.3,16),ds=Math.min(ts*.86,tw*.5);
  var short=width(c,'12.30',500,ds*.76)>tw-6,hw1=0;hd.forEach(function(h){hw1=Math.max(hw1,width(c,h.name,700,ds))});var hs=Math.max(ds*.68,Math.min(ds,ds*(tw-4)/hw1));
  hd.forEach(function(h,i){var cx=tx+tw*(i+.5);text(c,fit(c,h.name,tw-2,700,hs),cx,y+ds,700,hs,h.day==='주일'?C.num:C.ink,'center');text(c,short?h.num:h.date,cx,y+ds+ds*.98,500,ds*.76,C.sub,'center')});
  y+=ds*1.98+14;var y0=y;
  list.forEach(function(it){
    if(it.h!==undefined){text(c,it.h,x,y+rh*.5+ts*.42,700,ts*.8,C.sub);c.fillStyle=C.line;var hw=width(c,it.h,700,ts*.8);c.fillRect(x+hw+12,y+rh*.5+ts*.12,W-hw-12,2);y+=rh;return}
    var m=it.m,k=Q.got(w,m.id),full=k===n,mid=y+rh/2;
    text(c,fit(c,m.n,nw-ts*.35,k?700:500,ts),x,mid+ts*.36,k?700:500,ts,k?C.ink:C.sub);
    hd.forEach(function(h,i){var on=Q.has(w,m.id,h.id),l=i&&Q.has(w,m.id,hd[i-1].id),rt=i<n-1&&Q.has(w,m.id,hd[i+1].id),a=tx+tw*i,L=on&&l?0:gap/2,R=(on&&rt)||i===n-1?0:gap/2;
      c.fillStyle=on?(full?C.full:C.part):C.empty;var p=on&&l?0:r,q=on&&rt?0:r;
      rr(c,a+L-(L?0:.5),mid-th/2,tw-L-R+(L?0:.5)+(R?0:.5),th,p,q,q,p);c.fill();
      if(on)tick(c,a+tw/2,mid,Math.min(th*.6,tw*.6),full?'#fff':C.partInk)});
    y+=rh});
  return y-y0+ds*1.98+14}

function nameWidth(c,w,ts){var m=0;w.people.forEach(function(p){m=Math.max(m,width(c,p.n,700,ts))});return Math.min(Math.max(m,ts*2.6),ts*5.2)+ts*.6}

function head(c,w,dept,x,y,W,k){/* 제목과 숫자. k는 크기 */
  var st=Q.stats(w),n=st.n;
  var hs=34*k;mark(c,x-hs*.14,y-hs*.9,hs*1.12);text(c,fit(c,dept||'QT Check List',W*.6,700,hs),x+hs*1.15,y,700,hs,C.ink);
  if(dept){text(c,'QT Check List',x+W,y,600,24*k,C.sub,'right')}
  y+=100*k;text(c,Q.range(w,true),x-2*k,y,800,74*k,C.ink);
  y+=132*k;var cw=W/3,big=92*k;
  [['모두 냄',st.all,C.num],['일부 냄',st.part,C.ink],['안 냄',st.none,C.ink]].forEach(function(a,i){var xx=x+cw*i,s=String(a[1]),bw=width(c,s,800,big);
    text(c,s,xx-3*k,y,800,big,a[2]);text(c,'명',xx+bw+4*k,y,700,34*k,a[2]);text(c,a[0],xx,y+44*k,600,28*k,C.sub)});
  y+=76*k;var bh=14*k,px=x,seg=[[st.all,C.full],[st.part,C.part],[st.none,C.empty]].filter(function(a){return a[0]}),G=5*k,tot=W-G*(seg.length-1);
  seg.forEach(function(a,i){var ww=n?tot*a[0]/n:0,l=i?3*k:bh/2,r=i<seg.length-1?3*k:bh/2;l=Math.min(l,ww/2);r=Math.min(r,ww/2);c.fillStyle=a[1];rr(c,px,y,ww,bh,l,r,r,l);c.fill();px+=ww+G});
  return y+bh}
function foot(c,w,x,y,W,k,pg){var st=Q.stats(w),t=Q.heads(w).map(function(h){return h.name+' '+st.by[h.id]+'명'}).join('  ·  '),d=w.closed?new Date(w.closed):null;
  c.fillStyle=C.line;c.fillRect(x,y,W,2*k);var r=(d?(d.getMonth()+1)+'월 '+d.getDate()+'일 마감':'')+(pg||''),rw=width(c,r,600,24*k);
  var s=24*k;while(width(c,t,600,s)>W-rw-24*k&&s>15*k)s-=k;text(c,t,x,y+44*k,600,s,C.sub);text(c,r,x+W,y+44*k,600,24*k,C.ink,'right')}

/* 배치만 먼저 계산 */
function plan(c,w){var hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>16,W=two&&n>6?1400:1080,P=60,cg=two?52:0,cols=two?split(ls,2):[ls],most=Math.max.apply(null,cols.map(function(a){return a.length}));
  var ts=two?(most>24?31:34):36,rh=two?(most>30?58:most>20?64:76):82,cw=(W-P*2-cg)/(two?2:1),nw=nameWidth(c,w,ts);if((cw-nw)/n<34)nw=Math.max(ts*3,cw-34*n);
  return{W:W,P:P,cg:cg,cols:cols,cw:cw,rh:rh,hd:hd,most:most,o:{ts:ts,nw:nw,cap:150}}}
function make(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
function image(w,dept,scale){var p=plan(make(8,8).getContext('2d'),w),y0=92,HH=470,k=1,H=Math.ceil(y0+330+56+80+p.most*p.rh+40+92);
  scale=Math.min(scale||2,Math.sqrt(15e6/(p.W*H)));var cv=make(Math.round(p.W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/p.W,cv.height/H);
  c.fillStyle='#fff';c.fillRect(0,0,p.W,H);var y=head(c,w,dept,p.P,y0,p.W-p.P*2,k)+56,b=0;
  p.cols.forEach(function(a,i){b=Math.max(b,table(c,w,a,p.hd,p.P+(p.cw+p.cg)*i,y,p.cw,p.rh,p.o))});
  foot(c,w,p.P,y+b+30,p.W-p.P*2,1);return cv}

/* A4 세로. 60명까지 한 쪽, 넘으면 다음 쪽 */
function count(w){return Math.max(1,Math.ceil(rows(w).length/64))}
function pages(w,dept,scale){var W=1240,H=1754,P=84,m=make(8,8).getContext('2d'),hd=Q.heads(w),n=hd.length,ls=rows(w),two=ls.length>30,out=[],pn=count(w),parts=split(ls,pn);
  scale=scale||2;
  parts.forEach(function(list,pi){var cv=make(W*scale,H*scale),c=cv.getContext('2d');c.scale(scale,scale);c.fillStyle='#fff';c.fillRect(0,0,W,H);
    var y=head(c,w,dept,P,112,W-P*2,.92)+50,fy=H-104,cg=56,cols=two?split(list,2):[list],most=Math.max.apply(null,cols.map(function(a){return a.length})),cw=(W-P*2-(two?cg:0))/(two?2:1);
    var room=fy-y-20-74,rh=Math.min(two?52:58,room/most),ts=Math.min(28,rh*.58),nw=nameWidth(c,w,ts);if((cw-nw)/n<30)nw=Math.max(ts*3,cw-30*n);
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
  return Promise.race([Promise.all([500,600,700,800].map(function(w){return f.load(w+' 40px "SUIT Variable"','가A1')})),new Promise(function(r){setTimeout(r,4000)})]).catch(function(){})}
function base(w,dept){return'QT-Check-List_'+(dept?dept.replace(/[\\\/:*?"<>|\s]+/g,'')+'_':'')+Q.range(w).replace(/\s/g,'').replace('–','-')}
/* 여러 장을 차례로. list는 {name,png(),pdf:[쪽 그리기]}, step(몇 번째,모두)이 false면 그만둬요 */
function each(a,step,fn){return a.reduce(function(p,x,i){return p.then(function(){if(step&&step(i,a.length)===false)throw new Error('그만둠');return new Promise(function(r){setTimeout(r,0)})}).then(function(){return fn(x)})},Promise.resolve())}
function pngs(list,step){var o=[];return fonts().then(function(){return each(list,step,function(x){var cv=x.png();return blob(cv,'image/png').then(function(b){cv.width=cv.height=1;o.push({blob:b,name:x.name+'.png',type:'image/png'})})})}).then(function(){return{files:o,shots:o.map(function(f){return f.blob})}})}
function book(list,name,title,step){var js=[],shots=[],p=[];list.forEach(function(x){p=p.concat(x.pdf)});
  return fonts().then(function(){return each(p,step,function(f){var cv=f(),W=cv.width,H=cv.height;return blob(cv,'image/jpeg',.94).then(function(b){cv.width=cv.height=1;shots.push(b);return buf(b)}).then(function(a){js.push({b:new Uint8Array(a),w:W,h:H})})})}).then(function(){return{files:[{blob:pdf(js,title),name:name+'.pdf',type:'application/pdf'}],shots:shots}})}
/* 체크표 한 장 */
function sheet(w,dept,z){var ps=null,a=[];for(var i=0;i<count(w);i++)a.push(function(i){return function(){ps=ps||pages(w,dept,2*(z||1));return ps[i]}}(i));return{name:base(w,dept),png:function(){return image(w,dept,2*(z||1))},pdf:a}}
window.QS={image:image,pages:pages,pdf:pdf,rows:rows,split:split,fonts:fonts,pngs:pngs,book:book,sheet:sheet,pen:{C:C,text:text,width:width,fit:fit,rr:rr,mark:mark,make:make}};
})();
