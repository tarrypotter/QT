/* QT Check List — 화면 */
(function(){
'use strict';
var VER='2.8.2',Q=window.QC,T=window.QT,B=null,S=null,/* B는 팀들 모두, S는 지금 보는 팀 */DEMO=null,$=function(s,r){return(r||document).querySelector(s)},$$=function(s,r){return[].slice.call((r||document).querySelectorAll(s))};
var main=$('#main'),nav=$('#nav'),act=$('#act'),layer=$('#layer'),toastEl=$('#toast');
var view={tab:'check',wk:null},flt='',who=''/* 고른 조, 고른 상태(A 모두, P 일부, N 안 냄) */,pos={},lastG='';
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
var I={gear:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M14.5 5l-7 7 7 7"/>',next:'<path d="M9.5 5l7 7-7 7"/>',down:'<path d="M6 9.5l6 6 6-6"/>',minus:'<path d="M5 12h14"/>',plus:'<path d="M12 5v14M5 12h14"/>',share:'<path d="M12 15V3.5M8 7l4-3.5L16 7M6 11H5v9h14v-9h-1"/>',save:'<path d="M12 4v11.5M8 12l4 3.5 4-3.5M5 20h14"/>',zoom:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',erase:'<path d="M5 12h14"/>',edit:'<path d="M5 19l1-4L16 5l3 3L9 18z"/>',trash:'<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>',open:'<path d="M7 11V8a5 5 0 0 1 9.6-2M5.5 11h13v9h-13z"/>',cal:'<path d="M5 6.5h14v13H5zM5 10.5h14M9 4v4M15 4v4"/>',file:'<path d="M7 3.5h7l4 4v13H7zM14 3.5v4h4"/>',chart:'<path d="M6 19.5v-6M12 19.5V5M18 19.5v-9"/>',list:'<path d="M9 7h11M9 12h11M9 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>'};
function ic(n){return'<svg viewBox="0 0 24 24" aria-hidden="true">'+I[n]+'</svg>'}
var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#tick"/></svg>';

/* 저장 */
function save(){if(DEMO)return;if(!Q.save(B))toast('저장 실패. 기기의 저장 공간을 확인하세요.')}
function last(){return S.weeks[S.weeks.length-1]||null}
function week(id){return S.weeks.filter(function(w){return w.id===id})[0]||null}
function now(){return view.tab==='past'&&view.wk?week(view.wk):view.tab==='check'?last():null}
function open(){return S.weeks.filter(function(w){return!w.closed})}

/* ---------- 알림 줄 ---------- */
var tt;function toast(msg,label,fn){clearTimeout(tt);toastEl.innerHTML='<span>'+esc(msg)+'</span>'+(fn?'<button type="button">'+esc(label)+'</button>':'');if(fn)$('button',toastEl).onclick=function(){hush();fn()};toastEl.classList.add('on');tt=setTimeout(hush,fn?6000:2600)}
function hush(){clearTimeout(tt);toastEl.classList.remove('on')}

/* ---------- 뒤로 가기: 창 → 앞 화면 → 체크 순서 ---------- */
var pop=null,after=null;
function st(){return history.state&&history.state.qc?history.state:{qc:1,tab:'check',wk:null,d:0}}
function go(tab,wk){var s=st();if(s.tab===tab&&(s.wk||null)===(wk||null)){main.scrollTop=0;return}
  if(tab==='check'&&s.d){history.go(-s.d);return}
  var n={qc:1,tab:tab,wk:wk||null,d:s.d+1};
  if(tab!=='check'&&!wk&&s.d){if(s.d>1){after=function(){go(tab)};history.go(-s.d);return}n.d=s.d;history.replaceState(n,'')}else history.pushState(n,'');
  show(n)}
function at(){return view.tab+(view.wk||'')}
/* 뒤로 오면 보던 자리 그대로 */
function show(s,bk){pos[at()]=main.scrollTop;view={tab:s.tab,wk:s.wk};if(s.wk&&!week(s.wk))view.wk=null;flt=who='';render();main.scrollTop=bk&&pos[at()]||0}
window.addEventListener('popstate',function(e){var s=e.state&&e.state.qc?e.state:{qc:1,tab:'check',wk:null,d:0},f=after;after=null;
  if(peek&&!s.peek){peek.end();after=f;return}
  if(s.peek&&!peek||s.pop&&!pop){history.back();return}
  if(pop&&!s.pop)drop();
  if(s.tab!==view.tab||(s.wk||null)!==(view.wk||null))show(s,1);
  if(f)f()});
function back(){history.back()}

/* ---------- 창 ---------- */
function sheet(o){var was=document.activeElement,fresh=!pop;if(!fresh&&pop.off)pop.off();
  layer.innerHTML='<section class="pop'+(o.tall?' tall':'')+(o.wide?' wd':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(o.title)+'"><header>'+(o.back?'<button type="button" class="icon bk" data-bk aria-label="뒤로">'+ic('back')+'</button>':'')+'<h2>'+esc(o.title)+'</h2><button type="button" class="icon" data-x aria-label="닫기">'+ic('x')+'</button></header><div class="in">'+o.body+'</div>'+(o.foot?'<footer>'+o.foot+'</footer>':'')+'</section>';
  pop={off:o.off,was:fresh?was:pop.was};layer.classList.add('on');$('[data-x]',layer).onclick=function(){shut()};if(o.back)$('[data-bk]',layer).onclick=o.back;
  if(fresh){var s=st();history.pushState({qc:1,tab:s.tab,wk:s.wk,d:s.d+1,pop:1},'');void layer.offsetWidth;layer.classList.add('in')}
  $('#app').setAttribute('aria-hidden','true');fitKb();
  if(o.on)o.on($('.pop',layer));var f=$('[data-focus]',layer);if(f)f.focus();else $('[data-x]',layer).focus({preventScroll:true})}
function shut(fn){if(!pop){if(fn)fn();return}after=fn||null;history.back()}
var dt;function drop(){var p=pop;pop=null;if(p.off)p.off();layer.classList.remove('in');$('#app').removeAttribute('aria-hidden');if(document.activeElement&&layer.contains(document.activeElement))document.activeElement.blur();
  clearTimeout(dt);dt=setTimeout(function(){if(!pop){layer.classList.remove('on');layer.innerHTML=''}},260);if(p.was&&p.was.isConnected&&p.was!==document.body)try{p.was.focus({preventScroll:true})}catch(e){}}
layer.addEventListener('click',function(e){if(e.target===layer)shut()});
document.addEventListener('keydown',function(e){if(!pop)return;if(peek){if(e.key==='Escape'){e.preventDefault();back()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight')peek.move(e.key==='ArrowLeft'?-1:1);else if(e.key==='Tab'){var g=$$('button:not(:disabled)',peek.el),k=g.indexOf(document.activeElement);e.preventDefault();g[(k+(e.shiftKey?-1:1)+g.length)%g.length].focus()}return}
  if(e.key==='Escape'){e.preventDefault();shut()}
  if(e.key==='Tab'){var f=$$('button:not(:disabled),input,textarea',layer).filter(function(x){return x.offsetParent!==null||x===document.activeElement});if(!f.length)return;var a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}});
/* 자판이 올라오면 창을 남은 자리에 맞추고, 내려가면 밀린 화면을 되돌려요 */
function fitKb(){var v=window.visualViewport;if(!v)return;var gap=window.innerHeight-v.height;if(pop&&gap>80&&v.scale<1.05){layer.style.height=v.height+'px';layer.style.top=v.offsetTop+'px'}else{layer.style.height=layer.style.top=''}}
if(window.visualViewport){visualViewport.addEventListener('resize',fitKb);visualViewport.addEventListener('scroll',fitKb)}
document.addEventListener('focusout',function(){setTimeout(function(){var a=document.activeElement;if(!a||!/INPUT|TEXTAREA/.test(a.tagName)){fitKb();if(window.scrollY||window.scrollX)window.scrollTo(0,0)}},80)});
function ask(title,text,yes,fn,red){sheet({title:title,body:text?'<p>'+text+'</p>':'',foot:'<button type="button" class="btn soft" data-n>취소</button><button type="button" class="btn'+''+'" data-y>'+esc(yes)+'</button>',on:function(p){$('[data-n]',p).onclick=function(){shut()};$('[data-y]',p).onclick=function(){shut(fn)}}})}

/* ---------- 크게 미리보기: 옆으로 밀어 넘기고, 누르면 두 배로. a는 [{t:제목, url:그림 주소}]나 [{t:제목, make:그리는 함수}] ---------- */
var peek=null;
function look(a,at){if(!pop||peek||!a.length)return;var el=document.createElement('div'),box,cur=-1,was=document.activeElement,n=a.length;
  el.id='peek';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','미리보기');
  el.innerHTML='<header><h2 aria-live="polite"><b></b><small></small></h2><button type="button" class="icon" data-z aria-label="확대" aria-pressed="false">'+ic('zoom')+'</button><button type="button" class="icon" data-q aria-label="미리보기 닫기">'+ic('x')+'</button></header><div class="pks">'+a.map(function(x){return'<div class="pk1"><div class="im">'+(x.url?'<img src="'+x.url+'" loading="lazy" decoding="async" alt="'+esc(x.t)+'">':'<p>만드는 중</p>')+'</div></div>'}).join('')+'</div>'+(n>1?'<button type="button" class="icon go1" data-g="-1" aria-label="앞 장">'+ic('back')+'</button><button type="button" class="icon go1 nx" data-g="1" aria-label="다음 장">'+ic('next')+'</button>':'');
  box=$('.pks',el);var pg=$$('.pk1',el);
  /* 보는 장과 바로 옆 장만 그려 두고, 멀어지면 지워요 */
  function draw(i){var x=a[i],m=x&&!x.url&&$('.im',pg[i]);if(!m||$('canvas',m))return;var c;try{c=x.make()}catch(e){m.innerHTML='<p>만들기 실패</p>';return}c.setAttribute('role','img');c.setAttribute('aria-label',x.t);m.innerHTML='';m.appendChild(c)}
  function near(){var i=cur;window.QS.fonts().then(function(){if(!peek||cur!==i)return;draw(i);setTimeout(function(){if(!peek||cur!==i)return;draw(i+1);draw(i-1)},120)});pg.forEach(function(q,j){if(!a[j].url&&Math.abs(j-i)>2)$('.im',q).innerHTML='<p>만드는 중</p>'})}
  function big(q,v,x,y){q.classList.toggle('z',v);$('[data-z]',el).setAttribute('aria-pressed',v);if(v){q.scrollLeft=x*q.scrollWidth-q.clientWidth/2;q.scrollTop=y*q.scrollHeight-q.clientHeight/2}}
  function set(i){if(i===cur)return;if(pg[cur])big(pg[cur],false);cur=i;$('h2 b',el).textContent=a[i].t;$('h2 small',el).textContent=n>1?(i+1)+'/'+n:'';$$('[data-g]',el).forEach(function(b){b.disabled=b.dataset.g<0?!i:i===n-1});near()}
  function move(d){var i=Math.max(0,Math.min(n-1,cur+d));if(i!==cur)box.scrollTo({left:i*box.clientWidth,behavior:'smooth'})}
  function fit(){box.scrollLeft=cur*box.clientWidth}
  box.addEventListener('scroll',function(){if(box.clientWidth)set(Math.max(0,Math.min(n-1,Math.round(box.scrollLeft/box.clientWidth))))},{passive:true});
  el.addEventListener('click',function(e){var b=e.target.closest('button'),q=pg[cur];if(b){if(b.dataset.g)move(+b.dataset.g);else if(b.hasAttribute('data-z'))big(q,!q.classList.contains('z'),0,0);else back();return}
    var m=e.target.closest('img,canvas');if(m){var r=m.getBoundingClientRect();big(q,!q.classList.contains('z'),(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}});
  peek={move:move,el:el,end:function(){window.removeEventListener('resize',fit);el.remove();peek=null;layer.removeAttribute('aria-hidden');if(was&&was.isConnected)was.focus({preventScroll:true})}};
  var s=st();history.pushState({qc:1,tab:s.tab,wk:s.wk,d:s.d+1,pop:1,peek:1},'');document.body.appendChild(el);layer.setAttribute('aria-hidden','true');window.addEventListener('resize',fit);
  at=at||0;box.scrollLeft=at*box.clientWidth;set(at);$('[data-q]',el).focus({preventScroll:true})}
/* 고른 장을 미리보기에 넣을 모양으로 */
function seen(list){return list.map(function(x){return x.w?{t:'체크표, '+Q.range(x.w,true),make:function(){return window.QS.image(x.w,S.dept,1.6)}}:{t:x.m.name+', '+x.m.title,make:function(){return T.image(x.m,S.dept,1.6)}}})}

/* ---------- 그리기 ---------- */
function tint(){if($('#launch:not(.off)'))return;var c=getComputedStyle(document.body).backgroundColor;if(c)$('meta[name=theme-color]').content=c}
function render(){window.QS.dyes(S);$$('[data-tab]',nav).forEach(function(b){if(b.dataset.tab===view.tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(view.tab==='people')people();else if(view.tab==='stat')stat();else if(view.tab==='past'&&!view.wk)past();else check();action()}
/* 오른쪽 아래 단추는 어느 화면에서나 같은 자리에. 통계에서는 통계 공유, 나머지는 보고 있는 주(없으면 이번 주)의 마감이나 공유 */
function aim(){var w=now()||last();return w&&w.people.length?w:null}
function over(w){var t=Q.stats(w);return Q.iso(new Date())>=w.ser[w.ser.length-1].d||(t.n>0&&t.all===t.n)}
function action(){var st=view.tab==='stat'&&T.counted(S).length,w=st?null:aim();act.hidden=!st&&!w;if(act.hidden)return;var c=st||w.closed;act.className=c||over(w)?'':'calm';act.textContent=c?'공유':'마감'}
act.onclick=function(){if(view.tab==='stat'&&T.counted(S).length){var k=sv.k,o={n:sv.n,on:{}};var kk={week:'w',month:'m',year:'y'}[k];if(kk&&sm&&sm.key)o[kk]=sm.key;o.on[k==='person'?'rank':k==='week'&&sm&&sm.open?'table':k]=1;picker(o);return}var w=aim();if(!w)return;w.closed?share(w):closing(w)};
var APP='QT Check List';
function title(t){return(t||S).dept||(t||B.teams.length>1?'이름 없는 팀':APP)}
/* 팀 이름이 없으면 앱 이름. 왼쪽 메뉴에 앱 이름이 보이는 넓은 화면에서는 '팀'으로(css의 .un, .al) */
function label(){var n=title();return(n===APP?'<span class="un">'+APP+'</span><span class="al">팀</span>':'<span>'+esc(n)+'</span>')+ic('down')}
function topbar(bk,tag,rt){return'<div class="top">'+(bk?'<button type="button" class="icon back" data-back aria-label="뒤로">'+ic('back')+'</button>':HUB?'<a class="hub" href="https://tarrypotter.github.io/sejong/#/home">'+ic('back')+'앱 모음</a>':'')+'<button type="button" class="dept" data-tm aria-haspopup="dialog">'+label()+'</button>'+(tag||'')+'<span class="rt">'+(DEMO?'<a class="lnk" href="./">예시 닫기</a>':'')+(rt||'')+'<button type="button" class="icon" data-set aria-label="설정">'+ic('gear')+'</button></span></div>'}
function bar(t){return'<div class="bar"><i class="f" style="flex-grow:'+t.all+'"></i><i class="p" style="flex-grow:'+t.part+'"></i><i class="n" style="flex-grow:'+t.none+'"></i></div>'}
var IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),HOME=navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches);

/* 빈 출석부: 아직 아무것도 없을 때 표가 들어올 자리 */
function blank(){var h='<div><span>이름</span>'+['수','목','금','토','주일','합계'].map(function(d){return'<span'+(d==='주일'?' class="sun"':'')+'>'+d+'</span>'}).join('')+'</div>',r='<div>'+Array(8).join('<span></span>')+'</div>';return'<div class="void" aria-hidden="true">'+h+Array(8).join(r)+'</div>'}
/* 처음 쓸 때 안내: 팀, 구성원, 체크 시작을 차례로. 지금 할 것만 펼치고, 한 것은 한 줄로 접어요 */
function guide(foc){var n=S.members.length,st=n?3:S.dept?2:1;
  function step(k,t,v,body){var ok=k<st;return'<li class="'+(ok?'ok':k===st?'now':'')+'"'+(k===st?' aria-current="step"':'')+'><i>'+(ok?ic('check'):k)+'</i><div><h2>'+t+'</h2>'+(ok?'<b>'+v+'</b>':'')+(k===st?body:'')+'</div>'+(ok?'<button type="button" class="lnk" data-s'+k+'>'+(k===1?'고치기':'더 넣기')+'</button>':'')+'</li>'}
  main.innerHTML='<div class="wide">'+topbar()+'<div class="hello"><div><h1>시작하기</h1>'+
    (IOS&&!HOME&&st===1?'<p class="hint"><b>홈 화면에 먼저 추가</b><br>사파리에 적은 이름은 홈 화면 앱으로 옮겨지지 않아요. 사파리 공유 단추에서 ‘홈 화면에 추가’를 선택하세요.</p>':'')+'<ol class="gd">'+
    step(1,'팀 만들기',esc(S.dept||'이름 없는 팀'),'<p>공유하는 표 맨 위에 적힐 이름</p><form class="adder" data-f1><input type="text" id="g1" maxlength="20" placeholder="예: 사랑 청년부" aria-label="팀 이름" autocomplete="off" enterkeyhint="next"><button type="submit" class="btn">만들기</button></form>')+
    step(2,'구성원 넣기',n+'명','<p>한 줄에 한 명씩. 명단을 복사해서 붙여넣어도 돼요</p><textarea id="g2" aria-label="구성원 이름" placeholder="'+esc('10기\n김하늘\n이바다\n\n11기\n박가람')+'"></textarea><p class="note">‘10기’처럼 적은 줄 아래는 그 조로 들어가요</p><button type="button" class="btn" data-g2 disabled>이름을 적어 주세요</button>')+
    step(3,'체크 시작하기','','<p>이번 주 설교 갯수를 정하면 체크표가 나와요. 다 체크한 뒤 ‘마감’을 누르면 공유할 수 있어요</p><button type="button" class="btn" data-new>설교 갯수 정하기</button>')+
    '</ol><div class="go">'+(B.teams.length>1||n?'':'<button type="button" class="lnk" data-load>백업 불러오기</button>')+'<a class="lnk" href="?demo=30&amp;s=5">예시 화면 보기</a></div></div>'+blank()+'</div></div>';
  bind();on('[data-load]',restore);on('[data-new]',function(){setup()});on('[data-s1]',function(){editTeam(S)});on('[data-s2]',function(){go('people')});
  var f=$('[data-f1]',main),t=$('#g2'),b=$('[data-g2]',main),l=[];
  if(f)f.onsubmit=function(e){e.preventDefault();var i=$('#g1'),v=i.value.replace(/\s+/g,' ').trim();if(!v){i.focus();return}S.dept=v;save();guide(1)};
  if(t){t.oninput=function(){l=Q.parse(t.value,'');b.disabled=!l.length;b.textContent=l.length?l.length+'명 넣기':'이름을 적어 주세요'};b.onclick=function(){if(l.length){put(l);guide(1);toast(l.length+'명 추가')}}}
  if(foc){var e=t||$('[data-new]',main);if(e)e.focus({preventScroll:true});e=$('.gd .now',main);if(e&&e.scrollIntoView)e.scrollIntoView({block:'nearest'})}}
function check(){var w=now();
  if(!w){guide();return}
  var gs=Q.groups(w.people),chips='',old=view.tab==='past',t=Q.stats(w);
  if(gs.length>1)chips='<div class="chips" role="group" aria-label="조 고르기">'+chip('','전체')+gs.map(function(g){return chip('g'+g,g||'그 밖')}).join('')+'</div>';
  var wa=byDate(),wi=wa.indexOf(w);
  main.innerHTML='<div class="wide"><header class="hb">'+topbar(old,'',old?'<button type="button" class="icon" data-fl="-1" aria-label="앞 주"'+(wi<1?' disabled':'')+'>'+ic('back')+'</button><button type="button" class="icon" data-fl="1" aria-label="다음 주"'+(wi>wa.length-2?' disabled':'')+'>'+ic('next')+'</button>':'')+
    '<div class="week"><h1><button type="button" class="weekbtn" data-wk>'+esc(Q.range(w,true))+ic('down')+'</button></h1>'+(w.closed?'<span class="tag">마감</span>':'')+(w.closed&&w===last()&&!old?'<button type="button" class="btn soft sm" data-next>다음 주 시작</button>':'')+'</div>'+
    '<div id="sum"></div></header><div class="fl">'+chips+(!w.closed&&w.people.length>1&&w.ser.length>1&&!tipped()?'<p class="tip"><span>칸을 누른 채 옆으로 밀면 이어서 체크, 날짜를 누르면 모두 체크</span><button type="button" data-tipx>닫기</button></p>':'')+'</div><div class="sheet'+(w.closed?' lock':'')+'" id="grid"></div></div>';
  sum(w);grid(w);bind();on('[data-wk]',function(){weekMenu(w)});on('[data-next]',function(){setup(null,w)});on('[data-tipx]',tip);
  $$('[data-fl]',main).forEach(function(b){b.onclick=function(){var t=wa[wi+ +b.dataset.fl],s=st();if(!t)return;s={qc:1,tab:'past',wk:t.id,d:s.d};history.replaceState(s,'');show(s);var f=$('[data-fl="'+b.dataset.fl+'"]:not(:disabled)',main);if(f)f.focus({preventScroll:true})}});
  $$('.chip',main).forEach(function(b){b.onclick=function(){flt=b.dataset.f;$$('.chip',main).forEach(function(x){x.setAttribute('aria-pressed',x===b)});sum(w);grid(w)}});
  $$('[data-h]',main).forEach(function(b){b.onclick=function(){who=who===b.dataset.h?'':b.dataset.h;$$('[data-h]',main).forEach(function(x){x.setAttribute('aria-pressed',x.dataset.h===who)});grid(w)}})}
function byDate(){return S.weeks.slice().sort(function(x,y){return x.ser[0].d<y.ser[0].d?-1:1})}
var tipOff=0;function tipped(){try{return tipOff||(!DEMO&&localStorage.getItem('qtcheck-tip'))}catch(e){return tipOff}}
function tip(){var e=$('.tip',main);tipOff=1;if(!DEMO)try{localStorage.setItem('qtcheck-tip','1')}catch(x){}if(e)e.remove()}
function chip(v,l){return'<button type="button" class="chip" data-f="'+esc(v)+'" aria-pressed="'+(flt===v)+'">'+esc(l)+'</button>'}
/* 숫자를 누르면 그 사람들만 보여요. 조를 골랐으면 그 조의 숫자 */
function side(w){return flt?w.people.filter(function(m){return'g'+m.g===flt}):w.people}
function sum(w){var t=Q.stats(w,side(w)),e=$('#sum'),v=[T.pct(t.hit,t.max)||0,t.all,t.part,t.none];if(!e)return;
  if(e.firstChild){$$('.kpi b',e).forEach(function(b,i){b.firstChild.nodeValue=v[i]});$$('.bar i',e).forEach(function(x,i){x.style.flexGrow=v[i+1]});return}
  e.innerHTML='<div class="kpi" role="group" aria-label="낸 만큼 골라 보기"><div><span>제출률</span><b>'+v[0]+'<small>%</small></b></div>'+[['A','모두 냄'],['P','일부'],['N','안 냄']].map(function(a,i){return'<button type="button" data-h="'+a[0]+'" aria-pressed="'+(who===a[0])+'"><span>'+a[1]+'</span><b>'+v[i+1]+'<small>명</small></b></button>'}).join('')+'</div>'+bar(t)}

var gcols=0,gw=0,half=0;
function columns(w,n){var g=$('#grid'),W=g.clientWidth,cs=getComputedStyle(g);W-=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
  var min=Math.max(116+w.ser.length*40,300);gw=W;return Math.max(1,Math.min(4,Math.floor((W+24)/(min+24)),Math.ceil(n/8)))}
function pick(w){var n=w.ser.length;return Q.order(side(w)).filter(function(m){var k=who?Q.got(w,m.id):0;return!who||(who==='A'?k===n:who==='N'?!k:k>0&&k<n)})}
function grid(w){var g=$('#grid'),p=pick(w),hd=Q.heads(w),n=hd.length,by=Q.stats(w,side(w)).by,td=Q.iso(new Date()),dd={};w.ser.forEach(function(s){dd[s.id]=s.d});
  if(!p.length){gcols=0;g.innerHTML='<p class="note" style="padding:26px 0">'+(w.people.length?({A:'모두 낸 사람 없음',P:'일부만 낸 사람 없음',N:'안 낸 사람 없음'}[who]||'구성원 없음'):'구성원 없음. 구성원 화면에서 추가하면 표에 나옴')+'</p>';return}
  gcols=columns(w,p.length);var list=[],cur=null,any=w.people.some(function(m){return m.g});p.forEach(function(m){if(any&&m.g!==cur){cur=m.g;list.push({h:cur||'그 밖',g:cur})}list.push({m:m,g:m.g})});
  var parts=window.QS.split(list,gcols),nl=Math.max.apply(null,p.map(function(m){return m.n.length})),nw=n>6?(nl>3?74:62):(nl>3?88:72),tw=n>6?34:40,ns={};p.forEach(function(m){ns[m.g]=(ns[m.g]||0)+1});
  /* 설교가 많아 칸이 너무 좁아지면 한 사람을 두 줄로 */
  half=gw>0&&((gw-24*(gcols-1))/gcols-nw-tw-2)/n<30?Math.ceil(n/2):0;
  g.innerHTML=parts.map(function(a){return'<div class="tb'+(n>6?' s7':'')+(half?' two':'')+'" style="'+(nl>3?'--nw:'+nw+'px;':'')+(half?'--k2:'+100/half+'%':'')+'"><div class="hd"><span class="nm">이름</span><div class="cs">'+hd.map(function(h){return'<button type="button" data-s="'+h.id+'" class="'+(h.day==='주일'?'sun':'')+(dd[h.id]===td?' td':'')+'" aria-label="'+esc(h.name+' '+h.date)+(dd[h.id]===td?' 오늘':'')+'"><b>'+esc(h.name)+'</b><small>'+(n>6?h.num:h.date)+'</small><em>'+by[h.id]+'</em></button>'}).join('')+'</div><span class="tt">합계</span></div>'+
    a.map(function(r){return r.h!==undefined?'<div class="gp">'+esc(r.h)+'<small>'+ns[r.g]+'명</small>'+(who?'':'<em data-gr="'+esc(r.g)+'"></em>')+'</div>':'<div class="rw" data-p="'+r.m.id+'"><button type="button" class="nm">'+esc(r.m.n)+'</button><div class="cs">'+hd.map(function(h){return'<button type="button" class="c" data-c="'+h.id+'" aria-label="'+esc(r.m.n+' '+h.name+' '+h.date)+'"><i></i>'+TICK+'</button>'}).join('')+'</div><span class="tt"></span></div>'}).join('')+'</div>'}).join('');
  $$('.rw',g).forEach(function(r){row(w,r)});rates(w);var H=$('.hd',g);g.style.setProperty('--hh',H.offsetHeight+'px')}
function row(w,r){var pid=r.dataset.p,c=$$('.c',r),k=0,v=c.map(function(x){var o=Q.has(w,pid,x.dataset.c);if(o)k++;return o});
  c.forEach(function(x,i){x.className='c'+(v[i]?' on':'');x.setAttribute('aria-pressed',v[i])});$('.tt',r).textContent=k;r.className='rw'+(k?' any':'')+(k===c.length?' full':'')}
/* 조 이름 줄 오른쪽에는 그 조의 제출률 */
function rates(w){$$('[data-gr]',main).forEach(function(e){var t=Q.stats(w,w.people.filter(function(m){return m.g===e.dataset.gr}));e.textContent=(T.pct(t.hit,t.max)||0)+'%'})}
function counts(w){var by=Q.stats(w,side(w)).by;$$('.hd button',main).forEach(function(b){$('em',b).textContent=by[b.dataset.s]});rates(w);sum(w);action()}
/* 누른 채 옆으로 밀면 지나간 칸이 첫 칸과 같게 바뀌어요. 되돌아오면 원래대로 */
var drag=null,slid=0;
main.addEventListener('pointerdown',function(e){slid=0;var c=e.target.closest('.c'),w=now();if(!c||!w||w.closed||e.button||!e.isPrimary)return;var r=c.closest('.rw'),a=$$('.c',r),pid=r.dataset.p;
  drag={r:r,a:a,w:w,pid:pid,i:a.indexOf(c),x:e.clientX,id:e.pointerId,was:a.map(function(x){return Q.has(w,pid,x.dataset.c)}),on:0,last:-1}});
main.addEventListener('pointermove',function(e){var d=drag;if(!d||e.pointerId!==d.id)return;if(!d.on){if(Math.abs(e.clientX-d.x)<12)return;d.on=1;try{main.setPointerCapture(d.id)}catch(x){}}
  var h=-1,b=1e9;d.a.forEach(function(c,i){var q=c.getBoundingClientRect(),y=e.clientY<q.top?q.top-e.clientY:e.clientY>q.bottom?e.clientY-q.bottom:0,m=Math.abs(e.clientX-(q.left+q.right)/2)+(half?y*4:0);if(m<b){b=m;h=i}});if(h===d.last)return;d.last=h;
  var lo=Math.min(d.i,h),hi=Math.max(d.i,h);d.a.forEach(function(c,i){Q.set(d.w,d.pid,c.dataset.c,i>=lo&&i<=hi?!d.was[d.i]:d.was[i])});row(d.w,d.r);counts(d.w);buzz()});
function lift(e){var d=drag;drag=null;if(!d||!d.on)return;if(e.type==='pointercancel'){d.a.forEach(function(c,i){Q.set(d.w,d.pid,c.dataset.c,d.was[i])});row(d.w,d.r);counts(d.w);return}slid=Date.now();save();if($('.tip',main))tip()}
main.addEventListener('pointerup',lift);main.addEventListener('pointercancel',lift);
function buzz(){try{if(navigator.vibrate)navigator.vibrate(8)}catch(x){}}
main.addEventListener('click',function(e){if(slid&&Date.now()-slid<400){slid=0;return}var c=e.target.closest('.c,.nm,.hd button');if(!c||!main.contains(c)||!$('#grid'))return;var w=now();if(!w)return;
  if(w.closed){if(c.tagName==='BUTTON')toast('마감한 주','다시 열기',function(){reopen(w)});return}
  var r=c.closest('.rw');
  if(c.classList.contains('c')){var pid=r.dataset.p,sid=c.dataset.c;Q.set(w,pid,sid,!Q.has(w,pid,sid));row(w,r);counts(w);save();buzz()}
  else if(r)person(w,r.dataset.p);else if(c.dataset.s)sermon(w,c.dataset.s)});
function on(s,f){var e=$(s,main);if(e)e.onclick=f}
function bind(){on('[data-set]',settings);on('[data-tm]',teams);on('[data-back]',back)}
var rz;window.addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){var w=now(),g=$('#grid');if(w&&g&&gcols){var o=gw,c=columns(w,pick(w).length);if(c!==gcols||(w.ser.length>6&&gw!==o))grid(w)}},120)});

/* 여러 칸을 한 번에 바꾸고, 되돌리기를 줘요 */
function bulk(w,fn,msg){var was=JSON.stringify(w.on);fn();save();render();toast(msg,'되돌리기',function(){w.on=JSON.parse(was);save();render()})}
function menu(title,items){sheet({title:title,body:items.map(function(a,i){return'<button type="button" class="act'+(a[3]?' red':'')+'" data-i="'+i+'">'+ic(a[0])+'<span>'+esc(a[1])+'</span></button>'}).join(''),on:function(p){$$('[data-i]',p).forEach(function(b){b.onclick=function(){var a=items[+b.dataset.i];shut(a[2])}})}})}
function person(w,pid){var m=w.people.filter(function(x){return x.id===pid})[0];if(!m)return;menu(m.n+(m.g?', '+m.g:''),[
  ['check','모두 체크',function(){bulk(w,function(){w.ser.forEach(function(s){Q.set(w,pid,s.id,true)})},m.n+' 모두 체크')}],
  ['erase','체크 지우기',function(){bulk(w,function(){delete w.on[pid]},m.n+' 체크 지움')}],
  ['chart','지금까지 기록',function(){record(pid)}],
  ['edit','이름·조 고치기',function(){member(m)}]])}
function sermon(w,sid){var h=Q.heads(w).filter(function(x){return x.id===sid})[0],p=pick(w),all=flt||who?'보이는 '+p.length+'명':'모두';menu(h.name+' '+h.date,[
  ['check',all+' 체크',function(){bulk(w,function(){p.forEach(function(m){Q.set(w,m.id,sid,true)})},h.name+' '+p.length+'명 체크')}],
  ['erase',all+' 체크 지우기',function(){bulk(w,function(){p.forEach(function(m){Q.set(w,m.id,sid,false)})},h.name+' 체크 지움')}],
  ['cal','날짜·제목 바꾸기',function(){setup(w)}]])}
function weekMenu(w){var a=[];if(w.closed)a.push(['open','다시 열기',function(){reopen(w)}]);else a.push(['cal','설교 갯수·날짜 바꾸기',function(){setup(w)}]);
  if(w===last()&&S.members.length)a.push(['next','다음 주 시작',function(){setup(null,w)}]);
  a.push(['trash','이 주 지우기',function(){ask('이 주 지우기',esc(Q.range(w,true))+'의 체크가 모두 지워져요.','지우기',function(){var i=S.weeks.indexOf(w);S.weeks.splice(i,1);save();if(view.wk)back();else render();toast('지움','되돌리기',function(){S.weeks.splice(i,0,w);save();render()})},1)},1]);menu(Q.range(w,true),a)}
function reopen(w){w.closed=0;save();render();toast('다시 열림')}

/* ---------- 이번 주 설교 ---------- */
function setup(w,prev){var isNew=!w,base,ser,touched=!isNew;
  if(isNew){if(prev){ser=Q.follow(prev);touched=true}else ser=Q.preset(5,Q.weekStart())}else ser=w.ser.map(function(s){return{id:s.id,d:s.d,t:s.t}});
  function start(){return Q.weekStart(Q.day(ser[0].d))}
  function lost(s){return w?w.people.filter(function(m){return Q.has(w,m.id,s.id)}).length:0}
  sheet({title:isNew?(prev?'다음 주 설교':'이번 주 설교'):'설교 바꾸기',body:'<div class="wk"><button type="button" class="icon" data-m="-1" aria-label="앞 주" style="margin-left:-10px">'+ic('back')+'</button><b></b><button type="button" class="icon" data-m="1" aria-label="다음 주" style="margin-right:-10px">'+ic('next')+'</button></div><div class="step"><button type="button" data-n="-1" aria-label="줄이기">'+ic('minus')+'</button><b aria-live="polite"></b><button type="button" data-n="1" aria-label="늘리기">'+ic('plus')+'</button></div><div class="sers" style="margin-top:12px"></div>',
    foot:'<button type="button" class="btn" data-ok>'+(isNew?'체크 시작':'바꾸기')+'</button>',on:function(p){
    function draw(){Q.sortSer(ser);$('.wk b',p).textContent=Q.range({ser:ser},true);$('.step b',p).innerHTML=ser.length+'<small>개</small>';$('[data-n="-1"]',p).disabled=ser.length<2;$('[data-n="1"]',p).disabled=ser.length>=Q.MAX;
      $('.sers',p).innerHTML=ser.map(function(s,i){var d=Q.DAYS[Q.day(s.d).getDay()];return'<div class="ser" data-i="'+i+'"><span class="d'+(d==='주일'?' sun':'')+'">'+d+'</span><span class="dt"><b>'+(+s.d.slice(5,7))+'월 '+(+s.d.slice(8))+'일</b><input type="date" value="'+s.d+'" aria-label="'+(i+1)+'번째 설교 날짜" required></span><input type="text" maxlength="8" value="'+esc(s.t)+'" placeholder="제목" aria-label="'+(i+1)+'번째 설교 제목 (안 적어도 됨)"><button type="button" class="icon" data-rm aria-label="'+(i+1)+'번째 설교 빼기"'+(ser.length<2?' disabled':'')+'>'+ic('x')+'</button></div>'}).join('')}
    draw();
    p.addEventListener('click',function(e){if(e.target.type==='date'&&e.target.showPicker){try{e.target.showPicker()}catch(x){}return}var b=e.target.closest('button');if(!b)return;
      if(b.dataset.m){ser.forEach(function(s){s.d=Q.add(s.d,7*b.dataset.m)});draw()}
      else if(b.dataset.n){var n=ser.length+ +b.dataset.n;if(n<1||n>Q.MAX)return;
        if(!touched)ser=Q.preset(n,start());
        else if(n<ser.length)ser.splice(least(),1);
        else ser.push({id:Q.id(),d:room(),t:''});draw()}
      else if(b.hasAttribute('data-rm')){touched=true;ser.splice(+b.parentNode.dataset.i,1);draw()}
      else if(b.hasAttribute('data-ok'))done()});
    /* 줄일 때는 체크가 없는 뒤쪽부터, 늘릴 때는 비어 있는 날부터 */
    function least(){var b=ser.length-1,m=1e9;for(var i=ser.length-1;i>=0;i--){var l=lost(ser[i]);if(l<m){m=l;b=i}}return b}
    function room(){var a=start();for(var i=0;i<5;i++){var d=Q.add(a,i);if(!ser.some(function(s){return s.d===d}))return d}return ser[ser.length-1].d}
    p.addEventListener('change',function(e){var r=e.target.closest('.ser');if(!r)return;var s=ser[+r.dataset.i];touched=true;if(e.target.type==='date'){if(/^\d{4}-\d\d-\d\d$/.test(e.target.value)&&!isNaN(Q.day(e.target.value)))s.d=e.target.value;draw()}else s.t=e.target.value.trim()});
    p.addEventListener('input',function(e){if(e.target.type==='text'){ser[+e.target.closest('.ser').dataset.i].t=e.target.value.trim();touched=true}});
    function done(){Q.sortSer(ser);
      if(isNew){var nw={id:Q.id(),ser:ser,people:S.members.map(function(m){return{id:m.id,n:m.n,g:m.g}}),on:{},closed:0};shut(function(){S.weeks.push(nw);save();if(view.tab!=='check')go('check');else render();main.scrollTop=0});return}
      var gone=w.ser.filter(function(s){return!ser.some(function(x){return x.id===s.id})}),c=gone.reduce(function(a,s){return a+lost(s)},0);
      function apply(){w.ser=ser;gone.forEach(function(s){w.people.forEach(function(m){Q.set(w,m.id,s.id,false)})});save();render()}
      if(c)shut(function(){ask('체크한 설교 빼기','이 설교의 체크 '+c+'개도 같이 지워져요.','빼기',apply,1)});else shut(apply)}}})}

/* ---------- 마감과 공유 ---------- */
function names(w,f){return Q.order(w.people).filter(function(m){return f(Q.got(w,m.id))}).map(function(m){return m.n})}
function closing(w){var t=Q.stats(w),n=w.ser.length,no=names(w,function(k){return!k}),pt=names(w,function(k){return k&&k<n});
  sheet({title:'이번 주 마감',body:T.strip([{l:'제출률',v:T.pct(t.hit,t.max)||0,u:'%'},{l:'모두 냄',v:t.all,u:'명'},{l:'일부',v:t.part,u:'명'},{l:'안 냄',v:t.none,u:'명'}])+bar(t)+(no.length?'<p class="who"><b>안 냄</b>'+esc(no.join(', '))+'</p>':'')+(pt.length?'<p class="who"><b>일부 냄</b>'+esc(pt.join(', '))+'</p>':''),
    foot:'<button type="button" class="btn soft" data-n>취소</button><button type="button" class="btn" data-y>마감</button>',on:function(p){$('[data-n]',p).onclick=function(){shut()};$('[data-y]',p).onclick=function(){shut(function(){w.closed=Date.now();save();render();share(w)})}}})}
/* 체크 화면에서는 지난번에 고른 것을 그대로 골라 둬요 */
function share(w){var on={},a=[];try{a=JSON.parse(localStorage.getItem('qtcheck-share'))||[]}catch(e){}a.forEach(function(x){on[x]=1});picker({w:w.id,m:T.month(w),y:T.year(w),n:12,on:on,keep:1})}
var TOP=60;
/* 고른 것을 순서대로. 한 사람 기록은 고른 뒤에 만들어요 */
function chosen(z,o){var a=[];z.forEach(function(s){s.items.concat(s.people||[]).forEach(function(t){if(!o.on[t.id])return;if(t.who&&!t.m)t.m=T.personCard(S,t.who);if(t.w)a.push({w:t.w});else t.m.forEach(function(m){a.push({m:m})})})});return a}
function picker(o){var z=T.cards(S,o),p,dead=0,run=0;if(!z.length)return;
  if(!chosen(z,o).length)o.on.table=1;
  function tile(t,sn){return'<div class="pw"><button type="button" class="pt" data-i="'+esc(t.id)+'" aria-pressed="'+!!o.on[t.id]+'" aria-label="'+esc(sn+' '+t.l)+'"><span class="pv"><i class="ck">'+TICK+'</i>'+(t.m&&t.m.length>1?'<em>'+t.m.length+'장</em>':'')+'</span><b>'+esc(t.l)+'</b></button><span class="zw"><button type="button" data-z="'+esc(t.id)+'" aria-label="'+esc(sn+' '+t.l)+' 크게 보기"><i>'+ic('zoom')+'</i></button></span></div>'}
  function part(s){return'<section class="ps" data-s="'+s.k+'"><div class="ph"><h3>'+esc(s.t)+'</h3><button type="button" class="icon" data-mv="prev" aria-label="'+esc(s.t)+' 앞으로"'+(s.prev===null||s.prev===undefined?' disabled':'')+'>'+ic('back')+'</button><b>'+esc(s.v)+'</b><button type="button" class="icon" data-mv="next" aria-label="'+esc(s.t)+' 다음으로"'+(s.next===null||s.next===undefined?' disabled':'')+'>'+ic('next')+'</button></div><div class="pg">'+s.items.map(function(t){return tile(t,s.t)}).join('')+'</div>'+
    (s.people?'<h4>개인별 (전체 기간)</h4><div class="pp"><button type="button" class="chip" data-all aria-pressed="'+s.people.every(function(t){return o.on[t.id]})+'">모두</button>'+s.people.map(function(t){return'<button type="button" class="chip" data-i="'+t.id+'" aria-pressed="'+!!o.on[t.id]+'">'+esc(t.l)+'</button>'}).join('')+'</div>':'')+'</section>'}
  function count(){var n=chosen(z,o).length,b=$('[data-y]',p);b.disabled=$('[data-pv]',p).disabled=!n;b.textContent=n?n+'장 만들기':'선택 없음'}
  /* 작은 그림은 화면이 멈추지 않게 한 장씩 */
  function thumbs(){var me=++run,q=[];z.forEach(function(s){s.items.forEach(function(t){q.push(t)})});window.QS.fonts().then(function next(){if(dead||me!==run)return;var t=q.shift();if(!t)return;var v=$$('.pt',p).filter(function(b){return b.dataset.i===t.id})[0];
      if(v&&!$('canvas',v)){var c=t.w?window.QS.image(t.w,S.dept,.42):T.image(t.m[0],S.dept,.42);c.setAttribute('aria-hidden','true');$('.pv',v).appendChild(c)}setTimeout(next,0)})}
  function flip(id,v){if(v)o.on[id]=1;else delete o.on[id]}
  sheet({title:'공유 항목 선택',tall:1,wide:1,body:'<div class="pk">'+z.map(part).join('')+'</div>',foot:'<button type="button" class="btn soft slim" data-pv>미리보기</button><button type="button" class="btn" data-y></button>',off:function(){dead=1},on:function(el){p=el;count();thumbs();$('.in',p).scrollTop=o.top||0;
    p.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
      if(d.pv!==undefined)look(seen(chosen(z,o)));
      else if(d.z){var one={};one[d.z]=1;look(seen(chosen(z,{on:one})))}
      else if(d.i){flip(d.i,!o.on[d.i]);if(o.on[d.i]&&chosen(z,o).length>TOP){flip(d.i,0);toast('한 번에 '+TOP+'장까지');return}b.setAttribute('aria-pressed',!!o.on[d.i]);var al=$('[data-all]',p);if(al)al.setAttribute('aria-pressed',$$('.pp [data-i]',p).every(function(x){return o.on[x.dataset.i]}));count()}
      else if(d.all!==undefined){var all=$$('.pp [data-i]',p),to=!all.every(function(x){return o.on[x.dataset.i]});all.forEach(function(x){flip(x.dataset.i,to)});if(to&&chosen(z,o).length>TOP){all.forEach(function(x){flip(x.dataset.i,0)});to=false;toast('한 번에 '+TOP+'장까지')}all.concat(b).forEach(function(x){x.setAttribute('aria-pressed',to)});count()}
      else if(d.mv){var k=b.closest('.ps').dataset.s,s=z.filter(function(x){return x.k===k})[0];o[k==='n2'?'n':k]=s[d.mv];z=T.cards(S,o);
        z.forEach(function(x){var old=$('[data-s="'+x.k+'"]',p);if(x.k!==k&&!(x.k[0]==='n'&&k[0]==='n'))return;var t=document.createElement('div');t.innerHTML=part(x);old.parentNode.replaceChild(t.firstChild,old)});count();thumbs();
        var f=$('[data-s="'+k+'"] [data-mv="'+d.mv+'"]',p);if(f.disabled)f=$('[data-s="'+k+'"] [data-mv]:not(:disabled)',p);if(f)f.focus({preventScroll:true})}
      else if(d.y!==undefined){o.top=$('.in',p).scrollTop;if(o.keep&&!DEMO){var ids=[];z.forEach(function(x){x.items.forEach(function(t){if(o.on[t.id])ids.push(t.id)})});try{localStorage.setItem('qtcheck-share',JSON.stringify(ids))}catch(x){}}maker(chosen(z,o),function(){picker(o)})}})}})}
/* 고른 장을 그리는 방법과 파일 이름 */
function plan(list){var n=list.length,q=n>30?.6:n>8?.75:1;return list.map(function(x,i){var r;if(x.w)r=window.QS.sheet(x.w,S.dept,q);else r={name:T.base(x.m,S.dept),png:function(){return T.image(x.m,S.dept,2*q)},pdf:function(){return T.pages(x.m,S.dept,q)}};if(n>1)r.name=r.name.replace('QT-Check-List_','QT-Check-List_'+('0'+(i+1)).slice(-2)+'_')+(x.w?'_체크표':'');return r})}
var LOT=10;/* 안드로이드는 한 번에 파일 10개까지만 공유돼요 */
function maker(list,bk){var kind='png',got={},urls=[],dead=false,lot=0,p,jobs=plan(list),many=jobs.length>1,one=jobs[0].name,dep=S.dept,ts=seen(list);
  function link(b){var u=URL.createObjectURL(b);urls.push(u);return u}
  function mk(k){if(got[k])return got[k];function step(i,n){if(dead)return false;if(n>1&&kind===k){var t=$('.shot p',p);if(t)t.textContent='만드는 중 '+(i+1)+'/'+n}}
    return got[k]=(k==='png'?window.QS.pngs(jobs,step):window.QS.book(jobs,many?'QT-Check-List_'+(dep?T.clean(dep)+'_':'')+'모음_'+Q.iso(new Date()):one,(dep?dep+' ':'')+'QT Check List',step)).then(function(r){r.files.forEach(function(f){try{f.file=new File([f.blob],f.name,{type:f.type})}catch(e){}f.url=link(f.blob)});r.urls=k==='png'?r.files.map(function(f){return f.url}):r.shots.map(link);return got[k].r=r},function(e){got[k]=null;throw e})}
  function part(r){return r.files.slice(lot*LOT,lot*LOT+LOT)}
  function can(r){try{var a=part(r).map(function(f){return f.file});return!!(a.every(Boolean)&&navigator.canShare&&navigator.share&&navigator.canShare({files:a}))}catch(e){return false}}
  function word(r){var n=part(r).length,l=Math.ceil(r.files.length/LOT);return(kind==='pdf'?'PDF':'이미지'+(many?' '+n+'장':''))+' 공유'+(l>1?' ('+(lot+1)+'/'+l+')':'')}
  function paint(){var k=kind,box=$('.shot',p),s=$('[data-share]',p),d=$('[data-save]',p);$$('.seg button',p).forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===k)});
    var r=got[k]&&got[k].r;if(!r){box.className='shot';box.innerHTML='<p>만드는 중</p>';s.disabled=d.disabled=true;mk(k).then(function(){if(!dead&&kind===k)paint()},function(){if(!dead&&kind===k)box.innerHTML='<p>만들기 실패. 창을 닫고 다시 시도하세요.</p>'});return}
    box.className='shot'+(r.urls.length>1?' set':'');box.innerHTML=r.urls.map(function(u,i){return'<button type="button" data-l="'+i+'" aria-label="'+name(i)+' 크게 보기"><img src="'+u+'" loading="lazy" decoding="async" alt="'+name(i)+'"></button>'}).join('');$$('[data-l]',box).forEach(function(b){b.onclick=function(){look(r.urls.map(function(u,i){return{t:k==='png'?ts[i].t:'PDF '+(i+1)+'쪽',url:u}}),+b.dataset.l)}});foot(r);
    function name(i){return k==='png'?'공유할 이미지'+(many?' '+(i+1):''):'PDF '+(i+1)+'쪽'}}
  function foot(r){var s=$('[data-share]',p),d=$('[data-save]',p),ok=can(r),k=kind;d.disabled=s.disabled=false;s.hidden=!ok;s.style.display=ok?'':'none';/* 아이폰은 여러 장을 한 번에 내려받지 못해요. 공유 창의 '이미지 저장'을 써요 */var no=ok&&IOS&&r.files.length>1;d.style.display=no?'none':'';
    d.className='btn'+(ok?' soft slim':'');d.innerHTML=ic('save')+(ok?'저장':k==='png'?'이미지 '+(many?jobs.length+'장 ':'')+'저장':'PDF 저장');s.innerHTML=ic('share')+word(r)}
  function keep(r){r.files.forEach(function(f,i){setTimeout(function(){var a=document.createElement('a');a.href=f.url;a.download=f.name;document.body.appendChild(a);a.click();a.remove()},i*350)});toast(r.files[0].type==='image/png'?(many?'이미지 '+r.files.length+'장':'이미지')+' 저장됨':'PDF 저장됨')}
  sheet({title:'공유하기',tall:1,wide:many,back:bk,body:'<div class="seg" role="group" aria-label="모양"><button type="button" data-k="png">이미지</button><button type="button" data-k="pdf">PDF</button></div><div class="shot"></div>',foot:'<button type="button" class="btn soft slim" data-save disabled>'+ic('save')+'저장</button><button type="button" class="btn" data-share disabled>'+ic('share')+'공유</button>',
    off:function(){dead=true;setTimeout(function(){urls.forEach(function(u){URL.revokeObjectURL(u)})},60000)},
    on:function(el){p=el;$$('.seg button',p).forEach(function(b){b.onclick=function(){kind=b.dataset.k;lot=0;paint();$('.in',p).scrollTop=0}});
      $('[data-save]',p).onclick=function(){var r=got[kind]&&got[kind].r;if(r)keep(r)};
      /* 공유 창은 누른 그 순간에만 열려서, 파일은 미리 만들어 둬요 */
      $('[data-share]',p).onclick=function(){var r=got[kind]&&got[kind].r;if(!r)return;navigator.share({files:part(r).map(function(f){return f.file})}).then(function(){if(!dead&&r.files.length>LOT){lot=(lot+1)%Math.ceil(r.files.length/LOT);foot(r)}},function(e){if(e&&e.name==='AbortError')return;toast('공유 창을 열 수 없음','저장',function(){keep(r)})})};
      paint();if(!many&&got.png)got.png.then(function(){if(!dead)mk('pdf').catch(function(){})},function(){})}})}

