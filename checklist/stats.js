/* 통계: 계산과 모양. 화면(html)과 공유 이미지(image)가 같은 내용(model)을 써요.
   체크하는 중인 마지막 주는 아직 덜 낸 때라, 주간에서만 보여 주고 다른 통계에는 마감한 뒤에 넣어요. */
(function(){
'use strict';
/* 달 이름이 바로 옆과 겹치면 앞의 것을 빼요 */
function apart(a,n){return a.map(function(t,i){for(var k=1;k<=n;k++)if(t&&a[i+k])return'';return t})}
var Q=window.QC,DOW=[3,4,5,6,1,2,0],DN=Q.DAYS;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
function end(w){return w.ser[w.ser.length-1].d}
function month(w){return end(w).slice(0,7)}
function year(w){return end(w).slice(0,4)}
function sorted(S){return S.weeks.map(function(w,i){return[w,i]}).sort(function(a,b){var x=a[0].ser[0].d,y=b[0].ser[0].d;return x<y?-1:x>y?1:a[1]-b[1]}).map(function(a){return a[0]})}
function counted(S){var a=sorted(S);return a.filter(function(w,i){return w.people.length&&(w.closed||i<a.length-1)})}
/* 덜 냈는데 100%, 냈는데 0%로 보이지 않게 */
function pct(h,m){if(!m)return null;var p=Math.round(h/m*100);return h<m&&p===100?99:h&&!p?1:p}
function num(n){return String(n).replace(/\B(?=(\d{3})+$)/g,',')}
function sumOf(a){return a.reduce(function(x,y){return x+y},0)}

/* 여러 주를 한 번에 셈하기 */
function agg(S,ws){var r={n:ws.length,ser:0,hit:0,max:0,people:[],groups:[],dow:[]},P={},GR={},D={},now={};S.members.forEach(function(m){now[m.id]=m});
  ws.forEach(function(w){r.ser+=w.ser.length;var dn=w.ser.map(function(s){return Q.day(s.d).getDay()});
    w.people.forEach(function(m){var p=P[m.id];if(!p){p=P[m.id]={id:m.id,n:m.n,g:m.g,hit:0,max:0,weeks:0,full:0,any:0};r.people.push(p)}p.n=(now[m.id]||m).n;p.g=(now[m.id]||m).g;
      var g=GR[m.g];if(!g){g=GR[m.g]={g:m.g,hit:0,max:0,ids:{}};r.groups.push(g)}g.ids[m.id]=1;
      var k=0;w.ser.forEach(function(s,i){var on=Q.has(w,m.id,s.id)?1:0,d=D[dn[i]]||(D[dn[i]]={d:dn[i],hit:0,max:0});k+=on;d.hit+=on;d.max++});
      p.weeks++;p.hit+=k;p.max+=w.ser.length;if(k===w.ser.length)p.full++;if(k)p.any++;g.hit+=k;g.max+=w.ser.length;r.hit+=k;r.max+=w.ser.length})});
  var o=Q.groups(r.groups.map(function(g){return{g:g.g,n:''}}));r.groups.sort(function(a,b){return o.indexOf(a.g)-o.indexOf(b.g)});r.groups.forEach(function(g){g.n=Object.keys(g.ids).length;g.full=r.people.filter(function(p){return g.ids[p.id]&&p.hit===p.max}).length});
  r.dow=DOW.filter(function(d){return D[d]}).map(function(d){return D[d]});r.people=Q.order(r.people);r.rate=pct(r.hit,r.max);r.full=r.people.filter(function(p){return p.hit===p.max});return r}
/* 한 사람이 이어서 낸 주. 한 편이라도 냈으면 이어져요 */
function streak(ws,id){var c=0,b=0;ws.forEach(function(w){if(!w.people.some(function(m){return m.id===id}))return;if(Q.got(w,id))b=Math.max(b,++c);else c=0});return{now:c,best:b}}
function word(S){var g=Q.groups(S.members).filter(Boolean);if(!g.length)S.weeks.forEach(function(w){Q.groups(w.people).forEach(function(x){if(x&&g.indexOf(x)<0)g.push(x)})});return g.length&&!g.every(function(x){return/기$/.test(x)})?'조':'기수'}

/* ---------- 내용 만들기 ---------- */
function diff(a,b,name){if(a===null||b===null||b===undefined)return'';var d=a-b;return d?name+'보다 '+Math.abs(d)+'%p '+(d>0?'높아요':'낮아요'):name+((name.charCodeAt(name.length-1)-44032)%28?'과':'와')+' 같아요'}
function josa(t,a,b){var c=t.charCodeAt(t.length-1)-44032;return t+(c<0||c>11171?a+'('+b+')':c%28?a:b)}
function short(w){var d=Q.day(w.ser[0].d);return(d.getMonth()+1)+'.'+d.getDate()}
function gname(g){return g||'그 밖'}
function ppl(a){return a.people.map(function(p){return{id:p.id,n:p.n,g:p.g,v:p.max?p.hit/p.max:0,r:pct(p.hit,p.max)}})}
function groupRows(a,b){if(a.groups.length<2)return null;return a.groups.map(function(g){var o=b&&b.groups.filter(function(x){return x.g===g.g})[0],p=pct(g.hit,g.max);return{l:gname(g.g),g:g.g,s:g.n+'명',v:g.hit/g.max,r:p+'%',d:o?p-pct(o.hit,o.max):null}})}
function dowRows(a){return a.dow.length<2?null:a.dow.map(function(d){return{l:DN[d.d],sun:!d.d,v:d.hit/d.max,r:pct(d.hit,d.max)+'%'}})}
function shift(key,n){if(key.length===4)return String(+key+n);var a=key.split('-'),m=a[0]*12+(+a[1]-1)+n;return Math.floor(m/12)+'-'+('0'+(m%12+1)).slice(-2)}
function push(m,t,type,o,say){if(!o)return;o.t=t;o.type=type;if(say)o.say=say;m.sec.push(o)}

/* ---------- 문장: 그림이 말하는 것을 먼저 한 줄로 ---------- */
function ga(t){return josa(t,'이','가')}
function day2(d){return d===0||d==='주일'?'주일':(typeof d==='number'?DN[d]:d)+'요일'}
function list2(a){return a.length===2?josa(a[0],'과','와')+' '+a[1]:a.join(', ')}
/* 가장 높은 것 하나나 둘. 모두 같으면 없음 */
function tops(r,f){var hi=-1,lo=2,a=[];r.forEach(function(x){var v=f(x);if(v>hi)hi=v;if(v<lo)lo=v});if(!(hi>0)||hi-lo<1e-9)return null;r.forEach(function(x){if(f(x)===hi)a.push(x)});return a.length<3?a:null}
function saySer(r){var a=tops(r,function(x){return x.v});if(!a)return'설교마다 비슷하게 냈어요.';return list2(a.map(function(x){return x.day?day2(x.l):x.l}))+'에 '+a[0].r+'으로 가장 많이 냈어요.'}
function sayGroup(r){var a=tops(r,function(x){return x.v});return a?ga(list2(a.map(function(x){return x.l})))+' '+a[0].r+'로 가장 많이 냈어요.':'모두 똑같이 냈어요.'}
function sayDow(r){var a=tops(r,function(x){return Math.round(x.v*100)}),lo=tops(r,function(x){return 1-Math.round(x.v*100)/100});if(!a)return'요일마다 비슷하게 냈어요.';var s=list2(a.map(function(x){return day2(x.l)}))+'에 가장 많이 내';return lo&&lo.length===1&&r.length>2?s+'고, '+day2(lo[0].l)+'에 가장 적게 내요.':s+'요.'}
function avgCols(c){var i=-1;c.forEach(function(x,k){if(x.on)i=k});if(i<0||c[i].open||c[i].v===null)return null;var a=c.slice(0,i).filter(function(x){return x.v!==null&&!x.open});return a.length<2?null:{v:sumOf(a.map(function(x){return x.v}))/a.length,to:i}}
function sayCols(c,unit){var i=-1;c.forEach(function(x,k){if(x.on)i=k});if(i<0||c[i].open||c[i].v===null)return'';var a=c.slice(0,i).filter(function(x){return x.v!==null&&!x.open});if(a.length<2)return'';var m=Math.round(sumOf(a.map(function(x){return x.v}))/a.length*100),d=c[i].r-m;return'앞의 '+a.length+unit+' 평균 '+m+'%'+(d?'보다 '+Math.abs(d)+'%p '+(d>0?'높아요.':'낮아요.'):'와 같아요.')}

/* ---------- 새로 더한 통계 ---------- */
/* 사람 하나가 끈 하나. 낸 만큼 나눠 담아요 */
function units(a,n){var b=[];if(n)for(var i=n;i>=0;i--)b.push({l:i+'편',p:a.people.filter(function(p){return p.hit===i})});
  else b=[['모두 냄',function(v){return v===1}],['절반 넘게',function(v){return v>=.5&&v<1}],['절반 아래',function(v){return v>0&&v<.5}],['안 냄',function(v){return!v}]].map(function(z){return{l:z[0],p:a.people.filter(function(p){return z[1](p.hit/p.max)})}});
  return{b:b.map(function(z){return{l:z.l,p:z.p.map(function(p){return{n:p.n,g:p.g,id:p.id}})}})}}
function sayUnits(u,n){var c=u.b.map(function(z){return z.p.length}),hi=Math.max.apply(null,c),k=c.indexOf(hi),all=sumOf(c);if(all<2)return'';if(n)return k===0&&hi===all?all+'명이 '+n+'편을 모두 냈어요.':k===0?all+'명 가운데 '+hi+'명이 '+n+'편을 모두 냈어요.':u.b[k].l+(k===u.b.length-1?'도 못 낸':'을 낸')+' 사람이 '+hi+'명으로 가장 많아요.';var h=c[0]+c[1];if(h===all)return all+'명 모두 절반 넘게 냈어요.';return all+'명 가운데 '+h+'명이 절반 넘게 냈어요.'}
/* 주마다, 요일마다 */
function days(S,ws){var ds=DOW.filter(function(d){return ws.some(function(w){return w.ser.some(function(s){return Q.day(s.d).getDay()===d})})});if(ds.length<2)return null;var best=null,o={num:1,plain:1,cols:ds.map(function(d){return DN[d]}),rows:ws.map(function(w){return{l:short(w),go:w.id,c:ds.map(function(d){var s=w.ser.filter(function(x){return Q.day(x.d).getDay()===d});if(!s.length)return null;var h=0;s.forEach(function(x){w.people.forEach(function(p){if(Q.has(w,p.id,x.id))h++})});var v=h/s.length/w.people.length,y=Q.day(s[0].d),nm=(y.getMonth()+1)+'월 '+y.getDate()+'일';if(!best||v>best.v)best={v:v,n:nm,r:pct(h,s.length*w.people.length)};return{v:v,r:pct(h,s.length*w.people.length),tip:nm+' '+DN[d]+(d?'요일':'')+' '+pct(h,s.length*w.people.length)+'%'}})}})};o.best=best;return o}
/* 한 해를 요일과 주로 */
function yearDots(S,ws){var c=ws.slice(-53),ds=DOW.filter(function(d){return c.some(function(w){return w.ser.some(function(s){return Q.day(s.d).getDay()===d})})}),m=-1;return{cols:apart(c.map(function(w){var x=Q.day(w.ser[0].d).getMonth(),t=x!==m?(x+1)+'월':'';m=x;return t}),2),rows:ds.map(function(d){return{l:DN[d],c:c.map(function(w){var s=w.ser.filter(function(x){return Q.day(x.d).getDay()===d});if(!s.length||!w.people.length)return null;var h=0;s.forEach(function(x){w.people.forEach(function(p){if(Q.has(w,p.id,x.id))h++})});var y=Q.day(s[0].d),q=h/s.length/w.people.length;return{v:q,tip:(y.getMonth()+1)+'월 '+y.getDate()+'일 '+Math.round(q*100)+'%'}})}})}}
/* 앞 기간과 견주어 늘고 준 사람 */
function moves(a,b){if(!b)return[[],[]];var o={},up=[],dn=[];b.people.forEach(function(p){o[p.id]=p});a.people.forEach(function(p){var q=o[p.id];if(!q||!q.max)return;var x=pct(q.hit,q.max),y=pct(p.hit,p.max);if(y>x)up.push({id:p.id,l:p.n,g:p.g,a:x,b:y});else if(y<x)dn.push({id:p.id,l:p.n,g:p.g,a:x,b:y})});function by(x,y){return Math.abs(y.b-y.a)-Math.abs(x.b-x.a)}return[up.sort(by),dn.sort(by)]}
/* 기수마다 선 하나 */
function flow(S,sets,a){if(a.groups.length<2||a.groups.length>8||sets.length<3)return null;return{cols:sets.map(function(x){return x.l}),s:a.groups.map(function(g){return{l:gname(g.g),g:g.g,v:sets.map(function(x){var y=x.g[g.g];return y&&y.max?y.hit/y.max:null})}})}}
function sayLines(L,unit){if(!L)return'';var n=L.cols.length,win={},k,run=0,who=null;for(var i=0;i<n;i++){var t=tops(L.s.filter(function(s){return s.v[i]!==null}),function(s){return s.v[i]});if(t&&t.length===1){k=t[0].l;win[k]=(win[k]||0)+1;run=who===k?run+1:1;who=k}else{run=0;who=null}}if(run>2)return ga(who)+' '+run+unit+'째 가장 앞서요.';var b=Object.keys(win).sort(function(x,y){return win[y]-win[x]})[0];return b?n+unit+' 가운데 '+win[b]+(unit==='달'?'달은 ':'주는 ')+ga(b)+' 가장 앞섰어요.':''}
/* 챙길 사람: 관리자 화면에만 보여요. 공유하는 그림에는 안 넣어요 */
function care(S,ws){var w=ws[ws.length-1];if(!w||ws.length<2)return[];var a4=ws.slice(-4),b4=ws.slice(-8,-4),o=[];w.people.forEach(function(m){var z=0,had=0,i;for(i=ws.length-1;i>=0;i--){if(!ws[i].people.some(function(x){return x.id===m.id}))break;if(Q.got(ws[i],m.id))break;z++}
    for(var j=i;j>=0;j--){if(!ws[j].people.some(function(x){return x.id===m.id})||!Q.got(ws[j],m.id))break;had++}
    if(z>1)o.push({id:m.id,l:m.n,g:m.g,s:z+'주째 못 냈어요',k:100+z});else if(z===1&&had>3)o.push({id:m.id,l:m.n,g:m.g,s:had+'주 이어서 내다가 이번에 쉬었어요',k:50+had/100});
    else if(!z&&b4.length===4){var r=[a4,b4].map(function(q){var h=0,x=0;q.forEach(function(y){if(y.people.some(function(p){return p.id===m.id})){h+=Q.got(y,m.id);x+=y.ser.length}});return x?h/x*100:null});if(r[0]!==null&&r[1]!==null&&r[1]-r[0]>=30)o.push({id:m.id,l:m.n,g:m.g,s:'앞의 4주보다 '+Math.round(r[1]-r[0])+'%p 줄었어요',k:(r[1]-r[0])/10})}});return o.sort(function(x,y){return y.k-x.k})}
function streaks(S,ws){var w=ws[ws.length-1];return w.people.map(function(p){return{id:p.id,l:p.n,g:p.g,n:streak(ws,p.id).now}}).filter(function(x){return x.n>1}).sort(function(x,y){return y.n-x.n})}
function pushStreak(m,S,ws,max){var k=streaks(S,ws);if(!k.length)return;var top=k[0].n,same=k.filter(function(x){return x.n===top}).length;push(m,'이어서 내는 사람','rows',{r:k.slice(0,max).map(function(x){return{id:x.id,l:x.l,g:x.g,s:x.g,v:x.n/top,r:x.n+'주'}}),more:Math.max(0,k.length-max)},same>1?same+'명이 '+top+'주째 이어서 내고 있어요.':ga(k[0].l)+' '+top+'주째 이어서 내고 있어요.')}
/* 한눈에: 최근 4주를 앞의 4주와 견줘요 */
function now(S){var ws=counted(S);if(!ws.length)return null;var a4=ws.slice(-4),b4=ws.slice(-8,-4),a=agg(S,a4),b=b4.length===4?agg(S,b4):null,m={k:'now',key:'now',title:a4.length>1?'지난 '+a4.length+'주':'지난 한 주',name:'한눈에',rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a),full:a.full.length,ser:a.ser,diff:b?diff(a.rate,b.rate,'그 앞 '+b4.length+'주'):'',sec:[]};
  var ch=ws.slice(-12),L=ch[ch.length-1];if(ch.length>1){var c={c:ch.map(function(x){var y=agg(S,[x]);return{key:x.id,l:short(x),v:y.hit/y.max,r:y.rate,on:x===L,tip:Q.range(x,true)}}),jump:'week'};c.avg=avgCols(c.c);push(m,'주별 제출률','cols',c,sayCols(c.c,'주'))}
  /* 알게 된 것들 */
  var it=[],dr=dowRows(a),gr=groupRows(a,b),mv=moves(a,b)[0],all=sumOf(ws.map(function(w){return Q.stats(w).hit})),st=[50,100,200,300,500,1000,1500,2000,3000,5000,7000,10000,15000,20000,30000,50000,100000].filter(function(x){return x>all})[0];
  if(gr){var tg=tops(gr,function(x){return x.v});if(tg)it.push({t:sayGroup(gr),k:'group'})}
  if(dr&&tops(dr,function(x){return Math.round(x.v*100)}))it.push({t:sayDow(dr)});
  if(mv.length)it.push({t:ga(mv[0].l)+' 앞의 '+b4.length+'주보다 '+(mv[0].b-mv[0].a)+'%p 늘었어요.',who:mv[0].id,g:mv[0].g});
  if(all)it.push({t:'지금까지 큐티 '+num(all)+'편을 냈어요.'+(st&&st-all<=st*.3?' '+num(st)+'편까지 '+num(st-all)+'편 남았어요.':'')});
  push(m,'눈에 띄는 것','says',{i:it});
  var cr=care(S,ws);if(cr.length)push(m,'챙길 사람','care',{r:cr,img:false},cr.length+'명에게 안부를 물어보면 좋겠어요.');
  pushStreak(m,S,ws,6);var u=units(a);push(m,'얼마나 냈나','units',u,sayUnits(u));return m}

function week(S,id){var all=sorted(S).filter(function(w){return w.people.length}),i=all.length-1;all.forEach(function(w,k){if(w.id===id)i=k});var w=all[i];if(!w)return null;
  var done=counted(S),open=done.indexOf(w)<0,p=all[i-1],a=agg(S,[w]),b=p?agg(S,[p]):null,t=Q.stats(w),m={k:'week',key:w.id,title:Q.range(w,true),name:'주간 통계',open:open,prev:p&&p.id,next:all[i+1]&&all[i+1].id,rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a),full:a.full.length,ser:a.ser,diff:open?'지금 체크하는 중이에요':diff(a.rate,b&&b.rate,'한 주 전'),sec:[]};
  m.facts=[{b:t.all,u:'명',l:'모두 냄',hot:1},{b:t.part,u:'명',l:'일부 냄'},{b:t.none,u:'명',l:'안 냄'}];m.bar=t;
  var from=Math.max(0,Math.min(i-5,all.length-12)),ch=all.slice(from,from+12);if(ch.length>1){var cc=ch.map(function(x){var y=agg(S,[x]);return{key:x.id,l:short(x),v:y.hit/y.max,r:y.rate,on:x===w,open:done.indexOf(x)<0,tip:Q.range(x,true)}});push(m,'주별 제출률','cols',{c:cc,avg:avgCols(cc)},sayCols(cc,'주'))}
  var un=units(a,w.ser.length);push(m,'몇 편씩 냈나','units',un,sayUnits(un,w.ser.length));
  var by=t.by;var hr=Q.heads(w).map(function(h){return{l:h.name,s:h.date,day:h.name===h.day,sun:h.day==='주일',v:by[h.id]/t.n,r:by[h.id]+'명'}});if(hr.length>1)push(m,'설교별로 낸 사람','rows',{r:hr},saySer(hr));
  var gw=groupRows(a,b);if(gw)push(m,word(S)+'별 제출률','rows',{r:gw},sayGroup(gw));
  if(b&&!open){var up=[];w.people.forEach(function(x){var q=p.people.some(function(y){return y.id===x.id})?Q.got(p,x.id)/p.ser.length:null,k=Q.got(w,x.id)/w.ser.length;if(q!==null&&k>q)up.push({n:x.n,g:x.g,u:k-q})});up.sort(function(x,y){return y.u-x.u});if(up.length)push(m,'한 주 전보다 더 낸 사람','names',{n:up.map(function(x){return x.n}),p:up},up.length+'명이 한 주 전보다 더 냈어요.')}
  if(!open){var cr=care(S,done.slice(0,done.indexOf(w)+1));if(cr.length)push(m,'챙길 사람','care',{r:cr,img:false},cr.length+'명에게 안부를 물어보면 좋겠어요.')}
  if(a.full.length)push(m,'모두 낸 사람','names',{n:a.full.map(function(x){return x.n}),p:a.full},a.full.length+'명이 빠짐없이 냈어요.');return m}

