/* QT Check List — 인터넷이 없어도 열리게. 이 폴더의 파일만 다루고, 다른 앱의 캐시는 건드리지 않아요. */
const CACHE='qtcheck-2.1.0';
const FILES=['./','./app.css?v=2.1.0','./core.js?v=2.1.0','./sheet.js?v=2.1.0','./stats.js?v=2.1.0','./view.js?v=2.1.0','./card.js?v=2.1.0','./app.js?v=2.1.0','./suit.woff2','./hahmlet.woff2','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-32.png','./apple-touch-icon.png'];
const fill=(fresh)=>caches.open(CACHE).then((c)=>Promise.all(FILES.map(async(u)=>{if(!fresh&&await c.match(u))return;try{const r=await fetch(u,{cache:'reload'});if(r.ok)await c.put(u,r)}catch(e){}})));
self.addEventListener('install',(e)=>e.waitUntil(fill(true).then(()=>self.skipWaiting())));
self.addEventListener('activate',(e)=>e.waitUntil(caches.keys().then((k)=>Promise.all(k.filter((x)=>x.startsWith('qtcheck-')&&x!==CACHE).map((x)=>caches.delete(x)))).then(()=>self.clients.claim())));
/* 큐티노트가 새 버전이 되면 같은 주소의 캐시를 모두 비워서, 열 때마다 빠진 파일을 채워요 */
self.addEventListener('message',(e)=>{if(e.data==='fill')e.waitUntil(fill(false))});
self.addEventListener('fetch',(e)=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
  const page=q.mode==='navigate',key=page?'./':q;
  if(!page&&(u.pathname.endsWith('.woff2')||u.search.startsWith('?v='))){e.respondWith(caches.open(CACHE).then(async(c)=>(await c.match(key))||fetch(q).then((r)=>{if(r.ok)c.put(key,r.clone());return r})));return}
  e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await Promise.race([fetch(q,{cache:'no-cache'}),new Promise((_,no)=>setTimeout(no,4000))]);if(r.ok&&(!page||u.pathname===new URL('./',self.registration.scope).pathname))c.put(key,r.clone());return r}catch(x){return(await c.match(key))||fetch(q)}})())});