/* ---------- 지난 주 ---------- */
function past(){var a=byDate().reverse(),yr=new Date().getFullYear(),h='',cur='';
  function mon(w){return w.ser[0].d.slice(0,7)}
  function rate(l){var c=l.filter(function(w){return w.closed}),x=0,y=0;c.forEach(function(w){var t=Q.stats(w);x+=t.hit;y+=t.max});return y?Math.round(x/y*100)+'%':''}
  a.forEach(function(w){var t=Q.stats(w),k=mon(w),y=+k.slice(0,4),l;if(k!==cur){cur=k;l=rate(a.filter(function(x){return mon(x)===k}));h+=(h?'</div>':'')+'<h2 class="mo">'+(y!==yr?y+'년 ':'')+(+k.slice(5))+'월'+(l?'<small>평균 '+l+'</small>':'')+'</h2><div class="list wks">'}
    h+='<button type="button" class="li wkl" data-w="'+w.id+'"><span><b>'+esc(Q.range(w,true))+(w.closed?'':'<u>체크 중</u>')+'</b><small>모두 냄 '+t.all+', 일부 '+t.part+', 안 냄 '+t.none+'</small></span>'+bar(t)+'<em>'+(T.pct(t.hit,t.max)||0)+'<i>%</i></em></button>'});
  main.innerHTML='<div class="wrap past"><header class="hb">'+topbar()+'<h1>지난 주</h1></header>'+(h?h+'</div>':'<p class="empty">기록 없음</p>')+'</div>';
  bind();$$('[data-w]',main).forEach(function(b){b.onclick=function(){if(last()&&b.dataset.w===last().id)go('check');else go('past',b.dataset.w)}})}