function heatPeople(S,ws,a){var c=ws.slice(-12);return{cols:c.map(short),rows:a.people.map(function(p){return{id:p.id,l:p.n,g:p.g,c:c.map(function(w){if(!w.people.some(function(m){return m.id===p.id}))return null;var k=Q.got(w,p.id);return{v:k/w.ser.length,tip:p.n+' '+Q.range(w,true)+', '+w.ser.length+'편 중 '+k+'편'}})}})}}
function heatGroup(S,sets,a){if(a.groups.length<2)return null;return{num:1,cols:sets.map(function(x){return x.l}),rows:a.groups.map(function(g){return{l:gname(g.g),g:g.g,c:sets.map(function(x){var y=x.g[g.g];return y&&y.max?{v:y.hit/y.max,r:pct(y.hit,y.max),tip:gname(g.g)+' '+(x.tip||x.l)+' '+pct(y.hit,y.max)+'%'}:null})}})}}
function gmap(a){var o={};a.groups.forEach(function(g){o[g.g]=g});return o}

function period(S,k,key){var ws=counted(S);if(!ws.length)return null;var f=k==='month'?month:year,by={},first=f(ws[0]),lastK=f(ws[ws.length-1]);ws.forEach(function(w){(by[f(w)]=by[f(w)]||[]).push(w)});if(!by[key])key=lastK;
  var keys=Object.keys(by).sort(),i=keys.indexOf(key),my=by[key],a=agg(S,my),pk=shift(key,-1),b=by[pk]?agg(S,by[pk]):null,Y=key.slice(0,4),yr=String(new Date().getFullYear());
  var m={k:k,key:key,title:k==='year'?Y+'년':(Y!==yr?Y+'년 ':'')+(+key.slice(5))+'월',name:k==='year'?'연간 통계':'월간 통계',prev:keys[i-1],next:keys[i+1],rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a),full:a.full.length,ser:a.ser,diff:diff(a.rate,b&&b.rate,k==='year'?'한 해 전':'한 달 전'),sec:[]};
  m.facts=[{b:a.full.length,u:'명',l:k==='year'?'한 해 모두 냄':'한 달 모두 냄',hot:1},{b:num(a.hit),u:'편',l:'낸 큐티'},{b:a.ser,u:'개',l:'설교'}];
  var one=0,bm={};ws.forEach(function(w){(bm[month(w)]=bm[month(w)]||[]).push(w)});
  if(k==='month'){var c=[],e=lastK;if(shift(key,11)<lastK)e=shift(key,6);for(var j=11;j>=0;j--)c.push(shift(e,-j));while(c.length>1&&c[0]<first)c.shift();
    if(c.length>1){var cm=c.map(function(x){var y=bm[x]?agg(S,bm[x]):null;return{key:x,l:+x.slice(5)+'월',v:y?y.hit/y.max:null,r:y&&y.rate,on:x===key,tip:x.slice(0,4)+'년 '+(+x.slice(5))+'월'}});push(m,'월별 제출률','cols',{c:cm,avg:avgCols(cm)},sayCols(cm,'달'))}
    var wr0=my.map(function(w){var y=agg(S,[w]);return{l:Q.range(w),wide:1,v:y.hit/y.max,r:y.rate+'%',go:w.id}});var tw=tops(wr0,function(x){return x.v}),dy=days(S,my),dr0=dowRows(a),sw=my.length>1?tw&&tw.length===1?tw[0].l+' 주에 '+tw[0].r+'로 가장 많이 냈어요.':'주마다 비슷하게 냈어요.':'';
    /* 주별과 요일별을 표 하나로: 오른쪽은 그 주, 맨 아래는 그 요일 */
    if(dy&&dr0&&my.length>1){dy.rows.forEach(function(x,i){x.r=wr0[i].r});dy.foot={l:'한 달',c:dr0.map(function(x){return parseInt(x.r,10)}),r:a.rate+'%'};one=1;push(m,'주와 요일','heat',dy,sw+' '+sayDow(dr0))}
    else if(my.length>1){push(m,'주별 제출률','rows',{r:wr0},sw);if(dy)push(m,'날마다 제출률','heat',dy,dy.best&&dy.best.r?dy.best.n+'에 '+dy.best.r+'%로 가장 많이 냈어요.':'')}}
  else{var c2=[];for(var q=1;q<=12;q++)c2.push(Y+'-'+('0'+q).slice(-2));var cy=c2.map(function(x){var y=bm[x]?agg(S,bm[x]):null;return{key:x,l:String(+x.slice(5)),v:y?y.hit/y.max:null,r:y&&y.rate,tip:(+x.slice(5))+'월'}}),ty=tops(cy.filter(function(x){return x.v!==null}),function(x){return x.v});if(Object.keys(bm).filter(function(x){return x.slice(0,4)===Y}).length>1)push(m,'월별 제출률','cols',{jump:'month',c:cy},ty&&ty.length===1?ty[0].tip+'에 '+ty[0].r+'%로 가장 많이 냈어요.':'');
    var bk=null;my.forEach(function(w){var y=agg(S,[w]),v=y.hit/y.max;if(!bk||v>bk.v)bk={v:v,w:w,r:y.rate}});if(my.length>5)push(m,'한 해 모습','dots',yearDots(S,my),bk.v?Q.range(bk.w,true)+' 주가 '+bk.r+'%로 가장 진해요.':'')}
  var un=units(a);push(m,'얼마나 냈나','units',un,sayUnits(un));var gr=groupRows(a,b);if(gr)push(m,word(S)+'별 제출률','rows',{r:gr},sayGroup(gr));var dr=dowRows(a);if(dr&&!one)push(m,'요일별 제출률','rows',{r:dr},sayDow(dr));
  var mv=moves(a,b),bn=k==='year'?'한 해 전':'한 달 전';if(mv[0].length)push(m,bn+'보다 늘어난 사람','diff',{r:mv[0].slice(0,6),more:Math.max(0,mv[0].length-6)},mv[0].length+'명이 '+bn+'보다 늘었어요.');if(mv[1].length)push(m,bn+'보다 줄어든 사람','diff',{r:mv[1].slice(0,6),more:Math.max(0,mv[1].length-6),img:false},mv[1].length+'명이 '+bn+'보다 줄었어요.');
  /* 기록: 좋은 일만 골라요 */
  var rec=[],bw=null,wr=my.map(function(w){var y=agg(S,[w]);return{w:w,v:y.hit/y.max,p:y.rate}});wr.forEach(function(x){if(!bw||x.v>bw.v)bw=x});
  if(my.length>1&&bw&&bw.v)rec.push({l:'가장 많이 낸 주',r:Q.range(bw.w,true),s:bw.p+'%'});
  var bd=null;a.dow.forEach(function(d){if(!bd||d.hit/d.max>bd.hit/bd.max)bd=d});if(a.dow.length>1&&bd&&bd.hit)rec.push({l:'가장 많이 낸 요일',r:bd.d?DN[bd.d]+'요일':'주일',s:pct(bd.hit,bd.max)+'%'});
  if(b){var bu=null;a.people.forEach(function(p){var o=b.people.filter(function(x){return x.id===p.id})[0];if(!o)return;var u=pct(p.hit,p.max)-pct(o.hit,o.max);if(u>0&&(!bu||u>bu.u))bu={n:p.n,u:u}});if(bu)rec.push({l:'가장 많이 늘어난 사람',r:bu.n,s:bu.u+'%p'})}
  var bs=null;a.people.forEach(function(p){var s=streak(my,p.id).best;if(s>1&&(!bs||s>bs.s))bs={s:s,n:[p.n]};else if(bs&&s===bs.s)bs.n.push(p.n)});if(bs&&bs.n.length<4&&(k==='year'||my.length>2))rec.push({l:'가장 길게 이어서 낸 사람',r:bs.n.join(', '),s:bs.s+'주'});
  if(rec.length)push(m,k==='year'?'올해의 기록':'이달의 기록','facts',{r:rec,img:k==='year'});if(k==='year'&&rec.length)m.sec[m.sec.length-1].t=Y+'년의 기록';
  if(k==='month')push(m,'한 사람씩 보기','heat',Object.assign(heatPeople(S,my,a),{img:false}));
  else{var gs2=c2.filter(function(x){return bm[x]}).map(function(x){return{l:+x.slice(5)+'월',g:gmap(agg(S,bm[x]))}}),ln=flow(S,gs2,a);push(m,word(S)+' 흐름','lines',ln,sayLines(ln,'달'));if(gs2.length>1)push(m,word(S)+'와 달','heat',heatGroup(S,gs2,a));
    var top=a.people.filter(function(p){return p.full}).sort(function(x,y){return y.full-x.full||y.hit-x.hit}).slice(0,8);if(top.length&&my.length>2)push(m,'모두 낸 주가 많은 사람','rows',{r:top.map(function(p){return{id:p.id,l:p.n,g:p.g,s:gname(p.g)==='그 밖'?'':p.g,v:p.full/a.n,r:p.full+'주'}})},ga(top[0].n)+' '+top[0].full+'주를 빠짐없이 냈어요.')}
  if(a.full.length)push(m,k==='year'?'한 해 동안 모두 낸 사람':'한 달 동안 모두 낸 사람','names',{n:a.full.map(function(x){return x.n}),p:a.full},a.full.length+'명이 빠짐없이 냈어요.');return m}

