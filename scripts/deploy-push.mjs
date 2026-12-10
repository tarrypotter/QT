#!/usr/bin/env node
/* qt-push 배포 스크립트 (Cloudflare API)
 *
 *   CLOUDFLARE_API_TOKEN=... node scripts/deploy-push.mjs
 *
 * 토큰 권한: Workers Scripts:Edit, Workers KV Storage:Edit (계정 리소스)
 * VAPID 개인키는 .vapid-private.txt(로컬 전용, 커밋 금지)에서 읽어 Secret으로만 올립니다.
 * WEBHOOK_TOKEN은 없으면 새로 만들어 .webhook-token.txt에 저장합니다(값은 화면에 찍지 않음).
 */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://api.cloudflare.com/client/v4';
const TOKEN = process.env.CLOUDFLARE_API_TOKEN;
if (!TOKEN) { console.error('CLOUDFLARE_API_TOKEN 이 필요합니다.'); process.exit(1); }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const NAME = process.env.WORKER_NAME || 'qt-push';
const SCRIPT = path.join(ROOT, 'push-worker', 'worker.js');
const PRIV = path.join(ROOT, '.vapid-private.txt');
const PUB = path.join(ROOT, '.vapid-public.txt');
const HOOK = path.join(ROOT, '.webhook-token.txt');

async function api(method, p, body, extraHeaders) {
  const res = await fetch(API + p, {
    method,
    headers: Object.assign({ Authorization: 'Bearer ' + TOKEN }, body && !(body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}, extraHeaders || {}),
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch (e) { data = { raw: text }; }
  if (!res.ok || data.success === false) {
    throw new Error(method + ' ' + p + ' → ' + res.status + ' ' + JSON.stringify(data.errors || data).slice(0, 400));
  }
  return data.result;
}

const accounts = await api('GET', '/accounts');
if (!accounts.length) throw new Error('계정을 찾지 못했습니다.');
const account = accounts[0];
console.log('계정:', account.name, account.id);

// 1) KV 네임스페이스
const nsList = await api('GET', `/accounts/${account.id}/storage/kv/namespaces?per_page=100`);
let ns = nsList.find((n) => n.title === 'QT_SUBS');
if (!ns) {
  ns = await api('POST', `/accounts/${account.id}/storage/kv/namespaces`, { title: 'QT_SUBS' });
  console.log('KV 생성:', ns.id);
} else {
  console.log('KV 재사용:', ns.id);
}

// 2) 워커 업로드 (모듈 + 바인딩)
const code = fs.readFileSync(SCRIPT, 'utf8');
const vapidPublic = fs.readFileSync(PUB, 'utf8').trim();
const metadata = {
  main_module: 'worker.js',
  compatibility_date: '2024-11-01',
  bindings: [
    { type: 'kv_namespace', name: 'QT_SUBS', namespace_id: ns.id },
    { type: 'plain_text', name: 'VAPID_PUBLIC', text: vapidPublic },
    { type: 'plain_text', name: 'VAPID_SUB', text: process.env.VAPID_SUB || 'mailto:ai3309@naver.com' }
  ],
  observability: { enabled: true }
};
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }), 'metadata');
form.append('worker.js', new Blob([code], { type: 'application/javascript+module' }), 'worker.js');
await api('PUT', `/accounts/${account.id}/workers/scripts/${NAME}`, form);
console.log('워커 업로드 완료:', NAME);

// 3) Secret: VAPID 개인키 / webhook 토큰
const vapidPrivate = fs.readFileSync(PRIV, 'utf8').trim();
await api('PUT', `/accounts/${account.id}/workers/scripts/${NAME}/secrets`, { name: 'VAPID_PRIVATE', text: vapidPrivate, type: 'secret_text' });

let hook;
if (fs.existsSync(HOOK)) {
  hook = fs.readFileSync(HOOK, 'utf8').trim();
} else {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  hook = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  fs.writeFileSync(HOOK, hook, { mode: 0o600 });
}
await api('PUT', `/accounts/${account.id}/workers/scripts/${NAME}/secrets`, { name: 'WEBHOOK_TOKEN', text: hook, type: 'secret_text' });
console.log('Secret 등록 완료 (VAPID_PRIVATE, WEBHOOK_TOKEN)');

// 4) workers.dev 켜기 + Cron
await api('POST', `/accounts/${account.id}/workers/scripts/${NAME}/subdomain`, { enabled: true, previews_enabled: false });
await api('PUT', `/accounts/${account.id}/workers/scripts/${NAME}/schedules`, { schedules: [{ cron: '*/15 * * * *' }] });
console.log('workers.dev + Cron(*/15) 설정 완료');

// 5) 확인
const guess = `https://${NAME}.${process.env.WORKERS_SUBDOMAIN || 'ai330928'}.workers.dev`;
for (let i = 0; i < 8; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  try {
    const res = await fetch(guess + '/', { cache: 'no-store' });
    if (res.ok) { console.log('HEALTH', guess, await res.text()); break; }
  } catch (e) {}
}
console.log('배포된 주소(예상):', guess);
