/* QT Check List — 자료와 계산. 화면은 app.js, 공유하는 그림과 PDF는 sheet.js */
(function(){
'use strict';
var KEY='qtcheck-v2',OLD='qtcheck-v1',MAX=10,DAYS=['주일','월','화','수','목','금','토'];
var coll;try{coll=new Intl.Collator('ko',{numeric:true})}catch(e){coll={compare:function(a,b){return a<b?-1:a>b?1:0}}}
function id(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function pad(n){return(n<10?'0':'')+n}
function iso(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function day(s){var a=String(s).split('-');return new Date(+a[0],a[1]-1,+a[2])}
function add(s,n){var d=day(s);d.setDate(d.getDate()+n);return iso(d)}
/* 팀 하나와, 팀들을 묶은 책. 구성원과 주는 팀마다 따로예요 */
function blank(name){return{id:id(),dept:name||'',members:[],weeks:[]}}
function book(teams,cur){teams=teams&&teams.length?teams:[blank()];return{v:2,cur:cur||teams[0].id,teams:teams,backupAt:0}}
function current(b){return b.teams.filter(function(t){return t.id===b.cur})[0]||b.teams[0]}

/* 설교 주는 수요일에 시작해서 다음 화요일까지로 봐요 */
function weekStart(d){d=d||new Date();var s=iso(d);return add(s,-((d.getDay()+4)%7))}
var PRE={1:[4],2:[0,4],3:[0,2,4],4:[0,1,2,4],5:[0,1,2,3,4],6:[0,1,2,3,4,4],7:[0,0,1,2,3,4,4],8:[0,0,1,2,2,3,4,4],9:[0,0,1,1,2,2,3,4,4],10:[0,0,1,1,2,2,3,3,4,4]};
function preset(n,start){return PRE[n].map(function(o){return{id:id(),d:add(start,o),t:''}})}
function follow(w,n){return w.ser.map(function(s){return{id:id(),d:add(s.d,7*(n||1)),t:s.t}})}
function sortSer(a){a.forEach(function(s,i){s._i=i});a.sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:x._i-y._i});a.forEach(function(s){delete s._i});return a}
/* 표 머리에 쓰는 이름: 적은 이름 > 요일, 같은 날이 둘이면 번호 */
function heads(w){var c={},k={};w.ser.forEach(function(s){c[s.d]=(c[s.d]||0)+1});
  return w.ser.map(function(s){var d=day(s.d),n=DAYS[d.getDay()];k[s.d]=(k[s.d]||0)+1;
    return{id:s.id,name:s.t||(n+(c[s.d]>1?k[s.d]:'')),day:n,date:(d.getMonth()+1)+'.'+d.getDate(),num:String(d.getDate())}})}
function range(w,long){var a=w.ser[0].d,b=w.ser[w.ser.length-1].d,x=day(a),y=day(b),m=x.getMonth()===y.getMonth();
  if(long){var s=(x.getMonth()+1)+'월 '+x.getDate()+'일';return a===b?s:s+' – '+(m?'':(y.getMonth()+1)+'월 ')+y.getDate()+'일'}
  var t=(x.getMonth()+1)+'.'+x.getDate();return a===b?t:t+' – '+(y.getMonth()+1)+'.'+y.getDate()}
function order(p){return p.slice().sort(function(a,b){if(a.g!==b.g){if(!a.g)return 1;if(!b.g)return-1;return coll.compare(a.g,b.g)}return coll.compare(a.n,b.n)})}
function groups(p){var o=[];order(p).forEach(function(m){if(o.indexOf(m.g)<0)o.push(m.g)});return o}
function got(w,pid){var on=w.on[pid]||[];return w.ser.filter(function(s){return on.indexOf(s.id)>=0}).length}
function has(w,pid,sid){return(w.on[pid]||[]).indexOf(sid)>=0}
function set(w,pid,sid,v){var a=w.on[pid]||(w.on[pid]=[]),i=a.indexOf(sid);if(v&&i<0)a.push(sid);if(!v&&i>=0)a.splice(i,1);if(!a.length)delete w.on[pid]}
function stats(w,people){var p=people||w.people,n=w.ser.length,r={all:0,part:0,none:0,n:p.length,hit:0,max:p.length*n,by:{}};
  w.ser.forEach(function(s){r.by[s.id]=0});
  p.forEach(function(m){var k=0;w.ser.forEach(function(s){if(has(w,m.id,s.id)){k++;r.by[s.id]++}});r.hit+=k;if(n&&k===n)r.all++;else if(k)r.part++;else r.none++});return r}

/* 여러 명 한 번에: 줄이나 쉼표로 나누고, '10기' 같은 줄은 그 아래 사람들의 조로 봐요 */
var GR=/^[\[(【]?\s*([^\s\])】:]{0,8}(?:기|조|반|셀|팀|순|목장|또래|부))\s*[\])】]?\s*:?$/;
function isGroup(s){return GR.test(s)&&(/\d|[A-Za-z]/.test(s)||/[\[(【:]/.test(s)||/(목장|또래|셀|팀)\s*[\])】]?:?$/.test(s))}
var GS=/^[^\s:]{1,8}\s(?:목장|또래|셀|팀|조|반)$/;
function parse(text,g){var out=[],cur=g||'';String(text).split(/[\n,，、;\t]+/).forEach(function(l){
  l=l.replace(/^\s*(?:[-•·*✓✔☑]|\d{1,3}\s*[.)])\s*/,'').replace(/\s+/g,' ').trim();if(!l)return;
  if(isGroup(l)){cur=l.match(GR)[1];return}if(GS.test(l)){cur=l.slice(0,10);return}
  var c=l.match(/^([^:：]{1,10})[:：]\s*(.+)$/);if(c&&isGroup(c[1].trim())){cur=c[1].trim();l=c[2]}
  var w=l.split(' '),gg=cur;if(w.length>1&&isGroup(w[0])){gg=w[0].match(GR)[1];if(w.length>2)cur=gg;w=w.slice(1)}
  /* 띄어쓰기로만 나눈 이름들 */
  if(w.length>1&&w.every(function(x){return/^[가-힣]{2,4}$/.test(x)}))w.forEach(function(x){out.push({n:x,g:gg})});
  else out.push({n:w.join(' ').slice(0,20),g:gg})});return out}