function span(S,n){var ws=counted(S);return n?ws.slice(-n):ws}
function spanName(ws,n){return n?'최근 '+ws.length+'주':'전체 '+ws.length+'주'}
function group(S,n){var all=counted(S);if(!all.length)return null;var ws=span(S,n),a=agg(S,ws),pv=n?all.slice(-2*n,-n):[],b=pv.length===n?agg(S,pv):null,gr=groupRows(a,b),wd=word(S),m={k:'group',key:n,title:spanName(ws,n),name:wd+' 통계',rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a),full:a.full.length,ser:a.ser,diff:diff(a.rate,b&&b.rate,'그 앞 '+n+'주'),sec:[],none:!gr};if(!gr)return m;
  var top=gr.reduce(function(x,y){return y.v>x.v?y:x});m.facts=[{b:top.l,u:'',l:'가장 많이 냄',hot:1},{b:gr.length,u:'개',l:wd==='조'?'조':'기수'},{b:a.people.length,u:'명',l:'구성원'}];
  a.groups.forEach(function(g,i){gr[i].s=g.n+'명'+(g.full?' · 모두 낸 사람 '+g.full+'명':'');gr[i].v=g.hit/g.max});
  push(m,wd+'별 제출률','rows',{r:gr,big:1},sayGroup(gr));var c=ws.slice(-12);if(c.length>1){var gs=c.map(function(w){return{l:short(w),tip:Q.range(w,true),g:gmap(agg(S,[w]))}}),ln=flow(S,gs,a);push(m,wd+' 흐름','lines',ln,sayLines(ln,'주'));push(m,wd+'와 주','heat',heatGroup(S,gs,a))}
  var dd=a.dow.length>1&&a.dow.map(function(d){var g={};ws.forEach(function(w){w.ser.forEach(function(s){if(Q.day(s.d).getDay()!==d.d)return;w.people.forEach(function(p){var x=g[p.g]||(g[p.g]={hit:0,max:0});x.max++;if(Q.has(w,p.id,s.id))x.hit++})})});return{l:DN[d.d],g:g}});if(dd)push(m,wd+'와 요일','heat',heatGroup(S,dd,a));return m}

