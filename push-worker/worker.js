/* 세종월드교회 큐티노트 ver2 — 새 설교 웹 푸시 (Cloudflare Worker)
 *
 *  GET  /                     상태 확인
 *  POST /subscribe           { subscription: { endpoint, keys:{p256dh,auth} } }
 *  POST /unsubscribe         { endpoint }
 *  POST /test                { subscription }        이 기기 하나에만 테스트 발송
 *  POST /notify              { token, title, body, url }  전체 발송(수동)
 *  scheduled()               15분마다 captions/index.json 을 확인해 새 설교를 자동 발송
 *
 *  바인딩(worker.toml)
 *   QT_SUBS        KV 네임스페이스 — 구독·마지막으로 본 설교 목록
 *   VAPID_PUBLIC   VAPID 공개키(base64url, 비밀 아님)
 *   VAPID_PRIVATE  VAPID 개인키(base64url) — Secret
 *   VAPID_SUB      연락처 (mailto:...)
 *   WEBHOOK_TOKEN  POST /notify 용 간단한 키 — Secret (없으면 /notify 막힘)
 *
 *  개인키는 이 파일에 절대 넣지 않습니다. 오직 Secret 으로만.
 */

const SITE = 'https://tarrypotter.github.io/QT/';
const INDEX_URL = SITE + 'captions/index.json';
const ICON = SITE + 'icon-192.png';
const BADGE = SITE + 'favicon-32.png';
const DEFAULT_TITLE = '세종월드교회 큐티노트 ver2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-push-token',
  'Access-Control-Max-Age': '86400'
};

/* ---------------- helpers ---------------- */
const enc = new TextEncoder();

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, CORS)
  });
}

function b64uEncode(bytes) {
  let s = '';
  const b = new Uint8Array(bytes);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64uDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const raw = atob(s + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}
function concat(...arrs) {
  const len = arrs.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrs) { out.set(a, off); off += a.length; }
  return out;
}
async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------------- VAPID (RFC 8292) ---------------- */
function vapidKeys(env) {
  const pub = b64uDecode(env.VAPID_PUBLIC);
  const d = b64uDecode(env.VAPID_PRIVATE);
  // 비압축 P-256 공개키(65바이트) → x, y
  const x = pub.slice(1, 33), y = pub.slice(33, 65);
  return {
    publicBytes: pub,
    jwk: {
      kty: 'EC', crv: 'P-256',
      d: b64uEncode(d), x: b64uEncode(x), y: b64uEncode(y),
      ext: true
    }
  };
}

async function vapidAuthHeader(endpoint, env) {
  const keys = vapidKeys(env);
  const key = await crypto.subtle.importKey(
    'jwk', keys.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']
  );
  const aud = new URL(endpoint).origin;
  const header = { typ: 'JWT', alg: 'ES256' };
  const payload = {
    aud,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: env.VAPID_SUB || 'mailto:ai3309@naver.com'
  };
  const signingInput = b64uEncode(enc.encode(JSON.stringify(header))) + '.' +
    b64uEncode(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(signingInput));
  const jwt = signingInput + '.' + b64uEncode(sig);
  return 'vapid t=' + jwt + ', k=' + env.VAPID_PUBLIC;
}

/* ---------------- payload 암호화 (RFC 8291, aes128gcm) ---------------- */
async function encryptPayload(subscription, plaintext, env) {
  const uaPublic = b64uDecode(subscription.keys.p256dh);
  const authSecret = b64uDecode(subscription.keys.auth);

  const asKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', asKeys.publicKey));

  const uaKey = await crypto.subtle.importKey(
    'raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []
  );
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, asKeys.privateKey, 256));

  // ikm = HKDF(auth_secret, ecdh_secret, "WebPush: info" || 0x00 || ua_public || as_public, 32)
  const keyInfo = concat(enc.encode('WebPush: info'), new Uint8Array([0]), uaPublic, asPublic);
  const hkdfKey1 = await crypto.subtle.importKey('raw', shared, 'HKDF', false, ['deriveBits']);
  const ikm = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt: authSecret, info: keyInfo }, hkdfKey1, 32 * 8
  ));

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hkdfKey2 = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const cek = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode('Content-Encoding: aes128gcm\u0000') }, hkdfKey2, 16 * 8
  ));
  const nonce = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode('Content-Encoding: nonce\u0000') }, hkdfKey2, 12 * 8
  ));

  const recordSize = 4096;
  const header = concat(salt, new Uint8Array([(recordSize >>> 24) & 255, (recordSize >>> 16) & 255, (recordSize >>> 8) & 255, recordSize & 255]), new Uint8Array([asPublic.length]), asPublic);

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, tagLength: 128, additionalData: header },
    aesKey,
    concat(plaintext, new Uint8Array([2]))
  ));

  return { body: concat(header, cipher), asPublic };
}

