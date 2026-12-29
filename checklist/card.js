/* 통계를 공유하는 그림. 폭 1080. 내용은 stats.js가 만들고 여기서는 그리기만 해요.
   성경책 가름끈이 한 사람의 큐티예요. 많이 낼수록 위에서 길게 내려와요. */
(function(){
'use strict';
var Q=window.QC,T=window.QT,G=window.QS.pen,C=G.C,W=1080,P=72,I=W-P*2,L=196,GOLD=G.DYE[3];
var TOP={week:G.DYE[0],month:G.DYE[1],mgrid:G.DYE[1],year:G.DYE[2],ygrid:G.DYE[2],group:C.ink,rank:G.DYE[4]};

/* ---------- 문장 ---------- */
function say(m,dept){var d=dept?dept+' ':'',n=m.ppl?m.ppl.length:0,r=/^(mgrid|ygrid|rank|person)$/.test(m.k)||/^(week|month|year)$/.test(m.k)&&n<3?'('+m.rate+'%)':'',h=m.hit===m.max?T.num(m.max)+'편을 빠짐없이 냈어요.':T.num(m.max)+'편 가운데 '+T.num(m.hit)+'편'+r+'을 냈어요.',o=m.diff?' '+m.diff+'.':'';
  if(m.k==='person')return(m.g?d+m.g+'. ':d?d.trim()+'. ':'')+h+(m.now>1?' 지금 '+m.now+'주째 이어서 내고 있어요.':'')+(m.best>1&&m.best>m.now?' 가장 길게는 '+m.best+'주를 이어서 냈어요.':'');
  if(m.k==='gcard')return d+n+'명이 '+m.name+' 동안 '+h+o+(m.full&&m.hit<m.max?' 모두 낸 사람은 '+m.full+'명이에요.':'');
  if(m.k==='group'){var t=m.facts[0].b;return d+n+'명이 '+h+o+' '+T.josa(t,'이','가')+' 가장 많이 냈어요.'}
  if(m.k==='rank')return d+n+'명이 '+h+' 절반 이상 낸 사람은 '+m.facts[1].b+'명이에요.';
  return d+n+'명이 '+h+o+(m.full&&m.hit<m.max?(m.k==='week'?' ':' 설교 '+T.num(m.ser)+'편을 ')+'모두 낸 사람은 '+m.full+'명이에요.':'')}

/* ---------- 그리기 ---------- */
function canvas(H,scale,bg){scale=Math.min(scale||2,Math.sqrt(15e6/(W*H)));var cv=G.make(Math.round(W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);c.fillStyle=bg;c.fillRect(0,0,W,H);return[cv,c]}
function image(m,dept,scale,bg){if(m.k==='star')return poster(m,dept,scale);
  var Z=m.k==='gcard'?deep(G.dye(m.g)):{bg:bg||C.paper,ink:C.ink,sub:C.sub,line:C.line,hot:m.k==='person'?G.dyeInk(m.g):TOP[m.k]||C.red,fill:m.k==='person'?G.dye(m.g):TOP[m.k]||C.red},c=G.make(8,8).getContext('2d'),dr=0,H=Math.ceil(run()),a=canvas(H,scale,Z.bg);c=a[1];dr=1;run();return a[0];
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  /* 기수가 없는 팀은 그 장의 색 하나로 */
  function D(g){return !g&&G.plain()?Z.fill:G.dye(g)}
  function R(x,y,w,h,col){if(dr&&w>0&&h>0){c.fillStyle=col;c.fillRect(x,y,w,h)}}
  function wd(t,w,s){return G.width(c,t,w,s)}
  function run(){var y=0,skip={};if(/^(week|month|year)$/.test(m.k)&&m.ppl.length<3&&dr)G.hang(c,W-P-62,0,62,206,Z.fill);
    if(m.k==='group')y=wide(m.sec[0].r),skip[0]=1;
    else if(m.k==='gcard'){y=drape(0,m.ppl.length<11);if(m.ppl.length<11)skip[m.sec.length-1]=1}
    else if(/^(week|month|year)$/.test(m.k)&&m.ppl.length>2){y=drape(1,m.ppl.length<11&&Q.groups(m.ppl).length<2);if(y<0){y=-y}else m.sec.forEach(function(s,i){if(/별 제출률$/.test(s.t)&&s.r&&s.r[0].g!==undefined)skip[i]=1})}
    else if(dr)G.hang(c,W-P-62,0,62,206,Z.fill);
    y=title(y);var full=m.k==='mgrid'||m.k==='ygrid'||m.k==='rank';
    m.sec.forEach(function(s,i){if(skip[i]||s.img===false||m.k==='person'&&s.r&&s.r.every(function(q){return q.v===1}))return;
      if(full||s.type==='cal'){y=body(s,P,y+58,I);return}
      y+=72;R(P,y-30,I,1.5,Z.line);var ls=G.wrap(c,s.t,L-28,600,25);ls.forEach(function(l,j){X(l,P,y+28+j*34,600,25,Z.sub)});y=Math.max(y+28+(ls.length-1)*34,body(s,P+L,y,I-L))});
    y+=96;X('QT Check List',W-P,y,500,22,Z.sub,'right');X(m.name+(m.pg?'  '+m.pg:'')+(/^(week|month|year)$/.test(m.k)&&m.ppl.length>2?'    끈 하나가 한 사람이에요. 길수록 많이 냈어요.':''),P,y,500,22,Z.sub);return y+56}

  function title(y){var top=y>0,s=top?92:88,rt=m.rate===null?'':m.rate+'%',rw=top?wd(rt,'s',s)+40:110;y+=top?140:168;while(wd(m.title,'s',s)>I-rw&&s>40)s-=2;X(m.title,P-3,y,'s',s);
    if(top)X(rt,W-P+2,y,'s',s,Z.hot,'right');y+=18;var t=say(m,dept);
    G.wrap(c,t,top?I-150:I-150,500,31).forEach(function(l){y+=47;X(l,P,y,500,31,Z.sub)});return y}

  /* 사람마다 끈 하나. 기수 이름이 들어갈 자리가 없으면 -높이를 돌려줘요 */
  function drape(label,names){var a=m.ppl.slice(),gs=Q.groups(a),n=a.length,many=gs.length>1&&label,gg=many?Math.min(34,I*.2/gs.length):0,H=names?380:430,av=I-gg*(many?gs.length-1:0),gp=Math.max(1.2,Math.min(names?22:9,av/n*.14)),cw=Math.min((av+gp)/n,names?I/Math.max(n,3):96),tot=cw*n+gg*(many?gs.length-1:0)-gp,x=names?P:W-P-tot,ok=true,end=[];
    R(P,H,I,1.5,Z.line);
    gs.forEach(function(g){var p=a.filter(function(q){return q.g===g}).sort(function(u,v){return v.v-u.v}),x0=x,hit=0;
      p.forEach(function(q){var bw=Math.min(cw-gp,names?120:cw-gp),h=Math.max(16,H*q.v);if(dr)G.hang(c,x,0,bw,h,Z.rib||D(g));hit+=q.v;
        if(names){X(G.fit(c,q.n,cw-8,600,28),x,H+46,600,28);X(q.r+'%',x,H+84,'s',30,Z.sub)}x+=cw});
      end.push([g,x0,x-gp-x0]);x+=gg});
    if(names)return H+84;if(!many)return H+20;
    var s=30;end.forEach(function(e){if(wd(T.gname(e[0]),'s',s)>e[2]+gg-8)ok=false});if(!ok)return-(H+20);
    var sr=m.sec.filter(function(q){return q.r&&q.r[0].g!==undefined&&/별 제출률$/.test(q.t)})[0];
    end.forEach(function(e){var t=T.gname(e[0]),r=sr&&sr.r.filter(function(q){return q.g===e[0]})[0],w1=wd(t,'s',s);X(t,e[1],H+48,'s',s,Z.rib?Z.ink:G.dyeInk(e[0]));if(r){if(w1+14+wd(r.r,500,25)<=e[2])X(r.r,e[1]+w1+14,H+48,500,25,Z.sub);else X(r.r,e[1],H+84,500,25,Z.sub)}});return H+84}

  /* 기수마다 넓은 끈 하나 */
  function wide(r){var n=r.length,H=470,gp=Math.min(28,I/n*.16),cw=Math.min((I+gp)/n,I/3),bw=cw-gp,s=Math.min(64,bw*.36);R(P,H,I,1.5,Z.line);
    r.forEach(function(q,i){var x=P+cw*i,h=Math.max(H*.2,H*q.v),d=G.dye(q.g);if(dr)G.hang(c,x,0,bw,h,d);var ls=34;while(wd(q.l,'s',ls)>cw-8&&ls>22)ls--;var t=G.fit(c,q.l,cw-6,'s',ls);X(q.r,x+bw/2,h-Math.min(bw*.42,34)-s*.45,'s',s,G.on(d),'center');X(t,x,H+50,'s',ls,G.dyeInk(q.g));
      q.s.split(' · ').forEach(function(l,j){var z=22;while(wd(l,500,z)>cw-6&&z>13)z--;X(l,x,H+86+j*30,500,z,Z.sub)})});return H+86+(r.some(function(q){return/ · /.test(q.s)})?30:0)}

  function body(s,x,y,w){var A=s.r||s.rows;
    if(s.two&&A.length>14&&(A.length>40||A.every(function(r){return r.h!==undefined||wd(r.l,600,27)<=200}))){var gp=60,hw=(w-gp)/2,q=window.QS.split(A,2),e=y;q.forEach(function(a,i){var z=Object.assign({},s,{two:0,all:A});z[s.r?'r':'rows']=a;e=Math.max(e,body(z,x+(hw+gp)*i,y,hw))});return e}
    return({cols:line,rows:rows,facts:facts,names:names,heat:heat,cal:cal})[s.type](s,x,y,w)}

  /* 흐름: 가는 선 하나와 아래 숫자 */
  function line(s,x,y,w){var k=s.c,n=k.length,h=120,cw=w/n,vs=k.filter(function(q){return q.v!==null}).map(function(q){return q.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.12),cur=-1,pts=[];
    k.forEach(function(q,i){if(q.on)cur=i});if(cur<0)k.forEach(function(q,i){if(q.v!==null&&q.r===Math.max.apply(null,k.map(function(z){return z.v===null?0:z.r}))&&hi>0)cur=i});
    k.forEach(function(q,i){pts.push(q.v===null?null:[x+cw*(i+.5),y+14+h*(1-(q.v-lo)/sp)*.9])});
    if(dr){c.strokeStyle=Z.ink;c.lineWidth=2.5;c.lineJoin='round';c.beginPath();var pen=0;pts.forEach(function(p){if(!p){pen=0;return}if(pen)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);pen=1});c.stroke();
      pts.forEach(function(p,i){if(!p)return;c.fillStyle=i===cur?Z.hot:Z.ink;c.beginPath();c.arc(p[0],p[1],i===cur?11:5,0,7);c.fill()})}
    y+=h+66;k.forEach(function(q,i){var c0=x+cw*(i+.5),on=i===cur;if(q.v!==null)X(String(q.r),c0,y,'s',n>8?27:32,on?Z.hot:Z.ink,'center');X(q.l,c0,y+34,500,n>8?19:22,Z.sub,'center')});return y+34}

  function rows(s,x,y,w){var fs=28,sb=22,lw=0,vw=0;(s.all||s.r).forEach(function(r){lw=Math.max(lw,wd(r.l,600,fs)+(r.s?wd(r.s,500,sb)+12:0));vw=Math.max(vw,wd(r.r,'s',30))});lw=Math.min(lw,w*.5)+26;vw+=22;
    s.r.forEach(function(r){var m0=y+18,sw=r.s?wd(r.s,500,sb)+12:0,t=G.fit(c,r.l,w*.5-sw,600,fs),col=Z.rib||(r.g!==undefined?D(r.g):Z.fill),bw=w-lw-vw;X(t,x,m0+10,600,fs,r.sun&&!Z.rib?C.red:Z.ink);if(r.s)X(r.s,x+wd(t,600,fs)+12,m0+10,500,sb,Z.sub);
      R(x+lw,m0,bw,1.5,Z.line);if(dr&&r.v)G.lie(c,x+lw,m0-10,Math.max(12,bw*r.v),21,col);X(r.r,x+w,m0+11,'s',30,Z.ink,'right');y+=52});return y-16}

  function facts(s,x,y,w){s.r.forEach(function(r){X(r.l,x,y+28,500,26,Z.sub);var sw=wd(r.s,500,26);X(r.s,x+w,y+28,500,26,Z.sub,'right');var z=32;while(wd(r.r,'s',z)>w-sw-24-wd(r.l,500,26)-24&&z>20)z--;X(r.r,x+w-sw-20,y+29,'s',z,Z.ink,'right');y+=54});return y-20}

  function names(s,x,y,w){var a=x,l=y+30;s.n.forEach(function(n){var t=wd(n,'s',32);if(a>x&&a+t>x+w){a=x;l+=54}X(n,a,l,'s',32);a+=t+32});return l+4}

  /* 진한 정도로 보는 표. 기수마다 제 끈 색의 진하기 */
  function heat(s,x,y,w){var nw=0,tw=0,n=s.cols.length;(s.all||s.rows).forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,wd(r.l,600,27));if(r.r)tw=Math.max(tw,wd(r.r,'s',27)+30)});nw=Math.min(nw,w*.32)+22;var cw=Math.min((w-nw-tw)/n,150),x0=x+w-tw-cw*n;
    s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5),y+22,500,Math.min(22,cw*.33),Z.sub,'center')});y+=38;
    s.rows.forEach(function(r){if(r.h!==undefined){X(r.h,x,y+44,'s',28,G.dyeInk(r.g));y+=58;return}
      var d=D(r.g);X(G.fit(c,r.l,nw-14,600,27),x,y+35,600,27);r.c.forEach(function(k,i){if(!k)return;var v=s.num===1?k.r/100:k.v,b=G.mix(Z.bg,d,v<=0?.05:s.num===1?Math.max(.1,Math.min(1,(v-.3)/.65)):.14+v*.86);R(x0+cw*i+1,y+1,cw-2,48,b);if(s.num)X(String(k.r),x0+cw*(i+.5),y+34,'s',Math.min(26,cw*.42),v<=0?Z.sub:G.on(b),'center')});
      if(r.r)X(r.r,x+w,y+35,'s',27,Z.ink,'right');y+=50});return y-6}

  /* 낸 날이 이어지면 끈도 이어져요 */
  function cal(s,x,y,w){var lb=62,n=s.cols.length,cz=Math.min(64,(w-lb)/n),h=Math.min(38,Math.max(24,cz*.9)),rh=h+16;s.cols.forEach(function(k,i){if(k)X(k,x+lb+cz*i,y+24,500,22,Z.sub)});y+=46;
    s.rows.forEach(function(r){X(r.l,x,y+h/2+9,600,25,r.l==='주일'?C.red:Z.ink);R(x+lb,y+h/2,cz*n,1.5,Z.line);var st=-1,pt=0;
      for(var i=0;i<=n;i++){var k=r.c[i],o=k?k.filter(function(z){return z.on}).length:0,f=k&&o===k.length;if(f&&st<0)st=i;if(!f&&st>=0){if(dr)G.lie(c,x+lb+cz*st,y,cz*(i-st)-3,h,Z.fill);st=-1}if(k&&o&&!f)R(x+lb+cz*i,y,cz-3,h,G.mix(Z.bg,Z.fill,.4))}y+=rh});return y-8}
}
/* 짙은 바탕에서 쓰는 색 */
function deep(d){var ink=G.on(d);return{bg:d,ink:ink,sub:G.mix(d,ink,.78),line:G.mix(d,ink,.28),hot:ink,fill:ink,rib:G.mix(d,ink,.88)}}

