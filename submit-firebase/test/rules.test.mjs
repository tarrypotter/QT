// 보안 규칙 시험. 에뮬레이터에서만 돌아요(진짜 자료를 건드리지 않음). 돌리는 법은 submit-firebase/README.md
import fs from 'node:fs';
import { initializeTestEnvironment, assertSucceeds as yes, assertFails as no } from '@firebase/rules-unit-testing';
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp as now, writeBatch, deleteField, Bytes, collectionGroup, getAggregateFromServer, count, sum } from 'firebase/firestore';
const env = await initializeTestEnvironment({ projectId: 'demo-qt', firestore: { host: '127.0.0.1', port: 8085, rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') } });
let ok = 0, bad = 0;
const t = async (name, p) => { try { await p; ok++; } catch (e) { bad++; console.log('❌', name, String(e.message).slice(0, 200)); } };
const CODE = 'AAAAAA', P1 = 'p1', P2 = 'p2';
const kst = n => new Date(Date.now() + 9 * 3600e3 + n * 86400e3).toISOString().slice(0, 10);
const today = kst(0), ym = today.slice(0, 7), dd = today.slice(8);
await env.clearFirestore();
await env.withSecurityRulesDisabled(async c => {
  const d = c.firestore();
  await setDoc(doc(d, 'depts/D1/secret/join'), { code: CODE }); await setDoc(doc(d, 'pins/' + CODE), { dept: 'D1' });
  await setDoc(doc(d, 'depts/D1/club/main'), { dept: '시험부' });
  await setDoc(doc(d, 'depts/D1/club/roster'), { people: { p1: { g: '10기', n: '강예시' }, p2: { g: '11기', n: '라연습' } } });
  await setDoc(doc(d, 'staff/admin'), { dept: 'D1', role: 'admin', changed: true });
  await setDoc(doc(d, 'staff/fresh'), { dept: 'D1', role: 'admin' });
  await setDoc(doc(d, 'staff/viewer'), { dept: 'D1', role: 'viewer', name: '볼 사람', email: 'v@example.com', changed: true });
  await setDoc(doc(d, 'staff/newviewer'), { dept: 'D1', role: 'viewer', name: '새 사람', email: 'n@example.com', changed: false });
});
const db = id => (id ? env.authenticatedContext(id) : env.unauthenticatedContext()).firestore();
const out = db(null), A = db('phoneA'), Bb = db('phoneB'), X = db('stranger'), adm = db('admin'), fresh = db('fresh'), vw = db('viewer'), nv = db('newviewer');
const entry = (uid, key, pid, date, more) => ({ uid, key, pid, date, title: '제목', passage: '시편 23편', text: '[내용]\n시험', at: now(), first: now(), ...more });

const setPin = (d, dept, old, c) => { const b = writeBatch(d); if (old) b.delete(doc(d, 'pins/' + old)); b.set(doc(d, `depts/${dept}/secret/join`), { code: c }); b.set(doc(d, 'pins/' + c), { dept }); return b.commit(); };
// 코드 없이는 아무것도
for (const [n, d] of [['로그인 전', out], ['코드 없는 기기', X]]) {
  await t(n + ' 명단', no(getDoc(doc(d, 'depts/D1/club/roster')))); await t(n + ' 설정', no(getDoc(doc(d, 'depts/D1/club/main'))));
  await t(n + ' 코드', no(getDoc(doc(d, 'depts/D1/secret/join')))); await t(n + ' 큐티 목록', no(getDocs(collection(d, 'depts/D1/entries')))); await t(n + ' 기록', no(getDocs(collection(d, 'depts/D1/marks'))));
  await t(n + ' 관리자 목록', no(getDocs(query(collection(d, 'staff'), where('dept', '==', 'D1'))))); await t(n + ' 기기 목록', no(getDocs(collection(d, 'depts/D1/members'))));
}
await t('코드 없이 제출', no(setDoc(doc(X, 'depts/D1/entries/stranger_note-1'), entry('stranger', 'note-1', P1, today))));
await t('틀린 코드', no(setDoc(doc(X, 'depts/D1/members/stranger'), { code: 'WRNGPN', at: now() })));
await t('남의 기기 자리', no(setDoc(doc(X, 'depts/D1/members/phoneA'), { code: CODE, at: now() })));
await t('코드 문서 고치기', no(setDoc(doc(X, 'depts/D1/secret/join'), { code: 'STRNGR' })));
await t('스스로 관리자 되기', no(setDoc(doc(X, 'staff/stranger'), { dept: 'D1', role: 'admin', changed: true })));
await t('스스로 볼 사람 되기', no(setDoc(doc(X, 'staff/stranger'), { dept: 'D1', role: 'viewer', name: 'x', email: 'x', changed: false })));
// 맞는 코드
await t('맞는 코드', yes(setDoc(doc(A, 'depts/D1/members/phoneA'), { code: CODE, at: now() })));
await t('이름 고르기 전 제출', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-1'), entry('phoneA', 'note-1', P1, today))));
await t('명단 보기', yes(getDoc(doc(A, 'depts/D1/club/roster')))); await t('설정 보기', yes(getDoc(doc(A, 'depts/D1/club/main'))));
await t('명단에 없는 이름', no(setDoc(doc(A, 'depts/D1/members/phoneA'), { code: CODE, pid: 'nobody', at: now() })));
await t('이름 고르기', yes(setDoc(doc(A, 'depts/D1/members/phoneA'), { code: CODE, pid: P1, at: now() })));
await t('이름 표시', yes(setDoc(doc(A, 'depts/D1/claims/p1'), { uids: ['phoneA'] })));
await t('남의 이름 표시', no(setDoc(doc(A, 'depts/D1/claims/p2'), { uids: ['phoneA'] })));
await t('B 기기 같은 이름', yes(setDoc(doc(Bb, 'depts/D1/members/phoneB'), { code: CODE, pid: P1, at: now() })));
await t('먼저 쓴 표시 빼앗기', no(setDoc(doc(Bb, 'depts/D1/claims/p1'), { uids: ['phoneB'] })));
// 제출
const send = (d, uid, key, pid, date, more, mk) => { const b = writeBatch(d); b.set(doc(d, `depts/D1/entries/${uid}_${key}`), entry(uid, key, pid, date, more)); b.set(doc(d, `depts/D1/marks/${pid}_${date.slice(0, 7)}_${uid}`), { uid, pid, ym: date.slice(0, 7), d: { [date.slice(8)]: true }, last: date.slice(8), at: now(), ...mk }, { merge: true }); return b.commit(); };
await t('제출', yes(send(A, 'phoneA', 'note-1', P1, today)));
await t('낸 사람이 자기 글 다시 읽기', yes(getDoc(doc(A, 'depts/D1/entries/phoneA_note-1')))); await t('자기 기기 것 찾기', yes(getDocs(query(collection(A, 'depts/D1/entries'), where('uid', '==', 'phoneA'), where('key', '==', 'note-1'))))); await t('다른 기기가 읽기', no(getDoc(doc(Bb, 'depts/D1/entries/phoneA_note-1')))); await t('다른 기기 것 찾기', no(getDocs(query(collection(Bb, 'depts/D1/entries'), where('uid', '==', 'phoneA'))))); await t('큐티 목록 읽기', no(getDocs(collection(A, 'depts/D1/entries'))));
await t('이름으로 찾아 읽기', no(getDocs(query(collection(A, 'depts/D1/entries'), where('pid', '==', P1))))); await t('부서원 냄 기록', yes(getDocs(collection(A, 'depts/D1/marks')))); await t('바뀐 기록만', yes(getDocs(query(collection(A, 'depts/D1/marks'), where('at', '>', new Date(0)))))); await t('달로 기록', yes(getDocs(query(collection(A, 'depts/D1/marks'), where('ym', 'in', [ym])))));
let first; await env.withSecurityRulesDisabled(async c => { first = (await getDoc(doc(c.firestore(), 'depts/D1/entries/phoneA_note-1'))).data().first; });
await t('자기 것 고친 글로', yes(updateDoc(doc(A, 'depts/D1/entries/phoneA_note-1'), { text: '고친 글', title: '제목', at: now() })));
await t('처음 낸 때 바꾸기', no(updateDoc(doc(A, 'depts/D1/entries/phoneA_note-1'), { first: now(), at: now() })));
await t('남의 큐티 덮기', no(setDoc(doc(Bb, 'depts/D1/entries/phoneA_note-1'), entry('phoneB', 'note-1', P1, today, { first }))));
await t('남의 기기인 척', no(setDoc(doc(Bb, 'depts/D1/entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today))));
await t('고른 이름과 다른 이름으로', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-2'), entry('phoneA', 'note-2', P2, today))));
await t('내일 날짜', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-3'), entry('phoneA', 'note-3', P1, kst(1)))));
await t('마감한 지난 날짜', no(send(A, 'phoneA', 'note-4', P1, kst(-15))));
await t('엉뚱한 날짜', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-5'), entry('phoneA', 'note-5', P1, '2026-13-99'))));
await t('빈 글', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-6'), entry('phoneA', 'note-6', P1, today, { text: '' }))));
await t('2만 자', yes(setDoc(doc(A, 'depts/D1/entries/phoneA_note-7'), entry('phoneA', 'note-7', P1, today, { text: '가'.repeat(20000) }))));
await t('2만 자 넘음', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-8'), entry('phoneA', 'note-8', P1, today, { text: '가'.repeat(20001) }))));
await t('없는 칸 끼워 넣기', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today, { ok: true }))));
await t('낸 때 속이기', no(setDoc(doc(A, 'depts/D1/entries/phoneA_note-9'), entry('phoneA', 'note-9', P1, today, { at: new Date(0) }))));
await t('낸 것 지우기', no(deleteDoc(doc(A, 'depts/D1/entries/phoneA_note-1'))));
await t('남의 냄 기록', no(setDoc(doc(A, `depts/D1/marks/p2_${ym}_phoneA`), { uid: 'phoneA', pid: P2, ym, d: { [dd]: true }, at: now() })));
await t('남의 기록 고치기', no(updateDoc(doc(Bb, `depts/D1/marks/p1_${ym}_phoneA`), { ['d.' + dd]: deleteField(), at: now() })));
await t('이상한 기록', no(setDoc(doc(A, `depts/D1/marks/p1_${ym}_phoneA`), { uid: 'phoneA', pid: P1, ym, d: { 99: true }, last: dd, at: now() })));
// 이름을 잘못 골랐을 때 옮기기
await t('이름 바꾸기', yes(setDoc(doc(A, 'depts/D1/members/phoneA'), { code: CODE, pid: P2, at: now() })));
const mv = writeBatch(A); mv.update(doc(A, 'depts/D1/entries/phoneA_note-1'), { pid: P2, at: now() }); mv.set(doc(A, `depts/D1/marks/p2_${ym}_phoneA`), { uid: 'phoneA', pid: P2, ym, d: { [dd]: true }, last: dd, at: now() }, { merge: true }); mv.update(doc(A, `depts/D1/marks/p1_${ym}_phoneA`), { ['d.' + dd]: deleteField(), last: dd, at: now() });
await t('옛 이름에서 새 이름으로', yes(mv.commit()));
await t('옛 이름에 다시 표시', no(updateDoc(doc(A, `depts/D1/marks/p1_${ym}_phoneA`), { ['d.' + dd]: true, last: dd, at: now() })));
await t('내는 사람이 명단 고치기', no(updateDoc(doc(A, 'depts/D1/club/roster'), { 'people.p9': { g: '1기', n: 'x' } }))); await t('내는 사람이 코드 보기', no(getDoc(doc(A, 'depts/D1/secret/join'))));
// 볼 사람: 읽기만
await t('볼 사람 큐티', yes(getDocs(collection(vw, 'depts/D1/entries')))); await t('볼 사람 기록', yes(getDocs(query(collection(vw, 'depts/D1/marks'), where('ym', '==', ym))))); await t('볼 사람 명단', yes(getDoc(doc(vw, 'depts/D1/club/roster'))));
await t('볼 사람 코드', no(getDoc(doc(vw, 'depts/D1/secret/join')))); await t('볼 사람 큐티 지우기', no(deleteDoc(doc(vw, 'depts/D1/entries/phoneA_note-1')))); await t('볼 사람 명단 고치기', no(updateDoc(doc(vw, 'depts/D1/club/roster'), { 'people.p1.n': 'x' })));
await t('볼 사람이 사람 추가', no(setDoc(doc(vw, 'staff/zz'), { dept: 'D1', role: 'viewer', name: 'z', email: 'z', changed: false }))); await t('볼 사람이 관리자 되기', no(updateDoc(doc(vw, 'staff/viewer'), { dept: 'D1', role: 'admin' }))); await t('볼 사람 목록', no(getDocs(query(collection(vw, 'staff'), where('dept', '==', 'D1')))));
await t('볼 사람 자기 것', yes(getDoc(doc(vw, 'staff/viewer')))); await t('볼 사람 큐티 고치기', no(updateDoc(doc(vw, 'depts/D1/entries/phoneA_note-1'), { text: 'x' })));
// 처음 비밀번호를 안 바꾼 사람
await t('비번 바꾸기 전 관리자 큐티', no(getDocs(collection(fresh, 'depts/D1/entries')))); await t('비번 바꾸기 전 코드', no(getDoc(doc(fresh, 'depts/D1/secret/join')))); await t('비번 바꾸기 전 자기 것', yes(getDoc(doc(fresh, 'staff/fresh'))));
await t('비번 바꾸기 전 볼 사람', no(getDocs(collection(nv, 'depts/D1/entries')))); await t('바꾸며 역할도 올리기', no(updateDoc(doc(nv, 'staff/newviewer'), { changed: true, role: 'admin' })));
await t('비번 바꿈 표시', yes(updateDoc(doc(nv, 'staff/newviewer'), { changed: true }))); await t('바꾼 뒤 큐티', yes(getDocs(collection(nv, 'depts/D1/entries')))); await t('첫 관리자 바꿈 표시', yes(updateDoc(doc(fresh, 'staff/fresh'), { changed: true })));
// 관리자
await t('관리자 큐티', yes(getDocs(collection(adm, 'depts/D1/entries')))); await t('관리자 코드', yes(getDoc(doc(adm, 'depts/D1/secret/join')))); await t('관리자 명단 고치기', yes(updateDoc(doc(adm, 'depts/D1/club/roster'), { 'people.p3': { g: '14기', n: '새예시' } })));
await t('관리자 예배 일정', yes(setDoc(doc(adm, 'depts/D1/club/main'), { off: { '2026-12-19': true } }, { merge: true }))); await t('짧은 코드', no(setPin(adm, 'D1', CODE, '1234')));
await t('볼 사람 추가', yes(setDoc(doc(adm, 'staff/v2'), { dept: 'D1', role: 'viewer', name: '둘째', email: 'b@example.com', changed: false }))); await t('관리자가 관리자 추가', no(setDoc(doc(adm, 'staff/a2'), { dept: 'D1', role: 'admin', name: 'x', email: 'x', changed: false })));
await t('볼 사람 목록', yes(getDocs(query(collection(adm, 'staff'), where('dept', '==', 'D1'))))); await t('볼 사람이 스스로 다시 들어오기 전', yes(updateDoc(doc(adm, 'staff/viewer'), { off: true }))); await t('뺀 사람 큐티', no(getDocs(collection(vw, 'depts/D1/entries')))); await t('뺀 사람이 스스로 켜기', no(updateDoc(doc(vw, 'staff/viewer'), { off: false }))); await t('다시 넣기', yes(updateDoc(doc(adm, 'staff/viewer'), { off: false }))); await t('다시 넣은 사람 큐티', yes(getDocs(collection(vw, 'depts/D1/entries')))); await t('관리자가 역할 올리기', no(updateDoc(doc(adm, 'staff/viewer'), { dept: 'D1', role: 'admin' })));
await t('볼 사람 지우기', yes(deleteDoc(doc(adm, 'staff/viewer')))); await t('뺀 사람은 못 봄', no(getDocs(collection(vw, 'depts/D1/entries')))); await t('뺀 사람이 다시 들어오기', no(setDoc(doc(vw, 'staff/viewer'), { dept: 'D1', role: 'viewer', name: 'v', email: 'v', changed: false })));
await t('관리자 큐티 고치기', no(updateDoc(doc(adm, 'depts/D1/entries/phoneA_note-1'), { text: '바꾼 글' }))); await t('관리자 큐티 지우기', yes(deleteDoc(doc(adm, 'depts/D1/entries/phoneA_note-1')))); await t('관리자 표시 지우기', yes(updateDoc(doc(adm, `depts/D1/marks/p2_${ym}_phoneA`), { ['d.' + dd]: deleteField(), at: now() })));
await t('관리자가 냄 표시 만들기', no(updateDoc(doc(adm, `depts/D1/marks/p2_${ym}_phoneA`), { 'd.01': true, at: now() }))); await t('관리자 자기 지우기', no(deleteDoc(doc(adm, 'staff/admin'))));
await t('기기 확인', yes(setDoc(doc(adm, 'depts/D1/claims/p1'), { uids: ['phoneA', 'phoneB'] })));
// 관리자가 대신 올리기
const ae = (pid, date, more) => ({ uid: 'adm', key: pid + '_' + date, pid, date, title: '', passage: '', text: '받은 글', at: now(), first: now(), photos: 0, ...more });
const ph = (pid, date, more) => ({ entry: `adm_${pid}_${date}`, uid: 'adm', pid, date, n: 0, data: Bytes.fromUint8Array(new Uint8Array(1000)), b: 1000, w: 100, h: 100, at: now(), ...more });
await t('대신 올리기 글', yes(setDoc(doc(adm, `depts/D1/entries/adm_p1_${today}`), ae(P1, today)))); await t('대신 냄 기록', yes(setDoc(doc(adm, `depts/D1/marks/p1_${ym}_adm`), { uid: 'adm', pid: P1, ym, d: { [dd]: true }, at: now() }, { merge: true })));
await t('글 없이 냄만', yes(setDoc(doc(adm, `depts/D1/entries/adm_p1_${today}`), ae(P1, today, { text: '' })))); await t('대신 올린 것 고치기', yes(setDoc(doc(adm, `depts/D1/entries/adm_p1_${today}`), ae(P1, today, { text: '고침', photos: 2 }))));
await t('대신 올릴 때 내일', no(setDoc(doc(adm, `depts/D1/entries/adm_p1_${kst(1)}`), ae(P1, kst(1))))); await t('대신 올릴 때 없는 사람', no(setDoc(doc(adm, `depts/D1/entries/adm_zz_${today}`), ae('zz', today)))); await t('관리자가 본인 글인 척', no(setDoc(doc(adm, 'depts/D1/entries/phoneA_note-77'), { ...ae(P1, today), uid: 'phoneA', key: 'note-77' })));
await t('사진 올리기', yes(setDoc(doc(adm, 'depts/D1/photos/x1'), ph(P1, today)))); await t('너무 큰 사진', no(setDoc(doc(adm, 'depts/D1/photos/x2'), ph(P1, today, { data: Bytes.fromUint8Array(new Uint8Array(700001)), b: 700001 })))); await t('사진이 아닌 글', no(setDoc(doc(adm, 'depts/D1/photos/x3'), ph(P1, today, { data: 'abc' }))));
await t('크기 속이기', no(setDoc(doc(adm, 'depts/D1/photos/x3'), ph(P1, today, { b: 1 })))); await t('사진 자리 세기', yes(getAggregateFromServer(collection(adm, 'depts/D1/photos'), { n: count(), b: sum('b') }))); await t('내는 사람이 사진 자리 세기', no(getAggregateFromServer(collection(A, 'depts/D1/photos'), { n: count() }))); await t('볼 사람 사진 보기', yes(getDocs(query(collection(nv, 'depts/D1/photos'), where('entry', '==', `adm_p1_${today}`))))); await t('볼 사람 사진 올리기', no(setDoc(doc(nv, 'depts/D1/photos/x4'), ph(P1, today)))); await t('볼 사람 사진 지우기', no(deleteDoc(doc(nv, 'depts/D1/photos/x1')))); await t('볼 사람 대신 올리기', no(setDoc(doc(nv, `depts/D1/entries/adm_p1_${today}`), ae(P1, today)))); await t('볼 사람 냄 표시', no(setDoc(doc(nv, `depts/D1/marks/p1_${ym}_adm`), { uid: 'adm', pid: P1, ym, d: { [dd]: true }, at: now() })));
await t('내는 사람 사진 보기', no(getDoc(doc(A, 'depts/D1/photos/x1')))); await t('내는 사람 사진 목록', no(getDocs(collection(A, 'depts/D1/photos')))); await t('내는 사람 사진 올리기', no(setDoc(doc(A, 'depts/D1/photos/x5'), ph(P2, today)))); await t('내는 사람이 관리자인 척', no(setDoc(doc(A, `depts/D1/entries/adm_p2_${today}`), ae(P2, today)))); await t('내는 사람이 관리자 표시', no(setDoc(doc(A, `depts/D1/marks/p2_${ym}_adm`), { uid: 'adm', pid: P2, ym, d: { [dd]: true }, at: now() }))); await t('내는 사람 사진 자리', no(getDoc(doc(A, 'depts/D1/club/photos')))); await t('모르는 사람 사진', no(getDoc(doc(X, 'depts/D1/photos/x1'))));
await t('사진 지우기', yes(deleteDoc(doc(adm, 'depts/D1/photos/x1')))); await t('대신 표시 지우기', yes(updateDoc(doc(adm, `depts/D1/marks/p1_${ym}_adm`), { ['d.' + dd]: deleteField(), at: now() }))); await t('대신 올린 것 지우기', yes(deleteDoc(doc(adm, `depts/D1/entries/adm_p1_${today}`))));
// 부서원이 사진(PDF도 쪽마다 사진)으로 내기
const K = `phoneA_p2_${today}`, mp = (n, more) => ({ entry: K, uid: 'phoneA', pid: P2, date: today, n, data: Bytes.fromUint8Array(new Uint8Array(1000)), b: 1000, w: 100, h: 140, at: now(), ...more }), pic = (d, id, v) => setDoc(doc(d, 'depts/D1/photos/' + id), v);
await t('부서원 사진', yes(pic(A, K + '_0', mp(0)))); await t('다시 올려 바꾸기', yes(pic(A, K + '_0', mp(0, { w: 90 })))); await t('열째 장', yes(pic(A, K + '_9', mp(9)))); await t('열한째 장', no(pic(A, K + '_10', mp(10)))); await t('번호와 쪽이 다름', no(pic(A, K + '_1', mp(2)))); await t('마음대로 번호', no(pic(A, 'mine-1', mp(1))));
await t('너무 큰 부서원 사진', no(pic(A, K + '_1', mp(1, { data: Bytes.fromUint8Array(new Uint8Array(400001)), b: 400001 })))); await t('크기 속인 부서원 사진', no(pic(A, K + '_1', mp(1, { b: 1 })))); await t('없는 칸 끼운 사진', no(pic(A, K + '_1', mp(1, { ok: 1 }))));
await t('다른 이름으로 사진', no(pic(A, `phoneA_p1_${today}_1`, mp(1, { pid: P1, entry: `phoneA_p1_${today}` })))); await t('남의 기기인 척 사진', no(pic(Bb, K + '_1', mp(1)))); await t('남의 사진 덮기', no(pic(Bb, K + '_0', mp(0, { uid: 'phoneB' })))); await t('관리자인 척 사진', no(pic(A, 'zz', ph(P2, today)))); await t('코드 없는 기기 사진', no(pic(X, `stranger_p2_${today}_0`, mp(0, { uid: 'stranger', entry: `stranger_p2_${today}` }))));
await t('마감한 날 사진', no(pic(A, `phoneA_p2_${kst(-15)}_0`, mp(0, { date: kst(-15), entry: `phoneA_p2_${kst(-15)}` })))); await t('내일 사진', no(pic(A, `phoneA_p2_${kst(1)}_0`, mp(0, { date: kst(1), entry: `phoneA_p2_${kst(1)}` }))));
await t('내 사진 다시 보기', yes(getDocs(query(collection(A, 'depts/D1/photos'), where('uid', '==', 'phoneA'), where('entry', '==', K))))); await t('남의 사진 보기', no(getDoc(doc(Bb, `depts/D1/photos/${K}_0`)))); await t('남의 사진 찾기', no(getDocs(query(collection(Bb, 'depts/D1/photos'), where('entry', '==', K))))); await t('관리자가 부서원 사진 보기', yes(getDocs(query(collection(adm, 'depts/D1/photos'), where('entry', '==', K))))); await t('볼 사람이 부서원 사진 보기', yes(getDoc(doc(nv, `depts/D1/photos/${K}_0`))));
await t('글 없이 사진만 내기', yes(send(A, 'phoneA', `p2_${today}`, P2, today, { text: '', photos: 2 }))); await t('글도 사진도 없이', no(setDoc(doc(A, 'depts/D1/entries/phoneA_empty-1'), entry('phoneA', 'empty-1', P2, today, { text: '', photos: 0 })))); await t('사진 수 이상함', no(setDoc(doc(A, 'depts/D1/entries/phoneA_empty-1'), entry('phoneA', 'empty-1', P2, today, { photos: 11 })))); await t('사진 수가 글자', no(setDoc(doc(A, 'depts/D1/entries/phoneA_empty-1'), entry('phoneA', 'empty-1', P2, today, { photos: '3' }))));
await t('남의 사진 지우기', no(deleteDoc(doc(Bb, `depts/D1/photos/${K}_9`)))); await t('내 사진 지우기', yes(deleteDoc(doc(A, `depts/D1/photos/${K}_9`)))); await t('볼 사람이 부서원 사진 지우기', no(deleteDoc(doc(nv, `depts/D1/photos/${K}_0`))));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'depts/D1/photos/old1'), mp(0, { date: kst(-15) }))); await t('마감한 날 내 사진 지우기', no(deleteDoc(doc(A, 'depts/D1/photos/old1')))); await t('관리자가 옛 사진 지우기', yes(deleteDoc(doc(adm, 'depts/D1/photos/old1'))));

// 코드 바꾸기
await t('코드 바꾸기', yes(setPin(adm, 'D1', CODE, 'BBBBBB'))); await t('옛 코드 기기 명단', no(getDoc(doc(A, 'depts/D1/club/roster')))); await t('옛 코드 기기 내 사진', no(getDoc(doc(A, `depts/D1/photos/${K}_0`)))); await t('옛 코드 기기 제출', no(setDoc(doc(Bb, 'depts/D1/entries/phoneB_note-1'), entry('phoneB', 'note-1', P1, today))));
await t('새 코드 넣기', yes(setDoc(doc(Bb, 'depts/D1/members/phoneB'), { code: 'BBBBBB', pid: P1, at: now() }))); await t('새 코드 뒤 제출', yes(send(Bb, 'phoneB', 'note-1', P1, today)));
// 마감: 서버 시각으로. 한 주 첫날 0시(한국)부터 due분, duex는 그 주만, shut보다 앞선 주는 닫힘
const DAY = 86400e3, k0 = Math.floor((Date.now() + 9 * 3600e3) / DAY), wdOf = k => (k + 4) % 7, ws = k => k - (wdOf(k) - 3 + 7) % 7;   // 1970-01-01은 목요일
const isoK = k => new Date(k * DAY).toISOString().slice(0, 10), W = ws(k0), nowMin = k => Math.floor((Date.now() + 9 * 3600e3 - k * DAY) / 60e3);   // 그 주 첫날부터 지금까지 몇 분
const plan = v => env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'depts/D1/club/main'), { dept: '시험부', first: 3, off: {}, ...v }));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'depts/D1/members/phoneB'), { code: 'BBBBBB', pid: P1 }));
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
let ff; await env.withSecurityRulesDisabled(async c => { ff = (await getDoc(doc(c.firestore(), 'depts/D1/entries/phoneB_frozen'))).data().first; });
await plan({ due: n0 }); const lm = isoK(lastW + 1), lmk = `depts/D1/marks/p1_${lm.slice(0, 7)}_phoneB`;
await t('닫힌 뒤 글 고치기', no(updateDoc(doc(Bb, 'depts/D1/entries/phoneB_frozen'), { text: '늦게 고침', at: now() }))); await t('닫힌 글을 열린 날로 옮기기', no(updateDoc(doc(Bb, 'depts/D1/entries/phoneB_frozen'), { date: isoK(W), at: now() })));
await t('닫힌 뒤 냄 표시 지우기', no(updateDoc(doc(Bb, lmk), { ['d.' + lm.slice(8)]: deleteField(), last: lm.slice(8), at: now() }))); await t('닫힌 날 표시를 열린 날인 척', no(updateDoc(doc(Bb, `depts/D1/marks/p1_${isoK(W).slice(0, 7)}_phoneB`), { ['d.' + isoK(lastW + 2).slice(8)]: true, last: isoK(W).slice(8), at: now() })));
await t('last 없이 표시', no(setDoc(doc(Bb, `depts/D1/marks/p1_${isoK(W).slice(0, 7)}_phoneB`), { uid: 'phoneB', pid: P1, ym: isoK(W).slice(0, 7), d: { [isoK(W).slice(8)]: true }, at: now() })));
await t('닫힌 뒤 관리자 대신 올리기', yes(setDoc(doc(adm, `depts/D1/entries/adm_p1_${lm}`), ae(P1, lm)))); await t('마감 뒤 자취', yes(setDoc(doc(adm, 'depts/D1/late/l1'), { pid: P1, date: lm, what: 'add', at: now() }))); await t('관리자 자취 보기', yes(getDocs(collection(adm, 'depts/D1/late'))));
await t('볼 사람 자취 보기', no(getDocs(collection(nv, 'depts/D1/late')))); await t('내는 사람 자취 보기', no(getDocs(collection(Bb, 'depts/D1/late')))); await t('내는 사람 마감 바꾸기', no(updateDoc(doc(Bb, 'depts/D1/club/main'), { due: 20000 }))); await t('볼 사람 마감 바꾸기', no(updateDoc(doc(nv, 'depts/D1/club/main'), { due: 20000 }))); await t('이상한 마감', no(updateDoc(doc(adm, 'depts/D1/club/main'), { due: '화요일' }))); await t('관리자 마감 바꾸기', yes(updateDoc(doc(adm, 'depts/D1/club/main'), { due: 9840, shut: W })));
// 명단에서 뺀 사람: 지난 기록은 남고, 더는 낼 수 없어요
await plan({ due: n0 + 60 }); await t('명단에서 빼기', yes(updateDoc(doc(adm, 'depts/D1/club/roster'), { 'people.p1.e': isoK(W) }))); await t('뺀 사람 제출', no(sub(W))); await t('뺀 사람 지난 기록 고치기', yes(setDoc(doc(adm, `depts/D1/entries/adm_p1_${lm}`), ae(P1, lm))));
// 부서원에게 자기 기록만 보이게
await plan({ show: false }); await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'depts/D1/members/phoneA'), { code: 'BBBBBB', pid: P2 }));
await t('자기 기록만: 전체 막힘', no(getDocs(collection(A, 'depts/D1/marks')))); await t('자기 기록만: 달로 막힘', no(getDocs(query(collection(A, 'depts/D1/marks'), where('ym', '==', ym))))); await t('자기 기록만: 남의 것', no(getDocs(query(collection(A, 'depts/D1/marks'), where('pid', '==', P1))))); await t('자기 기록만: 내 것', yes(getDocs(query(collection(A, 'depts/D1/marks'), where('pid', '==', P2))))); await t('볼 사람은 그대로 다 봄', yes(getDocs(collection(nv, 'depts/D1/marks'))));
await t('부서원이 보이기 바꾸기', no(updateDoc(doc(A, 'depts/D1/club/main'), { show: true }))); await t('이상한 보이기', no(updateDoc(doc(adm, 'depts/D1/club/main'), { show: 'x' }))); await t('관리자 보이기 바꾸기', yes(updateDoc(doc(adm, 'depts/D1/club/main'), { show: true }))); await t('다시 전체 보임', yes(getDocs(collection(A, 'depts/D1/marks'))));