/* ---------- 통계 ---------- */
var sv,sm;function sv0(){sv={k:'now',w:null,m:null,y:null,n:12,sort:'top'};sm=null}sv0();
function stat(){var k=sv.k,wd=T.word(S),done=T.counted(S),h='',m=null,keep=main.scrollTop;
  m=k==='now'?T.now(S):k==='week'?T.week(S,sv.w||(done.length?done[done.length-1].id:null)):k==='month'?T.period(S,'month',sv.m):k==='year'?T.period(S,'year',sv.y):k==='group'?T.group(S,sv.n):T.persons(S,sv.n,sv.sort);sm=m;
  var spans='<div class="chips" role="group" aria-label="기간">'+[[4,'최근 4주'],[12,'최근 12주'],[0,'전체']].map(function(a){return'<button type="button" class="chip" data-n="'+a[0]+'" aria-pressed="'+(sv.n===a[0])+'">'+a[1]+'</button>'}).join('')+(k==='person'?'<i class="gap"></i>'+[['top','많이 낸 순'],['name','이름 순']].map(function(a){return'<button type="button" class="chip" data-o="'+a[0]+'" aria-pressed="'+(sv.sort===a[0])+'">'+a[1]+'</button>'}).join(''):'')+'</div>';
  if(!m)h='<p class="empty">'+'기록 없음. 마감한 주부터 집계'+'</p>';
  else if(k==='person')h='<div class="hero">'+spans+'</div><div class="list ppl">'+m.p.map(function(p){return'<button type="button" class="li" data-who="'+p.id+'"><span class="l"><b>'+esc(p.n)+'</b>'+(p.g?'<small>'+esc(p.g)+'</small>':'')+'</span><span class="trk"><i class="al" style="width:'+p.r+'%"></i></span><em>'+p.r+'%</em></button>'}).join('')+'</div>';
  else if(m.none)h='<div class="hero">'+spans+'</div><p class="empty">나뉜 '+wd+' 없음. 구성원 화면에서 '+wd+'를 나누면 표시</p>';
  else h=T.hero(m,k==='group'?function(s){return spans+'<strong class="ttl">'+esc(m.title)+s+'</strong>'}:k==='now'?null:function(s){return'<div class="per"><button type="button" class="icon" data-mv="prev" aria-label="앞으로"'+(m.prev?'':' disabled')+'>'+ic('back')+'</button><b>'+esc(m.title)+'</b><button type="button" class="icon" data-mv="next" aria-label="다음으로"'+(m.next?'':' disabled')+'>'+ic('next')+'</button>'+s+'</div>'})+'<div class="secs">'+T.secs(m.sec)+'</div>';
  main.innerHTML='<div class="stat"><h1 class="vh">통계</h1>'+topbar()+'<div class="seg" role="group" aria-label="통계 종류">'+[['now','한눈에'],['week','주간'],['month','월간'],['year','연간'],['group',wd],['person','개인']].map(function(a){return'<button type="button" data-k="'+a[0]+'" aria-pressed="'+(k===a[0])+'">'+a[1]+'</button>'}).join('')+'</div>'+h+'</div>';
  bind();main.scrollTop=keep;action();var sg=$('.seg [aria-pressed=true]',main),bx=sg&&sg.parentNode;if(bx&&bx.scrollWidth>bx.clientWidth)bx.scrollLeft=sg.offsetLeft-(bx.clientWidth-sg.offsetWidth)/2;var cb=$('.dots .cb',main);if(cb)cb.scrollLeft=cb.scrollWidth}
