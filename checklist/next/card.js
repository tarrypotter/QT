/* 통계를 공유하는 그림. 내용은 stats.js가 만들고 여기서는 그리기만 해요.
   위에는 사람마다 가름끈 하나와 제출률, 아래는 띠를 쌓아요. 띠 하나에 이야기 하나.
   색은 솔잎색 하나의 진하기만 바꿔 쓰고, 여러 선이 겹치는 그림에서만 색을 나눠요.
   이름과 숫자는 되도록 그림 안에 적고, 가는 선과 설명 문장은 쓰지 않아요. */
(function(){
'use strict';
var Q=window.QC,T=window.QT,G=window.QS.pen,C=G.C,W=1080,P=64,I=W-P*2,FOOT=104;
var PERIOD=/^(now|week|month|year)$/;

function canvas(w,h,scale){scale=Math.min(scale||2,Math.sqrt(15e6/(w*h)));var cv=G.make(Math.round(w*scale),Math.round(h*scale)),c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);return[cv,c]}

/* 한 장의 재료: 머리 하나와 띠 여러 개. 저마다 높이를 먼저 재고(dr=0) 나중에 그려요. HW는 머리의 폭 */
function parts(m,dept,HW,dx,ncol){
  var dark=m.k==='gcard',Z=null,c=G.make(8,8).getContext('2d'),dr=0,full=/^(mgrid|ygrid|rank)$/.test(m.k),dropped={},bands=[],gx=0;dx=dx||0;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  function R(x,y,w,h,col){if(dr&&w>0&&h>0){c.fillStyle=col||Z.fill;c.fillRect(x,y,w,h)}}
  function wd(t,w,s){return G.width(c,t,w,s)}
  /* 진한 바탕에서는 밝은 쪽이 많이 낸 사람 */
  function tone(v){return dark?(v>=1?'#f1f5f2':v<.5?'#6f867a':'#a9bfb3'):G.tone(v)}

  /* ---------- 머리 ---------- */
  var many=PERIOD.test(m.k)&&m.ppl.length>2,HP=P,HI=HW-HP*2;
  if(m.k==='group')dropped[0]=1;
  function top(){var y=m.k==='group'?wide(m.sec[0].r):dark||many?drape(m.ppl.slice()):0,big=196,ti=m.title,s=62,rt=m.rate===null?'':String(m.rate);
    if(!y){/* 표와 한 사람의 장: 이름을 크게, 비율은 끈에 */
      if(dr)G.tag(c,HW-HP,m.rate,C.top,1);s=ti.length>7?76:100;while(wd(ti,'s',s)>HI-190)s-=2;y=64+s;X(ti,HP-s*.04,y,'s',s);y+=14;
      facts1().forEach(function(l){G.wrap(c,l,HI-190,600,29).forEach(function(q){y+=41;X(q,HP,y,600,29,Z.sub)})});return y+50}
    y+=s+40;while(wd(ti,'s',s)>HI)s-=2;X(ti,HP-s*.03,y,'s',s);
    y+=big*.86+12;var bw=wd(rt,'s',big),pw=wd('%','s',big*.5);X(rt,HP-big*.05,y,'s',big);X('%',HP+bw-big*.02,y,'s',big*.5);
    var x=HP+bw+pw+34,ls=[],fz=29;facts1().forEach(function(l){ls=ls.concat(G.wrap(c,l,HW-HP-x,600,fz))});ls.forEach(function(l,i){X(l,x,y-(ls.length-1-i)*fz*1.46-2,600,fz,Z.sub)});return y+58}
  /* 큰 숫자 옆의 짧은 말 */
  function facts1(){if(m.k==='person'){var o=T.short(m).slice(0,2);if(m.g)o[0]=m.g+'  '+o[0];return o}if(m.k==='rank')return[T.num(m.max)+'편 중 '+T.num(m.hit)+'편','절반 이상 낸 사람 '+m.facts[1].b+'명'];return T.short(m)}

  /* 사람마다 끈 하나. 많이 낼수록 길어요. 열 명까지는 끈 안에 이름을 적어요 */
  function drape(a){var gs=Q.groups(a),n=a.length,mg=gs.length>1,few=n<11,H=(few?400:350)+dx,E=10,gg=mg?Math.min(22,HW*.1/gs.length):0,av=HW-E*2-gg*(mg?gs.length-1:0),gp=few?8:Math.max(1.5,Math.min(6,av/n*.13)),cw=(av+gp)/n,x=E,end=[],hi=0,low=0;
    gs.forEach(function(g){var p=a.filter(function(q){return(q.g||'')===(g||'')}).sort(function(u,v){return v.v-u.v}),x0=x;
      p.forEach(function(q){var bw=cw-gp,h1=Math.max(16,H*q.v),col=tone(q.v),o=G.on(col),mid=x+bw/2;if(dr)G.hang(c,x,0,bw,h1,col);hi=Math.max(hi,h1);
        if(few){var fz=Math.min(38,bw*.32),nz=Math.min(29,bw*.27),yy=h1-Math.min(bw*.42,h1*.5,34)-26;if(h1>150){X(q.r+'%',mid,yy,'s',fz,o,'center');X(G.fit(c,q.n,bw-10,700,nz),mid,yy-fz-6,700,nz,o,'center')}else{low=Math.max(low,h1+nz+fz+20);X(G.fit(c,q.n,bw-6,700,nz),mid,h1+nz+14,700,nz,Z.ink,'center');X(q.r+'%',mid,h1+nz+fz+20,'s',fz,Z.ink,'center')}}x+=cw});
      end.push([g,x0,x-gp-x0]);x+=gg});
    if(!mg)return Math.max(hi,low,few?0:H*.7);
    var s=32,sr=m.sec.filter(function(q){return q.r&&q.r[0].g!==undefined&&/별 제출률$/.test(q.t)})[0];if(!end.every(function(e){return wd(T.gname(e[0]),'s',s)<=e[2]+gg-6}))return Math.max(H,low)+8;
    m.sec.forEach(function(q,i){if(q===sr)dropped[i]=1});var by=(few?Math.max(hi,low):H)+s+18;
    end.forEach(function(e){var t=T.gname(e[0]),r=sr&&sr.r.filter(function(q){return q.g===e[0]})[0],w1=wd(t,'s',s),w2=r?wd(r.r,600,s*.78):0,cx=e[1]+e[2]/2;if(r&&w1+12+w2<=e[2]+gg-6){X(t,cx-(w1+12+w2)/2,by,'s',s);X(r.r,cx-(w1+12+w2)/2+w1+12,by,600,s*.8,Z.sub)}else X(t,cx,by,'s',s,Z.ink,'center')});return by-4}
  /* 기수마다 넓은 끈 하나. 비율과 이름을 끈 안에 */
  function wide(r){var n=r.length,top=0,H=400+dx,hi=Math.max.apply(null,r.map(function(q){return q.v})),E=10,gp=n>8?6:12,cw=(HW-E*2+gp)/n,bw=Math.min(cw-gp,HW*.42),s=Math.min(88,bw*.36);
    r.forEach(function(q,i){var x=E+cw*i,h1=Math.max(H*.42,H*q.v),d=q.v===hi?C.top:C.main,o=G.on(d),y=(top=Math.max(top,h1),h1)-Math.min(bw*.42,34)-34,z=Math.min(38,bw*.22),v=s;if(dr)G.hang(c,x,0,bw,h1,d);while(wd(q.l,'s',z)>bw-14&&z>14)z--;while(wd(q.r,'s',v)>bw-16&&v>16)v--;
      X(q.r,x+bw/2,y,'s',v,o,'center');X(q.l,x+bw/2,y-v-4,'s',z,o,'center');X(q.s.split(' · ')[0],x+bw/2,y-v-z*1.22-2,600,Math.min(25,bw*.16),o,'center')});return top}

  /* ---------- 띠 ---------- */
  /* 종류마다 쓸 바탕. 앞 띠와 같은 바탕이 이어지지 않게 둘 중에서 골라요 */
  var KIND={cols:'DW',names:'LW',heat:'WW',lines:'WW',units:'WL',says:'LW',facts:'LW',diff:'LW',grid:'LW',posts:'WL',bars:'WL',dots:'WW',cal:'WW'};
  var DRAW={cols:line,posts:posts,bars:bars,grid:grid,diff:diff,units:units,says:says,facts:facts,names:names,heat:heat,lines:flow,dots:dots,cal:cal};
  function kind(s){if(s.type!=='rows')return s.type;if(s.r.every(function(q){return/주$/.test(q.r)}))return'grid';if(!s.two&&s.r.length<8&&s.r[0].g===undefined&&s.r.every(function(q){return q.l.length<5}))return'posts';return'bars'}
  /* H가 있으면 그 높이까지 바탕을 채우고, 띠의 끝을 돌려줘요 */
  function paint(b,x,y,H){Z=b.Z;gx=H?Math.max(0,H-b.h):0;R(x,y,W,H||b.h,Z.bg);var yy=y+54;if(b.t){X(b.t,x+P-1,yy+28,'s',37);if(b.note)X(b.note,x+W-P,yy+27,600,25,Z.sub,'right');yy+=68}return DRAW[b.k](b.s,x,yy,H?y+H:0)-y}
  function build(){Z=G.pal(dark?'D':'L');var H=top(),pk=dark?'D':'L';
    m.sec.forEach(function(s,i){if(dropped[i]||s.img===false||m.k==='year'&&s.type==='heat'&&m.sec.some(function(q){return q.type==='lines'})||m.k==='person'&&s.r&&s.r.every(function(q){return q.v===1})||dark&&s.type!=='cols')return;
      var k=kind(s),w=dark?'LL':KIND[k],q=w[0]===pk?w[1]:w[0],b={s:s,k:k,Z:G.pal(q),t:full||k==='cal'?'':s.t,note:s.more&&(k==='grid'||k==='diff')?'그 외 '+s.more+'명':k==='cols'&&s.avg?'점선은 평균 '+Math.round(s.avg.v*100)+'%':''};pk=q;b.h=Math.ceil(paint(b,0,0));bands.push(b)});return Math.ceil(H)}

  /* 흐름: 굵은 선 하나. 평균은 점선 위에 바로 적어요 */
  function more(n,most){return Math.min(most,gx/Math.max(1,n))}
  function line(s,x,y){var k=s.c;while(k.length>4&&k[0].v===null)k=k.slice(1);var n=k.length,h=184+more(1,330),M=n>8?54:80,cw=(W-M*2)/Math.max(1,n-1),vs=k.filter(function(q){return q.v!==null}).map(function(q){return q.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.12),cur=-1;
    function Y(v){return y+64+(h-92)*(1-(v-lo)/sp)}function xs(i){return n<2?x+W/2:x+M+cw*i}
    k.forEach(function(q,i){if(q.on)cur=i});if(cur<0&&hi>0)k.forEach(function(q,i){if(q.v===hi)cur=i});
    var cz=cur<0||k[cur].v===null?null:[xs(cur)+(cur===n-1&&n>4?34-wd(k[cur].r+'%','s',44):!cur&&n>4?-34:-wd(k[cur].r+'%','s',44)/2),Y(k[cur].v)-34,wd(k[cur].r+'%','s',44)];
    /* 숫자 자리는 먼저 비워 두고(0) 선을 그은 뒤에 적어요(1) */
    function lab(p){k.forEach(function(q,i){var on=i===cur,z=on?44:n>8?28:32,a=on&&i===n-1&&n>4?'right':on&&!i&&n>4?'left':'center',px=xs(i)+(a==='right'?34:a==='left'?-34:0),dn=!on&&q.v!==null&&i&&k[i-1].v!==null&&k[i-1].v-q.v>.02,up=!on&&q.v!==null&&i<n-1&&k[i+1].v!==null&&k[i+1].v-q.v>.02;if(dn&&!up)px+=16;else if(up&&!dn)px-=16;if(q.v!==null){var tx=wd(String(q.r),'s',z)/2+8,ty=Y(q.v)-24,hit=!on&&(cz&&px+tx>cz[0]&&px-tx<cz[0]+cz[2]&&ty>cz[1]-44&&ty-z*.8<cz[1]+8||i&&i<n-1&&k[i-1].v!==null&&k[i+1].v!==null&&Math.min(k[i-1].v,k[i+1].v)>q.v+.02);var by=on?Y(q.v)-34:hit?Y(q.v)+z+16:ty;if(p)X(q.r+(on?'%':''),px,by,'s',z,Z.ink,a);else if(!on)R(px-tx+2,by-z*.86,tx*2-4,z,Z.bg)}if(p)X(q.l,xs(i),y+h+66,on?800:600,n>8?23:26,on?Z.ink:Z.sub,'center')});}
    if(dr){if(s.avg){var ay=Y(s.avg.v);c.strokeStyle=Z.sub;c.lineWidth=3;c.lineCap='round';c.setLineDash([1,10]);c.beginPath();c.moveTo(x+18,ay);c.lineTo(x+W-18,ay);c.stroke();c.setLineDash([]);lab(0)}
      c.strokeStyle=Z.fill;c.lineWidth=7;c.lineJoin=c.lineCap='round';c.beginPath();var pen=0;k.forEach(function(q,i){if(q.v===null){pen=0;return}if(pen)c.lineTo(xs(i),Y(q.v));else c.moveTo(xs(i),Y(q.v));pen=1});c.stroke();
      k.forEach(function(q,i){if(q.v===null)return;var on=i===cur;c.fillStyle=Z.fill;c.beginPath();c.arc(xs(i),Y(q.v),on?15:7,0,7);c.fill();if(on){c.fillStyle=Z.bg;c.beginPath();c.arc(xs(i),Y(q.v),7,0,7);c.fill()}})}
    lab(1);
    return y+h+112}

  /* 요일이나 달: 바닥에서 올라오는 넓은 칸. 값과 이름은 안에 */
  function posts(s,x,y,end){var n=s.r.length,gp=8,E=10,H=250+more(1,420),cw=(W-E*2+gp)/n,bw=cw-gp,hi=T.peak(s.r),mx=Math.max.apply(null,s.r.map(function(r){return r.v}))||1,b=end||y+H,z=Math.min(46,bw*.34);
    s.r.forEach(function(r,i){var h1=Math.max(8,H*r.v/mx),x0=x+E+cw*i,on=!hi||Math.round(r.v*100)>=hi,col=on?Z.fill:Z.soft,o=on?G.on(col):Z.ink,inn=h1>120,ty=inn?b-h1+z+18:b-h1-16;R(x0,b-h1,bw,h1,col);X(r.r,x0+bw/2,ty,'s',z,inn?o:Z.ink,'center');X(r.l,x0+bw/2,b-28,'s',Math.min(31,bw*.28),h1>60?o:Z.ink,'center');if(r.s&&inn)X(r.s,x0+bw/2,ty+34,600,Math.min(24,bw*.19),o,'center')});return b}

  /* 왼쪽 끝에서 나오는 막대. 이름은 막대 안에 */
  function bars(s,x,y){var A=s.r,two=s.two&&A.length>14,cols=two?window.QS.split(A,2):[A],nr=Math.max.apply(null,cols.map(function(q){return q.length})),ex=more(nr,two?34:46),bh=(two?44:54)+ex*.86,gp=(two?6:8)+ex*.14,ls=(two?26:29)+Math.min(7,ex*.2),e=y;
    cols.forEach(function(a,j){var x0=two&&j?x+W/2+8:x,wm=two?W/2-8:W,pad=two?j?22:40:P,yy=y;
      a.forEach(function(r){var col=Z.k==='D'?Z.fill:tone(r.v),vw=wd(r.r,'s',ls),bw=Math.max(pad*.6,(wm-(two?vw+30:P))*r.v),lab=wd(r.l,700,ls),sw=r.s?wd(r.s,600,ls*.74)+12:0,inn=bw>pad+lab+sw+26,o=inn?G.on(col):Z.ink,tx=inn?x0+pad:x0+bw+14,ty=yy+bh/2+ls*.36;
        if(dr)G.lie(c,x0,yy,bw,bh,col);X(r.l,tx,ty,700,ls,o);if(r.s)X(r.s,tx+lab+12,ty,600,ls*.74,o);if(inn&&!two&&bw>pad+lab+sw+vw+70)X(r.r,x0+bw-bh*.42-18,ty,'s',ls,o,'right');else X(r.r,inn?x0+bw+12:tx+lab+sw+14,ty,'s',ls,Z.ink);yy+=bh+gp});e=Math.max(e,yy)});return e-gp+56}

  /* 사람과 숫자를 세 칸씩 */
  function cells(a,x,y){var cw=I/3,rh=126+more(Math.ceil(a.length/3),90);a.forEach(function(q,i){var x0=x+P+cw*(i%3),y0=y+Math.floor(i/3)*rh,z=58;while(wd(q[0],'s',z)>cw-26&&z>30)z-=2;X(q[0],x0-2,y0+48,'s',z);X(G.fit(c,q[1],cw-20-(q[2]?wd(q[2],600,24)+10:0),700,28),x0,y0+88,700,28,Z.ink);if(q[2])X(q[2],x0+wd(q[1],700,28)+10,y0+87,600,24,Z.sub)});return y+Math.ceil(a.length/3)*rh+24}
  function grid(s,x,y){return cells(s.r.slice(0,6).map(function(r){return[r.r,r.l,r.s]}),x,y)}
  function diff(s,x,y){return cells(s.r.slice(0,6).map(function(r){return[(r.b>r.a?'+':'−')+Math.abs(r.b-r.a),r.l,r.a+'→'+r.b+'%']}),x,y)}

  /* 몇 명인지: 사람마다 끈 하나 */
  function units(s,x,y){var lw=0,mx=1;s.b.forEach(function(b){lw=Math.max(lw,wd(b.l,700,28));mx=Math.max(mx,b.p.length)});lw+=112;var av=I-lw,rows=mx>70?3:mx>34?2:1,rw=Math.max(10,Math.min(26,av/Math.ceil(mx/rows)-6)),per=Math.max(1,Math.floor((av+6)/(rw+6))),tot=0,ex;s.b.forEach(function(b){tot+=Math.max(1,Math.ceil(b.p.length/per))});ex=more(tot,64);
    s.b.forEach(function(b){var k=b.p.length,n=Math.max(1,Math.ceil(k/per));X(String(k),x+P,y+38,'s',43,k?Z.ink:Z.sub);X(b.l,x+P+88,y+36,700,28,k?Z.ink:Z.sub);b.p.forEach(function(_,j){if(dr)G.hang(c,x+P+lw+(j%per)*(rw+6),y+3+Math.floor(j/per)*(46+ex*.8),rw,40+ex*.8,Z.fill)});y+=n*(46+ex*.8)+16+ex*.2*n});return y+44}
  function says(s,x,y){var ex=more(s.i.length,60);s.i.forEach(function(q){var l=G.wrap(c,q.t,I-40,700,29);if(dr)G.hang(c,x+P,y+3,16,36,Z.fill);l.forEach(function(t,j){X(t,x+P+36,y+31+j*42,700,29)});y+=l.length*42+18+ex});return y+34}
  function facts(s,x,y){var cw=I/2,rh=122+more(Math.ceil(s.r.length/2),80);s.r.forEach(function(r,i){var x0=x+P+cw*(i%2),y0=y+Math.floor(i/2)*rh,z=43;while(wd(r.r,'s',z)>cw-24-wd(r.s,600,26)-12&&z>26)z-=2;X(r.l,x0,y0+22,600,25,Z.sub);X(r.r,x0-1,y0+74,'s',z);X(r.s,x0+wd(r.r,'s',z)+10,y0+73,600,26,Z.sub)});return y+Math.ceil(s.r.length/2)*rh+10}
  function names(s,x,y){var n=s.n.length,z=n<7?48:n<25?40:n<61?34:29,mw=0;s.n.forEach(function(t){mw=Math.max(mw,wd(t,'s',z))});var k=Math.max(1,Math.min(n<7?3:6,Math.floor((I+30)/(mw+30)))),cw=I/k,lh=z*1.5+more(Math.ceil(n/k),z*.7);s.n.forEach(function(t,i){X(G.fit(c,t,cw-12,'s',z),x+P+cw*(i%k)-2,y+z+Math.floor(i/k)*lh,'s',z)});return y+Math.ceil(n/k)*lh+58}

  /* 진한 정도로 보는 표. 칸을 크게 붙이고 숫자는 칸 안에 */
  function heat(s,x,y){if(full)return table(s,x,y);var f=T.scale(s.rows,1),n=s.cols.length,nw=0,tw=0,rh=(n>8?60:76)+more(s.rows.length,46);s.rows.forEach(function(r){nw=Math.max(nw,wd(r.l,700,28));if(r.r)tw=Math.max(tw,wd(r.r,'s',29)+24)});nw=Math.min(nw,I*.3)+26;var x0=x+P+nw,cw=(W-P-nw-(tw?tw+P:10))/n;
    s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5),y+22,700,Math.min(27,cw*.34),k==='주일'?C.red:Z.sub,'center')});y+=42;
    s.rows.forEach(function(r){X(G.fit(c,r.l,nw-16,700,28),x+P,y+rh/2+8,700,28);r.c.forEach(function(k,i){if(!k)return;var v=f(s.num===1?k.r/100:k.v),b=G.mix(C.pale,C.top,Math.max(0,v*.95-.08)),z=Math.min(32,cw*.38);R(x0+cw*i,y,cw-4,rh-4,b);X(String(k.r),x0+cw*(i+.5)-2,y+rh/2+z*.35-2,'s',z,G.on(b),'center')});
      if(r.r)X(r.r,x+W-P,y+rh/2+8,'s',29,Z.ink,'right');y+=rh});
    if(s.foot){y+=4;X(s.foot.l,x+P,y+38,700,28);s.foot.c.forEach(function(k,i){X(String(k),x0+cw*(i+.5)-2,y+39,'s',29,Z.ink,'center')});X(s.foot.r,x+W-P,y+39,'s',29,Z.ink,'right');y+=52}return y+58}
  /* 한 사람씩 보는 긴 표 */
  function table(s,x,y){var two=s.rows.length>14&&(ncol?ncol>1:s.two),nc=two?ncol||2:1,cols=two?window.QS.split(s.rows,nc):[s.rows],gap=48,w=(I-gap*(nc-1))/nc,ex=more(Math.max.apply(null,cols.map(function(q){return q.length})),30),n=s.cols.length,nw=0,tw=0,e=y;s.rows.forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,wd(r.l,700,29));if(r.r)tw=Math.max(tw,wd(r.r,'s',28)+18)});nw=Math.min(nw,w*.34)+20;var cw=Math.min((w-nw-tw)/n,170);
    cols.forEach(function(a,j){var x1=x+P+(w+gap)*j,x0=x1+w-tw-cw*n,yy=y;s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5),yy+22,700,Math.min(24,cw*.34),Z.sub,'center')});yy+=36;
      a.forEach(function(r){if(r.h!==undefined){X(r.h,x1,yy+46+ex*.6,'s',31);yy+=60+ex;return}X(G.fit(c,r.l,nw-12,700,29),x1,yy+37+ex/2,700,29,C.ink);
        r.c.forEach(function(k,i){if(!k)return;var v=s.num===1?k.r/100:k.v,b=v<=0?'#f3f5f4':v>=1?C.main:G.mix(C.part,C.main,v*.6),z=Math.min(29,cw*.42);R(x0+cw*i,yy,cw-3,51+ex,b);if(s.num)X(String(k.r),x0+cw*(i+.5)-1,yy+26+ex/2+z*.35,'s',z,v<=0?C.sub:G.on(b),'center')});if(r.r)X(r.r,x1+w,yy+37+ex/2,'s',28,C.ink,'right');yy+=54+ex});e=Math.max(e,yy)});return e+60}

  /* 기수마다 선 하나. 이름은 선 끝에 */
  function flow(s,x,y){var n=s.cols.length,h=240+more(1,300),lw=0,all=[];s.s.forEach(function(q){var v=null;q.v.forEach(function(z){if(z!==null){v=z;all.push(z)}});q.e=v;lw=Math.max(lw,wd(q.l+' ',700,28)+wd(Math.round((v||0)*100)+'%','s',30))});lw=Math.min(lw,I*.36)+66;var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),sp=Math.max(hi-lo,.12),X0=x+P+8,pw=I-8-lw,X1=function(i){return X0+(n<2?pw/2:pw*i/(n-1))},Y=function(v){return y+16+(h-32)*(1-(v-lo)/sp)};
    s.s.forEach(function(q){if(!dr)return;var d=q.avg?Z.sub:G.line(q.g),pen=0;c.strokeStyle=d;c.lineWidth=q.avg?3:6;c.lineJoin=c.lineCap='round';c.setLineDash(q.avg?[2,12]:[]);c.beginPath();q.v.forEach(function(v,i){if(v===null){pen=0;return}if(pen)c.lineTo(X1(i),Y(v));else c.moveTo(X1(i),Y(v));pen=1});c.stroke();c.setLineDash([]);if(q.e!==null){c.fillStyle=d;c.beginPath();c.arc(X1(n-1),Y(q.e),10,0,7);c.fill()}});
    var e=s.s.map(function(q){return{q:q,y:Y(q.e===null?lo:q.e)}}).sort(function(a,b){return a.y-b.y}),g=40,i;for(i=1;i<e.length;i++)if(e[i].y<e[i-1].y+g)e[i].y=e[i-1].y+g;var ov=e[e.length-1].y-(y+h);if(ov>0){e[e.length-1].y-=ov;for(i=e.length-2;i>=0;i--)if(e[i].y>e[i+1].y-g)e[i].y=e[i+1].y-g}
    e.forEach(function(z){var q=z.q,v=q.e===null?'':Math.round(q.e*100)+'%',col=q.avg?Z.sub:Z.ink;if(!q.avg)R(X0+pw+26,z.y-10,8,20,G.line(q.g));X(G.fit(c,q.l,lw-54-wd(v,'s',30),700,28),X0+pw+44,z.y+10,700,28,col);X(v,x+W-P,z.y+11,'s',30,col,'right')});
    y=Math.max(y+h,e[e.length-1].y+10)+46;var st=Math.ceil(n/6);s.cols.forEach(function(t,i){if((n-1-i)%st)return;X(t,X1(i),y,600,25,Z.sub,i?'center':'left')});return y+58}
  /* 한 해를 요일과 주로 */
  function dots(s,x,y){var f=T.scale(s.rows,1),lb=66,n=s.cols.length,cz=(W-P-lb-10)/n,rh=Math.max(38,Math.min(56,cz))+more(s.rows.length,40);s.cols.forEach(function(k,i){if(k&&i<n-2)X(k,x+P+lb+cz*i,y+22,700,24,Z.sub)});y+=38;s.rows.forEach(function(r){X(r.l,x+P,y+rh/2+8,700,24,r.l==='주일'?C.red:Z.sub);r.c.forEach(function(k,i){if(k)R(x+P+lb+cz*i,y,cz-2,rh-2,G.mix(C.pale,C.top,Math.max(0,f(k.v)*.95-.08)))});y+=rh});return y+58}
  /* 낸 날이 이어지면 끈도 이어져요 */
  function cal(s,x,y){var lb=74,n=s.cols.length,cz=Math.min(84,(W-P-lb-10)/n),rh=(n<13?68:60)+more(s.rows.length,46),bh=rh-11;s.cols.forEach(function(k,i){if(k)X(k,x+P+lb+cz*i,y+4,600,25,Z.sub)});y+=24;
    s.rows.forEach(function(r){X(r.l,x+P,y+bh/2+9,'s',28,r.l==='주일'?C.red:Z.ink);R(x+P+lb,y,cz*n-3,bh,Z.soft);var st=-1;
      for(var i=0;i<=n;i++){var k=r.c[i],o=k?k.filter(function(z){return z.on}).length:0,f=k&&o===k.length;if(f&&st<0)st=i;if(!f&&st>=0){if(dr)G.lie(c,x+P+lb+cz*st,y,cz*(i-st)-3,bh,C.main);st=-1}if(k&&o&&!f)R(x+P+lb+cz*i,y,cz-3,bh,C.low)}y+=rh});return y+48}

  var H0=build(),fz=G.pal(dark?'D':'L');
  return{H:H0,bands:bands,drape:!!(m.k==='group'||dark||many),
    head:function(c1){c=c1;dr=1;Z=fz;R(0,0,HW,H0,Z.bg);top();dr=0},
    band:function(c1,b,x,y,H){c=c1;dr=1;paint(b,x,y,H||b.h);dr=0},
    foot:function(c1,y){c=c1;dr=1;Z=fz;R(0,y,HW,FOOT,Z.bg);var by=y+FOOT/2+9;G.mark(c,HP,by,1,dark?Z.fill:0);X('QT Check List',HP+36,by,700,24);X((dept?dept+'  ':'')+m.name+(m.pg?'  '+m.pg:''),HW-HP,by,600,24,Z.sub,'right');dr=0}}}