// 부서 만들기: 이메일로 가입한 사람이면 누구나, 한 계정에 한 부서
const mail = (id, p = 'password') => env.authenticatedContext(id, { email: id + '@example.com', firebase: { sign_in_provider: p } }).firestore();
const F2 = mail('boss2'), F3 = mail('boss3'), AN = env.authenticatedContext('anon9', { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const found = (d, id, more) => setDoc(doc(d, 'staff/' + id), { dept: id, role: 'admin', name: '새 관리자', email: id + '@example.com', changed: true, ...more });
await t('로그인 없이 부서 만들기', no(found(out, 'boss2'))); await t('익명으로 부서 만들기', no(found(AN, 'anon9'))); await t('익명이 이메일을 빼고', no(found(AN, 'anon9', { email: '' })));
await t('남의 부서 관리자로', no(found(F2, 'boss2', { dept: 'D1' }))); await t('이메일 속이기', no(found(F2, 'boss2', { email: 'x@example.com' }))); await t('남의 번호로', no(found(F2, 'boss3'))); await t('없는 칸 끼워 넣기', no(found(F2, 'boss2', { x: 1 })));
await t('부서 만들기', yes(found(F2, 'boss2'))); await t('두 번 만들기', no(found(F2, 'boss2', { name: '다른 이름' }))); await t('둘째 부서 만들기', yes(found(F3, 'boss3')));
await t('예전 가입 코드 문서 읽기', no(getDoc(doc(F2, 'gate/signup')))); await t('예전 가입 기록 쓰기', no(setDoc(doc(F2, 'signups/boss2'), { code: 'x', at: now() })));
await t('볼 사람이 부서 만들기', no(found(mail('v2'), 'v2')));
await t('입장 코드만 적고 pins 없이', no(setDoc(doc(F2, 'depts/boss2/secret/join'), { code: 'CCCCCC' }))); await t('pins만 적기', no(setDoc(doc(F2, 'pins/CCCCCC'), { dept: 'boss2' }))); await t('첫 입장 코드', yes(setPin(F2, 'boss2', null, 'CCCCCC')));
await t('다른 부서 입장 코드 빼앗기', no(setPin(F2, 'boss2', 'CCCCCC', 'BBBBBB'))); await t('다른 부서 입장 코드 지우기', no(deleteDoc(doc(F2, 'pins/BBBBBB')))); await t('남의 부서로 가는 입장 코드', no(setDoc(doc(F2, 'pins/DDDDDD'), { dept: 'D1' }))); await t('쓰고 있는 자기 입장 코드만 지우기', no(deleteDoc(doc(F2, 'pins/CCCCCC')))); await t('숫자 네 자리 입장 코드', no(setPin(F2, 'boss2', 'CCCCCC', '1234')));
await t('입장 코드 바꾸기', yes(setPin(F2, 'boss2', 'CCCCCC', 'EEEEEE'))); await t('입장 코드 목록', no(getDocs(collection(X, 'pins')))); await t('로그인 전 입장 코드 찾기', no(getDoc(doc(out, 'pins/EEEEEE')))); await t('입장 코드으로 부서 찾기', yes(getDoc(doc(X, 'pins/EEEEEE')))); await t('없는 입장 코드', yes(getDoc(doc(X, 'pins/ZZZZZZ'))));
await t('새 부서 설정', yes(setDoc(doc(F2, 'depts/boss2/club/main'), { dept: '둘째부', due: 9840, show: true }))); await t('새 부서 명단', yes(setDoc(doc(F2, 'depts/boss2/club/roster'), { people: { q1: { g: '1조', n: '나예시' } } })));
const C2 = db('phoneC'); await t('둘째 부서 틀린 입장 코드', no(setDoc(doc(C2, 'depts/boss2/members/phoneC'), { code: 'BBBBBB', at: now() }))); await t('둘째 부서 들어가기', yes(setDoc(doc(C2, 'depts/boss2/members/phoneC'), { code: 'EEEEEE', pid: 'q1', at: now() })));
await t('둘째 부서 제출', yes((() => { const b = writeBatch(C2); b.set(doc(C2, 'depts/boss2/entries/phoneC_note-1'), entry('phoneC', 'note-1', 'q1', today)); b.set(doc(C2, `depts/boss2/marks/q1_${ym}_phoneC`), { uid: 'phoneC', pid: 'q1', ym, d: { [dd]: true }, last: dd, at: now() }); return b.commit(); })()));
await t('둘째 부서 볼 사람', yes(setDoc(doc(F2, 'staff/view2'), { dept: 'boss2', role: 'viewer', name: '볼', email: 'w@example.com', changed: false }))); await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), 'staff/view2'), { changed: true }));