/* 모두 낸 사람: 끈 색 바탕에 이름만 크게 */
function poster(m,dept,scale){var d=G.DYE[m.z||0],Z=deep(d),n=m.p.length,k=n<4?[1,124,166]:n<7?[1,88,126]:n<17?[2,66,100]:n<46?[3,50,80]:[4,40,64],c=G.make(8,8).getContext('2d'),gs=Q.groups(m.p),many=gs.length>1,H=0,dr=0;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  function run(){var y=196,cw=I/k[0],b=String(n),bs=b.length>2?74:92;if(dr){G.hang(c,W-P-156,0,156,372,GOLD);X(b,W-P-78,236,'s',bs,C.ink,'center');X('명',W-P-78,286,600,30,C.ink,'center')}
    X('모두 낸 사람',P-4,y,'s',108);y+=74;var s=40;while(G.width(c,m.title,'s',s)>I-200)s-=2;X(m.title,P,y,'s',s);
    G.wrap(c,(dept?dept+' ':'')+m.of+'명 가운데 '+n+'명이 설교 '+m.ser+'편의 큐티를 빠짐없이 냈어요.',I-230,500,30).forEach(function(l,i){y+=i?44:58;X(l,P,y,500,30,Z.sub)});
    y=Math.max(y,372)+(many?26:20);gs.forEach(function(g){var a=m.p.filter(function(p){return p.g===g});if(many){y+=74;X(T.gname(g),P,y,500,28,Z.sub);y+=2}
      a.forEach(function(p,i){if(i%k[0]===0)y+=k[2];X(G.fit(c,p.n,cw-20,'s',k[1]),P+cw*(i%k[0])-k[1]*.03,y,'s',k[1])});y+=6});
    H=Math.max(1080,y+150);X('QT Check List',P,H-64,500,22,Z.sub)}
  run();var a=canvas(H,scale,Z.bg);c=a[1];dr=1;run();return a[0]}

/* 바탕색 */
function ground(m){return m.k==='star'?G.DYE[m.z||0]:m.k==='gcard'?G.dye(m.g):C.paper}
/* A4 한 쪽에 맞춰 넣기. 끈은 종이 맨 위에서 내려와요 */
function page(m,dept,z){z=z||1;var im=image(m,dept,2.2*z,'#ffffff'),Wd=Math.round(2480*z),H=Math.round(3508*z),cv=G.make(Wd,H),c=cv.getContext('2d');var b=ground(m);c.fillStyle=b===C.paper?'#ffffff':b;c.fillRect(0,0,Wd,H);var k=Math.min(Wd/im.width,(H-40*z)/im.height);c.drawImage(im,(Wd-im.width*k)/2,0,im.width*k,im.height*k);im.width=im.height=1;return cv}
T.image=image;T.page=page;T.ground=ground;
})();
