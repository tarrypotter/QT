/* 통계 화면 조각. stats.js가 만든 내용을 html로. 공유하는 그림(card.js)과 같은 모양이에요 */
(function(){
'use strict';
var Q=window.QC,T=window.QT,P=window.QS.pen;
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
/* 숫자와 토씨가 다른 줄로 갈라지지 않게 */
function tie(s){return esc(s).replace(/([%\d])(?=[가-힣])/g,'$1\u2060')}
/* 기수 색: css의 --d0…--d7, 기수 없는 사람은 --dx */
function dy(g){var i=P.di(g);i=i<0?'x':i;return'--c:var(--d'+i+');--o:var(--o'+i+');--l:var(--l'+i+');--k:var(--k'+i+');--p:var(--p'+i+')'}
function hc(g){var i=P.di(g);return'h'+(i<0?'x':i)}
function delta(d){return d===null||d===undefined||!d?'<i></i>':'<i class="'+(d>0?'up':'dn')+'">'+(d>0?'▲':'▼')+Math.abs(d)+'</i>'}
function who(x,cls,html,label){return x.id?'<button type="button" class="'+cls+'" data-who="'+x.id+'"'+(label?' aria-label="'+esc(label)+'"':'')+'>'+html+'</button>':'<span class="'+cls+'">'+html+'</span>'}

/* 맨 위에 드리운 끈. 사람 하나가 끈 하나 */
function drape(p){var gs=Q.groups(p),many=gs.length>1,lab=many&&gs.length<(p.length<13?6:9),few=p.length<9,mx=Math.max.apply(null,p.map(function(x){return x.v}))||1;
  return'<div class="dr'+(p.length>40?' thin':'')+'" role="group" aria-label="사람마다 끈 하나, 길수록 많이 냈어요">'+gs.map(function(g){var a=p.filter(function(x){return x.g===g}).sort(function(x,y){return y.v-x.v}),v=a.reduce(function(s,x){return s+x.v},0)/a.length;
    return'<div style="'+dy(g)+';flex-grow:'+a.length+'"><p>'+a.map(function(x){var h=Math.max(5,x.v/mx*100),t=few?'<span'+(h<46?' class="un" style="top:calc('+h.toFixed(1)+'% + 3px)"':'')+'>'+esc(x.n)+'<b>'+(x.r||0)+'%</b></span>':'';return'<button type="button" data-who="'+x.id+'" aria-label="'+esc(x.n+' '+(x.r||0)+'%')+'"><i style="height:'+h.toFixed(1)+'%">'+(h<46?'':t)+'</i>'+(h<46?t:'')+'</button>'}).join('')+'</p>'+(lab?'<b>'+esc(T.gname(g))+'<small>'+Math.round(v*100)+'%</small></b>':'')+'</div>'}).join('')+'</div>'}

function cols(s){var cz=s.c;while(cz.length>4&&cz[0].v===null)cz=cz.slice(1);s={c:cz,avg:s.avg&&{v:s.avg.v,to:s.avg.to-(s.c.length-cz.length)},jump:s.jump};var n=s.c.length,on=-1,vs=s.c.filter(function(c){return c.v!==null}).map(function(c){return c.v}),lo=Math.min.apply(null,vs),hi=Math.max.apply(null,vs),sp=Math.max(hi-lo,.12),Y=function(v){return 8+(v-lo)/sp*84},path='',pen=0;s.c.forEach(function(c,i){if(c.on)on=i});if(on<0)s.c.forEach(function(c,i){if(c.v!==null&&c.v===hi&&hi>0)on=i});
  s.c.forEach(function(c,i){if(c.v===null){pen=0;return}path+=(pen?'L':'M')+((i+.5)/n*100).toFixed(2)+' '+(100-Y(c.v)).toFixed(2);pen=1});
  return'<div class="cols'+(n>8?' many':'')+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+(s.avg?'<path class="av" d="M'+(.3/n*100).toFixed(2)+' '+(100-Y(s.avg.v)).toFixed(2)+'H'+((s.avg.to+.5)/n*100).toFixed(2)+'"/>':'')+'<path d="'+path+'"/></svg>'+s.c.map(function(c,i){var t=c.tip+' '+(c.v===null?'기록 없음':c.r+'%')+(c.open?', 체크하는 중':'');
    return'<button type="button" class="'+(i===on?'on':'')+(c.open?' open':'')+(i!==on&&i&&i<n-1&&c.v!==null&&s.c[i-1].v>c.v&&s.c[i+1].v>c.v?' lo':i!==on&&i&&c.v!==null&&s.c[i-1].v-c.v>.02&&!(i<n-1&&s.c[i+1].v>c.v)?' sr':i!==on&&i<n-1&&c.v!==null&&s.c[i+1].v-c.v>.02?' sl':'')+(!(s.jump==='month')&&(on-i)%2?' odd':'')+'" data-col="'+esc(c.key)+'"'+(s.jump?' data-jump="'+s.jump+'"':'')+(c.v===null?' disabled':'')+' aria-label="'+esc(t)+'"'+(c.on?' aria-current="true"':'')+'><span>'+(c.v===null?'':'<i style="bottom:'+Y(c.v).toFixed(1)+'%"></i><em style="bottom:'+Y(c.v).toFixed(1)+'%">'+c.r+'</em>')+'</span><small>'+esc(c.l)+'</small></button>'}).join('')+'</div>'}

/* 가장 높은 막대 하나둘을 돋보이게. 문장이 말하는 것과 같게 보이는 숫자로 견줘요. 기수 막대는 제 색이 있어서 그대로 */
function peak(r){var hi=0,k=0,i;for(i=0;i<r.length;i++){if(r[i].g!==undefined)return 0;hi=Math.max(hi,Math.round(r[i].v*100))}for(i=0;i<r.length;i++)if(Math.round(r[i].v*100)===hi)k++;return k===r.length||k>2?0:hi}
function kind(s){if(s.type!=='rows')return s.type;if(s.r.every(function(q){return/주$/.test(q.r)}))return'grid';if(!s.two&&s.r.length<8&&s.r[0].g===undefined&&s.r.every(function(q){return q.l.length<5}))return'posts';return'rows'}
function posts(s){var hi=peak(s.r),mx=Math.max.apply(null,s.r.map(function(r){return r.v}))||1;return'<div class="posts'+(s.r.length>5?' n6':'')+'">'+s.r.map(function(r){var h=r.v/mx*100,on=!hi||Math.round(r.v*100)>=hi,inn=h>26,v='<em'+(inn?'':' class="up"')+'>'+esc(r.r)+'</em>',t='<span>'+(inn?'':v)+'<i style="height:'+Math.max(2,h).toFixed(1)+'%">'+(inn?v:'')+'</i></span><small class="'+(r.sun?'sun':'')+'">'+esc(r.l)+(r.s?' <i>'+esc(r.s)+'</i>':'')+'</small>';return r.go?'<button type="button" class="po'+(on?' on':'')+'" data-go="'+r.go+'">'+t+'</button>':'<div class="po'+(on?' on':'')+'">'+t+'</div>'}).join('')+'</div>'}
function rows(s){var hi=peak(s.r),dl=s.r.some(function(r){return r.d});return'<div class="rows">'+s.r.map(function(r){var lo=hi&&Math.round(r.v*100)<hi,out=r.v<(r.s?.42:.3),w='calc((100% - 74px)*'+r.v.toFixed(3)+' + 8px)',h='<i'+(lo?' class="lo"':'')+' style="width:'+w+'"></i><span class="l"><b>'+esc(r.l)+'</b>'+(r.s?'<small>'+esc(r.s.replace(' · ',', '))+'</small>':'')+'</span><span class="v">'+esc(r.r)+(dl?delta(r.d):'')+'</span>',c='r'+(out?' out':'')+(lo?' lo':''),st=' style="'+(r.g!==undefined?dy(r.g)+';':'')+(out?'--w:'+w:'')+'"';
    return r.go||r.id?'<button type="button" class="'+c+'"'+st+(r.go?' data-go="'+r.go+'"':' data-who="'+r.id+'"')+'>'+h+'</button>':'<div class="'+c+'"'+st+'>'+h+'</div>'}).join('')+(s.more?'<p class="more">그 외 '+s.more+'명</p>':'')+'</div>'}
/* 사람과 숫자를 크게, 세 칸씩 */
function cells(a,more){return'<div class="ce">'+a.map(function(q){return'<button type="button" style="'+dy(q.g)+'" data-who="'+q.id+'"'+(q.a?' aria-label="'+esc(q.a)+'"':'')+'><em>'+esc(q.v)+'</em><b>'+esc(q.l)+'</b><small>'+esc(q.s||'')+'</small></button>'}).join('')+'</div>'+(more?'<p class="more">그 외 '+more+'명</p>':'')}
function grid(s){return cells(s.r.map(function(r){return{v:r.r,l:r.l,s:r.s,g:r.g,id:r.id}}),s.more)}
/* 사람을 하나씩 담은 칸 */
function units(s){return'<div class="units">'+s.b.map(function(b){return'<button type="button" class="u'+(b.p.length?'':' z')+'" data-tip="'+esc(b.l+': '+(b.p.length?b.p.slice(0,12).map(function(p){return p.n}).join(', ')+(b.p.length>12?' 외 '+(b.p.length-12)+'명':''):'없어요'))+'"><b>'+b.p.length+'</b><span>'+esc(b.l)+'</span><p>'+b.p.map(function(p){return'<i style="'+dy(p.g)+'"></i>'}).join('')+'</p></button>'}).join('')+'</div>'}
function diff(s){return cells(s.r.map(function(r){return{v:(r.b>=r.a?'+':'−')+Math.abs(r.b-r.a),l:r.l,s:r.a+'→'+r.b+'%',g:r.g,id:r.id,a:r.l+' '+r.a+'%에서 '+r.b+'%'}}),s.more)}
function says(s){return'<div class="says">'+s.i.map(function(x){var h='<span>'+tie(x.t)+'</span>',st=x.g!==undefined?' style="'+dy(x.g)+'"':'';return x.who?'<button type="button"'+st+' data-who="'+x.who+'">'+h+'</button>':x.k?'<button type="button" data-k2="'+x.k+'">'+h+'</button>':'<div>'+h+'</div>'}).join('')+'</div>'}
function care(s){return'<div class="care">'+s.r.slice(0,8).map(function(r){return'<button type="button" data-who="'+r.id+'"><b>'+esc(r.l)+(r.g?'<small>'+esc(r.g)+'</small>':'')+'</b><span>'+esc(r.s)+'</span></button>'}).join('')+(s.r.length>8?'<p class="more">그 외 '+(s.r.length-8)+'명</p>':'')+'<p class="priv">공유하는 그림에는 나오지 않아요.</p></div>'}

function lines(s){var n=s.cols.length,all=[];s.s.forEach(function(x){x.v.forEach(function(v){if(v!==null)all.push(v)})});var lo=Math.min.apply(null,all),hi=Math.max.apply(null,all),sp=Math.max(hi-lo,.12),Y=function(v){return 96-(v-lo)/sp*92};
  var end=s.s.map(function(x,i){var v=null;x.v.forEach(function(z){if(z!==null)v=z});return{i:i,y:Y(v===null?lo:v),v:v}}).sort(function(a,b){return a.y-b.y}),gap=100/Math.max(6.4,end.length*1.02);end.forEach(function(e,i){if(i&&e.y<end[i-1].y+gap)e.y=end[i-1].y+gap});var over=end.length?end[end.length-1].y-100:0;if(over>0)for(var k=end.length-1;k>=0;k--){end[k].y-=over;if(k&&end[k].y>=end[k-1].y+gap)break;over=k?end[k-1].y+gap-end[k].y:0}
  return'<div class="lns"><div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+s.s.map(function(x){var d='',pen=0;x.v.forEach(function(v,i){if(v===null){pen=0;return}d+=(pen?'L':'M')+(n<2?50:i/(n-1)*100).toFixed(2)+' '+Y(v).toFixed(2);pen=1});return'<path class="'+(x.avg?'avg':'')+'" style="'+(x.avg?'':dy(x.g))+'" d="'+d+'"/>'}).join('')+'</svg><p>'+s.cols.map(function(c,i){return'<small'+((n-1-i)%(n>8?3:n>5?2:1)?' class="odd"':'')+'>'+esc(c)+'</small>'}).join('')+'</p></div><ul>'+end.map(function(e){var x=s.s[e.i];return'<li class="'+(x.avg?'avg':'')+'" style="top:'+e.y.toFixed(1)+'%;'+(x.avg?'':dy(x.g))+'">'+'<span>'+esc(x.l)+'</span><b>'+(e.v===null?'':Math.round(e.v*100)+'%')+'</b></li>'}).join('')+'</ul></div>'}

/* 칸의 진하기. 숫자가 있는 표는 그 표 안에서 견주어 차이가 보이게 */
function shade(v){return v<=0?.07:.16+v*.84}
function scale(rows,num){if(!num)return shade;var lo=1,hi=0;rows.forEach(function(r){(r.c||[]).forEach(function(c){if(!c)return;var v=c.r===undefined?c.v:c.r/100;if(v<lo)lo=v;if(v>hi)hi=v})});var top=.5+.5*hi,sp=Math.max(hi-lo,.2);return function(v){return v<=0?.07:Math.max(.1,top*(1-.88*(hi-v)/sp))}}
/* 숫자 색을 바꾸는 진하기: 색마다, 밝은 화면과 어두운 화면마다 달라요 */
var TL=[.68,.71,.65,2,.65,.84,.75,.81,.72],TD=[.9,.76,.77,.62,.79,.68,.74,.68,.75];
function cell(a,txt,tip,g){var i=g===undefined?0:P.di(g);if(i<0)i=8;return'<button type="button" class="h'+(a>=TL[i]?' dk':'')+(a>=TD[i]?' dn':'')+'" style="--a:'+a.toFixed(2)+'" data-tip="'+esc(tip)+'" aria-label="'+esc(tip)+'">'+(txt===null?'':'<span>'+txt+'</span>')+'</button>'}
function heat(s){var n=s.cols.length,f=scale(s.rows,s.num);return'<div class="heat'+(s.num?' num':'')+(n>8?' many':'')+'" style="--n:'+n+'"><div class="hr hh"><span></span>'+s.cols.map(function(c,i){return'<small'+((n-1-i)%2?' class="odd"':'')+'>'+esc(c)+'</small>'}).join('')+(s.foot?'<small class="ht">그 주</small>':'')+'</div>'+s.rows.map(function(r){var t=r.id?' data-who="'+r.id+'"':r.go?' data-go="'+r.go+'"':'';return'<div class="hr" style="'+(r.g!==undefined?dy(r.g):'')+'"><'+(t?'button type="button"'+t:'span')+' class="hn">'+esc(r.l)+'</'+(t?'button':'span')+'>'+r.c.map(function(c){return c?cell(f(s.num?c.r/100:c.v),s.num?c.r:null,c.tip,r.g):'<span class="hx"></span>'}).join('')+(r.r?'<b class="ht">'+esc(r.r)+'</b>':'')+'</div>'}).join('')+(s.foot?'<div class="hr hf"><span>'+esc(s.foot.l)+'</span>'+s.foot.c.map(function(c){return'<b>'+c+'</b>'}).join('')+'<b class="ht">'+s.foot.r+'</b></div>':'')+'</div>'+(s.num?'':'<div class="key"><small>안 냄</small><i style="--a:.07"></i><i style="--a:.4"></i><i style="--a:.7"></i><i style="--a:1"></i><small>모두 냄</small></div>')}

/* 요일과 주. 이어서 낸 날은 끈으로 이어져요 */
function strip(s,cls,fn){return'<div class="cal '+cls+'"><div class="cl"><small></small>'+s.rows.map(function(r){return'<small'+(r.l==='주일'?' class="sun"':'')+'>'+r.l+'</small>'}).join('')+'</div><div class="cb"><div class="cr">'+s.cols.map(function(x){return'<small>'+x+'</small>'}).join('')+'</div>'+s.rows.map(function(r){return'<div class="cr">'+r.c.map(function(x,i){return x?fn(x,r.c[i-1],r.c[i+1]):'<i class="hx"></i>'}).join('')+'</div>'}).join('')+'</div></div>'}
function dots(s){var f=scale(s.rows,1);return strip(s,'dots',function(x){return'<button type="button" style="--a:'+f(x.v).toFixed(2)+'" data-tip="'+esc(x.tip)+'" aria-label="'+esc(x.tip)+'"></button>'})}
function full(x){return x&&x.every(function(y){return y.on})}
function cal(c,g){return'<section class="blk bw s-cal"><h2>낸 날</h2>'+strip(c,'run',function(x,a,b){var k=x.filter(function(y){return y.on}).length,d=x[0].d.split('-'),f=k===x.length,t=(+d[1])+'월 '+(+d[2])+'일 '+(f?'냈어요':k?'일부 냈어요':'안 냈어요');return'<button type="button" class="'+(f?'fu'+(full(a)?' jl':'')+(full(b)?' jr':''):k?'pa':'')+'" data-tip="'+t+'" aria-label="'+t+'"></button>'})+'</section>'}

function facts(s){return'<div class="recs">'+s.r.map(function(r){return'<div><span>'+esc(r.l)+'</span><b>'+esc(r.r)+'</b><small>'+esc(r.s)+'</small></div>'}).join('')+'</div>'}
function names(s){return'<p class="nms'+(s.n.length>18?' lots':'')+'">'+(s.p?s.p.map(function(p,i){return'<span style="'+dy(p.g)+'">'+esc(s.n[i])+'</span>'}):s.n.map(function(n){return'<span>'+esc(n)+'</span>'})).join('')+'</p>'}
var F={cols:cols,rows:rows,posts:posts,grid:grid,units:units,diff:diff,says:says,care:care,lines:lines,heat:heat,dots:dots,facts:facts,names:names};
/* 띠마다 바탕: L 밝은 색, D 진한 색, W 흰색. 앞 띠와 같은 색이 이어지지 않게 둘 중에서 골라요 */
var BAND={cols:'DW',names:'DL',heat:'WW',lines:'WW',units:'WL',says:'LW',care:'WL',facts:'LW',diff:'LW',grid:'LW',posts:'WL',rows:'WL',dots:'WW'};
function secs(a,pk){return a.map(function(s){var k=kind(s),w=BAND[k],q=w[0]===pk?w[1]:w[0];pk=q;return'<section class="blk b'+q.toLowerCase()+' s-'+k+'"><h2>'+tie(s.t)+'</h2>'+F[k](s)+'</section>'}).join('')}
/* 큰 숫자 옆의 짧은 말. 공유하는 그림도 같은 말을 써요 */
function short(m){var o=[T.num(m.max)+'편 중 '+T.num(m.hit)+'편'],n=m.ppl?m.ppl.length:0;
  if(m.ppl===undefined&&m.now!==undefined){if(m.now>1)o.push(m.now+'주째 이어서 내는 중');if(m.best>1&&m.best>m.now)o.push('가장 길게 '+m.best+'주 연속');if(m.fw)o.push('모두 낸 주 '+m.fw+'주');return o}
  if(m.full)o.push(m.hit===m.max?n+'명 모두 빠짐없이':n+'명 중 '+m.full+'명이 모두 냄');else if(n)o.push(n+'명');
  if(m.diff)o.push(m.diff.replace(/높아요$/,'높음').replace(/낮아요$/,'낮음').replace(/같아요$/,'같음'));return o}
/* 제목과 답 먼저 */
function hero(m,nav){return'<div class="hero bl">'+(m.ppl&&m.ppl.length>1?drape(m.ppl):'')+(nav||'<strong class="ttl">'+esc(m.title||m.n||'')+'</strong>')+'<div class="big"><b>'+(m.rate===null?0:m.rate)+'<small>%</small></b><ul>'+short(m).map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ul></div></div>'}
/* 지난 주 목록의 한 주: 사람마다 끈 하나, 많이 낸 순서로 */
function fringe(w){var n=w.ser.length,u=[],x=0,gs=Q.groups(w.people);gs.forEach(function(g){var d='',a=w.people.filter(function(m){return m.g===g}).map(function(m){return Q.got(w,m.id)}).sort(function(p,q){return q-p});a.forEach(function(k){var h=(k?6+k/n*22:3).toFixed(1);d+='M'+x+' 0h8V'+h+(k?'l-4 -3.500l-4 3.500':'h-8')+'z';x+=9.500});u.push('<path style="'+dy(g)+'" d="'+d+'"/>');x+=gs.length>1?6:0});
  return'<svg class="fr" viewBox="0 0 '+x+' 28" style="max-width:'+x+'px" preserveAspectRatio="none" aria-hidden="true">'+u.join('')+'</svg>'}
T.peak=peak;T.fringe=fringe;T.secs=secs;T.hc=hc;T.short=short;T.kind=kind;T.hero=hero;T.cal=cal;T.drape=drape;T.dy=dy;T.shade=shade;T.scale=scale;
})();