function persons(S,n,sort){var ws=span(S,n);if(!ws.length)return null;var a=agg(S,ws),h=heatPeople(S,ws,a),hr={};h.rows.forEach(function(r){hr[r.id]=r.c});var p=a.people.map(function(x){return{id:x.id,n:x.n,g:x.g,v:x.hit/x.max,r:pct(x.hit,x.max),c:hr[x.id]}});
  if(sort==='top')p=p.map(function(x,i){return[x,i]}).sort(function(x,y){return y[0].v-x[0].v||x[1]-y[1]}).map(function(x){return x[0]});return{title:spanName(ws,n),p:p}}

function person(S,id){var ws=counted(S).filter(function(w){return w.people.some(function(m){return m.id===id})}),me=S.members.filter(function(m){return m.id===id})[0];if(!me)S.weeks.forEach(function(w){w.people.forEach(function(m){if(m.id===id)me=m})});if(!ws.length)return{n:me&&me.n,g:me&&me.g,none:1};
  var a=agg(S,ws),p=a.people.filter(function(x){return x.id===id})[0],s=streak(ws,id),d={},m={n:p.n,g:p.g,rate:pct(p.hit,p.max),hit:p.hit,max:p.max,now:s.now,best:s.best,fw:p.full,sec:[]};
  m.facts=[{b:s.now,u:'주',l:'이어서 내는 중',hot:1},{b:s.best,u:'주',l:'가장 길게'},{b:p.full,u:'주',l:'모두 낸 주'}];
  var c=ws.slice(-26),rows={};c.forEach(function(w,i){w.ser.forEach(function(x){var k=Q.day(x.d).getDay(),r=rows[k]||(rows[k]=[]);(r[i]=r[i]||[]).push({on:Q.has(w,id,x.id),d:x.d})})});m.cal={cols:apart(c.map(function(w,i){var mo=Q.day(w.ser[0].d).getMonth(),pr=i&&Q.day(c[i-1].ser[0].d).getMonth();return!i||mo!==pr?(mo+1)+'월':''}),1),rows:DOW.filter(function(k){return rows[k]}).map(function(k){return{l:DN[k],c:c.map(function(w,i){return rows[k][i]||null})}})};
  ws.forEach(function(w){w.ser.forEach(function(x){var k=Q.day(x.d).getDay(),y=d[k]||(d[k]={d:k,hit:0,max:0});y.max++;if(Q.has(w,id,x.id))y.hit++})});var dr=dowRows({dow:DOW.filter(function(k){return d[k]}).map(function(k){return d[k]})});
  var c12=ws.slice(-12);if(c12.length>2&&c12.every(function(w){return w.people.length>1})){var me1=c12.map(function(w){return Q.got(w,id)/w.ser.length}),av=c12.map(function(w){var y=Q.stats(w);return y.hit/y.max}),da=Math.round((sumOf(me1)-sumOf(av))/c12.length*100);push(m,'팀 평균과 함께 보기','lines',{cols:c12.map(short),s:[{l:p.n,g:p.g,v:me1},{l:'팀 평균',avg:1,v:av}]},da?'팀 평균보다 '+Math.abs(da)+'%p '+(da>0?'높아요.':'낮아요.'):'팀 평균과 같아요.')}
  if(dr)push(m,'요일별로 낸 비율','rows',{r:dr},sayDow(dr));
  var bm={},ks=[];ws.forEach(function(w){var k=month(w),y=bm[k];if(!y){y=bm[k]={hit:0,max:0};ks.push(k)}y.hit+=Q.got(w,id);y.max+=w.ser.length});ks=ks.slice(-6);if(ks.length>1)push(m,'달마다 낸 비율','rows',{r:ks.map(function(k){return{l:(+k.slice(5))+'월',v:bm[k].hit/bm[k].max,r:pct(bm[k].hit,bm[k].max)+'%'}})});return m}