main.addEventListener('click',function(e){if(view.tab!=='stat')return;var b=e.target.closest('button');if(!b)return;var d=b.dataset,top=true;
  if(d.k)sv.k=d.k;else if(d.n)sv.n=+d.n;else if(d.o)sv.sort=d.o;
  else if(d.mv)sv[{week:'w',month:'m',year:'y'}[sv.k]]=sm[d.mv];
  else if(d.col){if(d.jump){sv.k=d.jump;sv[d.jump==='month'?'m':'w']=d.col}else{sv[sv.k==='week'?'w':'m']=d.col;top=false}}
  else if(d.go){sv.k='week';sv.w=d.go}else if(d.who){record(d.who);return}else if(d.k2)sv.k=d.k2;else if(d.tip){toast(d.tip);return}else return;
  if(top&&!d.mv&&!d.n&&!d.o)main.scrollTop=Math.min(main.scrollTop,$('.top',main).offsetHeight);stat();var a=d.mv?$('[data-mv="'+d.mv+'"]:not(:disabled)',main):d.k?$('[data-k="'+d.k+'"]',main):d.col&&!d.jump?$('[data-col="'+d.col+'"]',main):null;if(a)a.focus({preventScroll:true})});
function record(id){var p=T.person(S,id);sheet({title:p.n+(p.g?', '+p.g:''),tall:!p.none,body:p.none?'<p class="note">기록 없음. 마감한 주부터 집계</p>':'<div class="in1">'+T.hero(p)+'<div class="secs">'+T.secs([Object.assign({t:'낸 날',type:'cal'},p.cal)].concat(p.sec))+'</div></div>',foot:p.none?'':'<button type="button" class="btn" data-y>'+ic('share')+'기록 공유</button>',on:function(e){e.addEventListener('click',function(v){var b=v.target.closest('[data-tip]');if(b)toast(b.dataset.tip)});var c=$('.cb',e);if(c)c.scrollLeft=c.scrollWidth;var y=$('[data-y]',e);if(y)y.onclick=function(){maker(T.personCard(S,id).map(function(m){return{m:m}}),function(){record(id)})}}})}

