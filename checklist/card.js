/* 통계를 공유하는 그림. 내용은 stats.js가 만들고 여기서는 그리기만 해요.
   인쇄한 보고서처럼: 상자 없이 얇은 가로줄과 여백으로 나누고, 글자는 먹색, 색은 가장 높은 값에만 써요.
   가로는 여섯 칸(I/6)으로 나눠서, 이름표와 막대와 이름이 모두 같은 자리에서 시작해요 */
(function(){
'use strict';
var Q=window.QC,T=window.QT,G=window.QS.pen,C=G.C,W=1080,P=64,FOOT=108,RUN=P+34;

function canvas(w,h,scale){scale=Math.min(scale||2,Math.sqrt(15e6/(w*h)));var cv=G.make(Math.round(w*scale),Math.round(h*scale)),c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);c.fillStyle=C.paper;c.fillRect(0,0,w,h);return[cv,c]}
function foot(c,m,dept,y,w,pg){G.feet(c,P,y,w-P*2,1,(dept?dept+'  ':'')+m.name+(m.pg?'  '+m.pg:'')+(pg||''))}
/* 머리: 큰 숫자는 하나(제출률), 나머지는 한 줄로 */
function head(c,m,dept,w,o){var k=o||T.kpi(m);return G.mast(c,{dept:dept,name:m.name,title:m.title,cap:k[0].l,big:k[0].v+k[0].u,line:k.slice(1).map(function(q){return{l:q.l,v:q.v+q.u}}),diff:m.diff||''},P,w-P*2,1)}
/* 이어지는 쪽의 머리는 한 줄만 */
function runhead(c,m,dept,w){G.text(c,(dept?dept+'  ':'')+m.name+'  '+m.title,P,P+10,400,22,C.sub);G.rule(c,P,RUN-2.5,w-P*2,C.ink,2.5)}
function gana(a,f){return a.slice().sort(function(x,y){x=f?f(x):x;y=f?f(y):y;return x<y?-1:x>y?1:0})}

/* 한 장의 재료: 구역마다 높이를 먼저 재고(dr=0) 나중에 그려요. ncol은 긴 표를 나누는 수 */
function parts(m,ncol){
  var c=G.make(8,8).getContext('2d'),dr=0,full=/^(mgrid|ygrid|rank)$/.test(m.k),bands=[],I=W-P*2,U=I/6;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||C.ink,al)}
  function N(t,x,y,w,s,col,al){if(dr)G.fig(c,t,x,y,w,s,col||C.ink,al)}
  function R(x,y,w,h,col){if(!dr||w<=0||h<=0)return;c.fillStyle=col;c.fillRect(x,y,w,h)}
  function dot(x,y,r,col){if(!dr)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  function wd(t,w,s){return G.width(c,t,w,s)}
  function nd(t,w,s){return G.figw(c,t,w,s)}
  function hair(x,y,w,col){if(dr)G.rule(c,x,y-.75,w,col)}
  /* 회색의 진하기. 1은 강조색 */
  function tone(a){return a>=1?C.point:G.mix('#ffffff','#838c86',a)}
  /* 여섯 칸 자리에 맞춘 이름표 폭 */
  function snap(w,most){return Math.min(most||I/2,Math.ceil(w/U)*U)}

  var DRAW={cols:cols,posts:posts,rows:rows,runs:runs,diff:diff,units:units,says:says,facts:facts,names:names,heat:heat,lines:flow,dots:dots,cal:cal};
  function paint(b,y,first){if(!first)hair(P,y,I);X(b.t,P,y+62,'s',30);if(b.note)X(b.note,W-P,y+62,400,22,C.sub,'right');return DRAW[b.k](b.s,P,y+92)+38-y}
  m.sec.forEach(function(s){if(s.img===false||m.k==='year'&&s.type==='heat'&&m.sec.some(function(q){return q.type==='lines'})||m.k==='person'&&s.r&&s.r.every(function(q){return q.v===1}))return;
    var b={s:s,k:T.kind(s),t:s.t,note:s.type==='diff'&&s.more?'그 외 '+s.more+'명':''};b.h=Math.ceil(paint(b,0));bands.push(b)});

  /* 왼쪽 눈금: 자료가 들어가는 구간을 두세 칸으로 */
  function ticks(vs){var lo=Math.min.apply(null,vs)*100,hi=Math.max.apply(null,vs)*100,st=[10,20,25,50].filter(function(q){return Math.ceil(hi/q-.001)-Math.floor(lo/q+.001)<=3})[0]||50,a=Math.floor(lo/st+.001)*st,b=Math.ceil(hi/st-.001)*st,o=[],v;while(b-a<st*2){if(b<100)b+=st;else a-=st}for(v=a;v<=b;v+=st)o.push(v);return o}
  function scaleY(tk,y,h){var a=tk[0],b=tk[tk.length-1];return function(v){return y+h-(v*100-a)/(b-a)*h}}
  function grids(tk,Y,x,w){tk.forEach(function(v,i){var q=Y(v/100);N(v+'%',x+54,q+7,400,20,C.sub,'right');hair(x+68,q,w-68,i?C.hair:C.ink)})}
  function path(p,col,lw,dash){if(!dr)return;var pen=0;c.strokeStyle=col;c.lineWidth=lw;c.lineJoin='round';c.lineCap=dash?'butt':'round';c.setLineDash(dash||[]);c.beginPath();p.forEach(function(q){if(!q){pen=0;return}if(pen)c.lineTo(q[0],q[1]);else c.moveTo(q[0],q[1]);pen=1});c.stroke();c.setLineDash([])}

  /* 꺾은선. 숫자는 꺾은선, 눈금 줄, 평균 줄을 모두 피해 점 위나 아래, 더 가까운 쪽에 */
  function cols(s,x,y){var k=T.trim(s.c),n=k.length,h=n<4?130:n<7?170:210,rx=s.avg?112:0,ax=68,pw=I-ax-rx,cw=pw/n,vs=k.filter(function(q){return q.v!==null}).map(function(q){return q.v}),hi=Math.max.apply(null,vs),cur=-1;y+=26;
    k.forEach(function(q,i){if(q.on)cur=i});if(cur<0&&hi>0)k.forEach(function(q,i){if(q.v===hi)cur=i});
    var av=null,p,Y,rows=[],best=null,put=k.map(function(q,i){var on=i===cur,z=on?27:22,w=on?800:500,t=q.r+(on&&n<11?'%':'');return{t:t,z:z,w:w,ch:z*.74,tw:nd(t,w,z)}});
    /* 가로로 a부터 b까지, 선이 지나는 가장 높은 곳과 낮은 곳 */
    function span(a,b){var lo=1e9,up=-1e9;function add(v){lo=Math.min(lo,v);up=Math.max(up,v)}p.forEach(function(q,i){if(!q)return;if(q[0]>=a&&q[0]<=b)add(q[1]);var r=p[i+1];if(r)[a,b].forEach(function(e){if(e>q[0]&&e<r[0])add(q[1]+(r[1]-q[1])*(e-q[0])/(r[0]-q[0]))})});return[lo,up]}
    /* 줄에 닿으면 줄을 넘어갈 때까지 바깥으로 */
    function clear(b,ch,d){for(var i=d<0?rows.length-1:0;i>=0&&i<rows.length;i+=d){var r=rows[i];if(b>r-6&&b-ch<r+6)b=d<0?r-6:r+6+ch}return b}
    function place(i){var q=p[i],o=put[i],g=span(q[0]-o.tw/2-5,q[0]+o.tw/2+5),up=clear(g[0]-12,o.ch,-1),dn=clear(g[1]+12+o.ch,o.ch,1),a=q[1]-up+(up-o.ch<y-34?900:0),b=dn-o.ch-q[1]+(dn>y+h-6?900:4);return a<=b?[up,a]:[dn,b]}
    function lay(tk,ht){h=ht;Y=scaleY(tk,y,h);av=s.avg?Y(s.avg.v):null;p=k.map(function(q,i){return q.v===null?null:[x+ax+cw*(i+.5),Y(q.v)]});rows=tk.map(function(v){return Y(v/100)}).concat(av===null?[]:[av]).sort(function(a,b){return a-b});var c=0,l=p.map(function(q,i){if(!q)return null;var r=place(i),e=Math.max(0,r[1]-14);c+=e*e;return r[0]});return{tk:tk,h:ht,l:l,c:c}}
    /* 숫자가 점에서 가장 덜 떨어지는 눈금과 높이를 골라요 */
    var t0=ticks(vs),st=t0[1]-t0[0],lo=t0[0],up=t0[t0.length-1],h0=h;[t0,lo>0&&t0.length<5?[lo-st].concat(t0):0,up<100&&t0.length<5?t0.concat(up+st):0].forEach(function(tk,j){if(tk)[0,15,30,45].forEach(function(a){var r=lay(tk,h0+a);r.c+=j*60+a*2;if(!best||r.c<best.c)best=r})});
    var tk=best.tk,at0=lay(tk,best.h).l;
    if(av!==null){path([[x+ax,av],[x+I-rx,av]],C.sub,1.5,[5,6]);var at=Math.round(s.avg.v*100)+'%';N(at,x+I,av+7,600,21,C.ink,'right');X('평균',x+I-nd(at,600,21)-7,av+7,400,21,C.sub,'right')}
    k.forEach(function(q,i){if(!p[i])return;var o=put[i];N(o.t,p[i][0],at0[i],o.w,o.z,i===cur?C.point:C.sub,'center')});
    grids(tk,Y,x,I-rx);path(p,C.ink,2.75);
    k.forEach(function(q,i){var on=i===cur;if(p[i]){dot(p[i][0],p[i][1],on?7:4,on?C.point:C.ink)}N(q.l,x+ax+cw*(i+.5),y+h+34,on?700:400,n>8?20:22,on?C.ink:C.sub,'center')});return y+h+40}

  /* 요일이나 달. 가장 높은 막대만 진하게 */
  function posts(s,x,y){var n=s.r.length,h=150,cw=I/n,bw=Math.min(60,cw*.5),hi=T.peak(s.r),mx=Math.max.apply(null,s.r.map(function(r){return r.v}))||1,b=y+h+34;
    s.r.forEach(function(r,i){var h1=Math.max(2,h*r.v/mx),cx=x+cw*(i+.5),on=hi&&Math.round(r.v*100)>=hi,w=on?700:500;R(cx-bw/2,b-h1,bw,h1,on?C.point:C.bar);N(r.r,cx,b-h1-12,on?800:500,on?27:23,on?C.point:C.sub,'center');var w1=wd(r.l,w,24),w2=r.s?nd(r.s,400,21)+8:0;X(r.l,cx-(w1+w2)/2,b+34,w,24,C.ink);if(r.s)N(r.s,cx+(w1+w2)/2,b+34,400,21,C.sub,'right')});hair(x,b,I,C.ink);return b+40}

  /* 이름, 얇은 막대, 값이 한 줄 */
  function bar(o,x,y,w,rh,lw,vw,on){var by=y+rh/2+9,tx=x+lw,tw=w-lw-vw-22,f=on?700:500;X(G.fit(c,o.l,lw-14,f,25),x,by,f,25,o.z?C.sub:C.ink);if(o.s)X(o.s,x+wd(o.l,f,25)+10,by,400,21,C.sub);R(tx,y+rh/2-3.5,tw,7,C.track);if(o.v>0)R(tx,y+rh/2-3.5,Math.max(3,tw*o.v),7,on?C.point:C.bar);N(o.r,x+w,by,on?800:500,25,on?C.point:o.z?C.sub:C.ink,'right')}
  function rows(s,x,y){var A=s.r,two=A.length>14?ncol||2:1,L=two>1?window.QS.split(A,two):[A],g=56,w=(I-g*(two-1))/two,rh=two>1?44:48,hi=T.peak(A),lw=0,vw=0,e=y;y-=8;A.forEach(function(r){lw=Math.max(lw,wd(r.l,700,25)+(r.s?wd(r.s,400,21)+10:0));vw=Math.max(vw,nd(r.r,800,25))});lw=two>1?Math.min(lw+24,w*.55):snap(lw+24);
    L.forEach(function(a,j){var yy=y;a.forEach(function(r){bar(r,x+(w+g)*j,yy,w,rh,lw,vw,hi&&Math.round(r.v*100)>=hi);yy+=rh});e=Math.max(e,yy)});return e-8}
  function units(s,x,y){var all=0,hi=0,lw=0;y-=8;s.b.forEach(function(b){all+=b.p.length;hi=Math.max(hi,b.p.length);lw=Math.max(lw,wd(b.l,700,25))});s.b.forEach(function(b){var n=b.p.length;bar({l:b.l,v:n/(all||1),r:n+'명',z:!n},x,y,I,48,snap(lw+24),64,n===hi);y+=48});return y-8}

  /* 이름은 같은 폭의 칸에, 가나다순으로 왼쪽을 맞춰서 */
  function grid(a,x,y,w,cw,z){var k=Math.max(1,Math.round(w/cw)),lh=z*1.7;a.forEach(function(t,i){X(G.fit(c,t,cw-14,500,z),x+cw*(i%k),y+lh*(Math.floor(i/k)+.5)+z*.36,500,z)});return y+lh*Math.ceil(a.length/k)}
  /* 긴 이름이 있으면 칸을 줄여요 */
  function cell(a,w,z){var mw=0,k;a.forEach(function(t){mw=Math.max(mw,wd(t,500,z))});for(k=Math.round(w/U);k>1&&mw+16>w/k;)k--;return w/k}
  function runs(s,x,y){var all=[],lw=0,cw;s.g.forEach(function(g){lw=Math.max(lw,wd(g.l,700,25)+wd(g.p.length+'명',400,21)+10);all=all.concat(g.p.map(function(p){return p.n}))});lw=snap(lw+18);cw=cell(all,I-lw,26);y-=10;
    s.g.forEach(function(g,i){if(i){y+=9;hair(x,y,I);y+=9}X(g.l,x,y+31,700,25);X(g.p.length+'명',x+wd(g.l,700,25)+10,y+31,400,21,C.sub);y=grid(gana(g.p.map(function(p){return p.n})),x+lw,y,I-lw,cw,26)});if(s.more){y+=9;hair(x,y,I);X('그 외 '+s.more+'명',x,y+40,400,22,C.sub);y+=48}return y-6}
  function names(s,x,y){return grid(gana(s.n),x,y-10,I,cell(s.n,I,26),26)-6}

  /* 이름표, 값, 덧붙이는 숫자가 세 줄로 맞는 표 */
  function pair(a,x,y){var lw=0,sw=0;y-=10;a.forEach(function(q){lw=Math.max(lw,wd(q[0],q[3]?600:400,25)+(q[3]&&q[3]!==1?wd(q[3],400,21)+10:0));if(q[2])sw=Math.max(sw,nd(q[2],400,23))});lw=snap(lw+24,U*4);
    a.forEach(function(q,i){if(i)hair(x,y,I);var by=y+34,t=G.fit(c,q[1],I-lw-sw-24,700,26);X(q[0],x,by,q[3]?600:400,25,q[3]?C.ink:C.sub);if(q[3]&&q[3]!==1)X(q[3],x+wd(q[0],600,25)+10,by,400,21,C.sub);(q[3]?N:X)(t,x+lw,by,700,26);if(q[2])N(q[2],x+I,by,400,23,C.sub,'right');y+=52});return y-8}
  function says(s,x,y){return pair(s.i.map(function(q){return[q.l,q.v,q.s]}),x,y)}
  function facts(s,x,y){return pair(s.r.map(function(r){return[r.l,r.r,r.s]}),x,y)}
  function diff(s,x,y){return pair(s.r.map(function(r){return[r.l,(r.b>=r.a?'+':'−')+Math.abs(r.b-r.a)+'%p',r.a+'% → '+r.b+'%',r.g||1]}),x,y)}

  /* 숫자 표. 바탕은 옅은 회색의 진하기로, 가장 높은 칸만 진하게 */
  function heat(s,x,y){if(full)return table(s,x,y);var f=T.scale(s.rows,1),n=s.cols.length,nw=0,tw=0,rh=n>8?46:52,g=2,hi=0,hn=0;s.rows.forEach(function(r){nw=Math.max(nw,wd(r.l,500,25));if(r.r)tw=Math.max(tw,nd(r.r,700,25)+20);r.c.forEach(function(k){if(!k)return;if(k.r>hi){hi=k.r;hn=0}if(k.r===hi)hn++})});if(hn>2)hi=1e9;nw=snap(nw+18,I*.34);var x0=x+nw,cw=(I-nw-tw)/n;
    y-=4;s.cols.forEach(function(k,i){N(k,x0+cw*(i+.5)-g/2,y+18,400,Math.min(22,cw*.36),C.sub,'center')});if(s.foot)X('합계',x+I,y+18,400,21,C.sub,'right');y+=32;hair(x,y,I,C.ink);y+=g;
    s.rows.forEach(function(r){X(G.fit(c,r.l,nw-12,500,25),x,y+rh/2+8,500,25);r.c.forEach(function(k,i){if(!k)return;var on=k.r===hi,z=Math.min(24,cw*.4);R(x0+cw*i,y,cw-g,rh-g,on?C.point:tone(f(s.num===1?k.r/100:k.v)*.42));N(k.r,x0+cw*(i+.5)-g/2,y+(rh-g)/2+z*.36,on?700:500,z,on?'#ffffff':C.ink,'center')});if(r.r)N(r.r,x+I,y+rh/2+8,700,25,C.ink,'right');y+=rh});
    if(s.foot){hair(x,y+1,I,C.ink);X(s.foot.l,x,y+37,700,25);s.foot.c.forEach(function(k,i){N(k,x0+cw*(i+.5)-g/2,y+37,700,25,C.ink,'center')});N(s.foot.r,x+I,y+37,800,25,C.ink,'right');y+=42}return y}
  /* 한 사람씩 보는 긴 표. 줄로만 나누고, 모두 낸 칸만 진하게 */
  function table(s,x,y){var nc=s.rows.length>14&&(ncol?ncol>1:s.two)?ncol||2:1,L=nc>1?window.QS.split(s.rows,nc):[s.rows],gap=60,w=(I-gap*(nc-1))/nc,n=s.cols.length,nw=0,tw=0,e=y,rh=43;s.rows.forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,wd(r.l,600,25));tw=Math.max(tw,nd(r.r||'',700,25)+18)});nw=Math.min(nw,w*.36)+18;var cw=(w-nw-tw)/n,z=Math.min(24,cw*.42);
    L.forEach(function(a,j){var x1=x+(w+gap)*j,x0=x1+nw,yy=y-4;s.cols.forEach(function(k,i){N(k,x0+cw*(i+.5),yy+18,400,Math.min(21,cw*.34),C.sub,'center')});X('제출률',x1+w,yy+18,400,Math.min(21,tw*.32),C.sub,'right');yy+=32;hair(x1,yy,w,C.ink);
      a.forEach(function(r,q){if(r.h!==undefined){yy+=q?16:4;X(r.h,x1,yy+30,'s',24);yy+=42;hair(x1,yy,w,C.ink);return}X(G.fit(c,r.l,nw-10,500,25),x1,yy+31,500,25);
        r.c.forEach(function(k,i){if(!k)return;var on=k.v>=1;if(on)R(x0+cw*i+1,yy+1.5,cw-2,rh-3,C.tint);N(k.r,x0+cw*(i+.5),yy+rh/2+z*.36,on?800:400,z,on?C.point:k.v?C.ink:C.miss,'center')});if(r.r)N(r.r,x1+w,yy+31,600,25,C.ink,'right');yy+=rh;hair(x1,yy,w)});e=Math.max(e,yy)});return e}

  /* 선이 여럿일 때: 맨 위 하나만 진하게, 나머지는 회색. 이름은 선 끝에 바로 */
  function flow(s,x,y){var n=s.cols.length,g=34,h=Math.max(n<4?150:220,s.s.length*g),lw=0,all=[],ax=68;s.s.forEach(function(q){var v=null;q.v.forEach(function(z){if(z!==null){v=z;all.push(z)}});q.e=v;lw=Math.max(lw,wd(q.l,700,24)+nd(Math.round((v||0)*100)+'%',800,24))});lw=Math.min(lw+58,I*.34);y+=12;
    var pw=I-lw,tk=ticks(all),Y=scaleY(tk,y,h),X1=function(i){return x+ax+10+(n<2?(pw-ax)/2:(pw-ax-18)*i/(n-1))},rk=s.s.filter(function(q){return!q.avg}).sort(function(a,b){return(b.e||0)-(a.e||0)}),m1=Math.max(1,rk.length-2);
    grids(tk,Y,x,pw);
    function ink(q){var i=rk.indexOf(q);return q.avg?C.sub:!i?C.point:G.mix('#7c857f','#c6cbc7',(i-1)/m1)}
    s.s.slice().sort(function(a,b){return rk.indexOf(b)-rk.indexOf(a)}).forEach(function(q){path(q.v.map(function(v,i){return v===null?null:[X1(i),Y(v)]}),ink(q),q.avg?2:q===rk[0]?3:2.5,q.avg?[5,6]:0)});
    var e=s.s.map(function(q){var o=Y(q.e===null?all[0]:q.e);return{q:q,o:o,y:o}}).sort(function(a,b){return a.y-b.y}),i;for(i=1;i<e.length;i++)if(e[i].y<e[i-1].y+g)e[i].y=e[i-1].y+g;var ov=e[e.length-1].y-(y+h);if(ov>0){e[e.length-1].y-=ov;for(i=e.length-2;i>=0;i--)if(e[i].y>e[i+1].y-g)e[i].y=e[i+1].y-g}
    e.forEach(function(z){var q=z.q,on=q===rk[0],v=q.e===null?'':Math.round(q.e*100)+'%',xe=X1(n-1),x0=x+pw+26;dot(xe,z.o,on?6:4,ink(q));path([[xe+9,z.o],[x0-16,z.y],[x0-7,z.y]],C.miss,1.25);X(G.fit(c,q.l,lw-40-nd(v,800,24),on?700:500,24),x0,z.y+8,on?700:500,24,on?C.ink:C.sub);N(v,x+I,z.y+8,on?800:500,24,on?C.point:C.sub,'right')});
    var st=Math.ceil(n/6);s.cols.forEach(function(t,i){if((n-1-i)%st)return;N(t,X1(i),y+h+34,400,21,C.sub,i?i===n-1?'right':'center':'left')});return y+h+40}
  /* 요일과 주 */
  function week(s,x,y,most,fn){var lb=58,n=s.cols.length,cz=Math.min(n<7?130:most,(I-lb)/n),g=Math.max(2,Math.min(4,cz*.08)),rh=Math.min(44,Math.max(22,cz));y-=4;s.cols.forEach(function(k,i){if(k&&(i<n-2||n<9))N(k,x+lb+cz*i,y+18,400,21,C.sub)});y+=32;s.rows.forEach(function(r){X(r.l,x,y+(rh-g)/2+8,400,22,C.sub);r.c.forEach(function(k,i){if(k)R(x+lb+cz*i,y,cz-g,rh-g,fn(k))});y+=rh});return y}
  function dots(s,x,y){var f=T.scale(s.rows,1);return week(s,x,y,46,function(k){return tone(f(k.v))})}
  function cal(s,x,y){return week(s,x,y,72,function(k){var o=k.filter(function(z){return z.on}).length;return o===k.length?C.point:tone(o?.5:.14)})}

  return{bands:bands,band:function(c1,b,y,first){c=c1;dr=1;paint(b,y,first);dr=0}}}