async function sendPush(subscription, message, env) {
  const payloadBytes = enc.encode(JSON.stringify(message));
  const { body } = await encryptPayload(subscription, payloadBytes, env);
  const auth = await vapidAuthHeader(subscription.endpoint, env);

  const res = await fetch(subscription.endpoint, {
    method: 'POST',
    headers: {
      'Authorization': auth,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      'TTL': '86400',
      'Urgency': 'high',
      'Topic': String(message.tag || 'qt-sermon').slice(0, 32)
    },
    body
  });
  return res.status;
}

/* ---------------- 구독 저장 (KV) ---------------- */
async function saveSub(env, subscription) {
  if (!subscription || typeof subscription.endpoint !== 'string' || !subscription.keys) return null;
  if (typeof subscription.keys.p256dh !== 'string' || typeof subscription.keys.auth !== 'string') return null;
  const key = 'sub:' + (await sha256hex(subscription.endpoint));
  await env.QT_SUBS.put(key, JSON.stringify({
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    at: new Date().toISOString()
  }));
  return key;
}

async function removeSub(env, endpoint) {
  if (!endpoint) return false;
  await env.QT_SUBS.delete('sub:' + (await sha256hex(endpoint)));
  return true;
}

async function allSubs(env) {
  const out = [];
  let cursor;
  for (let i = 0; i < 10; i++) {
    const page = await env.QT_SUBS.list({ prefix: 'sub:', cursor });
    for (const k of page.keys) {
      const raw = await env.QT_SUBS.get(k.name);
      if (!raw) continue;
      try {
        const s = JSON.parse(raw);
        if (s && s.endpoint && s.keys) out.push({ key: k.name, sub: s });
      } catch (e) {}
    }
    if (page.list_complete) break;
    cursor = page.cursor;
  }
  return out;
}

/* ---------------- 새 설교 확인 ---------------- */
const SERVICES = ['주일예배', '월요일', '화요일', '수요예배', '목요예배', '금요예배', '토요예배'];
function serviceOf(date) {
  const d = new Date(String(date || '') + 'T12:00:00+09:00');
  if (isNaN(d.getTime())) return '설교';
  return SERVICES[d.getUTCDay()] || '설교';
}
function dot(date) {
  const p = String(date || '').split('-');
  return p.length === 3 ? p[0] + '.' + p[1] + '.' + p[2] : String(date || '');
}

async function fetchIndex() {
  const res = await fetch(INDEX_URL + '?t=' + Date.now(), {
    headers: { 'Cache-Control': 'no-cache' },
    cf: { cacheTtl: 0, cacheEverything: false }
  });
  if (!res.ok) throw new Error('index.json HTTP ' + res.status);
  const list = await res.json();
  if (!Array.isArray(list)) throw new Error('index.json 형식 오류');
  return list.filter((s) => s && s.videoId && s.title);
}

function messageFor(sermon, extra) {
  const sv = serviceOf(sermon.date);
  const title = (extra && extra.title) || '🔔 새 설교가 등록됐어요';
  const body = '[' + sv + '] ' + sermon.title + ' · ' + dot(sermon.date);
  return {
    title,
    body,
    url: SITE + '#/sermon/' + encodeURIComponent(sermon.videoId),
    tag: 'qt-' + sermon.videoId,
    videoId: sermon.videoId,
    sermon: {
      videoId: sermon.videoId, title: sermon.title, date: sermon.date,
      passage: sermon.passage || '', service: sv
    }
  };
}

async function broadcast(env, message, opts) {
  const subs = await allSubs(env);
  let sent = 0, failed = 0;
  const dead = [];
  for (const item of subs) {
    try {
      const status = await sendPush(item.sub, message, env);
      if (status === 404 || status === 410) {
        await env.QT_SUBS.delete(item.key);
        dead.push(item.sub.endpoint);
        failed++;
      } else if (status >= 200 && status < 300) {
        sent++;
      } else {
        failed++;
      }
    } catch (e) {
      failed++;
    }
  }
  return { subs: subs.length, sent, failed, dead: dead.length, dryRun: !!(opts && opts.dryRun) };
}

