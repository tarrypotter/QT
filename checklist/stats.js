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
function diff(a,b,name){if(a===null||b===null||b===undefined)return'';var d=a-b;return d?name+'보다 '+Math.abs(d)+'%p '+(d>0?'높아요':'낮아요'):name+((name.charCodeAt(name.length-1)-44032)%28?'과':'와')+' 같아요'}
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

/* ---------- 공유에만 쓰는 장 ---------- */
function split(a,per){return window.QS.split(a,Math.max(1,Math.ceil(a.length/per)))}
function paged(m,list,fn){return list.map(function(a,i){return Object.assign({},m,{pg:list.length>1?(i+1)+'/'+list.length:'',sec:[fn(a)]})})}
function star(ps,title,sub,of){return ps.length?[{k:'star',name:'모두 낸 사람',title:title,sub:sub,of:of,p:ps}]:[]}
/* 사람마다 한 줄. 조가 바뀌면 조 이름 줄을 넣어요 */
function lines(a,cell){var o=[],cur=null,any=a.people.some(function(p){return p.g});a.people.forEach(function(p){if(any&&p.g!==cur){cur=p.g;o.push({h:gname(p.g),g:p.g})}o.push({g:p.g,l:p.n,c:cell(p),r:pct(p.hit,p.max)+'%'})});return o}
function most(a){return a.people.map(function(p,i){return{i:i,l:p.n,s:p.g,v:p.hit/p.max,r:pct(p.hit,p.max)+'%'}}).sort(function(x,y){return y.v-x.v||x.i-y.i})}
function monthGrid(S,ws,p){var a=agg(S,ws);return paged(Object.assign({},p,{k:'mgrid',name:'월간 체크표',facts:null}),split(lines(a,function(x){return ws.map(function(w){if(!w.people.some(function(m){return m.id===x.id}))return null;var k=Q.got(w,x.id);return{v:k/w.ser.length,r:k}})}),64),function(r){return{t:'주마다 낸 큐티 수',type:'heat',num:2,two:1,cols:ws.map(short),rows:r}})}
function yearGrid(S,ws,p){var a=agg(S,ws),by={},ks=[];ws.forEach(function(w){var k=month(w);if(!by[k]){by[k]=[];ks.push(k)}by[k].push(w)});var mp=ks.map(function(k){var o={};agg(S,by[k]).people.forEach(function(x){o[x.id]=x});return o});
  return paged(Object.assign({},p,{k:'ygrid',name:'연간 체크표',facts:null}),split(lines(a,function(x){return mp.map(function(o){var y=o[x.id];return y?{v:y.hit/y.max,r:pct(y.hit,y.max)}:null})}),ks.length>5?34:64),function(r){return{t:'달마다 제출률 (%)',type:'heat',num:1,two:ks.length<6,cols:ks.map(function(k){return+k.slice(5)+'월'}),rows:r}})}
function groupCard(S,ws,g,all){var f=ws.map(function(w){return Object.assign({},w,{people:w.people.filter(function(m){return m.g===g})})}).filter(function(w){return w.people.length}),a=agg(S,f),c=f.slice(-12),m={k:'gcard',title:gname(g),name:all.title,rate:a.rate,hit:a.hit,max:a.max,diff:diff(a.rate,all.rate,'전체'),sec:[]};
  m.facts=[{b:a.full.length,u:'명',l:'모두 냄',hot:1},{b:a.people.length,u:'명',l:'구성원'},{b:num(a.hit),u:'편',l:'낸 큐티'}];
  if(c.length>1)push(m,'주별 제출률','cols',{c:c.map(function(w){var y=agg(S,[w]);return{l:short(w),v:y.hit/y.max,r:y.rate}})});push(m,'한 사람씩 제출률','rows',{two:1,r:most(a).map(function(x){x.s='';return x})});return[m]}
