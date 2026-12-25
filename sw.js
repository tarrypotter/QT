/* QT & Life — 앱 셸은 캐시하고, 기록은 기기(localStorage)에만 있습니다. */
const CACHE = 'qtlife-v90-20261225';
const ASSETS = [
  './',
  './index.html',
  './app.css',
  './js/app.js',
  './js/player.js',
  './js/snow.js',
  './js/export.js',
  './js/submit-config.js',
  './js/submit-api.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './brand-light.png',
  './brand-dark.png',
  './captions/index.json'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((url) => c.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 화면 이동은 네트워크 우선(새 배포 반영), 실패하면 캐시
  if (req.mode === 'navigate') {
    // 앱 화면만 다뤄요. 다른 화면을 './index.html' 자리에 저장하면 인터넷이 없을 때 앱 대신 그 화면이 떠요.
    const scope = new URL(self.registration.scope).pathname;
    if (url.pathname !== scope && url.pathname !== scope + 'index.html') return;
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((r) => {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 설교 목록·자막은 새것 먼저(새 설교와 고친 스크립트가 바로 보이게), 인터넷이 없으면 받아 둔 것.
  // 주소 뒤 ?v=는 떼고 한 벌만 보관해요.
  if (url.pathname.indexOf('/captions/') !== -1) {
    const key = url.origin + url.pathname;
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r && r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return r;
        })
        .catch(() => caches.match(key).then((hit) => hit || Response.error()))
    );
    return;
  }

  // 코드·스타일은 네트워크 우선(고친 내용이 바로 반영), 오프라인이면 캐시
  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((r) => {
        if (r && r.ok) {
          const copy = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return r;
      })
      .catch(() => caches.match(req))
  );
});

/* ---------- 새 설교 웹 푸시 (앱을 닫아 둬도 도착) ---------- */
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; }
  catch (e) { data = { body: event.data ? event.data.text() : '' }; }

  const title = data.title || '새 설교가 등록됐어요';
  const body = data.body || '큐티노트에서 새 말씀을 확인해 보세요.';
  const target = data.url || new URL('./#/sermons', self.registration.scope).href;
  const options = {
    body,
    icon: new URL('./icon-192.png', self.registration.scope).href,
    tag: data.tag || ('qt-sermon-' + (data.videoId || Date.now())),
    data: { url: target, sermon: data.sermon || null }
  };

  event.waitUntil((async () => {
    /* iOS Safari 16.4+ Web Push: 옵션은 최소한만, 실패하면 body만으로 다시 시도 */
    try {
      await self.registration.showNotification(title, options);
    } catch (e) {
      await self.registration.showNotification(title, { body });
    }
    try {
      const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      list.forEach((c) => {
        try { c.postMessage({ type: 'qt-push', sermon: data.sermon || null }); } catch (e) {}
      });
    } catch (e) {}
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) ||
    new URL('./#/sermons', self.registration.scope).href;

  event.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const scope = self.registration.scope;
    for (const c of list) {
      if (c.url.indexOf(scope) === 0) {
        try { await c.focus(); } catch (e) {}
        try { c.postMessage({ type: 'qt-nav', url: target }); return; } catch (e) {}
      }
    }
    await clients.openWindow(target);
  })());
});