function top(m){return m.k==='star'?0:Math.ceil(head(G.make(8,8).getContext('2d'),m,'',W))}
function image(m,dept,scale){if(m.k==='star')return poster(m,dept,scale);
  var p=parts(m),y=top(m),H=y+FOOT,a;p.bands.forEach(function(b){H+=b.h});a=canvas(W,H,scale);head(a[1],m,dept,W);p.bands.forEach(function(b,i){p.band(a[1],b,y,!i);y+=b.h});foot(a[1],m,dept,H-44,W);return a[0]}

/* 모두 낸 사람: 왼쪽에 조 이름, 오른쪽에 이름을 같은 폭의 칸으로 */
function poster(m,dept,scale,tall){var n=m.p.length,c=G.make(8,8).getContext('2d'),dr=0,H=0,I=W-P*2,gs=Q.groups(m.p),many=gs.length>1,z=n<13?34:n<40?30:27,mw=0,gw=0;
  m.p.forEach(function(p){mw=Math.max(mw,G.width(c,p.n,500,z))});if(many)gs.forEach(function(g){gw=Math.max(gw,G.width(c,T.gname(g),'s',z)+20)});gw=Math.ceil(gw/(I/6))*(I/6);var w=I-gw,k=Math.max(1,Math.min(n<7?2:n<13?3:many?4:5,Math.floor(w/(mw+z*1.9)))),cw=w/k,rh=z*1.9;
  function run(){var y=head(c,{title:m.title,name:'모두 낸 사람'},dept,W,[{l:'모두 냄',v:n,u:'명'},{l:'전체',v:m.of,u:'명'},{l:'설교',v:m.ser,u:'편'}]);
    gs.forEach(function(g,j){var a=gana(m.p.filter(function(p){return(p.g||'')===(g||'')}),function(p){return p.n});if(dr&&j)G.rule(c,P,y-.75,I);y+=18;
      if(many&&dr){G.text(c,T.gname(g),P,y+rh/2+z*.36,'s',z,C.ink);G.text(c,a.length+'명',P,y+rh/2+z*.36+z*1.2,400,22,C.sub)}
      a.forEach(function(p,i){if(!dr)return;var x=P+gw+cw*(i%k),yy=y+Math.floor(i/k)*rh;G.tick(c,x+z*.42,yy+rh/2,z*.72,C.point);G.text(c,G.fit(c,p.n,cw-z*1.4,500,z),x+z*1.2,yy+rh/2+z*.36,500,z,C.ink)});y+=Math.max(Math.ceil(a.length/k)*rh,many?z*1.9+34:0)+18});H=y+FOOT}
  run();var h=Math.max(H,tall||0),a=canvas(W,h,scale);c=a[1];dr=1;run();foot(c,m,dept,h-44,W);return a[0]}