function rank(S,ws,nm){var a=agg(S,ws),r=most(a),l=[],per=Math.ceil(r.length/Math.ceil(r.length/60));for(var i=0;i<r.length;i+=per)l.push(r.slice(i,i+per));var m={k:'rank',title:nm,name:'개인 제출률',rate:a.rate,hit:a.hit,max:a.max};
  m.facts=[{b:a.full.length,u:'명',l:'모두 냄',hot:1},{b:a.people.filter(function(p){return p.hit*2>=p.max}).length,u:'명',l:'절반 이상 냄'},{b:a.people.length,u:'명',l:'구성원'}];return paged(m,l,function(x){return{t:'많이 낸 순서',type:'rows',two:1,r:x}})}
function personCard(S,id){var p=person(S,id);if(p.none)return[];p.k='person';p.title=p.n;p.name=(p.g?p.g+' ':'')+'개인 기록';p.sec=[Object.assign({t:'낸 날',type:'cal'},p.cal)].concat(p.sec);return[p]}

/* 공유 창에서 고를 것들. o는 고른 때(w 주, m 달, y 해, n 최근 몇 주)이고, 없거나 틀리면 여기서 채워요 */
function cards(S,o){var ws=counted(S),out=[];if(!ws.length)return out;
  var w=ws.filter(function(x){return x.id===o.w})[0]||ws[ws.length-1],i=ws.indexOf(w),a=agg(S,[w]),R=Q.range(w,true);o.w=w.id;
  out.push({k:'w',t:'한 주',v:R,prev:i?ws[i-1].id:null,next:i<ws.length-1?ws[i+1].id:null,items:[{id:'table',l:'체크표',w:w},{id:'week',l:'주간 통계',m:[week(S,w.id)]},{id:'star',l:'모두 낸 사람',m:star(a.full,R,'설교 '+w.ser.length+'편의 큐티를 모두 냈어요',a.people.length)}]});
  var p=period(S,'month',o.m||month(w)),mw=ws.filter(function(x){return month(x)===p.key}),ma=agg(S,mw);o.m=p.key;
  out.push({k:'m',t:'한 달',v:p.title,prev:p.prev,next:p.next,items:[{id:'month',l:'월간 통계',m:[p]},{id:'mgrid',l:'월간 체크표',m:monthGrid(S,mw,p)},{id:'mstar',l:'한 달 모두 낸 사람',m:mw.length>1?star(ma.full,p.title,'설교 '+ma.ser+'편의 큐티를 모두 냈어요',ma.people.length):[]}]});
  var y=period(S,'year',o.y||year(w)),yw=ws.filter(function(x){return year(x)===y.key}),ya=agg(S,yw);o.y=y.key;
  out.push({k:'y',t:'한 해',v:y.title,prev:y.prev,next:y.next,items:[{id:'year',l:'연간 통계',m:[y]},{id:'ygrid',l:'연간 체크표',m:yearGrid(S,yw,y)},{id:'ystar',l:'한 해 모두 낸 사람',m:yw.length>mw.length?star(ya.full,y.title,'설교 '+ya.ser+'편의 큐티를 모두 냈어요',ya.people.length):[]}]});
  var ns=[4,12,0].filter(function(n){return!n||n<ws.length}),ni=ns.indexOf(o.n);if(ni<0)ni=ns.length-1;o.n=ns[ni];var sp=span(S,o.n),nm=spanName(sp,o.n),pv=ni?ns[ni-1]:null,nx=ni<ns.length-1?ns[ni+1]:null,g=group(S,o.n),sa=agg(S,sp);
  if(!g.none)out.push({k:'n',t:word(S),v:nm,prev:pv,next:nx,all:1,items:[{id:'group',l:g.name,m:[g]}].concat(sa.groups.map(function(x){return{id:'g:'+x.g,l:gname(x.g),m:groupCard(S,sp,x.g,g)}}))});
  out.push({k:g.none?'n':'n2',t:'개인',v:nm,prev:pv,next:nx,items:[{id:'rank',l:'개인 제출률',m:rank(S,sp,nm)}],
    people:agg(S,ws).people.map(function(x){return{id:'p:'+x.id,l:x.n,g:x.g,who:x.id}})});
  out.forEach(function(z){z.items=z.items.filter(function(t){return t.w||t.m.length})});return out}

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
function image(m,dept,scale){if(m.k==='star')return poster(m,dept,scale);var W=1080,P=60,I=W-P*2,cv=G.make(8,8),c=cv.getContext('2d'),y=run(c,0),H=Math.ceil(y+P+10);scale=Math.min(scale||2,Math.sqrt(15e6/(W*H)));cv=G.make(Math.round(W*scale),Math.round(H*scale));c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);c.fillStyle='#fff';c.fillRect(0,0,W,H);run(c,1);return cv;
  function T(t,x,yy,w,s,col,al){if(c._d)G.text(c,t,x,yy,w,s,col,al)}
  function box(x,yy,w,h,r,col){if(!c._d||w<=0||h<=0)return;r=Math.min(r,w/2,h/2);c.fillStyle=col;G.rr(c,x,yy,w,h,r,r,r,r);c.fill()}
  function run(cx,d){c=cx;c._d=d;var y=92,x=P;
    if(d)G.mark(c,x-5,y-31,38);T(G.fit(c,dept||'QT Check List',I*.6,700,34),x+39,y,700,34,C.ink);var nm=m.name+(m.pg?'  '+m.pg:'');T(dept?'QT Check List':nm,x+I,y,600,24,C.sub,'right');
    y+=100;var ts=74;while(G.width(c,m.title,800,ts)>I*.72)ts-=4;T(m.title,x-2,y,800,ts,C.ink);if(dept)T(nm,x+I,y,700,30,C.sub,'right');
    y+=176;var s=String(m.rate||0);T(s,x-6,y,800,170,C.num);var bw=G.width(c,s,800,170);T('%',x+bw+4,y,800,70,C.num);var tx=x+bw+104;T(num(m.max)+'편 중 '+num(m.hit)+'편을 냈어요',tx,y-52,700,32,C.ink);if(m.diff)T(m.diff,tx,y-6,600,28,C.sub);
    y+=44;var t=m.bar,seg=t?[[t.all,C.full],[t.part,C.part],[t.none,C.empty]].filter(function(a){return a[0]}):[[m.hit,C.full],[m.max-m.hit,C.empty]].filter(function(a){return a[0]}),tot=I-6*(seg.length-1),sm=sumOf(seg.map(function(a){return a[0]})),px=x;seg.forEach(function(a){var ww=tot*a[0]/sm;box(px,y,ww,16,5,a[1]);px+=ww+6});y+=16;
    if(m.facts){y+=88;m.facts.forEach(function(f,i){var fx=x+I/3*i,b=String(f.b),fs=64,mx=I/3-70;while(G.width(c,b,800,fs)>mx&&fs>30)fs-=4;T(b,fx,y,800,fs,f.hot?C.num:C.ink);if(f.u)T(f.u,fx+G.width(c,b,800,fs)+6,y,700,30,f.hot?C.num:C.ink);T(f.l,fx,y+42,600,27,C.sub)});y+=42}
    var list=m.sec.filter(function(z){return z.img!==false}),i=0;while(i<list.length){var a=list[i],b=list[i+1],half=a.type==='rows'&&b&&b.type==='rows'&&!a.big&&!a.two&&!b.two&&a.r.length<9&&b.r.length<9;
      y+=84;if(half){var g=64,w=(I-g)/2;y=Math.max(one(a,x,y,w),one(b,x+w+g,y,w));i+=2}else{y=one(a,x,y,I);i++}}
    return y}
  function one(s,x,y,W){T(s.t,x,y,800,32,C.ink);return body(s,x,y+26,W)}
  /* 줄이 많으면 두 칸으로. 두 칸의 이름 폭은 같게 */
  function body(s,x,y,W){var L=s.r||s.rows;if(s.two&&L.length>14){var gp=60,hw=(W-gp)/2,q=window.QS.split(L,2),e=y;q.forEach(function(a,i){var z=Object.assign({},s,{two:0,all:L});z[s.r?'r':'rows']=a;e=Math.max(e,body(z,x+(hw+gp)*i,y,hw))});return e}
    if(s.type==='cols'){var n=s.c.length,h=190,g=Math.min(16,W/n*.22),w=Math.min((W-g*(n-1))/n,110);y+=44;if(c._d){c.fillStyle=C.line;c.fillRect(x,y+h,W,2)}
      s.c.forEach(function(k,i){var a=x+(w+g)*i,bh=k.v===null?0:Math.max(4,h*k.v),hot=k.on||!s.c.some(function(z){return z.on});if(c._d&&bh){c.fillStyle=hot?C.full:C.part;var r=Math.min(8,w/3);G.rr(c,a,y+h-bh,w,bh,r,r,0,0);c.fill()}
        if(k.v!==null)T(String(k.r),a+w/2,y+h-bh-12,k.on?800:600,n>8?22:26,k.on?C.ink:C.sub,'center');T(k.l,a+w/2,y+h+36,k.on?800:500,n>8?21:24,k.on?C.ink:C.sub,'center')});return y+h+40}
    if(s.type==='rows'){var fs=30,sub=24,lw=0,vw=0;(s.all||s.r).forEach(function(r){lw=Math.max(lw,G.width(c,r.l,700,fs)+(r.s&&!s.big?G.width(c,r.s,500,sub)+12:0));vw=Math.max(vw,G.width(c,r.r,800,fs))});lw=Math.min(lw,W*.5)+22;vw+=18;
      s.r.forEach(function(r){var rh=s.big?96:62,m0=y+(s.big?40:rh/2+4);T(G.fit(c,r.l,s.big?W*.6:W*.5-(r.s?G.width(c,r.s,500,sub)+12:0),700,fs),x,m0+11,700,fs,r.sun?C.num:C.ink);if(r.s)T(r.s,s.big?x:x+Math.min(G.width(c,r.l,700,fs),W*.5-G.width(c,r.s,500,sub)-12)+12,s.big?m0+48:m0+10,500,sub,C.sub);box(x+lw,m0-11,W-lw-vw,22,6,C.empty);box(x+lw,m0-11,Math.max(r.v?8:0,(W-lw-vw)*r.v),22,6,C.full);T(r.r,x+W,m0+11,800,fs,C.ink,'right');y+=rh});return y}
    if(s.type==='facts'){s.r.forEach(function(r){y+=60;T(r.l,x,y,600,28,C.sub);T(r.s,x+W,y,700,28,C.num,'right');T(r.r,x+W-G.width(c,r.s,700,28)-20,y,800,30,C.ink,'right');if(c._d){c.fillStyle=C.line;c.fillRect(x,y+21,W,2)}});return y+10}
    if(s.type==='names'){var a=x,l=y+42;s.n.forEach(function(n){var w=G.width(c,n,600,30);if(a>x&&a+w>x+W){a=x;l+=50}T(n,a,l,600,30,C.ink);a+=w+28});return l+6}
    if(s.type==='heat'){var nw=0,tw=0;(s.all||s.rows).forEach(function(r){if(r.h!==undefined)return;nw=Math.max(nw,G.width(c,r.l,700,28));if(r.r)tw=Math.max(tw,G.width(c,r.r,800,26)+18)});nw=Math.min(nw,W*.32)+22;var n2=s.cols.length,cw=Math.min((W-nw-tw)/n2,150),x0=x+nw;s.cols.forEach(function(k,i){T(k,x0+cw*(i+.5),y+30,500,Math.min(23,cw*.34),C.sub,'center')});y+=46;
      s.rows.forEach(function(r){if(r.h!==undefined){T(r.h,x,y+38,700,24,C.sub);if(c._d){var hw=G.width(c,r.h,700,24)+14;c.fillStyle=C.line;c.fillRect(x+hw,y+29,W-hw,2)}y+=52;return}
        T(G.fit(c,r.l,nw-14,700,28),x,y+38,700,28,C.ink);r.c.forEach(function(k,i){if(!k)return;box(x0+cw*i+3,y+3,cw-6,50,10,HC[s.num===1?lv(k.r/100,1):lv(k.v)]);if(s.num)T(String(k.r),x0+cw*(i+.5),y+37,700,Math.min(25,cw*.38),C.ink,'center')});if(r.r)T(r.r,x0+cw*n2+tw,y+37,800,26,C.ink,'right');y+=56});return y}
    if(s.type==='cal'){var lb=52,cn=s.cols.length,cz=Math.min(64,(W-lb)/cn),gp2=Math.max(3,cz*.12);s.cols.forEach(function(k,i){if(k)T(k,x+lb+cz*i,y+28,500,22,C.sub)});y+=44;
      s.rows.forEach(function(r){T(r.l,x,y+cz/2+8,600,24,C.sub);r.c.forEach(function(k,i){if(!k)return;var on=k.filter(function(z){return z.on}).length;box(x+lb+cz*i,y,cz-gp2,cz-gp2,cz*.24,on===k.length?C.full:on?HC[2]:C.empty)});y+=cz});return y-gp2}
    return y}}
