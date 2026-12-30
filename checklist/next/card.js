/* 통계를 공유하는 그림. 내용은 stats.js가 만들고 여기서는 그리기만 해요.
   앱의 통계 화면과 같은 모양이에요: 흰 바탕, 제목, 요약 줄, 1px 선으로 두른 칸.
   색은 솔잎색 하나의 진하기만 바꿔 쓰고, 여러 선이 겹치는 그림에서만 색을 나눠요 */
(function(){
'use strict';
var Q=window.QC,T=window.QT,G=window.QS.pen,C=G.C,W=1080,P=56,FOOT=92,GAP=22,PD=30;

function canvas(w,h,scale){scale=Math.min(scale||2,Math.sqrt(15e6/(w*h)));var cv=G.make(Math.round(w*scale),Math.round(h*scale)),c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);c.fillStyle=C.paper;c.fillRect(0,0,w,h);return[cv,c]}
function foot(c,m,dept,y,w,pg){G.mark(c,P,y,1);G.text(c,'QT Check List',P+36,y,700,24,C.ink);G.text(c,(dept?dept+'  ':'')+m.name+(m.pg?'  '+m.pg:'')+(pg||''),w-P,y,500,24,C.sub,'right')}
/* 머리: 팀과 통계 이름, 제목, 요약 줄. 끝나는 자리를 돌려줘요 */
function head(c,m,dept,w,o){var I=w-P*2,s=54,y=62,d=m.diff||'',dw;G.text(c,G.fit(c,(dept?dept+'  ':'')+m.name,I,600,26),P,y,600,26,C.sub);
  dw=d?G.width(c,d,500,25)+20:0;while(G.width(c,m.title,'s',s)>I-dw&&s>30)s-=2;y+=64;G.text(c,m.title,P-s*.03,y,'s',s,C.ink);if(d)G.text(c,d,P+G.width(c,m.title,'s',s)+18,y,500,25,C.sub);y+=30;return y+G.strip(c,o||T.kpi(m),P,y,I,1)}

/* 한 장의 재료: 칸마다 높이를 먼저 재고(dr=0) 나중에 그려요. ncol은 긴 표를 나누는 수 */
function parts(m,ncol){
  var c=G.make(8,8).getContext('2d'),dr=0,full=/^(mgrid|ygrid|rank)$/.test(m.k),bands=[],I=W-P*2-PD*2;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||C.ink,al)}
  function R(x,y,w,h,col,r){if(dr)G.fill(c,x,y,w,h,r||0,col)}
  function wd(t,w,s){return G.width(c,t,w,s)}
  function hair(x,y,w,col){R(x,y-1,w,2,col||C.hair)}
  function shade(a){return G.mix('#ffffff',C.main,a)}

  var DRAW={cols:cols,posts:posts,rows:rows,runs:runs,diff:diff,units:units,says:says,facts:facts,names:names,heat:heat,lines:flow,dots:dots,cal:cal};
  function paint(b,y){var t=y+PD+26;X(b.t,P+PD,t,700,29);if(b.note)X(b.note,W-P-PD,t,500,24,C.sub,'right');var e=DRAW[b.k](b.s,P+PD,t+26)+PD-4;if(dr)G.box(c,P,y,W-P*2,e-y,12);return e-y}
  m.sec.forEach(function(s){if(s.img===false||m.k==='year'&&s.type==='heat'&&m.sec.some(function(q){return q.type==='lines'})||m.k==='person'&&s.r&&s.r.every(function(q){return q.v===1}))return;
    var b={s:s,k:T.kind(s),t:s.t,note:s.avg?'점선: 평균 '+Math.round(s.avg.v*100)+'%':s.type==='diff'&&s.more?'그 외 '+s.more+'명':''};b.h=Math.ceil(paint(b,0));bands.push(b)});

  /* 꺾은선. 주가 적으면 낮게 */
  function cols(s,x,y){var k=T.trim(s.c),n=k.length,h=n<4?110:n<7?150:200,cw=I/n,vs=k.filter(function(q){return q.v!==null}).map(function(q){return q.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.2),mid=(lo+hi)/2,cur=-1,pen=0;y+=30;
    function Y(v){return y+h-lowest-((v-mid)/sp+.5)*(h*.9-lowest)}function xs(i){return x+cw*(i+.5)}function val(i){return k[i]&&k[i].v!==null?k[i].v:null}function dip(i){var v=val(i);return i!==cur&&v!==null&&val(i-1)!==null&&val(i+1)!==null&&val(i-1)>v&&val(i+1)>v}
    k.forEach(function(q,i){if(q.on)cur=i});if(cur<0&&hi>0)k.forEach(function(q,i){if(q.v===hi)cur=i});
    /* 숫자를 점 아래에 적는 날이 있으면, 날짜와 겹치지 않게 바닥을 띄워요 */
    var lowest=k.some(function(q,i){return dip(i)})?44:h*.1;
    hair(x,y,I);hair(x,y+h/2,I);hair(x,y+h,I,C.grid);
    if(dr){if(s.avg){c.strokeStyle=C.sub;c.lineWidth=2;c.setLineDash([6,8]);c.beginPath();c.moveTo(x,Y(s.avg.v));c.lineTo(x+I,Y(s.avg.v));c.stroke();c.setLineDash([])}
      c.strokeStyle=C.main;c.lineWidth=4;c.lineJoin=c.lineCap='round';c.beginPath();k.forEach(function(q,i){if(q.v===null){pen=0;return}if(pen)c.lineTo(xs(i),Y(q.v));else c.moveTo(xs(i),Y(q.v));pen=1});c.stroke()}
    k.forEach(function(q,i){var on=i===cur,z=on?28:24,t;if(q.v!==null){t=String(q.r)+(on?'%':'');var ty=dip(i)?Y(q.v)+34:Y(q.v)-18,tw=wd(t,on?'s':600,z);R(xs(i)-tw/2-4,ty-z*.82,tw+8,z,C.paper);R(xs(i)-10,Y(q.v)-10,20,20,C.paper,10);R(xs(i)-(on?9:7),Y(q.v)-(on?9:7),on?18:14,on?18:14,on?C.top:C.main,9);X(t,xs(i),ty,on?'s':600,z,on?C.ink:C.sub,'center')}X(q.l,xs(i),y+h+36,on?700:500,n>8?22:24,on?C.ink:C.sub,'center')});return y+h+46}

  /* 요일이나 달 */
  function posts(s,x,y){var n=s.r.length,h=150,cw=I/n,bw=Math.min(84,cw-14),hi=T.peak(s.r),mx=Math.max.apply(null,s.r.map(function(r){return r.v}))||1,b=y+h+34;
    s.r.forEach(function(r,i){var h1=Math.max(4,h*r.v/mx),cx=x+cw*(i+.5),on=!hi||Math.round(r.v*100)>=hi;R(cx-bw/2,b-h1,bw,h1,on?C.main:C.low,5);R(cx-bw/2,b-Math.min(6,h1),bw,Math.min(6,h1),on?C.main:C.low);X(r.r,cx,b-h1-12,on?'s':600,on?27:25,on?C.ink:C.sub,'center');var w1=wd(r.l,600,25),w2=r.s?wd(r.s,500,22)+8:0;X(r.l,cx-w2/2,b+36,600,25,r.sun?C.red:C.ink,'center');if(r.s)X(r.s,cx+w1/2+8-w2/2,b+36,500,22,C.sub)});hair(x,b,I,C.grid);return b+44}

  /* 이름, 막대, 값이 한 줄 */
  function bar(o,x,y,w,rh,lw,vw,on,last){var by=y+rh/2+9;X(G.fit(c,o.l,lw-14,600,26),x,by,600,26,o.z?C.sub:C.ink);if(o.s)X(o.s,x+wd(o.l,600,26)+10,by,500,22,C.sub);var tx=x+lw,tw=w-lw-vw-18;R(tx,y+rh/2-7,tw,14,C.track,7);if(o.v>0)R(tx,y+rh/2-7,Math.max(14,tw*o.v),14,on?C.main:C.low,7);X(o.r,x+w,by,on?'s':600,26,o.z?C.sub:C.ink,'right');if(!last)hair(x,y+rh,w)}
  function rows(s,x,y){var A=s.r,two=A.length>14?ncol||2:1,L=two>1?window.QS.split(A,two):[A],g=44,w=(I-g*(two-1))/two,rh=50,hi=s.two?0:T.peak(A),lw=0,vw=0,e=y;A.forEach(function(r){lw=Math.max(lw,wd(r.l,600,26)+(r.s?wd(r.s,500,22)+10:0));vw=Math.max(vw,wd(r.r,'s',26))});lw=Math.min(lw+24,w*.55);
    L.forEach(function(a,j){var yy=y;a.forEach(function(r,i){bar(r,x+(w+g)*j,yy,w,rh,lw,vw,s.two?1:!hi||Math.round(r.v*100)>=hi,i===a.length-1);yy+=rh});e=Math.max(e,yy)});return e}
  function units(s,x,y){var all=0,hi=0;s.b.forEach(function(b){all+=b.p.length;hi=Math.max(hi,b.p.length)});s.b.forEach(function(b,i){var n=b.p.length;bar({l:b.l,v:n/(all||1),r:n+'명',z:!n},x,y,I,50,150,70,n===hi,i===s.b.length-1);y+=50});return y}

  /* 이름을 줄에 맞춰 이어 적기 */
  function flowNames(a,x,y,w){var z=27,cx=x,lh=44;y+=30;a.forEach(function(t){var tw=wd(t,500,z);if(cx>x&&cx+tw>x+w){cx=x;y+=lh}X(t,cx,y,500,z);cx+=tw+30});return y+14}
  function runs(s,x,y){s.g.forEach(function(g,i){if(i){y+=8;hair(x,y,I);y+=10}X(g.l,x,y+26,700,25,C.sub);X(g.p.length+'명',x+wd(g.l,700,25)+12,y+26,500,24,C.sub);y=flowNames(g.p.map(function(p){return p.n}),x,y+32,I)});if(s.more){X('그 외 '+s.more+'명',x,y+30,500,24,C.sub);y+=38}return y}
  function names(s,x,y){var mw=0,z=27;s.n.forEach(function(t){mw=Math.max(mw,wd(t,500,z))});var k=Math.max(1,Math.min(8,Math.floor((I+24)/(Math.min(mw,I)+24)))),cw=I/k;s.n.forEach(function(t,i){X(G.fit(c,t,cw-10,500,z),x+cw*(i%k),y+30+Math.floor(i/k)*44,500,z)});return y+Math.ceil(s.n.length/k)*44}
  /* 이름표는 왼쪽 끝, 값은 오른쪽 끝 */
  function pair(a,x,y){var mw=0;a.forEach(function(q){if(q[2])mw=Math.max(mw,wd(q[2],500,24)+14)});a.forEach(function(q,i){var by=y+34,sw=q[2]&&q[3]?mw:q[2]?wd(q[2],500,24)+12:0;X(q[0],x,by,q[3]?600:500,26,q[3]?C.ink:C.sub);if(q[3]&&q[3]!==1)X(q[3],x+wd(q[0],600,26)+10,by,500,22,C.sub);if(q[2])X(q[2],x+I,by,500,24,C.sub,'right');X(G.fit(c,q[1],I-wd(q[0],600,26)-sw-60,700,26),x+I-sw,by,700,26,C.ink,'right');y+=52;if(i<a.length-1)hair(x,y,I)});return y}
  function says(s,x,y){return pair(s.i.map(function(q){return[q.l,q.v,q.s]}),x,y)}
  function facts(s,x,y){return pair(s.r.map(function(r){return[r.l,r.r,r.s]}),x,y)}
  function diff(s,x,y){return pair(s.r.map(function(r){return[r.l,(r.b>=r.a?'+':'−')+Math.abs(r.b-r.a)+'%p',r.a+' → '+r.b+'%',r.g||1]}),x,y)}

  /* 진하기로 보는 표 */
  function heat(s,x,y){if(full)return table(s,x,y);var f=T.scale(s.rows,1),n=s.cols.length,nw=0,tw=0,rh=n>8?48:56,g=5;s.rows.forEach(function(r){nw=Math.max(nw,wd(r.l,600,25));if(r.r)tw=Math.max(tw,wd(r.r,'s',26)+18)});nw=Math.min(nw,I*.3)+18;var x0=x+nw,cw=(I-nw-tw)/n;
    s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5)-g/2,y+22,500,Math.min(24,cw*.36),k==='주일'?C.red:C.sub,'center')});if(s.foot)X('합계',x+I,y+22,500,23,C.sub,'right');y+=36;
    s.rows.forEach(function(r){X(G.fit(c,r.l,nw-12,600,25),x,y+rh/2+7,600,25);r.c.forEach(function(k,i){if(!k)return;var b=shade(f(s.num===1?k.r/100:k.v)),z=Math.min(26,cw*.4);R(x0+cw*i,y,cw-g,rh-g,b,5);X(String(k.r),x0+cw*(i+.5)-g/2,y+(rh-g)/2+z*.36,600,z,G.on(b),'center')});if(r.r)X(r.r,x+I,y+rh/2+7,'s',26,C.ink,'right');y+=rh});
    if(s.foot){X(s.foot.l,x,y+34,600,25);s.foot.c.forEach(function(k,i){X(String(k),x0+cw*(i+.5)-g/2,y+34,'s',26,C.ink,'center')});X(s.foot.r,x+I,y+34,'s',26,C.ink,'right');y+=44}return y}
  /* 한 사람씩 보는 긴 표 */
  function table(s,x,y){var nc=s.rows.length>14&&(ncol?ncol>1:s.two)?ncol||2:1,L=nc>1?window.QS.split(s.rows,nc):[s.rows],gap=40,w=(I-gap*(nc-1))/nc,n=s.cols.length,nw=0,tw=0,e=y,rh=46,g=4;s.rows.forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,wd(r.l,600,25));tw=Math.max(tw,wd(r.r||'','s',25)+18)});nw=Math.min(nw,w*.36)+18;var cw=Math.min(120,(w-nw-tw)/n);
    L.forEach(function(a,j){var x1=x+(w+gap)*j,x0=x1+w-tw-cw*n,yy=y;s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5)-g/2,yy+20,500,Math.min(22,cw*.36),C.sub,'center')});yy+=32;
      a.forEach(function(r){if(r.h!==undefined){X(r.h,x1,yy+36,700,25,C.sub);yy+=48;hair(x1,yy-3,w);return}X(G.fit(c,r.l,nw-10,600,25),x1,yy+31,600,25);
        r.c.forEach(function(k,i){if(!k)return;var b=shade(T.scale(0,0)(s.num===1?k.r/100:k.v)),z=Math.min(24,cw*.42);R(x0+cw*i,yy,cw-g,rh-g,b,4);X(String(k.r),x0+cw*(i+.5)-g/2,yy+(rh-g)/2+z*.36,600,z,G.on(b),'center')});if(r.r)X(r.r,x1+w,yy+31,700,25,C.ink,'right');yy+=rh});e=Math.max(e,yy)});return e}

  /* 기수마다 선 하나. 이름은 선 끝에 */
  function flow(s,x,y){var n=s.cols.length,g=36,h=Math.max(n<4?150:220,s.s.length*g),lw=0,all=[];s.s.forEach(function(q){var v=null;q.v.forEach(function(z){if(z!==null){v=z;all.push(z)}});q.e=v;lw=Math.max(lw,wd(q.l+' ',600,25)+wd(Math.round((v||0)*100)+'%',700,25))});lw=Math.min(lw,I*.36)+58;y+=8;var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),sp=Math.max(hi-lo,.2),pw=I-lw,X1=function(i){return x+8+(n<2?pw/2:(pw-16)*i/(n-1))},Y=function(v){return y+10+(h-20)*(1-(v-lo)/sp)};
    hair(x,y,pw);hair(x,y+h/2,pw);hair(x,y+h,pw,C.grid);
    s.s.forEach(function(q){if(!dr)return;var pen=0;c.strokeStyle=q.avg?C.sub:G.line(q.g);c.lineWidth=q.avg?3:4;c.lineJoin=c.lineCap='round';c.setLineDash(q.avg?[6,9]:[]);c.beginPath();q.v.forEach(function(v,i){if(v===null){pen=0;return}if(pen)c.lineTo(X1(i),Y(v));else c.moveTo(X1(i),Y(v));pen=1});c.stroke();c.setLineDash([])});
    var e=s.s.map(function(q){return{q:q,y:Y(q.e===null?lo:q.e)}}).sort(function(a,b){return a.y-b.y}),i;for(i=1;i<e.length;i++)if(e[i].y<e[i-1].y+g)e[i].y=e[i-1].y+g;var ov=e[e.length-1].y-(y+h);if(ov>0){e[e.length-1].y-=ov;for(i=e.length-2;i>=0;i--)if(e[i].y>e[i+1].y-g)e[i].y=e[i+1].y-g}
    e.forEach(function(z){var q=z.q,v=q.e===null?'':Math.round(q.e*100)+'%',col=q.avg?C.sub:C.ink,x0=x+pw+16;R(x0,z.y-7,14,14,q.avg?C.sub:G.line(q.g),7);X(G.fit(c,q.l,lw-50-wd(v,700,25),600,25),x0+24,z.y+9,600,25,col);X(v,x+I,z.y+9,700,25,col,'right')});
    var st=Math.ceil(n/6);s.cols.forEach(function(t,i){if((n-1-i)%st)return;X(t,X1(i),y+h+34,500,23,C.sub,i?i===n-1?'right':'center':'left')});return y+h+44}
  /* 요일과 주 */
  function week(s,x,y,most,fn){var lb=58,n=s.cols.length,cz=Math.min(n<7?130:most,(I-lb)/n),g=Math.max(2,Math.min(6,cz*.1)),rh=Math.min(46,Math.max(24,cz));s.cols.forEach(function(k,i){if(k&&(i<n-2||n<9))X(k,x+lb+cz*i,y+20,500,22,C.sub)});y+=34;s.rows.forEach(function(r){X(r.l,x,y+rh/2+7,500,23,r.l==='주일'?C.red:C.sub);r.c.forEach(function(k,i){if(k)R(x+lb+cz*i,y,cz-g,rh-g,fn(k),Math.min(5,cz*.16))});y+=rh});return y}
  function dots(s,x,y){var f=T.scale(s.rows,1);return week(s,x,y,46,function(k){return shade(f(k.v))})}
  function cal(s,x,y){return week(s,x,y,72,function(k){var o=k.filter(function(z){return z.on}).length;return shade(!o?.1:o===k.length?1:.45)})}

  return{bands:bands,band:function(c1,b,y){c=c1;dr=1;paint(b,y);dr=0}}}