/* 불러온 백업이 맞는 모양인지 보고, 모르는 값은 버려요 */
function str(x,n){return typeof x==='string'?x.slice(0,n):''}
var OK={test:function(x){return typeof x==="string"&&/^[\w-]{1,40}$/.test(x)}};
function clean(o){if(!o||typeof o!=='object')return null;var a=[],seen={},b;
  /* 팀이 하나뿐이던 때(1.1까지)의 저장과 백업은 팀 하나로 읽어요 */
  (Array.isArray(o.teams)?o.teams.slice(0,60):[o]).forEach(function(t){var r=team(t);if(!r)return;if(seen[r.id])r.id=id();seen[r.id]=1;a.push(r)});if(!a.length)return null;
  b=book(a,seen[o.cur]?o.cur:null);b.backupAt=+o.backupAt||0;return b}
function team(o){if(!o||typeof o!=='object'||!Array.isArray(o.members)||!Array.isArray(o.weeks))return null;
  var D=/^\d{4}-\d\d-\d\d$/;
  function ppl(a){var seen={};return(Array.isArray(a)?a:[]).filter(function(m){return m&&OK.test(m.id)&&str(m.n,20).trim()&&!seen[m.id]&&(seen[m.id]=1)}).map(function(m){return{id:m.id,n:str(m.n,20).trim(),g:str(m.g,10).trim()}})}
  var r=blank(str(o.dept,20));if(OK.test(o.id))r.id=o.id;r.members=ppl(o.members);
  o.weeks.forEach(function(w){if(!w||!OK.test(w.id)||!Array.isArray(w.ser))return;
    var ser=w.ser.filter(function(s){return s&&OK.test(s.id)&&D.test(s.d)&&!isNaN(day(s.d))}).slice(0,MAX).map(function(s){return{id:s.id,d:s.d,t:str(s.t,8)}});if(!ser.length)return;
    var p=ppl(w.people),on={},ids=ser.map(function(s){return s.id});
    p.forEach(function(m){var a=w.on&&Array.isArray(w.on[m.id])?w.on[m.id].filter(function(x,i,z){return ids.indexOf(x)>=0&&z.indexOf(x)===i}):[];if(a.length)on[m.id]=a});
    r.weeks.push({id:w.id,ser:ser,people:p,on:on,closed:+w.closed||0})});return r}