/* ---------- 구성원: 바꾸면 아직 마감 안 한 주에도 바로 반영 ---------- */
function put(list){list.forEach(function(x){var m={id:Q.id(),n:x.n,g:x.g||''};S.members.push(m);open().forEach(function(w){w.people.push({id:m.id,n:m.n,g:m.g})})});save()}
function ph(){return lastG?esc(lastG)+'에 추가할 이름':'이름'}
function people(){var gs=Q.groups(S.members),cur=null,any=S.members.some(function(m){return m.g});
  main.innerHTML='<div class="wrap"><header class="hb">'+topbar()+'<h1>구성원'+(S.members.length?' '+S.members.length+'명':'')+'</h1><form class="adder"><input type="text" id="nm" maxlength="20" placeholder="'+ph()+'" aria-label="이름" autocomplete="off" autocapitalize="off" enterkeyhint="done"><button type="submit" class="btn">추가</button></form>'+
    '<div class="chips" role="group" aria-label="추가할 조">'+(any?gs.filter(Boolean).map(function(g){return'<button type="button" class="chip" data-g="'+esc(g)+'" aria-pressed="'+(lastG===g)+'">'+esc(g)+'</button>'}).join(''):'')+'<button type="button" class="chip" data-g2>+ 조 만들기</button><button type="button" class="chip" data-many>여러 명 한 번에</button></div></header>'+
    gs.map(function(g){var p=Q.order(S.members).filter(function(m){return m.g===g});return'<section class="pgp">'+(any?'<div class="gp">'+esc(g||'그 밖')+'<small>'+p.length+'명</small></div>':'')+'<div class="nmg'+(any?'':' top')+'">'+p.map(function(m){return'<button type="button" class="li p" data-m="'+m.id+'"><b>'+esc(m.n)+'</b></button>'}).join('')+'</div></section>'}).join('')+
    (S.members.length&&!last()?'<div class="end"><button type="button" class="btn" data-go>이번 주 체크 시작</button></div>':'')+'</div>';
  bind();on('[data-go]',function(){setup()});
  $('.adder',main).onsubmit=function(e){e.preventDefault();var i=$('#nm'),v=i.value.replace(/\s+/g,' ').trim();if(!v){i.focus();return}
    var a=Q.parse(v,lastG);if(!a.length)return;var dup=a.length===1&&S.members.some(function(m){return m.n===a[0].n});put(a);people();$('#nm').focus();toast(dup?'같은 이름 있음. 둘 다 추가':a.length>1?a.length+'명 추가':a[0].n+' 추가')};
  $$('[data-g]',main).forEach(function(b){b.onclick=function(){lastG=lastG===b.dataset.g?'':b.dataset.g;$$('[data-g]',main).forEach(function(x){x.setAttribute('aria-pressed',x.dataset.g===lastG)});$('#nm').placeholder=lastG?lastG+'에 추가할 이름':'이름'}});
  on('[data-g2]',function(){sheet({title:'조 만들기',body:'<input type="text" id="gn" maxlength="10" placeholder="10기, 1조, 사랑셀" aria-label="조 이름" data-focus autocomplete="off"><p class="note">다음에 추가하는 이름부터 이 조로 들어가요.</p>',foot:'<button type="button" class="btn" data-y>만들기</button>',on:function(p){function ok(){var v=$('#gn').value.trim();if(!v)return;lastG=v;shut(function(){people();if(!$$('[data-g]',main).some(function(b){return b.dataset.g===v})){var c=$('.chips',main),b=document.createElement('button');b.type='button';b.className='chip';b.textContent=v;b.dataset.g=v;b.setAttribute('aria-pressed','true');c.insertBefore(b,c.firstChild);b.onclick=function(){lastG='';people()}}$('#nm').placeholder=v+'에 추가할 이름';$('#nm').focus()})}$('[data-y]',p).onclick=ok;$('#gn').onkeydown=function(e){if(e.key==='Enter'&&!e.isComposing)ok()}}})});
  on('[data-many]',many);
  $$('[data-m]',main).forEach(function(b){b.onclick=function(){member(S.members.filter(function(m){return m.id===b.dataset.m})[0])}})}