/* ---------- 공유에만 쓰는 장 ---------- */
function split(a,per){return window.QS.split(a,Math.max(1,Math.ceil(a.length/per)))}
function paged(m,list,fn){return list.map(function(a,i){return Object.assign({},m,{pg:list.length>1?(i+1)+'/'+list.length:'',sec:[fn(a)]})})}
function star(ps,title,ser,of,z){return ps.length?[{k:'star',z:z,name:'모두 낸 사람',title:title,ser:ser,of:of,p:ps}]:[]}
/* 사람마다 한 줄. 조가 바뀌면 조 이름 줄을 넣어요 */
function lines(a,cell){var o=[],cur=null,any=a.people.some(function(p){return p.g});a.people.forEach(function(p){if(any&&p.g!==cur){cur=p.g;o.push({h:gname(p.g),g:p.g})}o.push({g:p.g,l:p.n,c:cell(p),r:pct(p.hit,p.max)+'%'})});return o}
function most(a){return a.people.map(function(p,i){return{i:i,l:p.n,g:p.g,s:p.g,v:p.hit/p.max,r:pct(p.hit,p.max)+'%'}}).sort(function(x,y){return y.v-x.v||x.i-y.i})}
function monthGrid(S,ws,p){var a=agg(S,ws);return paged(Object.assign({},p,{k:'mgrid',name:'월간 체크표',facts:null}),split(lines(a,function(x){return ws.map(function(w){if(!w.people.some(function(m){return m.id===x.id}))return null;var k=Q.got(w,x.id);return{v:k/w.ser.length,r:k}})}),64),function(r){return{t:'주마다 낸 큐티 수',type:'heat',num:2,two:1,cols:ws.map(short),rows:r}})}
function yearGrid(S,ws,p){var a=agg(S,ws),by={},ks=[];ws.forEach(function(w){var k=month(w);if(!by[k]){by[k]=[];ks.push(k)}by[k].push(w)});var mp=ks.map(function(k){var o={};agg(S,by[k]).people.forEach(function(x){o[x.id]=x});return o});
  return paged(Object.assign({},p,{k:'ygrid',name:'연간 체크표',facts:null}),split(lines(a,function(x){return mp.map(function(o){var y=o[x.id];return y?{v:y.hit/y.max,r:pct(y.hit,y.max)}:null})}),ks.length>5?34:64),function(r){return{t:'달마다 제출률 (%)',type:'heat',num:1,two:ks.length<6,cols:ks.map(function(k){return+k.slice(5)+'월'}),rows:r}})}
