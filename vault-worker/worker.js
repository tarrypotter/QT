/* 세종월드교회 큐티노트 ver2 — 코드 보관함 (Cloudflare Worker + D1)
 *
 *  로그인 없이 '코드' 하나로 여러 기기·브라우저의 큐티를 맞춥니다.
 *  코드는 데이터를 담고 있지 않아요. 서버에 저장된 내 큐티를 여는 열쇠예요.
 *  서버에는 코드를 그대로 저장하지 않고 SHA-256 값만 저장해요.
 *
 *  POST /vault/new     {}                                   → { code }
 *  POST /vault/sync    { code, since, notes:[...], deleted:[{id, at}] }
 *                                                           → { now, notes:[{id, updatedAt, deleted, note}] }
 *  POST /vault/renew   { code }                             → { code }   (예전 코드는 못 써요)
 *  POST /vault/delete  { code }                             → { ok }     (보관함의 큐티를 모두 지워요)
 *  GET  /              상태 확인
 *
 *  바인딩: D1 `DB` (qt-vault). 알림 워커(qt-push)의 KV와는 완전히 따로예요.
 *  비밀 값은 없어요. 이 파일은 공개 저장소에 있어도 괜찮아요.
 */

const ALLOWED_ORIGINS = [
  'https://tarrypotter.github.io',
  'https://qt-life-sermon-20261109.web.app'
];
const MAX_BODY = 4 * 1024 * 1024;      // 한 번에 4MB까지
const MAX_NOTE = 200 * 1024;           // 큐티 하나 200KB까지
const MAX_NOTES_PER_SYNC = 300;        // 한 번에 300개까지 (앱이 나눠 보내요)
const MAX_NOTES_PER_VAULT = 5000;
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 0·O·1·I 빼고 32글자

const enc = new TextEncoder();

function corsFor(request) {
  const origin = request.headers.get('Origin') || '';
  const ok = ALLOWED_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(request, obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, corsFor(request))
  });
}

async function sha256hex(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* 코드: QT-XXXX-XXXX-XXXX (12글자 × 5비트 = 60비트, 짐작해서 맞히기 사실상 불가능) */
function makeCode() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let s = '';
  for (const b of bytes) s += ALPHABET[b & 31];
  return 'QT-' + s.slice(0, 4) + '-' + s.slice(4, 8) + '-' + s.slice(8, 12);
}

/* 사람이 소문자·공백·하이픈을 섞어 넣어도 같은 코드로 봐요. */
function normalizeCode(code) {
  let s = String(code || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (s.startsWith('QT') && s.length === 14) s = s.slice(2);
  if (s.length !== 12) return '';
  for (const ch of s) if (!ALPHABET.includes(ch)) return '';
  return s;
}

async function vaultIdOf(code) {
  const n = normalizeCode(code);
  if (!n) return '';
  return sha256hex('qt-vault:' + n);
}

async function readBody(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BODY) throw Object.assign(new Error('too_large'), { status: 413 });
  const text = await request.text();
  if (text.length > MAX_BODY) throw Object.assign(new Error('too_large'), { status: 413 });
  try { return text ? JSON.parse(text) : {}; } catch (e) { throw Object.assign(new Error('bad_json'), { status: 400 }); }
}

async function findVault(env, code) {
  const id = await vaultIdOf(code);
  if (!id) return null;
  const row = await env.DB.prepare('SELECT id FROM vaults WHERE id = ?').bind(id).first();
  return row ? id : null;
}

function cleanIso(v) {
  const s = String(v || '');
  return /^\d{4}-\d{2}-\d{2}T[\d:.]+Z?$/.test(s) ? s.slice(0, 30) : '';
}

async function handleNew(request, env) {
  for (let i = 0; i < 5; i++) {
    const code = makeCode();
    const id = await vaultIdOf(code);
    const r = await env.DB.prepare('INSERT OR IGNORE INTO vaults (id, created, seen) VALUES (?, ?, ?)')
      .bind(id, Date.now(), Date.now()).run();
    if (r.meta && r.meta.changes) return json(request, { ok: true, code });
  }
  return json(request, { ok: false, error: 'try_again' }, 503);
}

