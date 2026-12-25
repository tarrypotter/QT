# 큐티 제출 (파이어베이스)

여러 부서가 수·목·금·토·주일 큐티를 내고, 부서 관리자가 모아 보는 화면(`manage/`)이에요. **큐티노트와는 이어져 있지 않아요**(1.14.0, 2026-12-25 사용자: "큐티노트앱에서 연동하지 말자"). 주소와 저장소만 같이 써요. 무료 요금제(Spark)의 **Authentication과 Firestore만** 써요. Cloud Functions, Storage, 결제 수단은 쓰지 않아요.

부서를 만들면 **입장 코드** 6자리가 저절로 나오고, 부서원은 그것만 넣어요. 부서를 만들 때 넣던 가입 코드는 없앴어요(1.15.0, 2026-12-25 사용자: "부서만들기 가입코드는 없애자").

- **부서 관리자**: 이메일로 가입해 자기 부서를 만들어요. 한 계정에 한 부서예요. 명단, 입장 코드, 마감, 볼 사람을 정해요.
- **부서원**: 로그인 없이 입장 코드를 넣고 자기 이름과 기수를 직접 적어요(2026-12-25 사용자: "이름은 그 사람이 설정을 하고 들어오게"). 여러 부서에 들어갈 수 있고, 오른쪽 위 메뉴에서 부서와 이름을 바꿔요. 요일을 골라 사진, PDF, 글로 큐티를 내고 '냄' 현황을 봐요. 다른 사람 글과 사진은 못 보고, 자기 것은 낸 기기에서만 다시 봐요.
- **볼 사람**: 관리자가 추가한 이메일 계정. 글과 통계를 읽기만 해요.

| 무엇 | 어디 |
|---|---|
| 관리자용 | `manage/?admin`, 자료는 `manage/data.js` (예시: `?demo`) |
| 부서원용(내기와 통계) | `manage/?us`, 자료는 `manage/us.js` (예시: `?demo=us`). 내는 화면은 `manage/app.js`의 `write` |
| 같은 주소 | https://tarrypotter.github.io/QT/manage/ 첫 화면에서 관리자용과 부서원용을 골라요. 처음에는 부서원용이고 고른 쪽을 기억해요 |
| 입장 코드가 든 링크 | `manage/?us#code/{코드}`. 관리자의 '단톡방에 보낼 글'에 들어 있고, 열면 주소에서 바로 지워요 |
| 연결 설정 | `manage/config.js` |
| 보안 규칙 | `submit-firebase/firestore.rules` |