// 부서원이 들어오면서 자기 이름 적기. by = 이번에 적는 번호, 한 번에 한 사람 것만
const wk = isoK(ws(k0)), nm = (d, id, v, D = 'boss2', more = {}) => updateDoc(doc(d, `depts/${D}/club/roster`), { ['people.' + id]: v, by: id, ...more }), who = (n, more) => ({ g: '2조', n, x: '', s: wk, o: 0, ...more });
const N1 = db('n1'), N2 = db('n2'), inn = (d, id, pid, D = 'boss2', code = 'EEEEEE') => setDoc(doc(d, `depts/${D}/members/${id}`), { code, ...(pid ? { pid } : {}), at: now() });
await t('코드 없이 이름 적기', no(nm(N1, 'un1', who('가예시')))); await t('코드 넣기', yes(inn(N1, 'n1'))); await t('내 이름 적기', yes(nm(N1, 'un1', who('가예시')))); await t('적은 이름으로 들어가기', yes(inn(N1, 'n1', 'un1'))); await t('처음 쓴 기기 적기', yes(setDoc(doc(N1, 'depts/boss2/claims/un1'), { uids: ['n1'] })));
await t('적은 이름으로 제출', yes((() => { const b = writeBatch(N1); b.set(doc(N1, `depts/boss2/entries/n1_un1_${today}`), entry('n1', `un1_${today}`, 'un1', today)); b.set(doc(N1, `depts/boss2/marks/un1_${ym}_n1`), { uid: 'n1', pid: 'un1', ym, d: { [dd]: true }, last: dd, at: now() }); return b.commit(); })()));
await t('이름 고치기', yes(nm(N1, 'un1', who('나예시', { g: '3조' })))); await t('같은 휴대폰 둘째 사람', yes(nm(N1, 'un1_1', who('다예시')))); await t('번호 마음대로', no(nm(N1, 'zz1', who('라예시')))); await t('다른 기기 번호로', no(nm(N1, 'un2', who('라예시')))); await t('열한째 이름', no(nm(N1, 'un1_10', who('라예시')))); await t('비슷한 번호', no(nm(N1, 'un1x', who('라예시'))));
await t('빈 이름', no(nm(N1, 'un1_2', who('')))); await t('긴 이름', no(nm(N1, 'un1_2', who('가'.repeat(21))))); await t('빈 조', no(nm(N1, 'un1_2', who('라예시', { g: '' })))); await t('이름이 글자가 아님', no(nm(N1, 'un1_2', who(7)))); await t('없는 칸 끼운 이름', no(nm(N1, 'un1_2', who('라예시', { e: wk })))); await t('칸이 빠진 이름', no(nm(N1, 'un1_2', { g: '2조', n: '라예시' })));
await t('옛날부터 세게', no(nm(N1, 'un1_2', who('라예시', { s: kst(-9) })))); await t('앞날부터 세게', no(nm(N1, 'un1_2', who('라예시', { s: kst(3) })))); await t('세기 시작 바꾸기', no(nm(N1, 'un1', who('나예시', { s: today === wk ? kst(-1) : today })))); await t('순서 바꾸기', no(nm(N1, 'un1', who('나예시', { o: 5 }))));
await t('관리자가 넣은 이름 고치기', no(nm(N1, 'q1', who('바꿈')))); await t('남이 적은 이름 고치기', (await inn(N2, 'n2'), no(nm(N2, 'un1', who('바꿈'))))); await t('두 사람 것 한꺼번에', no(nm(N1, 'un1_2', who('라예시'), 'boss2', { 'people.un1_3': who('마예시') }))); await t('남의 것을 내 번호라고', no(updateDoc(doc(N1, 'depts/boss2/club/roster'), { 'people.q1': who('바꿈'), by: 'un1' }))); await t('명단 통째로 바꾸기', no(setDoc(doc(N1, 'depts/boss2/club/roster'), { people: { un1: who('나') }, by: 'un1' }))); await t('다른 칸 넣기', no(nm(N1, 'un1_2', who('라예시'), 'boss2', { z: 1 }))); await t('by 없이', no(updateDoc(doc(N1, 'depts/boss2/club/roster'), { 'people.un1_2': who('라예시'), by: deleteField() })));
await t('명단 지우기', no(deleteDoc(doc(N1, 'depts/boss2/club/roster')))); await t('부서 설정은 못 바꿈', no(updateDoc(doc(N1, 'depts/boss2/club/main'), { due: 1 }))); await t('남의 이름 치우기', no(updateDoc(doc(N1, 'depts/boss2/club/roster'), { 'people.q1': deleteField(), by: 'q1' }))); await t('내 이름 치우기', yes(updateDoc(doc(N1, 'depts/boss2/club/roster'), { 'people.un1_1': deleteField(), by: 'un1_1' })));
// 관리자가 넣은 이름은 처음 쓴 기기만 고쳐요
await env.withSecurityRulesDisabled(c => updateDoc(doc(c.firestore(), 'depts/boss2/club/roster'), { 'people.q2': who('바예시', { s: kst(-60), o: 3 }) })); await t('관리자가 넣은 이름으로 들어가기', yes(inn(N2, 'n2', 'q2'))); await t('처음 쓴 기기가 아니면', no(nm(N2, 'q2', who('사예시', { s: kst(-60), o: 3 })))); await setDoc(doc(N2, 'depts/boss2/claims/q2'), { uids: ['n2'] }); await t('처음 쓴 기기는 고침', yes(nm(N2, 'q2', who('사예시', { s: kst(-60), o: 3 })))); await t('처음 쓴 기기도 치우지는 못함', no(updateDoc(doc(N2, 'depts/boss2/club/roster'), { 'people.q2': deleteField(), by: 'q2' }))); await t('그 이름의 처음 쓴 사람 바꿔치기', no(setDoc(doc(N1, 'depts/boss2/claims/q2'), { uids: ['n1'] })));
// 관리자가 뺀 뒤에는 스스로 돌아오지 못해요
await t('관리자가 빼기', yes(updateDoc(doc(F2, 'depts/boss2/club/roster'), { 'people.un1.e': wk }))); await t('뺀 사람이 되살리기', no(nm(N1, 'un1', who('나예시', { g: '3조' })))); await t('뺀 사람이 치우고 새로', no(updateDoc(doc(N1, 'depts/boss2/club/roster'), { 'people.un1': deleteField(), by: 'un1' }))); await t('뺀 사람 제출', no(setDoc(doc(N1, `depts/boss2/entries/n1_un1_${today}`), entry('n1', `un1_${today}`, 'un1', today))));
// 한 사람이 여러 부서에
await t('다른 부서에도 들어가기', yes(inn(N2, 'n2', null, 'D1', 'BBBBBB'))); await t('다른 부서에 이름 적기', yes(nm(N2, 'un2', who('사예시'), 'D1'))); await t('다른 부서에서 쓸 이름', yes(inn(N2, 'n2', 'un2', 'D1', 'BBBBBB'))); await plan({ due: 20000, show: true });
await t('다른 부서에 제출', yes((() => { const b = writeBatch(N2); b.set(doc(N2, `depts/D1/entries/n2_un2_${today}`), entry('n2', `un2_${today}`, 'un2', today)); b.set(doc(N2, `depts/D1/marks/un2_${ym}_n2`), { uid: 'n2', pid: 'un2', ym, d: { [dd]: true }, last: dd, at: now() }); return b.commit(); })())); await t('첫 부서도 그대로 제출', yes((() => { const b = writeBatch(N2); b.set(doc(N2, `depts/boss2/entries/n2_q2_${today}`), entry('n2', `q2_${today}`, 'q2', today)); b.set(doc(N2, `depts/boss2/marks/q2_${ym}_n2`), { uid: 'n2', pid: 'q2', ym, d: { [dd]: true }, last: dd, at: now() }); return b.commit(); })())); await t('두 부서 현황 모두', (await getDocs(collection(N2, 'depts/D1/marks')), yes(getDocs(collection(N2, 'depts/boss2/marks'))))); await t('두 부서 어디서도 남의 글은', no(getDocs(collection(N2, 'depts/D1/entries')))); await t('한 부서 관리자가 다른 부서 것은 못 봄', no(getDoc(doc(adm, `depts/boss2/entries/n2_q2_${today}`))));