function image(m,dept,scale){if(m.k==='star')return poster(m,dept,scale);
  var p=parts(m,dept,W),H=p.H+FOOT,y=p.H,a;p.bands.forEach(function(b){H+=b.h});a=canvas(W,H,scale);p.head(a[1]);p.bands.forEach(function(b){p.band(a[1],b,0,y);y+=b.h});p.foot(a[1],y);return a[0]}

/* 모두 낸 사람: 진한 바탕에 이름만 */
function poster(m,dept,scale,min){var Z=G.pal('D'),n=m.p.length,c=G.make(8,8).getContext('2d'),gs=Q.groups(m.p),many=gs.length>1,H=0,dr=0,GW=190,add=0;min=min||860;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  /* 긴 이름은 조금 줄여서 */
  function nm(t,x,y,max,z){var q=z;while(G.width(c,t,'s',q)>max&&q>z*.6)q-=2;X(G.fit(c,t,max,'s',q),x-z*.03,y,'s',q)}
  function run(){var b=String(n),bs=b.length>2?88:116,gh=350;if(dr){G.hang(c,W-P-GW,0,GW,gh,Z.fill);X(b,W-P-GW/2,gh-104,'s',bs,Z.bg,'center');X('명',W-P-GW/2,gh-60,'s',31,Z.bg,'center')}
    X('모두 낸 사람',P-3,176,'s',106);var s=34,y=236;while(G.width(c,m.title,700,s)>I-GW-30&&s>22)s-=2;X(m.title,P,y,600,s,Z.sub);y=gh+(many?0:-10)+add;
    var k=many?n<25?[3,58,88]:n<49?[4,48,72]:[5,40,60]:n<3?[1,138,170]:n<5?[1,108,140]:n<9?[2,84,116]:n<25?[3,58,88]:n<49?[4,48,72]:[5,40,60];
    if(many)gs.forEach(function(g){var a=m.p.filter(function(p){return(p.g||'')===(g||'')});y+=52;X(T.gname(g),P,y,'s',30,Z.sub);y+=6;a.forEach(function(p,i){if(i%k[0]===0)y+=k[2]*(i?1:.86);nm(p.n,P+I/k[0]*(i%k[0]),y,I/k[0]-22,k[1])});y+=14});
    else{y+=30;m.p.forEach(function(p,i){if(i%k[0]===0)y+=k[2];nm(p.n,P+I/k[0]*(i%k[0]),y,I/k[0]-20,k[1])})}
    if(!dr&&!add&&y+150<min)add=min-150-y;H=Math.max(min,y+150);
    X('QT Check List',P+36,H-50,700,24);X((dept?dept+'  ':'')+'설교 '+m.ser+'편, '+m.of+'명',W-P,H-50,600,24,Z.sub,'right');if(dr)G.mark(c,P,H-50,1,Z.fill)}
  run();run();var a=canvas(W,H,scale);c=a[1];c.fillStyle=Z.bg;c.fillRect(0,0,W,H);dr=1;run();return a[0]}