function top(m){return m.k==='star'?0:Math.ceil(head(G.make(8,8).getContext('2d'),m,'',W))}
function image(m,dept,scale){if(m.k==='star')return poster(m,dept,scale);
  var p=parts(m),y=top(m),H=y+FOOT,a;p.bands.forEach(function(b){H+=b.h+GAP});a=canvas(W,H,scale);head(a[1],m,dept,W);p.bands.forEach(function(b){y+=GAP;p.band(a[1],b,y);y+=b.h});foot(a[1],m,dept,H-36,W);return a[0]}

/* 모두 낸 사람: 조마다 이름을 한 칸씩 */
function poster(m,dept,scale,tall){var n=m.p.length,c=G.make(8,8).getContext('2d'),dr=0,H=0,I=W-P*2,gs=Q.groups(m.p),many=gs.length>1,z=n<9?34:n<40?29:26,mw=0;
  m.p.forEach(function(p){mw=Math.max(mw,G.width(c,p.n,600,z))});var k=Math.max(1,Math.min(n<5?2:n<13?3:6,Math.floor(I/(Math.min(mw,I*.5)+z*2.6)))),cw=I/k,rh=z*2;
  function run(){var y=head(c,{title:m.title,name:'모두 낸 사람'},dept,W,[{l:'모두 냄',v:n,u:'명'},{l:'전체',v:m.of,u:'명'},{l:'설교',v:m.ser,u:'편'}])+24,y0=y;
    if(dr){c.save();G.round(c,P,y0,I,H-FOOT-y0,10);c.clip()}
    gs.forEach(function(g){var a=m.p.filter(function(p){return(p.g||'')===(g||'')});if(many){if(dr){c.fillStyle=C.pale;c.fillRect(P,y,I,46);G.text(c,T.gname(g),P+20,y+32,700,25,C.ink);G.text(c,a.length+'명',P+30+G.width(c,T.gname(g),700,25),y+32,500,23,C.sub);c.fillStyle=C.grid;c.fillRect(P,y+45,I,2)}y+=46}
      a.forEach(function(p,i){var x=P+cw*(i%k),yy=y+Math.floor(i/k)*rh;if(!dr)return;if(i%k===0){c.fillStyle=C.grid;c.fillRect(P,yy+rh-1,I,2)}G.tick(c,x+z*1.05,yy+rh/2,z*.8,C.main);G.text(c,G.fit(c,p.n,cw-z*2.1,600,z),x+z*1.8,yy+rh/2+z*.36,600,z,C.ink)});y+=Math.ceil(a.length/k)*rh});
    H=y+FOOT;if(dr){c.restore();G.box(c,P,y0,I,y-y0,10,C.grid)}}
  run();var h=Math.max(H,tall||0),a=canvas(W,h,scale);c=a[1];dr=1;run();foot(c,m,dept,h-36,W);return a[0]}

