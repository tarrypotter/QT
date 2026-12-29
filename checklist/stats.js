/* 통계: 계산과 모양. 화면(html)과 공유 이미지(image)가 같은 내용(model)을 써요.
   체크하는 중인 마지막 주는 아직 덜 낸 때라, 주간에서만 보여 주고 다른 통계에는 마감한 뒤에 넣어요. */
(function(){
'use strict';
var Q=window.QC,G=window.QS.pen,DOW=[3,4,5,6,1,2,0],DN=Q.DAYS;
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
function diff(a,b,name){if(a===null||b===null||b===undefined)return'';var d=a-b;return d?name+'보다 '+Math.abs(d)+'%p '+(d>0?'높아요':'낮아요'):name+(name.slice(-1)==='주'?'와':'과')+' 같아요'}
function short(w){var d=Q.day(w.ser[0].d);return(d.getMonth()+1)+'.'+d.getDate()}
function gname(g){return g||'그 밖'}
function groupRows(a,b){if(a.groups.length<2)return null;return a.groups.map(function(g){var o=b&&b.groups.filter(function(x){return x.g===g.g})[0],p=pct(g.hit,g.max);return{l:gname(g.g),s:g.n+'명',v:g.hit/g.max,r:p+'%',d:o?p-pct(o.hit,o.max):null}})}
function dowRows(a){return a.dow.length<2?null:a.dow.map(function(d){return{l:DN[d.d],sun:!d.d,v:d.hit/d.max,r:pct(d.hit,d.max)+'%'}})}
function shift(key,n){if(key.length===4)return String(+key+n);var a=key.split('-'),m=a[0]*12+(+a[1]-1)+n;return Math.floor(m/12)+'-'+('0'+(m%12+1)).slice(-2)}
function push(m,t,type,o){if(!o)return;o.t=t;o.type=type;m.sec.push(o)}

function week(S,id){var all=sorted(S).filter(function(w){return w.people.length}),i=all.length-1;all.forEach(function(w,k){if(w.id===id)i=k});var w=all[i];if(!w)return null;
  var done=counted(S),open=done.indexOf(w)<0,p=all[i-1],a=agg(S,[w]),b=p?agg(S,[p]):null,t=Q.stats(w),m={k:'week',key:w.id,title:Q.range(w,true),name:'주간 통계',open:open,prev:p&&p.id,next:all[i+1]&&all[i+1].id,rate:a.rate,hit:a.hit,max:a.max,diff:open?'지금 체크하는 중이에요':diff(a.rate,b&&b.rate,'한 주 전'),sec:[]};
  m.facts=[{b:t.all,u:'명',l:'모두 냄',hot:1},{b:t.part,u:'명',l:'일부 냄'},{b:t.none,u:'명',l:'안 냄'}];m.bar=t;
  var from=Math.max(0,Math.min(i-5,all.length-12)),ch=all.slice(from,from+12);if(ch.length>1)push(m,'주별 제출률','cols',{c:ch.map(function(x){var y=agg(S,[x]);return{key:x.id,l:short(x),v:y.hit/y.max,r:y.rate,on:x===w,open:done.indexOf(x)<0,tip:Q.range(x,true)}})});
  var by=t.by;push(m,'설교별로 낸 사람','rows',{r:Q.heads(w).map(function(h){return{l:h.name,s:h.date,sun:h.day==='주일',v:by[h.id]/t.n,r:by[h.id]+'명'}})});
  push(m,word(S)+'별 제출률','rows',groupRows(a,b)&&{r:groupRows(a,b)});
  if(b&&!open){var up=[];w.people.forEach(function(x){var q=p.people.some(function(y){return y.id===x.id})?Q.got(p,x.id)/p.ser.length:null,k=Q.got(w,x.id)/w.ser.length;if(q!==null&&k>q)up.push({n:x.n,g:x.g,u:k-q})});up.sort(function(x,y){return y.u-x.u});if(up.length)push(m,'한 주 전보다 더 낸 사람','names',{n:up.map(function(x){return x.n})})}
  if(a.full.length)push(m,'모두 낸 사람','names',{n:a.full.map(function(x){return x.n})});return m}

function heatPeople(S,ws,a){var c=ws.slice(-12);return{cols:c.map(short),rows:a.people.map(function(p){return{id:p.id,l:p.n,g:p.g,c:c.map(function(w){if(!w.people.some(function(m){return m.id===p.id}))return null;var k=Q.got(w,p.id);return{v:k/w.ser.length,tip:p.n+' '+Q.range(w,true)+', '+w.ser.length+'편 중 '+k+'편'}})}})}}
function heatGroup(S,sets,a){if(a.groups.length<2)return null;return{num:1,cols:sets.map(function(x){return x.l}),rows:a.groups.map(function(g){return{l:gname(g.g),c:sets.map(function(x){var y=x.g[g.g];return y&&y.max?{v:y.hit/y.max,r:pct(y.hit,y.max),tip:gname(g.g)+' '+(x.tip||x.l)+' '+pct(y.hit,y.max)+'%'}:null})}})}}
function gmap(a){var o={};a.groups.forEach(function(g){o[g.g]=g});return o}

function period(S,k,key){var ws=counted(S);if(!ws.length)return null;var f=k==='month'?month:year,by={},first=f(ws[0]),lastK=f(ws[ws.length-1]);ws.forEach(function(w){(by[f(w)]=by[f(w)]||[]).push(w)});if(!by[key])key=lastK;
  var keys=Object.keys(by).sort(),i=keys.indexOf(key),my=by[key],a=agg(S,my),pk=shift(key,-1),b=by[pk]?agg(S,by[pk]):null,Y=key.slice(0,4),yr=String(new Date().getFullYear());
  var m={k:k,key:key,title:k==='year'?Y+'년':(Y!==yr?Y+'년 ':'')+(+key.slice(5))+'월',name:k==='year'?'연간 통계':'월간 통계',prev:keys[i-1],next:keys[i+1],rate:a.rate,hit:a.hit,max:a.max,diff:diff(a.rate,b&&b.rate,k==='year'?'한 해 전':'한 달 전'),sec:[]};
  m.facts=[{b:a.full.length,u:'명',l:k==='year'?'한 해 모두 냄':'한 달 모두 냄',hot:1},{b:num(a.hit),u:'편',l:'낸 큐티'},{b:a.ser,u:'개',l:'설교'}];
  var bm={};ws.forEach(function(w){(bm[month(w)]=bm[month(w)]||[]).push(w)});
  if(k==='month'){var c=[],e=lastK;if(shift(key,11)<lastK)e=shift(key,6);for(var j=11;j>=0;j--)c.push(shift(e,-j));while(c.length>1&&c[0]<first)c.shift();
    if(c.length>1)push(m,'월별 제출률','cols',{c:c.map(function(x){var y=bm[x]?agg(S,bm[x]):null;return{key:x,l:+x.slice(5)+'월',v:y?y.hit/y.max:null,r:y&&y.rate,on:x===key,tip:x.slice(0,4)+'년 '+(+x.slice(5))+'월'}})})
    push(m,'주별 제출률','rows',{r:my.map(function(w){var y=agg(S,[w]);return{l:Q.range(w),wide:1,v:y.hit/y.max,r:y.rate+'%',go:w.id}})})}
  else{var c2=[];for(var q=1;q<=12;q++)c2.push(Y+'-'+('0'+q).slice(-2));push(m,'월별 제출률','cols',{jump:'month',c:c2.map(function(x){var y=bm[x]?agg(S,bm[x]):null;return{key:x,l:String(+x.slice(5)),v:y?y.hit/y.max:null,r:y&&y.rate,tip:(+x.slice(5))+'월'}})})}
  var gr=groupRows(a,b);push(m,word(S)+'별 제출률','rows',gr&&{r:gr});var dr=dowRows(a);push(m,'요일별 제출률','rows',dr&&{r:dr});
  /* 기록: 좋은 일만 골라요 */
  var rec=[],bw=null,wr=my.map(function(w){var y=agg(S,[w]);return{w:w,v:y.hit/y.max,p:y.rate}});wr.forEach(function(x){if(!bw||x.v>bw.v)bw=x});
  if(my.length>1&&bw&&bw.v)rec.push({l:'가장 많이 낸 주',r:Q.range(bw.w,true),s:bw.p+'%'});
  var bd=null;a.dow.forEach(function(d){if(!bd||d.hit/d.max>bd.hit/bd.max)bd=d});if(a.dow.length>1&&bd&&bd.hit)rec.push({l:'가장 많이 낸 요일',r:bd.d?DN[bd.d]+'요일':'주일',s:pct(bd.hit,bd.max)+'%'});
  if(b){var bu=null;a.people.forEach(function(p){var o=b.people.filter(function(x){return x.id===p.id})[0];if(!o)return;var u=pct(p.hit,p.max)-pct(o.hit,o.max);if(u>0&&(!bu||u>bu.u))bu={n:p.n,u:u}});if(bu)rec.push({l:'가장 많이 늘어난 사람',r:bu.n,s:bu.u+'%p'})}
  var bs=null;a.people.forEach(function(p){var s=streak(my,p.id).best;if(s>1&&(!bs||s>bs.s))bs={s:s,n:[p.n]};else if(bs&&s===bs.s)bs.n.push(p.n)});if(bs&&bs.n.length<4&&(k==='year'||my.length>2))rec.push({l:'가장 길게 이어서 낸 사람',r:bs.n.join(', '),s:bs.s+'주'});
  if(rec.length)push(m,k==='year'?'올해의 기록':'이달의 기록','facts',{r:rec});if(k==='year'&&rec.length)m.sec[m.sec.length-1].t=Y+'년의 기록';
  if(k==='month')push(m,'한 사람씩 보기','heat',Object.assign(heatPeople(S,my,a),{img:false}));
  else{push(m,word(S)+'와 달','heat',heatGroup(S,c2.filter(function(x){return bm[x]}).map(function(x){return{l:+x.slice(5)+'월',g:gmap(agg(S,bm[x]))}}),a));
    var top=a.people.filter(function(p){return p.full}).sort(function(x,y){return y.full-x.full||y.hit-x.hit}).slice(0,8);if(top.length)push(m,'모두 낸 주가 많은 사람','rows',{r:top.map(function(p){return{id:p.id,l:p.n,s:gname(p.g)==='그 밖'?'':p.g,v:p.full/a.n,r:p.full+'주'}})})}
  if(a.full.length)push(m,k==='year'?'한 해 동안 모두 낸 사람':'한 달 동안 모두 낸 사람','names',{n:a.full.map(function(x){return x.n})});return m}

function span(S,n){var ws=counted(S);return n?ws.slice(-n):ws}
function spanName(ws,n){return n?'최근 '+ws.length+'주':'전체 '+ws.length+'주'}
function group(S,n){var all=counted(S);if(!all.length)return null;var ws=span(S,n),a=agg(S,ws),pv=n?all.slice(-2*n,-n):[],b=pv.length===n?agg(S,pv):null,gr=groupRows(a,b),wd=word(S),m={k:'group',key:n,title:spanName(ws,n),name:wd+' 통계',rate:a.rate,hit:a.hit,max:a.max,diff:diff(a.rate,b&&b.rate,'그 앞 '+n+'주'),sec:[],none:!gr};if(!gr)return m;
  var top=gr.reduce(function(x,y){return y.v>x.v?y:x});m.facts=[{b:top.l,u:'',l:'가장 많이 냄',hot:1},{b:gr.length,u:'개',l:wd==='조'?'조':'기수'},{b:a.people.length,u:'명',l:'구성원'}];
  a.groups.forEach(function(g,i){gr[i].s=g.n+'명'+(g.full?' · 모두 낸 사람 '+g.full+'명':'');gr[i].v=g.hit/g.max});
  push(m,wd+'별 제출률','rows',{r:gr,big:1});var c=ws.slice(-12);if(c.length>1)push(m,wd+'와 주','heat',heatGroup(S,c.map(function(w){return{l:short(w),tip:Q.range(w,true),g:gmap(agg(S,[w]))}}),a));
  var dd=a.dow.length>1&&a.dow.map(function(d){var g={};ws.forEach(function(w){w.ser.forEach(function(s){if(Q.day(s.d).getDay()!==d.d)return;w.people.forEach(function(p){var x=g[p.g]||(g[p.g]={hit:0,max:0});x.max++;if(Q.has(w,p.id,s.id))x.hit++})})});return{l:DN[d.d],g:g}});if(dd)push(m,wd+'와 요일','heat',heatGroup(S,dd,a));return m}

function persons(S,n,sort){var ws=span(S,n);if(!ws.length)return null;var a=agg(S,ws),h=heatPeople(S,ws,a),hr={};h.rows.forEach(function(r){hr[r.id]=r.c});var p=a.people.map(function(x){return{id:x.id,n:x.n,g:x.g,v:x.hit/x.max,r:pct(x.hit,x.max),c:hr[x.id]}});
  if(sort==='top')p=p.map(function(x,i){return[x,i]}).sort(function(x,y){return y[0].v-x[0].v||x[1]-y[1]}).map(function(x){return x[0]});return{title:spanName(ws,n),p:p}}

function person(S,id){var ws=counted(S).filter(function(w){return w.people.some(function(m){return m.id===id})}),me=S.members.filter(function(m){return m.id===id})[0];if(!me)S.weeks.forEach(function(w){w.people.forEach(function(m){if(m.id===id)me=m})});if(!ws.length)return{n:me&&me.n,g:me&&me.g,none:1};
  var a=agg(S,ws),p=a.people.filter(function(x){return x.id===id})[0],s=streak(ws,id),d={},m={n:p.n,g:p.g,rate:pct(p.hit,p.max),hit:p.hit,max:p.max,sec:[]};
  m.facts=[{b:s.now,u:'주',l:'이어서 내는 중',hot:1},{b:s.best,u:'주',l:'가장 길게'},{b:p.full,u:'주',l:'모두 낸 주'}];
  var c=ws.slice(-26),rows={};c.forEach(function(w,i){w.ser.forEach(function(x){var k=Q.day(x.d).getDay(),r=rows[k]||(rows[k]=[]);(r[i]=r[i]||[]).push({on:Q.has(w,id,x.id),d:x.d})})});m.cal={cols:c.map(function(w,i){var mo=Q.day(w.ser[0].d).getMonth(),pr=i&&Q.day(c[i-1].ser[0].d).getMonth();return!i||mo!==pr?(mo+1)+'월':''}),rows:DOW.filter(function(k){return rows[k]}).map(function(k){return{l:DN[k],c:c.map(function(w,i){return rows[k][i]||null})}})};
  ws.forEach(function(w){w.ser.forEach(function(x){var k=Q.day(x.d).getDay(),y=d[k]||(d[k]={d:k,hit:0,max:0});y.max++;if(Q.has(w,id,x.id))y.hit++})});var dr=dowRows({dow:DOW.filter(function(k){return d[k]}).map(function(k){return d[k]})});push(m,'요일별로 낸 비율','rows',dr&&{r:dr});
  var bm={},ks=[];ws.forEach(function(w){var k=month(w),y=bm[k];if(!y){y=bm[k]={hit:0,max:0};ks.push(k)}y.hit+=Q.got(w,id);y.max+=w.ser.length});ks=ks.slice(-6);if(ks.length>1)push(m,'달마다 낸 비율','rows',{r:ks.map(function(k){return{l:(+k.slice(5))+'월',v:bm[k].hit/bm[k].max,r:pct(bm[k].hit,bm[k].max)+'%'}})});return m}

/* ---------- 화면 ---------- */
function lv(v,big){return v<=0?0:big?(v<.6?1:v<.8?2:3):v<.5?1:v<1?2:3}
function delta(d){return d===null||d===undefined||!d?'':'<i class="'+(d>0?'up':'dn')+'">'+(d>0?'▲':'▼')+Math.abs(d)+'</i>'}
function facts(f){return'<div class="facts">'+f.map(function(x){return'<div'+(x.hot?' class="a"':'')+'><b>'+esc(x.b)+(x.u?'<small>'+x.u+'</small>':'')+'</b>'+esc(x.l)+'</div>'}).join('')+'</div>'}
function sec(s){var h='<section class="blk s-'+s.type+'"><h2>'+esc(s.t)+'</h2>';
  if(s.type==='cols'){var oi=s.c.length-1;s.c.forEach(function(c,i){if(c.on)oi=i});h+='<div class="cols'+(s.c.length>8?' many':'')+(s.c.some(function(c){return c.on})?'':' all')+'">'+s.c.map(function(c,i){var t=c.tip+' '+(c.v===null?'기록 없음':c.r+'%')+(c.open?', 체크하는 중':'');return'<button type="button" class="'+(c.on?'on':'')+(c.open?' open':'')+(!s.jump&&(i-oi)%2?' odd':'')+'" data-col="'+esc(c.key)+'"'+(s.jump?' data-jump="'+s.jump+'"':'')+(c.v===null?' disabled':'')+' aria-label="'+esc(t)+'"'+(c.on?' aria-current="true"':'')+'><span><em>'+(c.v===null?'':c.r)+'</em><i style="height:'+(c.v===null?0:Math.max(2,c.v*100))+'%"></i></span><small>'+esc(c.l)+'</small></button>'}).join('')+'</div>'}
  else if(s.type==='rows'){var wide=s.r.some(function(r){return r.wide});h+='<div class="rows'+(s.big?' big':'')+(wide?' w':'')+'">'+s.r.map(function(r){var tg=r.go||r.id?'button':'div';return'<'+tg+(tg==='button'?' type="button"':'')+' class="r"'+(r.go?' data-go="'+r.go+'"':'')+(r.id?' data-who="'+r.id+'"':'')+'><span class="l'+(r.sun?' sun':'')+'"><b>'+esc(r.l)+'</b>'+(r.s?'<small>'+esc(r.s)+'</small>':'')+'</span><span class="g"><i style="width:'+r.v*100+'%"></i></span><span class="v">'+esc(r.r)+delta(r.d)+'</span></'+tg+'>'}).join('')+'</div>'}
  else if(s.type==='facts')h+='<div class="recs">'+s.r.map(function(r){return'<div><span>'+esc(r.l)+'</span><b>'+esc(r.r)+'</b><small>'+esc(r.s)+'</small></div>'}).join('')+'</div>';
  else if(s.type==='names')h+='<p class="nms">'+s.n.map(function(n){return'<span>'+esc(n)+'</span>'}).join('')+'</p>';
  else if(s.type==='heat')h+='<div class="heat'+(s.num?' num':'')+(s.cols.length>8?' many':'')+'"><div class="hr hh"><span></span>'+s.cols.map(function(c,i){return'<small'+((s.cols.length-1-i)%2?' class="odd"':'')+'>'+esc(c)+'</small>'}).join('')+'</div>'+s.rows.map(function(r){return'<div class="hr"><'+(r.id?'button type="button" data-who="'+r.id+'"':'span')+' class="hn">'+esc(r.l)+'</'+(r.id?'button':'span')+'>'+r.c.map(function(c){return c?'<button type="button" class="h'+lv(s.num?c.r/100:c.v,s.num)+'" data-tip="'+esc(c.tip)+'" aria-label="'+esc(c.tip)+'">'+(s.num?c.r:'')+'</button>':'<span class="hx"></span>'}).join('')+'</div>'}).join('')+'</div>'+(s.num?'':'<div class="key"><small>안 냄</small><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><small>모두 냄</small></div>');
  return h+'</section>'}
function hero(m,nav){return'<div class="hero">'+(nav||'')+'<div class="big"><b>'+(m.rate===null?0:m.rate)+'<small>%</small></b><p>'+(m.max?num(m.max)+'편 중 '+num(m.hit)+'편을 냈어요':'')+(m.diff?'<br>'+esc(m.diff):'')+'</p></div>'+(m.bar?'<div class="bar"><i class="f" style="flex-grow:'+m.bar.all+'"></i><i class="p" style="flex-grow:'+m.bar.part+'"></i><i class="n" style="flex-grow:'+m.bar.none+'"></i></div>':'')+(m.facts?facts(m.facts):'')+'</div>'}
function cal(c){return'<section class="blk"><h2>낸 날</h2><div class="cal"><div class="cl"><small></small>'+c.rows.map(function(r){return'<small>'+r.l+'</small>'}).join('')+'</div><div class="cb"><div class="cr">'+c.cols.map(function(x){return'<small>'+x+'</small>'}).join('')+'</div>'+c.rows.map(function(r){return'<div class="cr">'+r.c.map(function(x){if(!x)return'<i class="hx"></i>';var k=x.filter(function(y){return y.on}).length,d=x[0].d.split('-');return'<i class="'+(k===x.length?'h3':k?'h2':'h0')+'" title="'+(+d[1])+'월 '+(+d[2])+'일 '+(k===x.length?'냄':k?'일부 냄':'안 냄')+'"></i>'}).join('')+'</div>'}).join('')+'</div></div></section>'}

/* ---------- 공유 이미지: 폭 1080 ---------- */
var C=G.C,HC=[C.empty,C.part,'#ff9a6b',C.full];
function image(m,dept,scale){var W=1080,P=60,I=W-P*2,cv=G.make(8,8),c=cv.getContext('2d'),y=run(c,0),H=Math.ceil(y+P+10);scale=scale||Math.min(2,Math.sqrt(15e6/(W*H)));cv=G.make(Math.round(W*scale),Math.round(H*scale));c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);c.fillStyle='#fff';c.fillRect(0,0,W,H);run(c,1);return cv;
  function T(t,x,yy,w,s,col,al){if(c._d)G.text(c,t,x,yy,w,s,col,al)}
  function box(x,yy,w,h,r,col){if(!c._d||w<=0||h<=0)return;r=Math.min(r,w/2,h/2);c.fillStyle=col;G.rr(c,x,yy,w,h,r,r,r,r);c.fill()}
  function run(cx,d){c=cx;c._d=d;var y=92,x=P;
    if(d)G.mark(c,x-5,y-31,38);T(G.fit(c,dept||'QT Check List',I*.6,700,34),x+39,y,700,34,C.ink);T(dept?'QT Check List':m.name,x+I,y,600,24,C.sub,'right');
    y+=100;var ts=74;while(G.width(c,m.title,800,ts)>I*.72)ts-=4;T(m.title,x-2,y,800,ts,C.ink);if(dept)T(m.name,x+I,y,700,30,C.sub,'right');
    y+=176;var s=String(m.rate||0);T(s,x-6,y,800,170,C.num);var bw=G.width(c,s,800,170);T('%',x+bw+4,y,800,70,C.num);var tx=x+bw+104;T(num(m.max)+'편 중 '+num(m.hit)+'편을 냈어요',tx,y-52,700,32,C.ink);if(m.diff)T(m.diff,tx,y-6,600,28,C.sub);
    y+=44;var t=m.bar,seg=t?[[t.all,C.full],[t.part,C.part],[t.none,C.empty]].filter(function(a){return a[0]}):[[m.hit,C.full],[m.max-m.hit,C.empty]].filter(function(a){return a[0]}),tot=I-6*(seg.length-1),sm=sumOf(seg.map(function(a){return a[0]})),px=x;seg.forEach(function(a){var ww=tot*a[0]/sm;box(px,y,ww,16,5,a[1]);px+=ww+6});y+=16;
    if(m.facts){y+=88;m.facts.forEach(function(f,i){var fx=x+I/3*i,b=String(f.b),fs=64,mx=I/3-70;while(G.width(c,b,800,fs)>mx&&fs>30)fs-=4;T(b,fx,y,800,fs,f.hot?C.num:C.ink);if(f.u)T(f.u,fx+G.width(c,b,800,fs)+6,y,700,30,f.hot?C.num:C.ink);T(f.l,fx,y+42,600,27,C.sub)});y+=42}
    var list=m.sec.filter(function(z){return z.img!==false}),i=0;while(i<list.length){var a=list[i],b=list[i+1],half=a.type==='rows'&&b&&b.type==='rows'&&!a.big&&a.r.length<9&&b.r.length<9;
      y+=84;if(half){var g=64,w=(I-g)/2;y=Math.max(one(a,x,y,w),one(b,x+w+g,y,w));i+=2}else{y=one(a,x,y,I);i++}}
    return y}
  function one(s,x,y,W){T(s.t,x,y,800,32,C.ink);y+=26;
    if(s.type==='cols'){var n=s.c.length,h=190,g=Math.min(16,W/n*.22),w=Math.min((W-g*(n-1))/n,110);y+=44;if(c._d){c.fillStyle=C.line;c.fillRect(x,y+h,W,2)}
      s.c.forEach(function(k,i){var a=x+(w+g)*i,bh=k.v===null?0:Math.max(4,h*k.v),hot=k.on||!s.c.some(function(z){return z.on});if(c._d&&bh){c.fillStyle=hot?C.full:C.part;var r=Math.min(8,w/3);G.rr(c,a,y+h-bh,w,bh,r,r,0,0);c.fill()}
        if(k.v!==null)T(String(k.r),a+w/2,y+h-bh-12,k.on?800:600,n>8?22:26,k.on?C.ink:C.sub,'center');T(k.l,a+w/2,y+h+36,k.on?800:500,n>8?21:24,k.on?C.ink:C.sub,'center')});return y+h+40}
    if(s.type==='rows'){var fs=30,sub=24,lw=0,vw=0;s.r.forEach(function(r){lw=Math.max(lw,G.width(c,r.l,700,fs)+(r.s&&!s.big?G.width(c,r.s,500,sub)+12:0));vw=Math.max(vw,G.width(c,r.r,800,fs))});lw=Math.min(lw,W*.5)+22;vw+=18;
      s.r.forEach(function(r){var rh=s.big?96:62,m0=y+(s.big?40:rh/2+4);T(G.fit(c,r.l,W*.45,700,fs),x,m0+11,700,fs,r.sun?C.num:C.ink);if(r.s)T(r.s,s.big?x:x+G.width(c,r.l,700,fs)+12,s.big?m0+48:m0+10,500,sub,C.sub);box(x+lw,m0-11,W-lw-vw,22,6,C.empty);box(x+lw,m0-11,Math.max(r.v?8:0,(W-lw-vw)*r.v),22,6,C.full);T(r.r,x+W,m0+11,800,fs,C.ink,'right');y+=rh});return y}
    if(s.type==='facts'){s.r.forEach(function(r){y+=60;T(r.l,x,y,600,28,C.sub);T(r.s,x+W,y,700,28,C.num,'right');T(r.r,x+W-G.width(c,r.s,700,28)-20,y,800,30,C.ink,'right');if(c._d){c.fillStyle=C.line;c.fillRect(x,y+21,W,2)}});return y+10}
    if(s.type==='names'){var a=x,l=y+42;s.n.forEach(function(n){var w=G.width(c,n,600,30);if(a>x&&a+w>x+W){a=x;l+=50}T(n,a,l,600,30,C.ink);a+=w+28});return l+6}
    if(s.type==='heat'){var nw=0;s.rows.forEach(function(r){nw=Math.max(nw,G.width(c,r.l,700,28))});nw+=26;var n2=s.cols.length,cw=(W-nw)/n2;s.cols.forEach(function(k,i){T(k,x+nw+cw*(i+.5),y+30,500,Math.min(23,cw*.34),C.sub,'center')});y+=46;s.rows.forEach(function(r){T(r.l,x,y+38,700,28,C.ink);r.c.forEach(function(k,i){if(!k)return;box(x+nw+cw*i+3,y+3,cw-6,50,10,HC[lv(s.num?k.r/100:k.v,s.num)]);if(s.num)T(String(k.r),x+nw+cw*(i+.5),y+37,700,Math.min(25,cw*.38),C.ink,'center')});y+=56});return y}
    return y}}
/* A4 한 쪽에 맞춰 넣기 */
function page(m,dept){var im=image(m,dept,2.2),W=2480,H=3508,cv=G.make(W,H),c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);var k=Math.min((W-100)/im.width,(H-60)/im.height);c.drawImage(im,(W-im.width*k)/2,20,im.width*k,im.height*k);im.width=im.height=1;return cv}
function base(m,dept){return'QT-Check-List_'+(dept?dept.replace(/[\\\/:*?"<>|\s]+/g,'')+'_':'')+m.name.replace(/\s/g,'')+'_'+m.title.replace(/\s/g,'').replace('–','-')}
function src(m){return{png:function(_,dept){return window.QS.fonts().then(function(){return window.QS.asPng(image(m,dept),base(m,dept))})},doc:function(_,dept){return window.QS.fonts().then(function(){return window.QS.asPdf([page(m,dept)],base(m,dept),(dept?dept+' ':'')+m.name+' '+m.title)})}}}

window.QT={counted:counted,agg:agg,pct:pct,streak:streak,word:word,month:month,year:year,week:week,period:period,group:group,persons:persons,person:person,sec:sec,hero:hero,cal:cal,facts:facts,image:image,page:page,src:src,lv:lv,sorted:sorted};
})();