// 부서끼리: 서로의 어떤 것도 읽거나 쓰지 못해요
await env.withSecurityRulesDisabled(async c => { const d = c.firestore(); for (const D of ['D1', 'boss2']) { await setDoc(doc(d, `depts/${D}/photos/z1`), { entry: 'x', date: today }); await setDoc(doc(d, `depts/${D}/late/z1`), { date: today }); await setDoc(doc(d, `depts/${D}/club/photos`), { m: {} }); await setDoc(doc(d, `depts/${D}/claims/z1`), { uids: ['z'] }); } });
await plan({ show: true });
for (const [n, d, D, me, pid] of [['1부 관리자', adm, 'boss2', 'admin', 'q1'], ['1부 볼 사람', nv, 'boss2', 'newviewer', 'q1'], ['1부 부서원', A, 'boss2', 'phoneA', 'q1'], ['2부 관리자', F2, 'D1', 'boss2', P2], ['2부 볼 사람', db('view2'), 'D1', 'view2', P2], ['2부 부서원', C2, 'D1', 'phoneC', P2], ['부서 없는 익명', AN, 'D1', 'anon9', P2], ['로그인 전', out, 'D1', 'none', P2]]) {
  const at = `depts/${D}/`, r = (x, p) => t(`${n} → 남의 부서 ${x}`, no(p));
  for (const f of ['club/main', 'club/roster', 'club/photos', 'secret/join', 'late/z1', 'photos/z1', 'claims/z1']) await r(f + ' 읽기', getDoc(doc(d, at + f)));
  for (const f of ['entries', 'marks', 'photos', 'late', 'claims', 'members']) { await r(f + ' 목록', getDocs(collection(d, at + f))); }
  await r('날짜로 큐티', getDocs(query(collection(d, at + 'entries'), where('date', '==', today)))); await r('기록 달로', getDocs(query(collection(d, at + 'marks'), where('ym', '==', ym)))); await r('자기 이름 기록', getDocs(query(collection(d, at + 'marks'), where('pid', '==', pid))));
  await r('설정 바꾸기', updateDoc(doc(d, at + 'club/main'), { due: 100 })); await r('명단 바꾸기', updateDoc(doc(d, at + 'club/roster'), { 'people.zz': { g: '1', n: 'x' } })); await r('입장 코드 바꾸기', setPin(d, D, null, 'FFFFFF'));
  await r('제출', setDoc(doc(d, `${at}entries/${me}_note-1`), entry(me, 'note-1', pid, today))); await r('대신 올리기', setDoc(doc(d, `${at}entries/adm_${pid}_${today}`), ae(pid, today))); await r('냄 표시', setDoc(doc(d, `${at}marks/${pid}_${ym}_${me}`), { uid: me, pid, ym, d: { [dd]: true }, last: dd, at: now() })); await r('관리자 냄 표시', setDoc(doc(d, `${at}marks/${pid}_${ym}_adm`), { uid: 'adm', pid, ym, d: { [dd]: true }, at: now() }));
  await r('사진', setDoc(doc(d, at + 'photos/n1'), ph(pid, today))); await r('자취', setDoc(doc(d, at + 'late/n1'), { pid, date: today, what: 'add', at: now() })); await r('큐티 지우기', deleteDoc(doc(d, at + 'entries/' + (D === 'boss2' ? 'phoneC_note-1' : 'phoneB_note-1')))); await r('사진 지우기', deleteDoc(doc(d, at + 'photos/z1')));
  await r('볼 사람 넣기', setDoc(doc(d, 'staff/zz9'), { dept: D, role: 'viewer', name: 'z', email: 'z', changed: false })); await r('사람 목록', getDocs(query(collection(d, 'staff'), where('dept', '==', D)))); await r('관리자 계정 보기', getDoc(doc(d, 'staff/' + (D === 'D1' ? 'admin' : 'boss2'))));
}
await t('다른 부서 볼 사람 빼기', no(updateDoc(doc(adm, 'staff/view2'), { off: true }))); await t('다른 부서 볼 사람 지우기', no(deleteDoc(doc(adm, 'staff/view2')))); await t('부서 옮기기', no(updateDoc(doc(db('view2'), 'staff/view2'), { dept: 'D1' }))); await t('관리자가 부서 옮기기', no(updateDoc(doc(F2, 'staff/boss2'), { dept: 'D1' }))); await t('사람 목록 전체', no(getDocs(collection(adm, 'staff'))));
await t('자기 부서는 그대로', yes(getDocs(collection(F2, 'depts/boss2/entries')))); await t('부서원은 자기 부서 글도 못 봄', no(getDocs(collection(C2, 'depts/boss2/entries')))); await t('부서원 자기 부서 현황', yes(getDocs(collection(C2, 'depts/boss2/marks'))));
await t('모든 부서 큐티 한꺼번에', no(getDocs(collectionGroup(F2, 'entries')))); await t('모든 부서 기록 한꺼번에', no(getDocs(collectionGroup(C2, 'marks')))); await t('부서 목록', no(getDocs(collection(F2, 'depts'))));
await env.cleanup();
console.log(`${ok}개 맞음, ${bad}개 틀림`);
process.exit(bad ? 1 : 0);