function groupCard(S,ws,g,all){var f=ws.map(function(w){return Object.assign({},w,{people:w.people.filter(function(m){return m.g===g})})}).filter(function(w){return w.people.length}),a=agg(S,f),c=f.slice(-12),m={k:'gcard',g:g,all:all.rate,title:gname(g),name:all.title,rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a),full:a.full.length,ser:a.ser,diff:diff(a.rate,all.rate,'전체'),sec:[]};
  m.facts=[{b:a.full.length,u:'명',l:'모두 냄',hot:1},{b:a.people.length,u:'명',l:'구성원'},{b:num(a.hit),u:'편',l:'낸 큐티'}];
  if(c.length>1)push(m,'주별 제출률','cols',{c:c.map(function(w){var y=agg(S,[w]);return{l:short(w),v:y.hit/y.max,r:y.rate}})});push(m,'한 사람씩 제출률','rows',{two:1,r:most(a).map(function(x){x.s='';return x})});return[m]}
function rank(S,ws,nm){var a=agg(S,ws),r=most(a),l=[],per=Math.ceil(r.length/Math.ceil(r.length/60));for(var i=0;i<r.length;i+=per)l.push(r.slice(i,i+per));var m={k:'rank',title:nm,name:'개인 제출률',rate:a.rate,hit:a.hit,max:a.max,ppl:ppl(a)};
  m.facts=[{b:a.full.length,u:'명',l:'모두 냄',hot:1},{b:a.people.filter(function(p){return p.hit*2>=p.max}).length,u:'명',l:'절반 이상 냄'},{b:a.people.length,u:'명',l:'구성원'}];return paged(m,l,function(x){return{t:'많이 낸 순서',type:'rows',two:1,r:x}})}