async function checkNewSermons(env) {
  const list = await fetchIndex();
  const ids = list.map((s) => String(s.videoId));
  const raw = await env.QT_SUBS.get('state:index');
  let state = null;
  try { state = raw ? JSON.parse(raw) : null; } catch (e) { state = null; }

  if (!state || !Array.isArray(state.ids)) {
    // 첫 실행: 지금 있는 설교는 이미 본 것으로 두고 발송하지 않습니다.
    await env.QT_SUBS.put('state:index', JSON.stringify({ ids, at: new Date().toISOString() }));
    return { first: true, total: ids.length, sent: 0 };
  }

  const known = new Set(state.ids.map(String));
  const fresh = list.filter((s) => !known.has(String(s.videoId)))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));

  if (!fresh.length) {
    await env.QT_SUBS.put('state:index', JSON.stringify({ ids, at: new Date().toISOString() }));
    return { first: false, new: 0, sent: 0 };
  }

  const results = [];
  const capped = fresh.slice(-3); // 한 번에 너무 많이 올라와도 알림은 최근 3건까지만
  for (const s of capped) {
    const r = await broadcast(env, messageFor(s));
    results.push(Object.assign({ videoId: s.videoId }, r));
  }
  await env.QT_SUBS.put('state:index', JSON.stringify({ ids, at: new Date().toISOString() }));
  return { first: false, new: fresh.length, pushed: capped.length, results };
}

/* ---------------- worker ---------------- */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (!env.QT_SUBS) return json({ ok: false, error: 'kv_missing' }, 500);

    if (url.pathname === '/' || url.pathname === '/health') {
      const subs = await allSubs(env);
      return json({
        ok: true, service: 'qt-push', site: SITE, subs: subs.length,
        vapid: !!env.VAPID_PUBLIC, build: '2026-12-10-a'
      });
    }

    if (url.pathname === '/subscribe') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      let body;
      try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400); }
      const key = await saveSub(env, body.subscription || body);
      if (!key) return json({ ok: false, error: 'bad_subscription' }, 400);
      return json({ ok: true, key });
    }

    if (url.pathname === '/unsubscribe') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      let body;
      try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400); }
      await removeSub(env, (body.subscription && body.subscription.endpoint) || body.endpoint);
      return json({ ok: true });
    }

    if (url.pathname === '/test') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      let body;
      try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400); }
      const sub = body.subscription || body;
      if (!sub || !sub.endpoint) return json({ ok: false, error: 'bad_subscription' }, 400);
      const msg = {
        title: '🔔 알림 테스트',
        body: '이렇게 새 설교 소식이 도착해요.',
        url: SITE + '#/sermons',
        tag: 'qt-test'
      };
      try {
        const status = await sendPush(sub, msg, env);
        return json({ ok: status >= 200 && status < 300, status });
      } catch (e) {
        return json({ ok: false, error: String(e && e.message || e) }, 500);
      }
    }

    if (url.pathname === '/notify') {
      if (request.method !== 'POST') return json({ ok: false, error: 'method_not_allowed' }, 405);
      if (!env.WEBHOOK_TOKEN) return json({ ok: false, error: 'webhook_disabled' }, 403);
      const token = request.headers.get('x-push-token') || '';
      if (token !== env.WEBHOOK_TOKEN) return json({ ok: false, error: 'unauthorized' }, 401);
      let body;
      try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_json' }, 400); }
      const msg = {
        title: String(body.title || DEFAULT_TITLE).slice(0, 120),
        body: String(body.body || '새 소식이 도착했어요.').slice(0, 240),
        url: /^https:\/\//.test(String(body.url || '')) ? body.url : SITE,
        tag: String(body.tag || 'qt-notice').slice(0, 32)
      };
      const out = await broadcast(env, msg);
      return json(Object.assign({ ok: true }, out));
    }

    if (url.pathname === '/check') {
      const out = await checkNewSermons(env);
      return json({ ok: true, out });
    }

    return json({ ok: false, error: 'not_found' }, 404);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(checkNewSermons(env).catch(() => {}));
  },

  // 테스트용(로컬 하네스에서 암호화 검증)
  __test: { encryptPayload, vapidAuthHeader, messageFor, serviceOf }
};