/* 모두 낸 사람: 주황 바탕의 이름판 */
var DK='#3a1204';
function poster(m,dept,scale){var W=1080,P=76,I=W-P*2,n=m.p.length,k=n<4?[1,118,150]:n<7?[1,86,118]:n<17?[2,62,92]:n<46?[3,48,74]:[4,38,60],c=G.make(8,8).getContext('2d'),gs=Q.groups(m.p),many=gs.length>1,H=0;
  function run(d){var y=112;function T(t,x,yy,w,s,col,al){if(d)G.text(c,t,x,yy,w,s,col,al)}
    if(d)G.mark(c,P-5,y-32,40,'#fff','#ffc3a6');T(G.fit(c,dept||'QT Check List',I*.6,700,34),P+42,y,700,34,DK);if(dept)T('QT Check List',W-P,y,600,24,DK,'right');
    y+=164;T('모두 낸 사람',P-4,y,800,112,'#fff');y+=66;T(m.title,P,y,800,40,DK);y+=48;T(m.sub,P,y,600,30,DK);
    var cw=I/k[0];y+=many?34:46;gs.forEach(function(g){var a=m.p.filter(function(p){return p.g===g});if(many){y+=62;T(gname(g),P,y,700,30,DK);y+=4}
      a.forEach(function(p,i){if(i%k[0]===0)y+=k[2];T(G.fit(c,p.n,cw-20,800,k[1]),P+cw*(i%k[0]),y,800,k[1],'#fff')});y+=10});
    y+=120;H=Math.max(H,1080,y+64);y=H-70;if(d){c.fillStyle='rgba(58,18,4,.28)';c.fillRect(P,y-58,I,2)}T(m.of+'명 중 '+n+'명',P,y,700,30,DK)}
  run(0);scale=Math.min(scale||2,Math.sqrt(15e6/(W*H)));var cv=G.make(Math.round(W*scale),Math.round(H*scale));c=cv.getContext('2d');c.scale(cv.width/W,cv.height/H);c.fillStyle=C.full;c.fillRect(0,0,W,H);run(1);return cv}
/* A4 한 쪽에 맞춰 넣기 */
function page(m,dept,z){z=z||1;var im=image(m,dept,2.2*z),W=Math.round(2480*z),H=Math.round(3508*z),cv=G.make(W,H),c=cv.getContext('2d');c.fillStyle=m.k==='star'?C.full:'#fff';c.fillRect(0,0,W,H);var k=Math.min((W-100*z)/im.width,(H-60*z)/im.height);c.drawImage(im,(W-im.width*k)/2,20*z,im.width*k,im.height*k);im.width=im.height=1;return cv}
function base(m,dept){return'QT-Check-List_'+(dept?clean(dept)+'_':'')+clean(m.name)+'_'+clean(m.title)+(m.pg?'_'+m.pg.split('/')[0]:'')}
function clean(t){return String(t).replace(/[\\\/:*?"<>|\s]+/g,'').replace('–','-')}

window.QT={counted:counted,agg:agg,pct:pct,streak:streak,word:word,month:month,year:year,week:week,period:period,group:group,persons:persons,person:person,sec:sec,hero:hero,cal:cal,facts:facts,image:image,page:page,cards:cards,personCard:personCard,base:base,clean:clean,lv:lv,sorted:sorted};
})();
