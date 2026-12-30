/* 통계 화면 조각. stats.js가 만든 내용을 html로. 공유하는 그림(card.js)과 같은 모양이에요 */
(function(){
'use strict';
var T=window.QT,P=window.QS.pen;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
/* 선을 기수마다 하나씩 그을 때만 색을 나눠요. css의 --g0…--g7 */
function dy(g){var i=P.di(g);return'--g:var('+(i<0?'--KS':'--g'+i)+')'}
function delta(d){return!d?'<i></i>':'<i>'+(d>0?'+':'−')+Math.abs(d)+'</i>'}

/* ---------- 맨 위: 제목과 요약 줄 ---------- */
/* 요약 줄의 네 칸. 공유하는 그림도 같은 것을 써요 */
function kpi(m){var o=[{l:'제출률',v:String(m.rate||0),u:'%'},{l:'낸 큐티',v:T.num(m.hit),u:m.max>9999?'편':'/'+T.num(m.max)}],p=m.ppl;
  if(!p)return o.concat([{l:'연속 제출',v:String(m.now),u:'주'},{l:'모두 낸 주',v:String(m.fw),u:'주'}]);
  return o.concat([{l:'모두 냄',v:String(p.filter(function(x){return x.v>=1}).length),u:'명'},{l:'안 냄',v:String(p.filter(function(x){return!x.v}).length),u:'명'}])}
function strip(o){return'<div class="kpi'+(o.some(function(x){return(x.v+x.u).length>8})?' lg':'')+'">'+o.map(function(x){return'<div><span>'+esc(x.l)+'</span><b>'+esc(x.v)+'<small>'+esc(x.u)+'</small></b></div>'}).join('')+'</div>'}
function hero(m,nav){var s=m.diff?'<small>'+esc(m.diff)+'</small>':'';return'<div class="hero">'+(nav?nav(s):'<strong class="ttl">'+esc(m.title||m.n||'')+s+'</strong>')+strip(kpi(m))+'</div>'}

/* ---------- 그래프 ---------- */
/* 주가 적으면 낮게 그려서 휑하지 않게 */
function tall(n){return n<4?64:n<7?88:120}
function trim(c){while(c.length>4&&c[0].v===null)c=c.slice(1);return c}
function cols(s){var c=trim(s.c),n=c.length,cut=s.c.length-n,on=-1,vs=c.filter(function(x){return x.v!==null}).map(function(x){return x.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.2),mid=(lo+hi)/2,low=10,Y=function(v){return low+((v-mid)/sp+.5)*(90-low)},path='',pen=0;
  c.forEach(function(x,i){if(x.on)on=i});if(on<0)c.forEach(function(x,i){if(x.v!==null&&x.v===hi&&hi>0)on=i});
  function v(i){return c[i]&&c[i].v!==null?c[i].v:null}
  function dip(i){return i!==on&&v(i)!==null&&v(i-1)!==null&&v(i+1)!==null&&v(i-1)>v(i)&&v(i+1)>v(i)}
  /* 숫자를 점 아래에 적는 날이 있으면, 날짜와 겹치지 않게 바닥을 띄워요 */
  if(c.some(function(x,i){return dip(i)}))low=24/tall(n)*100;
  c.forEach(function(x,i){if(x.v===null){pen=0;return}path+=(pen?'L':'M')+((i+.5)/n*100).toFixed(2)+' '+(100-Y(x.v)).toFixed(2);pen=1});
  return'<div class="cols'+(n>8?' many':'')+'" style="--h:'+tall(n)+'px"><div class="ln"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+(s.avg?'<path class="av" d="M.6 '+(100-Y(s.avg.v)).toFixed(2)+'H99.4"/>':'')+'<path d="'+path+'"/></svg>'+c.map(function(x,i){
    var t=x.tip+' '+(x.v===null?'기록 없음':x.r+'%')+(x.open?', 체크 중':'');
    return'<button type="button" class="'+(i===on?'on':'')+(x.open?' open':'')+(dip(i)?' lo':'')+(s.jump!=='month'&&(on-i)%2?' odd':'')+'" data-col="'+esc(x.key)+'"'+(s.jump?' data-jump="'+s.jump+'"':'')+(x.v===null?' disabled':'')+' aria-label="'+esc(t)+'"'+(x.on?' aria-current="true"':'')+'><span>'+(x.v===null?'':'<i style="bottom:'+Y(x.v).toFixed(1)+'%"></i><em style="bottom:'+Y(x.v).toFixed(1)+'%">'+x.r+'</em>')+'</span><small>'+esc(x.l)+'</small></button>'}).join('')+'</div>'}

/* 가장 높은 막대 하나둘만 진하게. 보이는 숫자로 견줘요 */
function peak(r){var hi=0,k=0,i;for(i=0;i<r.length;i++)hi=Math.max(hi,Math.round(r[i].v*100));for(i=0;i<r.length;i++)if(Math.round(r[i].v*100)===hi)k++;return k===r.length||k>2?0:hi}
function kind(s){return s.type==='rows'&&!s.two&&s.r.length<8&&s.r[0].g===undefined&&s.r.every(function(q){return q.l.length<5})?'posts':s.type}
function posts(s){var hi=peak(s.r),mx=Math.max.apply(null,s.r.map(function(r){return r.v}))||1;return'<div class="posts'+(s.r.length>5?' tw':'')+'">'+s.r.map(function(r){var on=!hi||Math.round(r.v*100)>=hi;return'<div class="po'+(on?' on':'')+'"><span><em>'+esc(r.r)+'</em><i style="height:'+Math.max(2,r.v/mx*74).toFixed(1)+'px"></i></span><small class="'+(r.sun?'sun':'')+'">'+esc(r.l)+(r.s?' <i>'+esc(r.s)+'</i>':'')+'</small></div>'}).join('')+'</div>'}
/* 이름, 막대, 값 */
function line(o){return'<span class="l">'+esc(o.l)+(o.s?'<small>'+esc(o.s)+'</small>':'')+'</span><span class="trk"><i style="width:'+(o.v*100).toFixed(1)+'%"></i></span><span class="v">'+esc(o.r)+(o.d===undefined?'':delta(o.d))+'</span>'}
function rows(s){var hi=peak(s.r),dl=s.r.some(function(r){return r.d}),lw=Math.max.apply(null,s.r.map(function(r){return r.l.length*(/[가-힣]/.test(r.l)?13:8)+(r.s?r.s.length*9+8:0)}));return'<div class="rows"'+(lw>84?' style="--lw:'+Math.min(156,lw+6)+'px"':'')+'>'+s.r.map(function(r){var c='r'+(!hi||Math.round(r.v*100)>=hi?' hi':''),h=line({l:r.l,s:r.s,v:r.v,r:r.r,d:dl?r.d||0:undefined});
    return r.go||r.id?'<button type="button" class="'+c+'"'+(r.go?' data-go="'+r.go+'"':' data-who="'+r.id+'"')+'>'+h+'</button>':'<div class="'+c+'">'+h+'</div>'}).join('')+more(s.more)+'</div>'}
function more(n){return n?'<p class="more">그 외 '+n+'명</p>':''}
/* 얼마나 냈는지: 묶음마다 몇 명 */
function units(s){var all=s.b.reduce(function(a,b){return a+b.p.length},0)||1,hi=Math.max.apply(null,s.b.map(function(b){return b.p.length}));return'<div class="rows">'+s.b.map(function(b){var n=b.p.length;return'<button type="button" class="r'+(n===hi?' hi':'')+(n?'':' z')+'" data-tip="'+esc(b.l+': '+(n?b.p.slice(0,12).map(function(p){return p.n}).join(', ')+(n>12?' 외 '+(n-12)+'명':''):'없음'))+'">'+line({l:b.l,v:n/all,r:n+'명'})+'</button>'}).join('')+'</div>'}
/* 묶음 이름 아래에 사람 이름만 */
function runs(s){return'<div class="runs">'+s.g.map(function(g){return'<h3>'+esc(g.l)+'<small>'+g.p.length+'명</small></h3><p>'+g.p.map(function(p){return'<button type="button" data-who="'+p.id+'">'+esc(p.n)+'</button>'}).join('')+'</p>'}).join('')+more(s.more)+'</div>'}
function diff(s){return'<div class="sm df">'+s.r.map(function(r){return'<button type="button" data-who="'+r.id+'"><b>'+esc(r.l)+(r.g?'<small>'+esc(r.g)+'</small>':'')+'</b><b>'+(r.b>=r.a?'+':'−')+Math.abs(r.b-r.a)+'%p<small>'+r.a+' → '+r.b+'%</small></b></button>'}).join('')+'</div>'+more(s.more)}
function says(s){return'<div class="sm">'+s.i.map(function(x){var h='<span>'+esc(x.l)+'</span><b>'+esc(x.v)+(x.s?'<small>'+esc(x.s)+'</small>':'')+'</b>';return x.who?'<button type="button" data-who="'+x.who+'">'+h+'</button>':x.k?'<button type="button" data-k2="'+x.k+'">'+h+'</button>':'<div>'+h+'</div>'}).join('')+'</div>'}
function facts(s){return says({i:s.r.map(function(r){return{l:r.l,v:r.r,s:r.s}})})}
function care(s){return'<div class="care">'+s.r.slice(0,8).map(function(r){return'<button type="button" data-who="'+r.id+'"><b>'+esc(r.l)+(r.g?'<small>'+esc(r.g)+'</small>':'')+'</b><span>'+esc(r.s)+'</span></button>'}).join('')+more(s.r.length>8?s.r.length-8:0)+'<p class="priv">공유 이미지에는 안 나옴</p></div>'}
function names(s){return'<p class="nms">'+s.n.map(function(n){return'<span>'+esc(n)+'</span>'}).join('')+'</p>'}

function lines(s){var n=s.cols.length,H=Math.max(tall(n)+24,s.s.length*19),all=[];s.s.forEach(function(x){x.v.forEach(function(v){if(v!==null)all.push(v)})});var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),sp=Math.max(hi-lo,.2),Y=function(v){return 96-(v-lo)/sp*92};
  var end=s.s.map(function(x,i){var v=null;x.v.forEach(function(z){if(z!==null)v=z});return{i:i,y:Y(v===null?lo:v),v:v}}).sort(function(a,b){return a.y-b.y}),gap=1900/H;end.forEach(function(e,i){if(i&&e.y<end[i-1].y+gap)e.y=end[i-1].y+gap});var over=end.length?end[end.length-1].y-100:0;if(over>0)for(var k=end.length-1;k>=0;k--){end[k].y-=over;if(k&&end[k].y>=end[k-1].y+gap)break;over=k?end[k-1].y+gap-end[k].y:0}
  return'<div class="lns" style="--h:'+H+'px"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+s.s.map(function(x){var d='',pen=0;x.v.forEach(function(v,i){if(v===null){pen=0;return}d+=(pen?'L':'M')+(n<2?50:i/(n-1)*100).toFixed(2)+' '+Y(v).toFixed(2);pen=1});return'<path class="'+(x.avg?'avg':'')+'" style="'+(x.avg?'':dy(x.g))+'" d="'+d+'"/>'}).join('')+'</svg><p>'+s.cols.map(function(c,i){return'<small'+((n-1-i)%(n>8?3:n>5?2:1)?' class="odd"':'')+'>'+esc(c)+'</small>'}).join('')+'</p></div><ul>'+end.map(function(e){var x=s.s[e.i];return'<li class="'+(x.avg?'avg':'')+'" style="top:'+e.y.toFixed(1)+'%;'+(x.avg?'':dy(x.g))+'"><i></i><span>'+esc(x.l)+'</span><b>'+(e.v===null?'':Math.round(e.v*100)+'%')+'</b></li>'}).join('')+'</ul></div>'}

/* 칸의 진하기는 다섯 단계. 숫자가 있는 표는 그 표 안에서 견주어 차이가 보이게 */
var STEP=[.1,.3,.5,.76,1];
function shade(v){return v<=0?STEP[0]:v>=1?STEP[4]:STEP[1+Math.min(2,Math.floor(v*3))]}
function scale(rows,num){if(!num)return shade;var lo=1,hi=0;rows.forEach(function(r){(r.c||[]).forEach(function(c){if(!c)return;var v=c.r===undefined?c.v:c.r/100;if(v<lo)lo=v;if(v>hi)hi=v})});var sp=Math.max(hi-lo,.2);return function(v){return v<=0?STEP[0]:STEP[Math.max(0,4-Math.floor((hi-v)/sp*4.99))]}}
function cell(a,txt,tip){return'<button type="button" class="h'+(a>.9?' dk':'')+(a>.7?' dn':'')+'" style="--a:'+a+'" data-tip="'+esc(tip)+'" aria-label="'+esc(tip)+'">'+(txt===null?'':'<span>'+txt+'</span>')+'</button>'}
function heat(s){var n=s.cols.length,f=scale(s.rows,s.num);return'<div class="heat'+(s.num?' num':'')+(n>8?' many':'')+'"><div class="hr hh"><span></span>'+s.cols.map(function(c,i){return'<small'+((n-1-i)%2?' class="odd"':'')+'>'+esc(c)+'</small>'}).join('')+(s.foot?'<small class="ht">합계</small>':'')+'</div>'+s.rows.map(function(r){var t=r.id?' data-who="'+r.id+'"':r.go?' data-go="'+r.go+'"':'';return'<div class="hr"><'+(t?'button type="button"'+t:'span')+' class="hn">'+esc(r.l)+'</'+(t?'button':'span')+'>'+r.c.map(function(c){return c?cell(f(s.num?c.r/100:c.v),s.num?c.r:null,c.tip):'<span class="hx"></span>'}).join('')+(r.r?'<b class="ht">'+esc(r.r)+'</b>':'')+'</div>'}).join('')+(s.foot?'<div class="hr hf"><span>'+esc(s.foot.l)+'</span>'+s.foot.c.map(function(c){return'<b>'+c+'</b>'}).join('')+'<b class="ht">'+s.foot.r+'</b></div>':'')+'</div>'+(s.num?'':'<div class="key"><small>안 냄</small>'+STEP.map(function(a){return'<i style="--a:'+a+'"></i>'}).join('')+'<small>모두 냄</small></div>')}

/* 요일과 주 */
function days(s,cls,fn){return'<div class="cal '+cls+'"><div class="cl"><small></small>'+s.rows.map(function(r){return'<small'+(r.l==='주일'?' class="sun"':'')+'>'+r.l+'</small>'}).join('')+'</div><div class="cb"><div class="cr">'+s.cols.map(function(x){return'<small>'+x+'</small>'}).join('')+'</div>'+s.rows.map(function(r){return'<div class="cr">'+r.c.map(function(x){return x?fn(x):'<i class="hx"></i>'}).join('')+'</div>'}).join('')+'</div></div>'}
function dots(s){var f=scale(s.rows,1);return days(s,'dots',function(x){return'<button type="button" style="--a:'+f(x.v)+'" data-tip="'+esc(x.tip)+'" aria-label="'+esc(x.tip)+'"></button>'})}
function cal(s){return days(s,'run',function(x){var k=x.filter(function(y){return y.on}).length,d=x[0].d.split('-'),f=k===x.length,t=(+d[1])+'월 '+(+d[2])+'일 '+(f?'냄':k?'일부 냄':'안 냄');return'<button type="button" class="'+(f?'fu':k?'pa':'')+'" data-tip="'+t+'" aria-label="'+t+'"></button>'})}

var F={cols:cols,rows:rows,posts:posts,runs:runs,units:units,diff:diff,says:says,care:care,lines:lines,heat:heat,dots:dots,facts:facts,names:names,cal:cal};
/* 넓은 화면에서는 두 칸씩. 가로로 긴 것은 두 칸을 다 쓰고, 혼자 남는 칸도 넓혀서 옆이 비지 않게 해요 */
function long(s,k){return k==='dots'||k==='lines'||k==='heat'&&s.cols.length>6||k==='cols'&&trim(s.c).length>6}
function secs(a){var half=null,x=a.map(function(s){var k=kind(s);return{s:s,k:k,w:long(s,k)}});
  x.forEach(function(q){if(q.w){if(half)half.w=1;half=null}else half=half?null:q});if(half)half.w=1;
  return x.map(function(q){return'<section class="blk s-'+q.k+(q.w?' w':'')+'"><h2>'+esc(q.s.t)+(q.k==='cols'&&q.s.avg?'<small>점선: 평균 '+Math.round(q.s.avg.v*100)+'%</small>':'')+'</h2>'+F[q.k](q.s)+'</section>'}).join('')}
T.peak=peak;T.secs=secs;T.kpi=kpi;T.strip=strip;T.kind=kind;T.hero=hero;T.scale=scale;T.trim=trim;
})();
