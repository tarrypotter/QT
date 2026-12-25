// 보안 규칙 시험. 에뮬레이터에서만 돌아요(진짜 자료를 건드리지 않음). 돌리는 법은 submit-firebase/README.md
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as yes, assertFails as no } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp as now, writeBatch, deleteField, Bytes } from 'firebase/firestore';
const env = await initializeTestEnvironment({ projectId: 'demo-qt', firestore: { host: '127.0.0.1', port: 8085, rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } });
let ok = 0, bad = 0;
const t = async (name, p) => { try { await p; ok++; } catch (e) { bad++; console.log('❌', name, String(e.message).slice(0, 200)); } };
const CODE = 'test-code-1', P1 = 'p1', P2 = 'p2';
const kst = n => new Date(Date.now() + 9 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const today = kst(0), ym = today.slice(0, 7), dd = today.slice(8);
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore();
  await setDoc(doc(d, 'secret/join'), { code: CODE });
  await setDoc(doc(d, 'club/main'), { dept: '시험부' });
  await setDoc(doc(d, 'club/roster'), { people: { p1: { g: '10기', n: '강예시' }, p2: { g: '11기', n: '라연습' } } });
  await setDoc(doc(d, 'staff/admin'), { role: 'admin', changed: true });
  await setDoc(doc(d, 'staff/fresh'), { role: 'admin' });
  await setDoc(doc(d, 'staff/viewer'), { role: 'viewer', name: '볼 사람', email: 'v@example.com', changed: true });
  await setDoc(doc(d, 'staff/newviewer'), { role: 'viewer', name: '새 사람', email: 'n@example.com', changed: false });
});
const db = id => (id ? env.authenticatedContext(id) : env.unauthenticatedContext()).firestore();
const out = db(null), A = db('phoneA'), Bb = db('phoneB'), X = db('stranger'), adm = db('admin'), fresh = db('fresh'), vw = db('viewer'), nv = db('newviewer');
const entry = (uid, key, pid, date, more) => ({ uid, key, pid, date, title: '제목', passage: '시편 23편', text: '[내용]\n시험', at: now(), first: now(), ...more });