/* 저장: 기기 안에만. 한쪽이 지워져도 남게 두 곳에 적어요 */
function idb(mode,fn){return new Promise(function(ok){try{var q=indexedDB.open('qtcheck',1);q.onupgradeneeded=function(){q.result.createObjectStore('kv')};q.onerror=function(){ok(null)};
  q.onsuccess=function(){try{var db=q.result,t=db.transaction('kv',mode),r=fn(t.objectStore('kv'));t.oncomplete=function(){ok(r&&r.result);db.close()};t.onerror=t.onabort=function(){ok(null);db.close()}}catch(e){ok(null)}}}catch(e){ok(null)}})}
function save(S){var s=JSON.stringify(S),ok=true;try{localStorage.setItem(KEY,s)}catch(e){ok=false}idb('readwrite',function(o){return o.put(s,KEY)});return ok}
function read(t){try{return t?clean(JSON.parse(t)):null}catch(e){return null}}
function here(k){try{return read(localStorage.getItem(k))}catch(e){return null}}
function kept(k){return idb('readonly',function(o){return o.get(k)}).then(read)}
/* 새 저장이 없으면 팀이 하나뿐이던 때의 저장을 읽어요. 그건 지우기 전까지 그대로 둬요 */
function load(){var c=here(KEY);if(c)return Promise.resolve(c);
  return kept(KEY).then(function(b){return b||here(OLD)||kept(OLD)}).then(function(b){return b||book()})}
function forget(){try{localStorage.removeItem(OLD)}catch(e){}idb('readwrite',function(o){return o.delete(OLD)})}

/* 예시(?demo=30&s=5&w=40): 지어낸 이름, 저장 안 함. w는 몇 주치인지 */
function demo(n,s,closed,ago){var F='강고권김나남노도류마문박배백서손송신안양오우유윤이임장전정조차최하한허홍황',A=['가온','나래','다온','라온','마루','바다','새봄','아라','자람','하늘','한결','보람','이슬','누리','단비','솔','은별','슬기','미르','여울'];
  var S=blank('예시부');for(var i=0;i<n;i++)S.members.push({id:'d'+i,n:F[(i*7)%F.length]+A[(i*3+(i/20|0))%A.length],g:n>8?(10+(i*4/n|0))+'기':''});
  function mk(back,seed,c){if(back>2)return far(back,c);var w={id:'w'+back,ser:preset(s,add(weekStart(),-7*back)),people:S.members.slice(),on:{},closed:c};
    w.people.forEach(function(m,i){var r=(i*37+seed*11)%10;w.ser.forEach(function(x,j){if(r<5||(r<9&&Math.abs(Math.sin(i*31.7+seed*17.9+j*7.3)*9973)%1<.7))set(w,m.id,x.id,true)})});return w}
  function far(back,c){var w={id:'w'+back,ser:preset(back%9===4?Math.max(1,s-1):s,add(weekStart(),-7*back)),people:S.members.slice(),on:{},closed:c};
    w.people.forEach(function(m,i){var h=Math.abs(Math.sin(i*12.9+1)*43758)%1,q=i%6===0?1:.35+h*.6-back/200+(i*4/n|0)*.03;w.ser.forEach(function(x,j){if(Math.abs(Math.sin(i*78.2+back*37.7+j*11.3)*9973)%1<q)set(w,m.id,x.id,true)})});return w}
  S.weeks=[];for(var b=(ago||3)-1;b>2;b--)S.weeks.push(mk(b,0,Date.now()-b*6048e5));S.weeks.push(mk(2,1,Date.now()-12096e5),mk(1,2,Date.now()-6048e5),mk(0,3,closed?Date.now():0));return S}

window.QC={MAX:MAX,DAYS:DAYS,id:id,iso:iso,day:day,add:add,blank:blank,book:book,current:current,forget:forget,weekStart:weekStart,preset:preset,follow:follow,sortSer:sortSer,heads:heads,range:range,order:order,groups:groups,got:got,has:has,set:set,stats:stats,parse:parse,clean:clean,save:save,load:load,demo:demo,KEY:KEY,idb:idb};
})();