/* 바탕색 */
function ground(m){return m.k==='star'||m.k==='gcard'?C.deep:C.pale}
/* A4 한 쪽. 띠가 많으면 두 줄로 나눠 색 조각처럼 맞춰요 */
/* A4 한 장이나 여러 장. 한 장에 다 넣으려고 줄이지 않고 다음 쪽으로 넘겨요. 남는 높이는 끈과 띠가 나눠 가져요 */
function shell(m,z){var PW=Math.round(2480*z),PH=Math.round(3508*z),cv=G.make(PW,PH),c=cv.getContext('2d');c.fillStyle=ground(m);c.fillRect(0,0,PW,PH);return[cv,c,PW,PH]}
var A4=Math.floor(W*3508/2480);
function split(p){var hs=p.bands.map(function(b){return b.h}),n=hs.length,cap=A4*1.1-FOOT,best=null;
  /* 쪽 수가 가장 적고, 그 가운데 가장 고르게 나뉘는 자리 */
  function go(i,room,cur,out){if(best&&out.length>best.n)return;if(i===n){var a=out.concat([cur]),hi=0,lo=1e9;a.forEach(function(q,k){var t=(k?0:p.H);q.forEach(function(v){t+=hs[v]});hi=Math.max(hi,t);lo=Math.min(lo,t)});if(!best||a.length<best.n||a.length===best.n&&hi-lo+(a[0].length?0:500)<best.d)best={n:a.length,d:hi-lo+(a[0].length?0:500),a:a};return}
    if(hs[i]<=room||!cur.length&&out.length)go(i+1,room-hs[i],cur.concat([i]),out);if(cur.length||!out.length)go(i+1,cap-hs[i],[i],out.concat([cur]))}
  go(0,cap-p.H,[],[]);return best.a}