/* A4. 한 장에 다 넣으려고 줄이지 않고 다음 쪽으로 넘겨요 */
function shell(z){var PW=Math.round(2480*z),PH=Math.round(3508*z),cv=G.make(PW,PH),c=cv.getContext('2d');c.fillStyle=C.paper;c.fillRect(0,0,PW,PH);return[cv,c,PW,PH]}
var A4=Math.floor(W*3508/2480);
/* 쪽 수가 가장 적고, 그 가운데 가장 고르게 나뉘는 자리 */
function split(hs,H){var n=hs.length,cap=A4*1.06-FOOT,best=null;
  function go(i,room,cur,out){if(best&&out.length>best.n)return;if(i===n){var a=out.concat([cur]),hi=0,lo=1e9;a.forEach(function(q,k){var t=k?RUN:H;q.forEach(function(v){t+=hs[v]});hi=Math.max(hi,t);lo=Math.min(lo,t)});if(!best||a.length<best.n||a.length===best.n&&hi-lo<best.d)best={n:a.length,d:hi-lo,a:a};return}
    if(hs[i]<=room||!cur.length&&out.length)go(i+1,room-hs[i],cur.concat([i]),out);if(cur.length||!out.length)go(i+1,cap-RUN-hs[i],[i],out.concat([cur]))}
  go(0,cap-H,[],[]);return best.a}