/* A4. 한 장에 다 넣으려고 줄이지 않고 다음 쪽으로 넘겨요 */
function shell(z){var PW=Math.round(2480*z),PH=Math.round(3508*z),cv=G.make(PW,PH),c=cv.getContext('2d');c.fillStyle=C.paper;c.fillRect(0,0,PW,PH);return[cv,c,PW,PH]}
var A4=Math.floor(W*3508/2480);
/* 쪽 수가 가장 적고, 그 가운데 가장 고르게 나뉘는 자리 */
function split(hs,H){var n=hs.length,cap=A4*1.06-FOOT,best=null;hs=hs.map(function(h){return h+GAP});
  function go(i,room,cur,out){if(best&&out.length>best.n)return;if(i===n){var a=out.concat([cur]),hi=0,lo=1e9;a.forEach(function(q,k){var t=k?0:H;q.forEach(function(v){t+=hs[v]});hi=Math.max(hi,t);lo=Math.min(lo,t)});if(!best||a.length<best.n||a.length===best.n&&hi-lo<best.d)best={n:a.length,d:hi-lo,a:a};return}
    if(hs[i]<=room||!cur.length&&out.length)go(i+1,room-hs[i],cur.concat([i]),out);if(cur.length||!out.length)go(i+1,cap-hs[i],[i],out.concat([cur]))}
  go(0,cap-H,[],[]);return best.a}