function many(){sheet({title:'여러 명 한 번에',body:'<textarea id="ta" data-focus aria-label="이름들" placeholder="'+esc('10기\n이름\n이름\n\n11기\n이름')+'"></textarea><p class="note" id="tn">한 줄에 한 명. ‘10기’처럼 적은 줄 아래는 그 조로 들어가요.</p>',foot:'<button type="button" class="btn" data-y disabled>추가</button>',on:function(p){var t=$('#ta'),b=$('[data-y]',p),a=[];
  t.oninput=function(){a=Q.parse(t.value,lastG);b.disabled=!a.length;b.textContent=a.length?a.length+'명 추가':'추가'};
  b.onclick=function(){var ex={};S.members.forEach(function(m){ex[m.g+'|'+m.n]=1});var f=a.filter(function(x){return!ex[x.g+'|'+x.n]}),s=a.length-f.length;shut(function(){put(f);render();toast(f.length+'명 추가'+(s?', 중복 '+s+'명 제외':''))})}}})}
function member(m){if(!m)return;var gs=Q.groups(S.members).filter(Boolean),live=S.members.some(function(x){return x.id===m.id});
  sheet({title:'이름·조',body:'<label class="lab" for="mn">이름</label><input type="text" id="mn" maxlength="20" value="'+esc(m.n)+'" autocomplete="off"><label class="lab" for="mg">조</label><input type="text" id="mg" maxlength="10" value="'+esc(m.g)+'" placeholder="없으면 비움" autocomplete="off">'+(gs.length?'<div class="chips" style="margin:10px -22px 0;padding:0 22px">'+gs.map(function(g){return'<button type="button" class="chip" data-q="'+esc(g)+'">'+esc(g)+'</button>'}).join('')+'</div>':''),
    foot:(live?'<button type="button" class="btn red slim" data-d>빼기</button>':'')+'<button type="button" class="btn" data-y>저장</button>',on:function(p){
    $$('[data-q]',p).forEach(function(b){b.onclick=function(){$('#mg').value=b.dataset.q}});
    $('[data-y]',p).onclick=function(){var n=$('#mn').value.replace(/\s+/g,' ').trim(),g=$('#mg').value.trim();if(!n){$('#mn').focus();return}shut(function(){S.members.concat.apply(S.members,open().map(function(w){return w.people})).forEach(function(x){if(x.id===m.id){x.n=n;x.g=g}});save();render()})};
    var d=$('[data-d]',p);if(d)d.onclick=function(){shut(function(){var was=JSON.stringify([S.members,S.weeks]);S.members=S.members.filter(function(x){return x.id!==m.id});open().forEach(function(w){w.people=w.people.filter(function(x){return x.id!==m.id});delete w.on[m.id]});save();render();toast(m.n+' 뺌. 마감한 주 기록은 유지','되돌리기',function(){var o=JSON.parse(was);S.members=o[0];S.weeks=o[1];save();render()})})}}})}

