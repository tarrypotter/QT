/* 통계를 공유하는 그림. 폭 1080. 내용은 stats.js가 만들고 여기서는 그리기만 해요.
   성경책 가름끈이 한 사람의 큐티예요. 많이 낼수록 위에서 길게 내려와요. */
(function(){
'use strict';
var Q=window.QC,T=window.QT,G=window.QS.pen,C=G.C,W=1080,P=72,I=W-P*2,L=196,GOLD=G.DYE[3];
var TOP={now:G.DYE[0],week:G.DYE[0],month:G.DYE[1],mgrid:G.DYE[1],year:G.DYE[2],ygrid:G.DYE[2],group:C.ink,rank:G.DYE[4]};

/* ---------- 문장 ---------- */
function say(m,dept){var d=dept?dept+' ':'',n=m.ppl?m.ppl.length:0,h=m.hit===m.max?T.num(m.max)+'편을 빠짐없이 냈어요.':T.num(m.max)+'편 가운데 '+T.num(m.hit)+'편을 냈어요.',o=m.diff?' '+m.diff+'.':'';
  if(m.k==='person')return(m.g?d+m.g+'. ':d?d.trim()+'. ':'')+h+(m.now>1?' 지금 '+m.now+'주째 이어서 내고 있어요.':'')+(m.best>1&&m.best>m.now?' 가장 길게는 '+m.best+'주를 이어서 냈어요.':'');
  if(m.k==='gcard')return d+n+'명이 '+m.name+' 동안 '+h+o+(m.full&&m.hit<m.max?' 모두 낸 사람은 '+m.full+'명이에요.':'');
  if(m.k==='group'){var t=m.facts[0].b;return d+n+'명이 '+h+o+' '+T.josa(t,'이','가')+' 가장 많이 냈어요.'}
  if(m.k==='rank')return d+n+'명이 '+h+' 절반 이상 낸 사람은 '+m.facts[1].b+'명이에요.';
  return d+n+'명이 '+h+o+(m.full&&m.hit<m.max?(m.k==='week'?' ':' 설교 '+T.num(m.ser)+'편을 ')+'모두 낸 사람은 '+m.full+'명이에요.':'')}

/* ---------- 그리기 ---------- */
/* 이름 옆의 작은 가름끈 셋 */
function mark(c,x,y,col){[20,14,23].forEach(function(h,i){G.hang(c,x+i*8.5,y-23,6,h,col||G.DYE[i])})}
function canvas(H,scale,bg){scale=Math.min(scale||2,Math.sqrt(15e6/(W*H)));var cv=G.make(Math.round(W*scale),Math.round(H*scale)),c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);c.fillStyle=bg;c.fillRect(0,0,W,H);return[cv,c]}
function image(m,dept,scale,bg){if(m.k==='star')return poster(m,dept,scale);
  var Z=m.k==='gcard'?deep(G.dye(m.g)):{bg:bg||C.paper,ink:C.ink,sub:C.sub,line:C.line,hot:m.k==='person'?G.dyeInk(m.g):TOP[m.k]||C.red,fill:m.k==='person'?G.dye(m.g):TOP[m.k]||C.red},c=G.make(8,8).getContext('2d'),dr=0,H=Math.ceil(run()),a=canvas(H,scale,Z.bg);c=a[1];dr=1;run();return a[0];
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  /* 기수가 없는 팀은 그 장의 색 하나로 */
  function D(g){return !g&&G.plain()?Z.fill:G.dye(g)}
  function R(x,y,w,h,col){if(dr&&w>0&&h>0){c.fillStyle=col;c.fillRect(x,y,w,h)}}
  function wd(t,w,s){return G.width(c,t,w,s)}
  function run(){var y=0,skip={};if(/^(now|week|month|year)$/.test(m.k)&&m.ppl.length<3&&dr)G.tag(c,W-P,m.rate,Z.fill,1);
    if(m.k==='group')y=wide(m.sec[0].r),skip[0]=1;
    else if(m.k==='gcard'){y=drape(0,m.ppl.length<11);if(m.ppl.length<11)skip[m.sec.length-1]=1}
    else if(/^(now|week|month|year)$/.test(m.k)&&m.ppl.length>2){y=drape(1,m.ppl.length<11&&Q.groups(m.ppl).length<2);if(y<0){y=-y}else m.sec.forEach(function(s,i){if(/별 제출률$/.test(s.t)&&s.r&&s.r[0].g!==undefined)skip[i]=1})}
    else if(dr)G.tag(c,W-P,m.rate,Z.fill,1);
    y=title(y);var full=m.k==='mgrid'||m.k==='ygrid'||m.k==='rank';
    m.sec.forEach(function(s,i){if(skip[i]||s.img===false||m.k==='person'&&s.r&&s.r.every(function(q){return q.v===1}))return;
      if(full||s.type==='cal'){y=body(s,P,y+58,I);return}
      y+=72;R(P,y-30,I,1.5,Z.line);var ls=G.wrap(c,s.t,L-28,600,25),y0=y;ls.forEach(function(l,j){X(l,P,y+28+j*34,600,25,Z.sub)});if(s.say){G.wrap(c,s.say,I-L,'s',33).forEach(function(l,j){X(l,P+L,y+30+j*44,'s',33);if(j)y+=44});y+=66}y=Math.max(y0+28+(ls.length-1)*34,body(s,P+L,y,I-L))});
    y+=96;X('QT Check List',W-P,y,500,22,Z.sub,'right');if(dr)mark(c,W-P-wd('QT Check List',500,22)-36,y+3,Z.rib||0);X(m.name+(m.pg?'  '+m.pg:'')+(/^(now|week|month|year)$/.test(m.k)&&m.ppl.length>2?'    끈 하나가 한 사람이에요. 길수록 많이 냈어요.':''),P,y,500,22,Z.sub);return y+56}

  function title(y){var top=y>0,s=top?92:88,rt=m.rate===null?'':String(m.rate),ps=s*.62,rw=top?wd(rt,'s',s)+wd('%','s',ps)+44:180;y+=top?140:168;while(wd(m.title,'s',s)>I-rw&&s>40)s-=2;X(m.title,P-3,y,'s',s);
    if(top&&rt){X('%',W-P+2,y,'s',ps,Z.hot,'right');X(rt,W-P-wd('%','s',ps),y,'s',s,Z.hot,'right')}y+=18;var t=say(m,dept);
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
    return({cols:line,rows:rows,facts:facts,names:names,heat:heat,cal:cal,units:units,diff:diff,says:says,lines:flow,dots:dots})[s.type](s,x,y,w)}

  /* 흐름: 가는 선 하나와 아래 숫자 */
  function line(s,x,y,w){var k=s.c,n=k.length,h=120,cw=w/n,vs=k.filter(function(q){return q.v!==null}).map(function(q){return q.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.12),cur=-1,pts=[];
    k.forEach(function(q,i){if(q.on)cur=i});if(cur<0)k.forEach(function(q,i){if(q.v!==null&&q.r===Math.max.apply(null,k.map(function(z){return z.v===null?0:z.r}))&&hi>0)cur=i});
    k.forEach(function(q,i){pts.push(q.v===null?null:[x+cw*(i+.5),y+14+h*(1-(q.v-lo)/sp)*.9])});
    if(dr&&s.avg){var ay=y+14+h*(1-(s.avg.v-lo)/sp)*.9,ax=x+cw*(s.avg.to+.5);c.strokeStyle=Z.sub;c.lineWidth=2;c.setLineDash([2,8]);c.lineCap='round';c.beginPath();c.moveTo(x+cw*.5-18,ay);c.lineTo(ax,ay);c.stroke();c.setLineDash([]);c.lineCap='butt'}
    if(dr){c.strokeStyle=Z.ink;c.lineWidth=2.5;c.lineJoin='round';c.beginPath();var pen=0;pts.forEach(function(p){if(!p){pen=0;return}if(pen)c.lineTo(p[0],p[1]);else c.moveTo(p[0],p[1]);pen=1});c.stroke();
      pts.forEach(function(p,i){if(!p)return;c.fillStyle=i===cur?Z.hot:Z.ink;c.beginPath();c.arc(p[0],p[1],i===cur?11:5,0,7);c.fill()})}
    y+=h+66;k.forEach(function(q,i){var c0=x+cw*(i+.5),on=i===cur;if(q.v!==null)X(String(q.r),c0,y,'s',n>8?27:32,on?Z.hot:Z.ink,'center');X(q.l,c0,y+34,500,n>8?19:22,Z.sub,'center')});return y+34}

  function rows(s,x,y,w){var fs=28,sb=22,lw=0,vw=0;(s.all||s.r).forEach(function(r){lw=Math.max(lw,wd(r.l,600,fs)+(r.s?wd(r.s,500,sb)+12:0));vw=Math.max(vw,wd(r.r,'s',30))});lw=Math.min(lw,w*.5)+26;vw+=22;var hi=T.peak(s.all||s.r);
    s.r.forEach(function(r){var m0=y+18,sw=r.s?wd(r.s,500,sb)+12:0,t=G.fit(c,r.l,w*.5-sw,600,fs),col=Z.rib||(r.g!==undefined?D(r.g):hi&&Math.round(r.v*100)<hi?G.mix(Z.bg,Z.fill,.45):Z.fill),bw=w-lw-vw;X(t,x,m0+10,600,fs,r.sun&&!Z.rib?C.red:Z.ink);if(r.s)X(r.s,x+wd(t,600,fs)+12,m0+10,500,sb,Z.sub);
      R(x+lw,m0,bw,1.5,Z.line);if(dr&&r.v)G.lie(c,x+lw,m0-10,Math.max(12,bw*r.v),21,col);X(r.r,x+w,m0+11,'s',30,Z.ink,'right');y+=52});return more(s,x,y)-16}
  function more(s,x,y){if(!s.more)return y;X('그리고 '+s.more+'명 더',x,y+22,500,24,Z.sub);return y+44}

  /* 사람을 하나씩 담은 칸 */
  function units(s,x,y,w){var lw=130,cw=0,mx=0;s.b.forEach(function(b){lw=Math.max(lw,wd(b.l,600,28)+26);cw=Math.max(cw,wd(b.p.length+'명','s',30)+24);mx=Math.max(mx,b.p.length)});var av=w-lw-cw,rib=Math.max(12,Math.min(20,av/Math.max(1,Math.ceil(mx/(mx>80?3:mx>40?2:1)))-6)),per=Math.max(1,Math.floor((av+6)/(rib+6)));
    s.b.forEach(function(b,i){var n=Math.max(1,Math.ceil(b.p.length/per)),h=n*48+16;X(b.l,x,y+h/2+10,600,28);b.p.forEach(function(p,j){if(dr)G.hang(c,x+lw+(j%per)*(rib+6),y+10+Math.floor(j/per)*48,rib,40,Z.rib||D(p.g))});X(b.p.length+'명',x+w,y+h/2+11,'s',30,b.p.length?Z.ink:Z.sub,'right');y+=h;if(i<s.b.length-1)R(x,y-1,w,1.5,Z.line)});return y-6}
  /* 앞 기간에서 지금으로 */
  function diff(s,x,y,w){var lw=0;s.r.forEach(function(r){lw=Math.max(lw,wd(r.l,600,28))});lw=Math.min(lw,w*.4)+34;var bw=w-lw-150,X0=x+lw;s.r.forEach(function(r){var m0=y+18,d=Z.rib||D(r.g);X(G.fit(c,r.l,lw-20,600,28),x,m0+10,600,28);R(X0,m0,bw,1.5,Z.line);var a=X0+bw*r.a/100,b=X0+bw*r.b/100;R(Math.min(a,b),m0-3,Math.abs(b-a),7,d);if(dr){c.fillStyle=Z.bg;c.strokeStyle=d;c.lineWidth=4;c.beginPath();c.arc(a,m0,8,0,7);c.fill();c.stroke();c.fillStyle=d;c.beginPath();c.arc(b,m0,13,0,7);c.fill()}
      var t='%p';X(t,x+w,m0+10,500,22,Z.sub,'right');X((r.b>r.a?'+':'−')+Math.abs(r.b-r.a),x+w-wd(t,500,22)-5,m0+11,'s',30,Z.ink,'right');y+=54});return more(s,x,y)-16}
  function says(s,x,y,w){s.i.forEach(function(q,i){var l=G.wrap(c,q.t,w-40,500,29);if(dr)G.hang(c,x,y+2,16,34,q.g!==undefined?D(q.g):C.dot);l.forEach(function(t,j){X(t,x+36,y+29+j*42,500,29)});y+=l.length*42+28;if(i<s.i.length-1)R(x,y-13,w,1.5,Z.line)});return y-22}
  /* 기수마다 선 하나. 이름은 선 끝에 */
  function flow(s,x,y,w){var n=s.cols.length,h=230,lw=0,all=[];s.s.forEach(function(q){var v=null;q.v.forEach(function(z){if(z!==null){v=z;all.push(z)}});q.e=v;lw=Math.max(lw,wd(q.l+' ',600,25)+wd(Math.round((v||0)*100)+'%','s',27))});lw=Math.min(lw,w*.36)+44;var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),sp=Math.max(hi-lo,.12),pw=w-lw,X1=function(i){return x+(n<2?pw/2:pw*i/(n-1))},Y=function(v){return y+16+(h-32)*(1-(v-lo)/sp)};
    s.s.forEach(function(q){if(!dr)return;var d=q.avg?Z.sub:Z.rib||D(q.g),pen=0;c.strokeStyle=d;c.lineWidth=q.avg?3:4.5;c.lineJoin=c.lineCap='round';c.setLineDash(q.avg?[3,9]:[]);c.beginPath();q.v.forEach(function(v,i){if(v===null){pen=0;return}if(pen)c.lineTo(X1(i),Y(v));else c.moveTo(X1(i),Y(v));pen=1});c.stroke();c.setLineDash([]);if(q.e!==null){c.fillStyle=d;c.beginPath();c.arc(X1(n-1),Y(q.e),8,0,7);c.fill()}});
    var e=s.s.map(function(q){return{q:q,y:Y(q.e===null?lo:q.e)}}).sort(function(a,b){return a.y-b.y}),g=36,i;for(i=1;i<e.length;i++)if(e[i].y<e[i-1].y+g)e[i].y=e[i-1].y+g;var ov=e[e.length-1].y-(y+h);if(ov>0){e[e.length-1].y-=ov;for(i=e.length-2;i>=0;i--)if(e[i].y>e[i+1].y-g)e[i].y=e[i+1].y-g}
    e.forEach(function(z){var q=z.q,v=q.e===null?'':Math.round(q.e*100)+'%',vw=wd(v,'s',27);X(G.fit(c,q.l,lw-32-vw,600,25),x+pw+22,z.y+9,600,25,q.avg?Z.sub:Z.rib?Z.ink:G.dyeInk(q.g));X(v,x+w,z.y+10,'s',27,Z.ink,'right')});
    y=Math.max(y+h,e[e.length-1].y+10)+34;var st=Math.ceil(n/7);s.cols.forEach(function(t,i){if((n-1-i)%st)return;X(t,X1(i),y,500,21,Z.sub,i?'center':'left')});return y}
  /* 한 해를 요일과 주로 */
  function dots(s,x,y,w){var f=T.scale(s.rows,1),lb=58,n=s.cols.length,cz=Math.min(26,(w-lb)/n),h=Math.max(24,cz);s.cols.forEach(function(k,i){if(k&&(i<n-2))X(k,x+lb+cz*i,y+22,500,20,Z.sub)});y+=38;s.rows.forEach(function(r){X(r.l,x,y+h/2+6,600,19,r.l==='주일'?C.red:Z.sub);r.c.forEach(function(k,i){if(k)R(x+lb+cz*i,y,cz-2,h-2,G.mix(Z.bg,Z.fill,f(k.v)))});y+=h});return y}


  function facts(s,x,y,w){s.r.forEach(function(r){X(r.l,x,y+28,500,26,Z.sub);var sw=wd(r.s,500,26);X(r.s,x+w,y+28,500,26,Z.sub,'right');var z=32;while(wd(r.r,'s',z)>w-sw-24-wd(r.l,500,26)-24&&z>20)z--;X(r.r,x+w-sw-20,y+29,'s',z,Z.ink,'right');y+=54});return y-20}

  function names(s,x,y,w){var a=x,l=y+30;s.n.forEach(function(n){var t=wd(n,'s',32);if(a>x&&a+t>x+w){a=x;l+=54}X(n,a,l,'s',32);a+=t+32});return l+4}

  /* 진한 정도로 보는 표. 기수마다 제 끈 색의 진하기 */
  function heat(s,x,y,w){var f=T.scale(s.all||s.rows,1),nw=0,tw=0,n=s.cols.length;(s.all||s.rows).forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,wd(r.l,600,27));if(r.r)tw=Math.max(tw,wd(r.r,'s',27)+30)});nw=Math.min(nw,w*.32)+22;var cw=Math.min((w-nw-tw)/n,150),x0=x+w-tw-cw*n;
    s.cols.forEach(function(k,i){X(k,x0+cw*(i+.5),y+22,500,Math.min(22,cw*.33),Z.sub,'center')});y+=38;
    s.rows.forEach(function(r){if(r.h!==undefined){X(r.h,x,y+44,'s',28,G.dyeInk(r.g));y+=58;return}
      var d=r.g===undefined?Z.fill:D(r.g);X(G.fit(c,r.l,nw-14,600,27),x,y+35,600,27);r.c.forEach(function(k,i){if(!k)return;var v=s.num===1?k.r/100:k.v,b=G.mix(Z.bg,d,v<=0?.05:s.num===1?f(v):.14+v*.86);R(x0+cw*i+1,y+1,cw-2,48,b);if(s.num)X(String(k.r),x0+cw*(i+.5),y+34,'s',Math.min(26,cw*.42),v<=0?Z.sub:G.on(b),'center')});
      if(r.r)X(r.r,x+w,y+35,'s',27,Z.ink,'right');y+=50});
    if(s.foot){R(x,y+7,w,1.5,Z.ink);y+=12;X(s.foot.l,x,y+35,600,27);s.foot.c.forEach(function(k,i){X(String(k),x0+cw*(i+.5),y+34,'s',Math.min(26,cw*.42),Z.ink,'center')});X(s.foot.r,x+w,y+35,'s',27,Z.ink,'right');y+=50}return y-6}

  /* 낸 날이 이어지면 끈도 이어져요 */
  function cal(s,x,y,w){var lb=62,n=s.cols.length,cz=Math.min(64,(w-lb)/n),h=Math.min(38,Math.max(24,cz*.9)),rh=h+16;s.cols.forEach(function(k,i){if(k)X(k,x+lb+cz*i,y+24,500,22,Z.sub)});y+=46;
    s.rows.forEach(function(r){X(r.l,x,y+h/2+9,600,25,r.l==='주일'?C.red:Z.ink);R(x+lb,y+h/2,cz*n,1.5,Z.line);var st=-1,pt=0;
      for(var i=0;i<=n;i++){var k=r.c[i],o=k?k.filter(function(z){return z.on}).length:0,f=k&&o===k.length;if(f&&st<0)st=i;if(!f&&st>=0){if(dr)G.lie(c,x+lb+cz*st,y,cz*(i-st)-3,h,Z.fill);st=-1}if(k&&o&&!f)R(x+lb+cz*i,y,cz-3,h,G.mix(Z.bg,Z.fill,.4))}y+=rh});return y-8}
}
/* 짙은 바탕에서 쓰는 색 */
function deep(d){var ink=G.on(d);return{bg:d,ink:ink,sub:G.mix(d,ink,.78),line:G.mix(d,ink,.28),hot:ink,fill:ink,rib:G.mix(d,'#ffffff',ink===C.ink?.82:.88)}}