function personCard(S,id){var p=person(S,id);if(p.none)return[];p.k='person';p.title=p.n;p.name=(p.g?p.g+' ':'')+'개인 기록';p.sec=[Object.assign({t:'낸 날',type:'cal'},p.cal)].concat(p.sec);return[p]}

/* 공유 창에서 고를 것들. o는 고른 때(w 주, m 달, y 해, n 최근 몇 주)이고, 없거나 틀리면 여기서 채워요 */
function cards(S,o){var ws=counted(S),out=[];window.QS.dyes(S);if(!ws.length)return out;
  var nw=now(S);out.push({k:'now',t:'요즘',v:nw.title,prev:null,next:null,items:[{id:'now',l:'한눈에',m:[nw]}]});
  var w=ws.filter(function(x){return x.id===o.w})[0]||ws[ws.length-1],i=ws.indexOf(w),a=agg(S,[w]),R=Q.range(w,true);o.w=w.id;
  out.push({k:'w',t:'한 주',v:R,prev:i?ws[i-1].id:null,next:i<ws.length-1?ws[i+1].id:null,items:[{id:'table',l:'체크표',w:w},{id:'week',l:'주간 통계',m:[week(S,w.id)]},{id:'star',l:'모두 낸 사람',m:star(a.full,R,w.ser.length,a.people.length,0)}]});
  var p=period(S,'month',o.m||month(w)),mw=ws.filter(function(x){return month(x)===p.key}),ma=agg(S,mw);o.m=p.key;
  out.push({k:'m',t:'한 달',v:p.title,prev:p.prev,next:p.next,items:[{id:'month',l:'월간 통계',m:[p]},{id:'mgrid',l:'월간 체크표',m:monthGrid(S,mw,p)},{id:'mstar',l:'모두 낸 사람',m:mw.length>1?star(ma.full,p.title,ma.ser,ma.people.length,1):[]}]});
  var y=period(S,'year',o.y||year(w)),yw=ws.filter(function(x){return year(x)===y.key}),ya=agg(S,yw);o.y=y.key;
  out.push({k:'y',t:'한 해',v:y.title,prev:y.prev,next:y.next,items:[{id:'year',l:'연간 통계',m:[y]},{id:'ygrid',l:'연간 체크표',m:yearGrid(S,yw,y)},{id:'ystar',l:'모두 낸 사람',m:yw.length>mw.length?star(ya.full,y.title,ya.ser,ya.people.length,2):[]}]});
  var ns=[4,12,0].filter(function(n){return!n||n<ws.length}),ni=ns.indexOf(o.n);if(ni<0)ni=ns.length-1;o.n=ns[ni];var sp=span(S,o.n),nm=spanName(sp,o.n),pv=ni?ns[ni-1]:null,nx=ni<ns.length-1?ns[ni+1]:null,g=group(S,o.n),sa=agg(S,sp);
  if(!g.none)out.push({k:'n',t:word(S),v:nm,prev:pv,next:nx,all:1,items:[{id:'group',l:g.name,m:[g]}].concat(sa.groups.map(function(x){return{id:'g:'+x.g,l:gname(x.g),m:groupCard(S,sp,x.g,g)}}))});
  out.push({k:g.none?'n':'n2',t:'개인',v:nm,prev:pv,next:nx,items:[{id:'rank',l:'개인 제출률',m:rank(S,sp,nm)}],
    people:agg(S,ws).people.map(function(x){return{id:'p:'+x.id,l:x.n,g:x.g,who:x.id}})});
  out.forEach(function(z){z.items=z.items.filter(function(t){return t.w||t.m.length})});return out}

function lv(v,big){return v<=0?0:big?(v<.6?1:v<.8?2:3):v<.5?1:v<1?2:3}
function base(m,dept){return'QT-Check-List_'+(dept?clean(dept)+'_':'')+clean(m.name)+'_'+clean(m.title)+(m.pg?'_'+m.pg.split('/')[0]:'')}
function clean(t){return String(t).replace(/[\\\/:*?"<>|\s]+/g,'').replace('–','-')}

window.QT={counted:counted,agg:agg,pct:pct,streak:streak,word:word,month:month,year:year,week:week,period:period,group:group,persons:persons,person:person,now:now,care:care,cards:cards,personCard:personCard,base:base,clean:clean,num:num,josa:josa,gname:gname,ppl:ppl,short:short,lv:lv,sorted:sorted};
})();