function pages(m,dept,z){z=z||1;
  if(m.k==='star')return[function(){var s=shell(z),im=poster(m,dept,2.2*z,A4),k=Math.min(s[2]/im.width,s[3]/im.height);s[1].drawImage(im,(s[2]-im.width*k)/2,0,im.width*k,im.height*k);im.width=im.height=1;return s[0]}];
  if(/^(mgrid|ygrid|rank)$/.test(m.k))return[function(){return single(m,dept,z)}];
  var p=parts(m),H=top(m),a=split(p.bands.map(function(b){return b.h}),H);
  return a.map(function(q,i){return function(){var s=shell(z),c=s[1],y=i?P-GAP:H,h=y+FOOT,k;q.forEach(function(v){h+=p.bands[v].h+GAP});k=Math.min(s[2]/W,s[3]/h);c.scale(k,k);c.translate((s[2]/k-W)/2,0);if(!i)head(c,m,dept,W);
    q.forEach(function(v){y+=GAP;p.band(c,p.bands[v],y);y+=p.bands[v].h});foot(c,m,dept,s[3]/k-44,W,a.length>1?'  '+(i+1)+'/'+a.length:'');return s[0]}})}
/* 긴 표 하나짜리 장: 사람이 많으면 줄을 서너 칸으로 늘려 종이를 다 써요 */
function single(m,dept,z){var s=shell(z),c=s[1],w0=W,best=0,n=1,p,j,k,h,sec=m.sec[0],len=(sec.rows||sec.r).length,u=sec.cols&&sec.cols.length>6?.82:.5;
  function take(j){W=Math.max(w0,w0*j*u);p=parts(m,j);h=top(m)+GAP+p.bands[0].h+FOOT;return Math.min(s[2]/W,s[3]/h)}
  if(len>14)for(j=1;j<5;j++){k=take(j);if(k>best*1.02){best=k;n=j}}
  k=take(n);c.scale(k,k);c.translate((s[2]/k-W)/2,0);head(c,m,dept,W);p.band(c,p.bands[0],top(m)+GAP);foot(c,m,dept,s[3]/k-44,W);W=w0;return s[0]}
T.image=image;T.pages=pages;
})();