/* 모두 낸 사람: 끈 색 바탕에 이름만 크게 */
function poster(m,dept,scale){var d=G.DYE[m.z||0],Z=deep(d),n=m.p.length,k=n<2?[1,184,200]:n<3?[1,150,184]:n<4?[1,124,160]:n<7?[1,88,126]:n<17?[2,66,100]:n<46?[3,50,80]:[4,40,64],c=G.make(8,8).getContext('2d'),gs=Q.groups(m.p),many=gs.length>1,H=0,dr=0,dn=0;
  function X(t,x,y,w,s,col,al){if(dr)G.text(c,t,x,y,w,s,col||Z.ink,al)}
  /* 긴 이름은 조금 줄여서 */
  function nm(t,x,y,max,z){var q=z;while(G.width(c,t,'s',q)>max&&q>z*.6)q-=2;X(G.fit(c,t,max,'s',q),x-z*.03,y,'s',q)}
  function run(){var y=196,b=String(n),bs=b.length>2?74:92;if(dr){G.hang(c,W-P-156,0,156,372,GOLD);X(b,W-P-78,236,'s',bs,C.ink,'center');X('명',W-P-78,286,600,30,C.ink,'center')}
    X('모두 낸 사람',P-4,y,'s',108);y+=74;var s=40;while(G.width(c,m.title,'s',s)>I-200)s-=2;X(m.title,P,y,'s',s);
    G.wrap(c,(dept?dept+' ':'')+m.of+'명 가운데 '+n+'명이 설교 '+m.ser+'편의 큐티를 빠짐없이 냈어요.',I-230,500,30).forEach(function(l,i){y+=i?44:58;X(l,P,y,500,30,Z.sub)});
    y=Math.max(y,372)+dn;
    if(many){/* 왼쪽에 조 이름, 오른쪽에 그 조 사람들 */
      var q=n<19?[3,58,96]:n<49?[3,50,80]:[4,40,64],lw=q[0]>3?150:172,cw=(I-lw)/q[0];y+=40;
      gs.forEach(function(g){var a=m.p.filter(function(p){return p.g===g}),y0=y;if(dr){c.fillStyle=Z.line;c.fillRect(P,y,I,1.5)}y+=18;a.forEach(function(p,i){if(i%q[0]===0)y+=q[2];nm(p.n,P+lw+cw*(i%q[0]),y,cw-22,q[1])});X(G.fit(c,T.gname(g),lw-16,'s',34),P,y0+18+q[2],'s',34,Z.sub);y+=q[2]*.42});y-=20}
    else{var cw=I/k[0];y+=20;m.p.forEach(function(p,i){if(i%k[0]===0)y+=k[2];nm(p.n,P+cw*(i%k[0]),y,cw-20,k[1])})}
    if(!dr&&!dn&&y+150<1080)dn=1080-150-y;H=Math.max(1080,y+150);X('QT Check List',P+36,H-64,500,22,Z.sub);if(dr)mark(c,P,H-61,Z.rib)}
  run();run();var a=canvas(H,scale,Z.bg);c=a[1];dr=1;run();return a[0]}

/* 바탕색 */
function ground(m){return m.k==='star'?G.DYE[m.z||0]:m.k==='gcard'?G.dye(m.g):C.paper}
/* A4 한 쪽에 맞춰 넣기. 끈은 종이 맨 위에서 내려와요 */
function page(m,dept,z){z=z||1;var im=image(m,dept,2.2*z,'#ffffff'),Wd=Math.round(2480*z),H=Math.round(3508*z),cv=G.make(Wd,H),c=cv.getContext('2d');var b=ground(m);c.fillStyle=b===C.paper?'#ffffff':b;c.fillRect(0,0,Wd,H);var k=Math.min(Wd/im.width,(H-40*z)/im.height);c.drawImage(im,(Wd-im.width*k)/2,0,im.width*k,im.height*k);im.width=im.height=1;return cv}
T.image=image;T.page=page;T.ground=ground;
})();