/* ---------- 팀: 구성원, 체크, 통계가 팀마다 따로 ---------- */
function use(t,msg){S=t;B.cur=t.id;flt=who='';lastG='';sv0();hush();save();if(view.wk)go('check');else{render();main.scrollTop=0}if(msg)toast(msg)}
function state(t){var w=t.weeks[t.weeks.length-1],n=t.members.length;return(n?'구성원 '+n+'명':'구성원 없음')+(w?w.closed?', 마감':', 체크 중':'')}
function teams(){sheet({title:'팀',body:'<div class="list tms">'+B.teams.map(function(t){var on=t===S;return'<div class="tm"><button type="button" class="li" data-u="'+t.id+'"'+(on?' aria-current="true"':'')+'><span><b>'+esc(title(t))+'</b><small>'+state(t)+'</small></span>'+(on?ic('check'):'')+'</button><button type="button" class="icon" data-e="'+t.id+'" aria-label="'+esc(title(t))+' 고치기">'+ic('edit')+'</button></div>'}).join('')+'</div>',
  foot:'<button type="button" class="btn" data-y>'+ic('plus')+'팀 만들기</button>',on:function(p){function of(id){return B.teams.filter(function(t){return t.id===id})[0]}
    $$('[data-u]',p).forEach(function(b){b.onclick=function(){var t=of(b.dataset.u);shut(function(){if(t!==S)use(t)})}});
    $$('[data-e]',p).forEach(function(b){b.onclick=function(){editTeam(of(b.dataset.e))}});
    $('[data-y]',p).onclick=function(){editTeam()}}})}