// 코드 없이는 아무것도
for (const [n, d] of [['로그인 전', out], ['코드 없는 기기', X]]) {
  await t(n + ' 명단', no(getDoc(doc(d, 'club/roster')))); await t(n + ' 설정', no(getDoc(doc(d, 'club/main'))));
  await t(n + ' 코드', no(getDoc(doc(d, 'secret/join')))); await t(n + ' 큐티 목록', no(getDocs(collection(d, 'entries')))); await t(n + ' 기록', no(getDocs(collection(d, 'marks'))));
  await t(n + ' 관리자 목록', no(getDocs(collection(d, 'staff')))); await t(n + ' 기기 목록', no(getDocs(collection(d, 'members'))));
}
await t('코드 없이 제출', no(setDoc(doc(X, 'entries/stranger_note-1'), entry('stranger', 'note-1', P1, today))));
await t('틀린 코드', no(setDoc(doc(X, 'members/stranger'), { code: 'wrong-code', at: now() })));
await t('남의 기기 자리', no(setDoc(doc(X, 'members/phoneA'), { code: CODE, at: now() })));
await t('코드 문서 고치기', no(setDoc(doc(X, 'secret/join'), { code: 'stranger-code' })));
await t('스스로 관리자 되기', no(setDoc(doc(X, 'staff/stranger'), { role: 'admin', changed: true })));
await t('스스로 볼 사람 되기', no(setDoc(doc(X, 'staff/stranger'), { role: 'viewer', name: 'x', email: 'x', changed: false })));
// 맞는 코드
await t('맞는 코드', yes(setDoc(doc(A, 'members/phoneA'), { code: CODE, at: now() })));
await t('이름 고르기 전 제출', no(setDoc(doc(A, 'entries/phoneA_note-1'), entry('phoneA', 'note-1', P1, today))));
await t('명단 보기', yes(getDoc(doc(A, 'club/roster')))); await t('설정 보기', yes(getDoc(doc(A, 'club/main'))));
await t('명단에 없는 이름', no(setDoc(doc(A, 'members/phoneA'), { code: CODE, pid: 'nobody', at: now() })));
await t('이름 고르기', yes(setDoc(doc(A, 'members/phoneA'), { code: CODE, pid: P1, at: now() })));
await t('이름 표시', yes(setDoc(doc(A, 'claims/p1'), { uids: ['phoneA'] })));
await t('남의 이름 표시', no(setDoc(doc(A, 'claims/p2'), { uids: ['phoneA'] })));
await t('B 기기 같은 이름', yes(setDoc(doc(Bb, 'members/phoneB'), { code: CODE, pid: P1, at: now() })));
await t('먼저 쓴 표시 빼앗기', no(setDoc(doc(Bb, 'claims/p1'), { uids: ['phoneB'] })));
// 제출
const send = (d, uid, key, pid, date, more, mk) => { const b = writeBatch(d); b.set(doc(d, `entries/${uid}_${key}`), entry(uid, key, pid, date, more)); b.set(doc(d, `marks/${pid}_${date.slice(0, 7)}_${uid}`), { uid, pid, ym: date.slice(0, 7), d: { [date.slice(8)]: true }, last: date.slice(8), ...mk }, { merge: true }); return b.commit(); };
await t('제출', yes(send(A, 'phoneA', 'note-1', P1, today)));
await t('낸 사람이 자기 글 다시 읽기', no(getDoc(doc(A, 'entries/phoneA_note-1')))); await t('큐티 목록 읽기', no(getDocs(collection(A, 'entries'))));
await t('이름으로 찾아 읽기', no(getDocs(query(collection(A, 'entries'), where('pid', '==', P1))))); await t('기록 읽기', no(getDocs(collection(A, 'marks'))));
let first; await env.withSecurityRulesDisabled(async c => { first = (await getDoc(doc(c.firestore(), 'entries/phoneA_note-1'))).data().first; });
await t('자기 것 고친 글로', yes(updateDoc(doc(A, 'entries/phoneA_note-1'), { text: '고친 글', title: '제목', at: now() })));
await t('처음 낸 때 바꾸기', no(updateDoc(doc(A, 'entries/phoneA_note-1'), { first: now(), at: now() })));
await t('남의 큐티 덮기', no(setDoc(doc(Bb, 'entries/phoneA_note-1'), entry('phoneB', 'note-1', P1, today, { first }))));
await t('남의 기기인 척', no(setDoc(doc(Bb, 'entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today))));
await t('고른 이름과 다른 이름으로', no(setDoc(doc(A, 'entries/phoneA_note-2'), entry('phoneA', 'note-2', P2, today))));
await t('내일 날짜', no(setDoc(doc(A, 'entries/phoneA_note-3'), entry('phoneA', 'note-3', P1, kst(1)))));
await t('마감한 지난 날짜', no(send(A, 'phoneA', 'note-4', P1, kst(-15))));
await t('엉뚱한 날짜', no(setDoc(doc(A, 'entries/phoneA_note-5'), entry('phoneA', 'note-5', P1, '2026-13-99'))));
await t('빈 글', no(setDoc(doc(A, 'entries/phoneA_note-6'), entry('phoneA', 'note-6', P1, today, { text: '' }))));
await t('2만 자', yes(setDoc(doc(A, 'entries/phoneA_note-7'), entry('phoneA', 'note-7', P1, today, { text: '가'.repeat(20000) }))));
await t('2만 자 넘음', no(setDoc(doc(A, 'entries/phoneA_note-8'), entry('phoneA', 'note-8', P1, today, { text: '가'.repeat(20001) }))));
await t('없는 칸 끼워 넣기', no(setDoc(doc(A, 'entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today, { ok: true }))));
await t('낸 때 속이기', no(setDoc(doc(A, 'entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today, { at: new Date(0) }))));
await t('낸 것 지우기', no(deleteDoc(doc(A, 'entries/phoneA_note-1'))));
await t('남의 냄 기록', no(setDoc(doc(A, `marks/p2_${ym}_phoneA`), { uid: 'phoneA', pid: P2, ym, d: { [dd]: true } })));
await t('남의 기록 고치기', no(updateDoc(doc(Bb, `marks/p1_${ym}_phoneA`), { ['d.' + dd]: deleteField() })));
await t('이상한 기록', no(setDoc(doc(A, `marks/p1_${ym}_phoneA`), { uid: 'phoneA', pid: P1, ym, d: { 99: true } })));
// 이름을 잘못 골랐을 때 옮기기
await t('이름 바꾸기', yes(setDoc(doc(A, 'members/phoneA'), { code: CODE, pid: P2, at: now() })));
const mv = writeBatch(A); mv.update(doc(A, 'entries/phoneA_note-1'), { pid: P2, at: now() }); mv.set(doc(A, `marks/p2_${ym}_phoneA`), { uid: 'phoneA', pid: P2, ym, d: { [dd]: true }, last: dd }, { merge: true }); mv.update(doc(A, `marks/p1_${ym}_phoneA`), { ['d.' + dd]: deleteField(), last: dd });
await t('옛 이름에서 새 이름으로', yes(mv.commit()));
await t('옛 이름에 다시 표시', no(updateDoc(doc(A, `marks/p1_${ym}_phoneA`), { ['d.' + dd]: true })));
await t('내는 사람이 명단 고치기', no(updateDoc(doc(A, 'club/roster'), { 'people.p9': { g: '1기', n: 'x' } }))); await t('내는 사람이 코드 보기', no(getDoc(doc(A, 'secret/join'))));
// 볼 사람: 읽기만
await t('볼 사람 큐티', yes(getDocs(collection(vw, 'entries')))); await t('볼 사람 기록', yes(getDocs(query(collection(vw, 'marks'), where('ym', '==', ym))))); await t('볼 사람 명단', yes(getDoc(doc(vw, 'club/roster'))));
await t('볼 사람 코드', no(getDoc(doc(vw, 'secret/join')))); await t('볼 사람 큐티 지우기', no(deleteDoc(doc(vw, 'entries/phoneA_note-1')))); await t('볼 사람 명단 고치기', no(updateDoc(doc(vw, 'club/roster'), { 'people.p1.n': 'x' })));
await t('볼 사람이 사람 추가', no(setDoc(doc(vw, 'staff/zz'), { role: 'viewer', name: 'z', email: 'z', changed: false }))); await t('볼 사람이 관리자 되기', no(updateDoc(doc(vw, 'staff/viewer'), { role: 'admin' }))); await t('볼 사람 목록', no(getDocs(collection(vw, 'staff'))));
await t('볼 사람 자기 것', yes(getDoc(doc(vw, 'staff/viewer')))); await t('볼 사람 큐티 고치기', no(updateDoc(doc(vw, 'entries/phoneA_note-1'), { text: 'x' })));
// 처음 비밀번호를 안 바꾼 사람
await t('비번 바꾸기 전 관리자 큐티', no(getDocs(collection(fresh, 'entries')))); await t('비번 바꾸기 전 코드', no(getDoc(doc(fresh, 'secret/join')))); await t('비번 바꾸기 전 자기 것', yes(getDoc(doc(fresh, 'staff/fresh'))));
await t('비번 바꾸기 전 볼 사람', no(getDocs(collection(nv, 'entries')))); await t('바꾸며 역할도 올리기', no(updateDoc(doc(nv, 'staff/newviewer'), { changed: true, role: 'admin' })));
await t('비번 바꿈 표시', yes(updateDoc(doc(nv, 'staff/newviewer'), { changed: true }))); await t('바꾼 뒤 큐티', yes(getDocs(collection(nv, 'entries')))); await t('첫 관리자 바꿈 표시', yes(updateDoc(doc(fresh, 'staff/fresh'), { changed: true })));
// 관리자
await t('관리자 큐티', yes(getDocs(collection(adm, 'entries')))); await t('관리자 코드', yes(getDoc(doc(adm, 'secret/join')))); await t('관리자 명단 고치기', yes(updateDoc(doc(adm, 'club/roster'), { 'people.p3': { g: '14기', n: '새예시' } })));
await t('관리자 예배 일정', yes(setDoc(doc(adm, 'club/main'), { off: { '2026-12-19': true } }, { merge: true }))); await t('짧은 코드', no(setDoc(doc(adm, 'secret/join'), { code: '1234' })));
await t('볼 사람 추가', yes(setDoc(doc(adm, 'staff/v2'), { role: 'viewer', name: '둘째', email: 'b@example.com', changed: false }))); await t('관리자가 관리자 추가', no(setDoc(doc(adm, 'staff/a2'), { role: 'admin', name: 'x', email: 'x', changed: false })));
await t('볼 사람 목록', yes(getDocs(collection(adm, 'staff')))); await t('볼 사람이 스스로 다시 들어오기 전', yes(updateDoc(doc(adm, 'staff/viewer'), { off: true }))); await t('뺀 사람 큐티', no(getDocs(collection(vw, 'entries')))); await t('뺀 사람이 스스로 켜기', no(updateDoc(doc(vw, 'staff/viewer'), { off: false }))); await t('다시 넣기', yes(updateDoc(doc(adm, 'staff/viewer'), { off: false }))); await t('다시 넣은 사람 큐티', yes(getDocs(collection(vw, 'entries')))); await t('관리자가 역할 올리기', no(updateDoc(doc(adm, 'staff/viewer'), { role: 'admin' })));
await t('볼 사람 지우기', yes(deleteDoc(doc(adm, 'staff/viewer')))); await t('뺀 사람은 못 봄', no(getDocs(collection(vw, 'entries')))); await t('뺀 사람이 다시 들어오기', no(setDoc(doc(vw, 'staff/viewer'), { role: 'viewer', name: 'v', email: 'v', changed: false })));
await t('관리자 큐티 고치기', no(updateDoc(doc(adm, 'entries/phoneA_note-1'), { text: '바꾼 글' }))); await t('관리자 큐티 지우기', yes(deleteDoc(doc(adm, 'entries/phoneA_note-1')))); await t('관리자 표시 지우기', yes(updateDoc(doc(adm, `marks/p2_${ym}_phoneA`), { ['d.' + dd]: deleteField() })));
await t('관리자가 냄 표시 만들기', no(updateDoc(doc(adm, `marks/p2_${ym}_phoneA`), { 'd.01': true }))); await t('관리자 자기 지우기', no(deleteDoc(doc(adm, 'staff/admin'))));
await t('기기 확인', yes(setDoc(doc(adm, 'claims/p1'), { uids: ['phoneA', 'phoneB'] })));
// 관리자가 대신 올리기
const ae = (pid, date, more) => ({ uid: 'adm', key: pid + '_' + date, pid, date, title: '', passage: '', text: '받은 글', at: now(), first: now(), photos: 0, ...more });
const ph = (pid, date, more) => ({ entry: `adm_${pid}_${date}`, pid, date, n: 0, data: Bytes.fromUint8Array(new Uint8Array(1000)), w: 100, h: 100, at: now(), ...more });
await t('대신 올리기 글', yes(setDoc(doc(adm, `entries/adm_p1_${today}`), ae(P1, today)))); await t('대신 냄 기록', yes(setDoc(doc(adm, `marks/p1_${ym}_adm`), { uid: 'adm', pid: P1, ym, d: { [dd]: true } }, { merge: true })));
await t('글 없이 냄만', yes(setDoc(doc(adm, `entries/adm_p1_${today}`), ae(P1, today, { text: '' })))); await t('대신 올린 것 고치기', yes(setDoc(doc(adm, `entries/adm_p1_${today}`), ae(P1, today, { text: '고침', photos: 2 }))));
await t('대신 올릴 때 내일', no(setDoc(doc(adm, `entries/adm_p1_${kst(1)}`), ae(P1, kst(1))))); await t('대신 올릴 때 없는 사람', no(setDoc(doc(adm, `entries/adm_zz_${today}`), ae('zz', today)))); await t('관리자가 본인 글인 척', no(setDoc(doc(adm, 'entries/phoneA_note-77'), { ...ae(P1, today), uid: 'phoneA', key: 'note-77' })));
await t('사진 올리기', yes(setDoc(doc(adm, 'photos/x1'), ph(P1, today)))); await t('너무 큰 사진', no(setDoc(doc(adm, 'photos/x2'), ph(P1, today, { data: Bytes.fromUint8Array(new Uint8Array(700001)) })))); await t('사진이 아닌 글', no(setDoc(doc(adm, 'photos/x3'), ph(P1, today, { data: 'abc' }))));
await t('사진 자리 적기', yes(setDoc(doc(adm, 'club/photos'), { m: {} }))); await t('볼 사람 사진 보기', yes(getDocs(query(collection(nv, 'photos'), where('entry', '==', `adm_p1_${today}`))))); await t('볼 사람 사진 올리기', no(setDoc(doc(nv, 'photos/x4'), ph(P1, today)))); await t('볼 사람 사진 지우기', no(deleteDoc(doc(nv, 'photos/x1')))); await t('볼 사람 대신 올리기', no(setDoc(doc(nv, `entries/adm_p1_${today}`), ae(P1, today)))); await t('볼 사람 냄 표시', no(setDoc(doc(nv, `marks/p1_${ym}_adm`), { uid: 'adm', pid: P1, ym, d: { [dd]: true } })));
await t('내는 사람 사진 보기', no(getDoc(doc(A, 'photos/x1')))); await t('내는 사람 사진 목록', no(getDocs(collection(A, 'photos')))); await t('내는 사람 사진 올리기', no(setDoc(doc(A, 'photos/x5'), ph(P2, today)))); await t('내는 사람이 관리자인 척', no(setDoc(doc(A, `entries/adm_p2_${today}`), ae(P2, today)))); await t('내는 사람이 관리자 표시', no(setDoc(doc(A, `marks/p2_${ym}_adm`), { uid: 'adm', pid: P2, ym, d: { [dd]: true } }))); await t('내는 사람 사진 자리', no(getDoc(doc(A, 'club/photos')))); await t('모르는 사람 사진', no(getDoc(doc(X, 'photos/x1'))));
await t('사진 지우기', yes(deleteDoc(doc(adm, 'photos/x1')))); await t('대신 표시 지우기', yes(updateDoc(doc(adm, `marks/p1_${ym}_adm`), { ['d.' + dd]: deleteField() }))); await t('대신 올린 것 지우기', yes(deleteDoc(doc(adm, `entries/adm_p1_${today}`))));
// 코드 바꾸기
await t('코드 바꾸기', yes(setDoc(doc(adm, 'secret/join'), { code: 'new-code-22' }))); await t('옛 코드 기기 명단', no(getDoc(doc(A, 'club/roster')))); await t('옛 코드 기기 제출', no(setDoc(doc(Bb, 'entries/phoneB_note-1'), entry('phoneB', 'note-1', P1, today))));
await t('새 코드 넣기', yes(setDoc(doc(Bb, 'members/phoneB'), { code: 'new-code-22', pid: P1, at: now() }))); await t('새 코드 뒤 제출', yes(send(Bb, 'phoneB', 'note-1', P1, today)));
// 마감: 서버 시각으로. 한 주 첫날 0시(한국)부터 due분, duex는 그 주만, shut보다 앞선 주는 닫힘
const DAY = 86400e3, k0 = Math.floor((Date.now() + 9 * 3600e3) / DAY), wdOf = k => (k + 4) % 7, ws = k => k - (wdOf(k) - 3 + 7) % 7;   // 1970-01-01은 목요일
const isoK = k => new Date(k * DAY).toISOString().slice(0, 10), W = ws(k0), nowMin = k => Math.floor((Date.now() + 9 * 3600e3 - k * DAY) / 60e3);   // 그 주 첫날부터 지금까지 몇 분
const plan = v => env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'club/main'), { dept: '시험부', first: 3, off: {}, ...v }));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'members/phoneB'), { code: 'new-code-22', pid: P1 }));
let nn = 100; const sub = k => send(Bb, 'phoneB', 'note-' + (++nn), P1, isoK(k));
const lastW = W - 7, n0 = nowMin(lastW);
await plan({ due: n0 + 2 }); await t('지난주, 마감 2분 전', yes(sub(lastW))); await t('지난주 마지막 날, 마감 2분 전', yes(sub(lastW + 6))); await t('두 주 전은 닫힘', no(sub(lastW - 7)));
await plan({ due: n0 }); await t('지난주, 마감 막 지남', no(sub(lastW))); await t('지난주 마지막 날, 막 지남', no(sub(lastW + 6))); await t('이번 주는 열림', yes(sub(W)));
await plan({ due: n0 - 540 }); await t('한국 시각으로 9시간 전 마감', no(sub(lastW)));
await plan({ due: nowMin(W) }); await t('이번 주도 막 닫힘', no(sub(W)));
await plan({ due: n0, duex: { [lastW]: n0 + 60 } }); await t('지난주만 늦춤', yes(sub(lastW))); await t('늦춘 주 말고는 그대로', no(sub(lastW - 7)));
await plan({ due: n0 + 60, duex: { [lastW]: n0 - 1 } }); await t('지난주만 당김', no(sub(lastW)));
await plan({ due: n0 + 9000, shut: W }); await t('기본값을 늘려도 끝난 주는 닫힘', no(sub(lastW))); await t('기본값을 늘린 뒤 이번 주', yes(sub(W)));
await plan({ due: n0 + 9000, shut: W, duex: { [lastW]: n0 + 60 } }); await t('끝난 주를 관리자가 다시 엶', yes(sub(lastW)));
await plan({}); await t('마감값이 없으면 다음 화요일 20:00', nowMin(lastW) < 9840 ? yes(sub(lastW)) : no(sub(lastW)));
// 닫힌 주의 것은 굳어요
await plan({ due: n0 + 60 }); await t('닫히기 전에 냄', yes(send(Bb, 'phoneB', 'frozen', P1, isoK(lastW + 1))));
let ff; await env.withSecurityRulesDisabled(async c => { ff = (await getDoc(doc(c.firestore(), 'entries/phoneB_frozen'))).data().first; });
await plan({ due: n0 }); const lm = isoK(lastW + 1), lmk = `marks/p1_${lm.slice(0, 7)}_phoneB`;
await t('닫힌 뒤 글 고치기', no(updateDoc(doc(Bb, 'entries/phoneB_frozen'), { text: '늦게 고침', at: now() }))); await t('닫힌 글을 열린 날로 옮기기', no(updateDoc(doc(Bb, 'entries/phoneB_frozen'), { date: isoK(W), at: now() })));
await t('닫힌 뒤 냄 표시 지우기', no(updateDoc(doc(Bb, lmk), { ['d.' + lm.slice(8)]: deleteField(), last: lm.slice(8) }))); await t('닫힌 날 표시를 열린 날인 척', no(updateDoc(doc(Bb, `marks/p1_${isoK(W).slice(0, 7)}_phoneB`), { ['d.' + isoK(lastW + 2).slice(8)]: true, last: isoK(W).slice(8) })));
await t('last 없이 표시', no(setDoc(doc(Bb, `marks/p1_${isoK(W).slice(0, 7)}_phoneB`), { uid: 'phoneB', pid: P1, ym: isoK(W).slice(0, 7), d: { [isoK(W).slice(8)]: true } })));
await t('닫힌 뒤 관리자 대신 올리기', yes(setDoc(doc(adm, `entries/adm_p1_${lm}`), ae(P1, lm)))); await t('마감 뒤 자취', yes(setDoc(doc(adm, 'late/l1'), { pid: P1, date: lm, what: 'add', at: now() }))); await t('관리자 자취 보기', yes(getDocs(collection(adm, 'late'))));
await t('볼 사람 자취 보기', no(getDocs(collection(nv, 'late')))); await t('내는 사람 자취 보기', no(getDocs(collection(Bb, 'late')))); await t('내는 사람 마감 바꾸기', no(updateDoc(doc(Bb, 'club/main'), { due: 20000 }))); await t('볼 사람 마감 바꾸기', no(updateDoc(doc(nv, 'club/main'), { due: 20000 }))); await t('이상한 마감', no(updateDoc(doc(adm, 'club/main'), { due: '화요일' }))); await t('관리자 마감 바꾸기', yes(updateDoc(doc(adm, 'club/main'), { due: 9840, shut: W })));
// 명단에서 뺀 사람: 지난 기록은 남고, 더는 낼 수 없어요
await plan({ due: n0 + 60 }); await t('명단에서 빼기', yes(updateDoc(doc(adm, 'club/roster'), { 'people.p1.e': isoK(W) }))); await t('뺀 사람 제출', no(sub(W))); await t('뺀 사람 지난 기록 고치기', yes(setDoc(doc(adm, `entries/adm_p1_${lm}`), ae(P1, lm))));
await env.cleanup();
console.log(`${ok}개 맞음, ${bad}개 틀림`);
process.exit(bad ? 1 : 0);