function pages(m,dept,z){z=z||1;
  if(m.k==='star')return[function(){var s=shell(m,z),im=poster(m,dept,2.2*z,A4),k=Math.min(s[2]/im.width,s[3]/im.height);s[1].drawImage(im,(s[2]-im.width*k)/2,0,im.width*k,im.height*k);im.width=im.height=1;return s[0]}];
  var p=parts(m,dept,W),nb=p.bands.length;
  if(nb<2)return[function(){return single(m,dept,z)}];
  var a=split(p);return a.map(function(q,i){return function(){var s=shell(m,z),c=s[1],h=(i?0:p.H)+FOOT,k,H,ex,t=p,hx=0,y=0,sum=0;q.forEach(function(v){h+=p.bands[v].h;sum+=p.bands[v].h});
    k=Math.min(s[2]/W,s[3]/h);var ox=(s[2]/k-W)/2;H=s[3]/k;ex=H-h;if(!i&&p.drape){hx=Math.floor(q.length?Math.min(ex*.4,260):ex);if(hx>4){t=parts(m,dept,W,hx);ex-=t.H-p.H}else hx=0}
    if(a.length>1)m.pg=i+1;c.scale(k,k);c.translate(ox,0);if(!i){t.head(c,ox);y=t.H}
    q.forEach(function(v){var b=t.bands[v],e=ex*b.h/sum;c.fillStyle=b.Z.bg;c.fillRect(-ox,y,s[2]/k,b.h+e+1);t.band(c,b,0,y,b.h+e);y+=b.h+e});t.foot(c,H-FOOT);delete m.pg;return s[0]}})}