function pages(m,dept,z){z=z||1;
  if(m.k==='star')return[function(){var s=shell(z),im=poster(m,dept,2.2*z,A4),k=Math.min(s[2]/im.width,s[3]/im.height);s[1].drawImage(im,(s[2]-im.width*k)/2,0,im.width*k,im.height*k);im.width=im.height=1;return s[0]}];
  if(/^(mgrid|ygrid|rank)$/.test(m.k))return[function(){return single(m,dept,z)}];
  var p=parts(m),H=top(m),a=split(p.bands.map(function(b){return b.h}),H);
  return a.map(function(q,i){return function(){var s=shell(z),c=s[1],y=i?RUN:H,h=y+FOOT,k,air;q.forEach(function(v){h+=p.bands[v].h});k=Math.min(s[2]/W,s[3]/h);air=Math.max(0,Math.min(34,(s[3]/k-h)/q.length));c.scale(k,k);c.translate((s[2]/k-W)/2,0);if(i)runhead(c,m,dept,W);else head(c,m,dept,W);
    q.forEach(function(v,j){p.band(c,p.bands[v],y,!j);y+=p.bands[v].h+air});foot(c,m,dept,s[3]/k-52,W,a.length>1?'  '+(i+1)+'/'+a.length:'');return s[0]}})}
/* 긴 표 하나짜리 장: 사람이 많으면 줄을 서너 칸으로 늘려 종이를 다 써요 */
function single(m,dept,z){var s=shell(z),c=s[1],w0=W,best=0,n=1,p,j,k,h,sec=m.sec[0],len=(sec.rows||sec.r).length,u=sec.cols&&sec.cols.length>6?.82:.5;
  function take(j){W=Math.max(w0,w0*j*u);p=parts(m,j);h=top(m)+p.bands[0].h+FOOT;return Math.min(s[2]/W,s[3]/h)}
  if(len>14)for(j=1;j<5;j++){k=take(j);if(k>best*1.02){best=k;n=j}}
  k=take(n);c.scale(k,k);c.translate((s[2]/k-W)/2,0);head(c,m,dept,W);p.band(c,p.bands[0],top(m),1);foot(c,m,dept,s[3]/k-52,W);W=w0;return s[0]}
T.image=image;T.pages=pages;
})();