## 처음 연결하기
콘솔(https://console.firebase.google.com)에서 해요.

1. 프로젝트를 만들어요. 요금제는 **Spark** 그대로 둬요. 구글 애널리틱스는 꺼도 돼요.
2. **Authentication → 로그인 방법**에서 **익명**과 **이메일/비밀번호**를 켜요. (익명은 내는 사람, 이메일은 관리자와 볼 사람)
3. **Firestore Database**를 만들어요. 버전은 **Standard**, 위치는 **asia-northeast3(서울)**, **프로덕션 모드**.
4. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여 넣고 **게시**해요.
5. 부서 관리자에게 `manage/?admin` 주소를 알려 줘요. **부서 만들기**에서 가입하면 부서와 입장 코드가 바로 생겨요.
6. **프로젝트 설정 → 내 앱 → 웹**(`</>`)에서 앱을 추가하고 나오는 `firebaseConfig`를 `manage/config.js`에 넣어요.
   ```js
   window.QT_FIREBASE = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
   ```
7. 관리자는 **관리 → 명단**은 비워 둬도 되고, **관리 → 입장 코드**의 안내 글을 단톡방에 보내면 돼요. 부서원이 이름을 적으면 명단에 저절로 들어와요. 미리 넣어 둔 이름을 적으면 그 사람으로 이어져요.

이 저장소는 공개예요. `firebaseConfig`는 넣어도 되지만 **비밀번호, 입장 코드, 명단, 서비스 계정 키는 절대 넣지 마세요.**

## 마감
- 한 주의 첫날(수요일) 0시(한국)부터 몇 분 뒤인지로 적어요. `club/main`의 `due` = 9840 → 다음 화요일 20:00.
- `duex`: 그 주만 다른 마감 `{ "<첫날을 1970-01-01부터 센 날수>": 분 }`. `shut`: 이 주보다 앞선 주는 이미 끝난 주(기본 마감을 바꿔도 다시 안 열림).
- 같은 계산이 두 곳에 있어요: `firestore.rules`의 `open()`(실제로 막는 곳, 서버 시각)과 `manage/stats.js`의 `dueAt()`. **하나를 고치면 같이 고쳐요.**
- 관리자는 마감 뒤에도 대신 올리고 지울 수 있어요. 그 자취는 `late`에 남고 관리자만 봐요.

## 예배 일정
- 고정 요일은 `club/main`의 `base`(일~토 7칸). 바꾸면 진행 중인 주부터 바뀌고, 끝난 주는 `past`에 적힌 옛 요일로 계속 세요.
- 그 주만 다를 때는 `off`에 날짜로 적어요: `true` 예배 없음, `false` 그날만 있음. 주간 표의 '이 주만 예배 빼거나 더하기'나 관리의 '예배 일정과 부서'에서 바꿔요. 그 주의 전체 횟수가 저절로 맞춰져요.

## 자료 모양
부서 번호는 그 부서를 만든 사람의 로그인 번호예요. 부서 자료는 모두 `depts/{부서}/` 안에 있어요.

| 문서 | 내용 | 보는 사람 |
|---|---|---|
| `staff/{로그인 번호}` | `dept`, `role` admin 또는 viewer, `changed`(비밀번호 바꿈), `off`(뺌). 한 계정은 한 부서에만 | 본인, 그 부서 관리자 |
| `pins/{입장 코드}` | 그 입장 코드의 부서 번호 | 입장 코드를 아는 사람만 한 장씩, 목록은 없음 |
| `depts/{부서}/club/main` | 부서 이름, 묶는 말(`unit`), 예배 요일(`base`, 옛 요일은 `past`), 예배 없는 날(`off`), 마감, `show`(부서원에게 전체 현황) | 부서원, 관리자, 볼 사람 |
| `…/club/roster` | 명단 `{people: {번호: {g 기수, n 이름, x 구분, s 세기 시작, o 순서, e 뺀 주}}, by 부서원이 마지막으로 적은 번호}`. 부서원이 스스로 적은 번호는 `u{기기 번호}`(같은 기기의 다른 사람은 `_1`~`_9`) | 〃 |
| `…/secret/join` | 입장 코드 | 관리자 |
| `…/members/{기기}` | 입장 코드를 맞게 넣은 기기와 고른 이름 | 없음 |
| `…/claims/{사람}` | 그 이름을 처음 고른 기기. 다른 기기에서 내면 관리자에게 표시돼요 | 부서원(한 장씩), 관리자, 볼 사람 |
| `…/entries/{기기}_{사람}_{날짜}` | 큐티 글과 사진 수(`photos`). 관리자가 올린 것은 `adm_{사람}_{날짜}` | 관리자, 볼 사람, 낸 기기 |
| `…/marks/{사람_달_기기}` | '냄' 기록만. 통계는 이것만 읽어요. `at`은 바뀐 때 | 관리자, 볼 사람, 부서원(`show`가 false면 자기 것만) |
| `…/photos/{번호}` | 사진 한 장(PDF도 쪽마다 사진). `b`는 바이트 수. 부서원 것은 `{큐티 번호}_{쪽 0~9}`라 한 날에 열 장까지, 긴 쪽 1400px에 140KB쯤. 위치 정보 없음 | 관리자, 볼 사람, 올린 기기 |
| `…/late/{번호}` | 마감 뒤에 고친 자취 | 관리자 |

## 무료로 되는 만큼
- 하루 읽기 5만, 쓰기 2만 번, 저장 1GiB를 **모든 부서가 함께** 써요. 부서원 현황은 받은 기록을 기기에 두고 바뀐 것만 새로 받아서 읽기를 아껴요.
- 사진은 한 부서에 300MB(약 2,000장)를 몫으로 잡았어요(`manage/app.js`의 `ROOM`). 30명이 매번 1~2장씩 내면 두 달쯤이면 차요. 80%가 넘으면 관리자 화면 위에 알림이 떠요. 관리자가 지난달 것을 내려받고 지우면 되고, 저절로 지우지는 않아요. 몫을 넘어도 부서원은 계속 낼 수 있고, 모든 부서를 합쳐 1GiB가 차면 그때 막혀요.

## 입장 코드
- 헷갈리는 글자를 뺀 영어와 숫자 6자리(약 9억 가지)이고 저절로 만들어요. 입장 코드만으로 부서를 찾으니 부서 목록은 밖에 안 보여요.
- 규칙만으로는 여러 번 틀린 기기를 잠글 수 없어서, 짧은 숫자 입장 코드 대신 이렇게 정했어요. 숫자 4~6자리로 바꾸지 마세요.

## 알아 둘 약한 점
- 주소를 아는 사람은 누구나 이메일로 가입해 자기 부서를 만들 수 있어요. 다른 부서 자료는 못 보지만, 무료 양은 함께 써요. 모르는 부서가 생기면 콘솔 Authentication에서 그 계정을 지우고 `staff`와 `depts`의 그 번호 문서를 지워요.
- 입장 코드를 아는 사람은 부서원 이름과 현황을 볼 수 있고, 다른 사람 이름을 적어 낼 수도 있어요. 남이 낸 글을 읽거나 덮어쓸 수는 없고, 처음 쓴 기기가 아니면 관리자에게 표시가 떠요. 입장 코드가 새면 관리자가 바꿔요.
- 누가 일부러 아주 많이 두드리면 그날 무료 양이 다 차서 모든 부서가 다음 날까지 못 쓸 수 있어요. 돈이 나가지는 않아요.
- 관리자가 바뀌면 콘솔에서 `staff`의 `role`을 바꾸거나, 계정을 넘기고 비밀번호를 바꿔요.
- 파이어베이스 프로젝트 주인은 콘솔에서 모든 부서 자료를 볼 수 있어요.

## 규칙 시험
규칙을 고치면 꼭 돌려요. 에뮬레이터에서만 돌고 진짜 자료는 건드리지 않아요. Java 21 이상이 필요해요(에뮬레이터 버전에 따라 25).
```sh
mkdir /tmp/fb && cd /tmp/fb && npm init -y && npm i firebase @firebase/rules-unit-testing firebase-tools
cp -r <저장소>/submit-firebase/firestore.rules <저장소>/submit-firebase/test .
echo '{"firestore":{"rules":"firestore.rules"},"emulators":{"firestore":{"port":8085},"auth":{"port":9099}}}' > firebase.json
npx firebase emulators:exec --only firestore --project demo-qt 'node test/rules.test.mjs'
```

## manage/vendor/firebase.js
파이어베이스 SDK(13.5.1)에서 쓰는 것만 묶은 파일이에요. 고칠 때는 아래처럼 다시 묶어요.
```sh
npx esbuild entry.mjs --bundle --format=esm --minify --target=es2019 --legal-comments=none --outfile=manage/vendor/firebase.js
```
`entry.mjs`:
```js
export { initializeApp, deleteApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, reauthenticateWithCredential, EmailAuthProvider, sendPasswordResetEmail, signOut } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, serverTimestamp, deleteField, FieldPath, getAggregate, sum, count, Bytes } from 'firebase/firestore/lite';
```

## manage/vendor/pdf.js
부서원이 PDF를 고르면 그때만 받아 와서 쪽마다 사진으로 바꾸는 도구(pdf.js 4.10.38, Apache-2.0)예요. `pdfjs-dist`의 `legacy/build/pdf.min.mjs`, `pdf.worker.min.mjs`와 한글 `cmaps`를 그대로 옮겨 두었어요.