/* 긴 표 하나짜리 장: 사람이 많으면 줄을 서너 칸으로 늘려 종이를 다 써요 */
function single(m,dept,z){var s=shell(m,z),c=s[1],w0=W,i0=I,best=0,n=1,p,k,h,j,sec=m.sec[0],long=sec&&/^(mgrid|ygrid)$/.test(m.k)&&sec.rows.length>14,u=sec&&sec.cols&&sec.cols.length>6?.82:.5;
  function take(j){W=Math.max(w0,w0*j*u);I=W-P*2;p=parts(m,dept,W,0,j);h=p.H+FOOT+(p.bands[0]?p.bands[0].h:0);return Math.min(s[2]/W,s[3]/h)}
  if(!long)n=0;else for(j=1;j<5;j++){k=take(j);if(k>best){best=k;n=j}}
  k=take(n);var H=s[3]/k,ox=(s[2]/k-W)/2,ex=H-h;if(p.drape&&ex>4){p=parts(m,dept,W,Math.min(ex*(p.bands.length?.45:1),420),n);ex=H-p.H-FOOT-(p.bands[0]?p.bands[0].h:0)}
  c.scale(k,k);c.translate(ox,0);p.head(c);if(p.bands[0]){var b=p.bands[0];c.fillStyle=b.Z.bg;c.fillRect(-ox,p.H,s[2]/k,b.h+ex+1);p.band(c,b,0,p.H,b.h+ex)}p.foot(c,H-FOOT);W=w0;I=i0;return s[0]}
T.image=image;T.pages=pages;T.ground=ground;
})();