function editTeam(t){sheet({title:t?'팀 고치기':'팀 만들기',body:'<label class="lab" for="tn2">팀 이름</label><input type="text" id="tn2" maxlength="20" value="'+esc(t?t.dept:'')+'" placeholder="공유하는 표에 표시" data-focus autocomplete="off">'+(t?'':'<p class="note">구성원, 체크, 통계는 팀마다 따로 저장</p>'),
  foot:(t&&B.teams.length>1?'<button type="button" class="btn red slim" data-d>지우기</button>':'')+'<button type="button" class="btn" data-y>'+(t?'저장':'만들기')+'</button>',on:function(p){var i=$('#tn2',p);
    function ok(){var v=i.value.replace(/\s+/g,' ').trim();if(!v){i.focus();return}
      shut(function(){if(t){t.dept=v;save();render()}else{/* 아무것도 안 적은 이름 없는 팀이 있으면 그 팀에 이름을 붙여요 */t=B.teams.filter(function(x){return!x.dept&&!x.members.length&&!x.weeks.length})[0];if(t)t.dept=v;else{t=Q.blank(v);B.teams.push(t)}use(t);if(!view.wk&&view.tab!=='people')go('check')}})}
    $('[data-y]',p).onclick=ok;i.onkeydown=function(e){if(e.key==='Enter'&&!e.isComposing)ok()};
    var d=$('[data-d]',p);if(d)d.onclick=function(){shut(function(){ask('팀 지우기',esc(title(t))+'의 구성원 '+t.members.length+'명과 '+t.weeks.length+'주의 체크가 모두 지워져요.','지우기',function(){var n=B.teams.indexOf(t),was=S;B.teams.splice(n,1);Q.forget();use(t===S?B.teams[Math.max(0,n-1)]:S);toast(title(t)+' 지움','되돌리기',function(){B.teams.splice(n,0,t);use(was)})},1)})}}})}

/* ---------- 설정 ---------- */
function theme(){try{return localStorage.getItem('qtcheck-theme')||''}catch(e){return''}}
function paintTheme(){var t=theme(),r=document.documentElement;if(t)r.setAttribute('data-theme',t);else r.removeAttribute('data-theme');tint()}
function settings(){var bk=B.backupAt?new Date(B.backupAt):null,many=B.teams.length>1;sheet({title:'설정',body:'<label class="lab" for="dp">팀 이름</label><input type="text" id="dp" maxlength="20" value="'+esc(S.dept)+'" placeholder="공유하는 표에 표시" autocomplete="off"><span class="lab">화면</span><div class="seg" role="group" aria-label="화면">'+[['','기기 따라'],['light','밝게'],['dark','어둡게']].map(function(a){return'<button type="button" data-t="'+a[0]+'" aria-pressed="'+(theme()===a[0])+'">'+a[1]+'</button>'}).join('')+'</div><span class="lab">백업</span><button type="button" class="act" data-b>'+ic('save')+'<span>'+(many?'모든 팀 ':'')+'백업 파일 만들기</span><small>'+(bk?(bk.getMonth()+1)+'.'+bk.getDate()+'에 만듦':'')+'</small></button><button type="button" class="act" data-r>'+ic('file')+'<span>백업 불러오기</span></button><button type="button" class="act red" data-z>'+ic('trash')+'<span>모두 지우기</span></button><p class="note">기록은 이 기기에만 저장. 기기를 바꾸기 전에 백업 파일 필요</p><p class="note">QT Check List '+VER+'</p>',
  off:function(){var v=$('#dp')?$('#dp').value.trim():S.dept;if(v!==S.dept){S.dept=v;save()}setTimeout(function(){var e=$('.dept',main);if(e)e.innerHTML=label()},0)},on:function(p){
  $$('[data-t]',p).forEach(function(b){b.onclick=function(){try{b.dataset.t?localStorage.setItem('qtcheck-theme',b.dataset.t):localStorage.removeItem('qtcheck-theme')}catch(e){}paintTheme();$$('[data-t]',p).forEach(function(x){x.setAttribute('aria-pressed',x===b)})}});
  $('[data-b]',p).onclick=function(){S.dept=$('#dp').value.trim();B.backupAt=Date.now();save();var o=JSON.parse(JSON.stringify(B));o.app='qt-check-list';var name='QT-Check-List_백업_'+Q.iso(new Date())+'.json',b=new Blob([JSON.stringify(o,null,1)],{type:'application/json'}),f=null;try{f=new File([b],name,{type:'application/json'})}catch(e){}
    function dl(){var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000);toast('백업 파일 저장됨')}
    var ok=false;try{ok=IOS&&f&&navigator.canShare&&navigator.canShare({files:[f]})}catch(e){}
    if(ok)navigator.share({files:[f]}).catch(function(e){if(!e||e.name!=='AbortError')dl()});else dl()};
  $('[data-r]',p).onclick=function(){restore()};
  $('[data-z]',p).onclick=function(){shut(function(){ask('모두 지우기',(many?'팀 '+B.teams.length+'개의 ':'')+'구성원과 지난 기록이 모두 지워지고 되돌릴 수 없어요.','모두 지우기',function(){B=Q.book();Q.forget();use(Q.current(B));if(view.tab!=='check')go('check');toast('모두 지움')},1)})}}})}
function restore(){var i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.style.display='none';document.body.appendChild(i);i.onchange=function(){var f=i.files&&i.files[0];i.remove();if(!f)return;var r=new FileReader();r.onload=function(){var o=null;try{o=Q.clean(JSON.parse(r.result))}catch(e){}
  if(!o){toast('이 앱의 백업 파일이 아님');return}
  function put(){B=o;use(Q.current(B),'불러오기 완료')}
  function sum(b){var n=b.teams.length,m=0,k=0;b.teams.forEach(function(t){m+=t.members.length;k+=t.weeks.length});return(n>1?'팀 '+n+'개, ':'')+'구성원 '+m+'명, '+k+'주'}
  shut(function(){if(B.teams.length>1||S.members.length||S.weeks.length)ask('백업으로 바꾸기','백업: '+sum(o)+'<br>지금 기기: '+sum(B)+' (지워짐)','바꾸기',put,1);else put()})};r.readAsText(f)};i.click()}

/* ---------- 시작 ---------- */
$$('[data-tab]',nav).forEach(function(b){b.onclick=function(){hush();go(b.dataset.tab)}});
/* 세종월드교회 앱 모음에서 열었을 때만 왼쪽 위에 '앱 모음' 돌아가기. 앱 모음 안 화면으로 열리면 위에 이미 있어서 안 보여요 */
var HUB=0;try{var fu=new URL(location.href);if(fu.searchParams.get('from')==='sejong'){sessionStorage.setItem('sejong-from','1');fu.searchParams.delete('from');history.replaceState(history.state,'',fu.pathname+fu.search+fu.hash)}HUB=sessionStorage.getItem('sejong-from')==='1'&&window.self===window.top}catch(e){}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.hub');if(a){e.preventDefault();location.replace(a.href)}});
var u=new URLSearchParams(location.search),dn=parseInt(u.get('demo'),10);
function boot(b){B=b;S=Q.current(b);var k=st();if(!history.state||!history.state.qc||history.state.pop)history.replaceState({qc:1,tab:'check',wk:null,d:0},'');k=st();view={tab:k.tab,wk:k.wk&&week(k.wk)?k.wk:null};paintTheme();render()}
if(u.has('demo')){DEMO=1;var tn=Math.max(1,Math.min(12,parseInt(u.get('t'),10)||1)),ts=[];for(var ti=0;ti<tn;ti++){var de=Q.demo(Math.max(1,Math.min(200,(dn||30)-ti*3)),Math.max(1,Math.min(10,parseInt(u.get('s'),10)||5)),ti?ti%2:u.has('closed'),Math.min(120,parseInt(u.get('w'),10)||3));if(ti)de.dept='예시 '+(ti+1)+'팀';ts.push(de)}boot(Q.book(ts))}
else Q.load().then(function(b){boot(b);if(S.members.length&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){})});
/* 다른 창에서 바꾼 것 */
window.addEventListener('storage',function(e){if(DEMO||e.key!==Q.KEY||!e.newValue||pop)return;try{var c=Q.clean(JSON.parse(e.newValue)),was=S.id;if(c){B=c;S=c.teams.filter(function(t){return t.id===was})[0]||Q.current(c);B.cur=S.id;hush();render()}}catch(x){}});
if(window.matchMedia)try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',paintTheme)}catch(e){}
if('serviceWorker'in navigator&&!DEMO)window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').then(function(){return navigator.serviceWorker.ready}).then(function(r){if(r.active)r.active.postMessage('fill')}).catch(function(){})});
})();