async function handleSync(request, env) {
  const body = await readBody(request);
  const vault = await findVault(env, body.code);
  if (!vault) return json(request, { ok: false, error: 'unknown_code' }, 404);

  const notes = Array.isArray(body.notes) ? body.notes : [];
  const deleted = Array.isArray(body.deleted) ? body.deleted : [];
  if (notes.length + deleted.length > MAX_NOTES_PER_SYNC) return json(request, { ok: false, error: 'too_many' }, 413);

  const rev = Date.now();
  const sent = new Set();
  const stmts = [];
  const upsert = env.DB.prepare(
    'INSERT INTO notes (vault, id, data, updated, deleted, rev) VALUES (?, ?, ?, ?, ?, ?) ' +
    'ON CONFLICT(vault, id) DO UPDATE SET data = excluded.data, updated = excluded.updated, deleted = excluded.deleted, rev = excluded.rev ' +
    'WHERE excluded.updated >= notes.updated'
  );

  for (const n of notes) {
    if (!n || typeof n !== 'object' || typeof n.id !== 'string' || !n.id || n.id.length > 120) continue;
    const data = JSON.stringify(n);
    if (data.length > MAX_NOTE) continue;
    const updated = cleanIso(n.updatedAt) || new Date(rev).toISOString();
    stmts.push(upsert.bind(vault, n.id, data, updated, 0, rev));
    sent.add(n.id);
  }
  for (const d of deleted) {
    const id = d && typeof d.id === 'string' ? d.id : (typeof d === 'string' ? d : '');
    if (!id || id.length > 120) continue;
    const at = cleanIso(d && d.at) || new Date(rev).toISOString();
    stmts.push(upsert.bind(vault, id, '', at, 1, rev));
    sent.add(id);
  }

  if (stmts.length) {
    const count = await env.DB.prepare('SELECT COUNT(*) AS c FROM notes WHERE vault = ?').bind(vault).first();
    if (count && count.c + stmts.length > MAX_NOTES_PER_VAULT) return json(request, { ok: false, error: 'vault_full' }, 413);
    await env.DB.batch(stmts);
  }

  // 다른 기기가 바꾼 것만 돌려줘요. 같은 순간에 쓴 것을 놓치지 않게 2초 겹쳐 읽어요.
  const since = Math.max(0, Number(body.since) || 0);
  const rows = await env.DB.prepare('SELECT id, data, updated, deleted, rev FROM notes WHERE vault = ? AND rev > ? ORDER BY rev LIMIT 2000')
    .bind(vault, since).all();
  const out = [];
  for (const r of rows.results || []) {
    if (sent.has(r.id)) continue;
    let note = null;
    if (!r.deleted) { try { note = JSON.parse(r.data); } catch (e) { continue; } }
    out.push({ id: r.id, updatedAt: r.updated, deleted: !!r.deleted, note });
  }
  const list = rows.results || [];
  const more = list.length >= 2000;
  if (Math.random() < 0.1) await env.DB.prepare('UPDATE vaults SET seen = ? WHERE id = ?').bind(rev, vault).run();
  return json(request, { ok: true, now: more ? list[list.length - 1].rev - 1 : rev - 2000, more, notes: out });
}

async function handleRenew(request, env) {
  const body = await readBody(request);
  const vault = await findVault(env, body.code);
  if (!vault) return json(request, { ok: false, error: 'unknown_code' }, 404);
  const code = makeCode();
  const id = await vaultIdOf(code);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO vaults (id, created, seen) VALUES (?, ?, ?)').bind(id, Date.now(), Date.now()),
    env.DB.prepare('UPDATE notes SET vault = ? WHERE vault = ?').bind(id, vault),
    env.DB.prepare('DELETE FROM vaults WHERE id = ?').bind(vault)
  ]);
  return json(request, { ok: true, code });
}

async function handleDelete(request, env) {
  const body = await readBody(request);
  const vault = await findVault(env, body.code);
  if (!vault) return json(request, { ok: false, error: 'unknown_code' }, 404);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM notes WHERE vault = ?').bind(vault),
    env.DB.prepare('DELETE FROM vaults WHERE id = ?').bind(vault)
  ]);
  return json(request, { ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsFor(request) });
    if (!env.DB) return json(request, { ok: false, error: 'db_missing' }, 500);
    try {
      if (url.pathname === '/' || url.pathname === '/health') {
        return json(request, { ok: true, service: 'qt-vault', build: '2026-12-23-a' });
      }
      if (request.method !== 'POST') return json(request, { ok: false, error: 'not_found' }, 404);
      if (url.pathname === '/vault/new') return await handleNew(request, env);
      if (url.pathname === '/vault/sync') return await handleSync(request, env);
      if (url.pathname === '/vault/renew') return await handleRenew(request, env);
      if (url.pathname === '/vault/delete') return await handleDelete(request, env);
      return json(request, { ok: false, error: 'not_found' }, 404);
    } catch (e) {
      return json(request, { ok: false, error: e.message || 'error' }, e.status || 500);
    }
  },

  __test: { makeCode, normalizeCode }
};
