# 큐티 제출 (파이어베이스)

여러 부서가 큐티노트에서 수·목·금·토·주일 큐티를 내고, 부서 관리자가 모아 보는 기능이에요. 무료 요금제(Spark)의 **Authentication과 Firestore만** 써요. Cloud Functions, Storage, 결제 수단은 쓰지 않아요.

- **부서 관리자**: 이메일로 가입하고 입장 코드를 넣어 자기 부서를 만들어요. 명단, PIN, 마감, 볼 사람을 정해요.
- **부서원**: 로그인 없이 부서 PIN을 넣고 이름을 골라요. 큐티를 내고 '냄' 현황을 봐요. 다른 사람 글은 못 봐요.
- **볼 사람**: 관리자가 추가한 이메일 계정. 글과 통계를 읽기만 해요.

| 무엇 | 어디 |
|---|---|
| 내는 화면 | 큐티노트 위쪽 메뉴의 **제출**(`js/app.js`의 `openSubmitHub`), 주고받기는 `js/submit-api.js` |
| 관리자용 | `manage/?admin`, 자료는 `manage/data.js` (예시: `?demo`) |
| 부서원용 | `manage/?us`, 자료는 `manage/us.js` (예시: `?demo=us`). 사이트에서 바로 PIN을 넣고 들어가 통계를 봐요 |
| 같은 주소 | https://tarrypotter.github.io/QT/manage/ 첫 화면에서 관리자용과 부서원용을 골라요. 처음에는 부서원용이고 고른 쪽을 기억해요 |
| PIN이 든 링크 | `#/pin/{PIN}`(큐티노트), `manage/?us#pin/{PIN}`(부서원용). 관리자의 '단톡방에 보낼 글'에 들어 있고, 열면 주소에서 바로 지워요 |
| 연결 설정 | `js/submit-config.js` (`null`이면 큐티노트 어디에도 제출이 안 보여요) |
| 보안 규칙 | `submit-firebase/firestore.rules` |

## 처음 연결하기
콘솔(https://console.firebase.google.com)에서 해요.

1. 프로젝트를 만들어요. 요금제는 **Spark** 그대로 둬요. 구글 애널리틱스는 꺼도 돼요.
2. **Authentication → 로그인 방법**에서 **익명**과 **이메일/비밀번호**를 켜요. (익명은 내는 사람, 이메일은 관리자와 볼 사람)
3. **Firestore Database**를 만들어요. 버전은 **Standard**, 위치는 **asia-northeast3(서울)**, **프로덕션 모드**.
4. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여 넣고 **게시**해요.
5. **입장 코드**(규칙 파일 설명에는 예전 이름 '가입 코드')를 정해요. Firestore → 데이터 → 컬렉션 시작: 컬렉션 `gate`, 문서 ID `signup`, 필드 `code`(string)에 **8자 이상, 짐작하기 어려운 값**. 콘솔에서만 보고 바꿀 수 있어요. 이 문서가 없으면 아무도 부서를 못 만들어요. 부서를 다 만들었으면 값을 바꾸거나 문서를 지워도 돼요(이미 만든 부서는 그대로).
6. 부서 관리자에게 `manage/` 주소와 입장 코드를 알려 줘요. **부서 만들기**에서 가입하면 부서와 PIN이 바로 생겨요.
7. **프로젝트 설정 → 내 앱 → 웹**(`</>`)에서 앱을 추가하고 나오는 `firebaseConfig`를 `js/submit-config.js`에 넣어요.
   ```js
   window.QT_FIREBASE = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
   ```
8. 관리자는 **관리 → 명단**에 이름을 넣고 **관리 → 부서 PIN**의 안내 글을 단톡방에 보내요.

이 저장소는 공개예요. `firebaseConfig`는 넣어도 되지만 **비밀번호, 입장 코드, 부서 PIN, 명단, 서비스 계정 키는 절대 넣지 마세요.**

## 마감
- 한 주의 첫날(수요일) 0시(한국)부터 몇 분 뒤인지로 적어요. `club/main`의 `due` = 9840 → 다음 화요일 20:00.
- `duex`: 그 주만 다른 마감 `{ "<첫날을 1970-01-01부터 센 날수>": 분 }`. `shut`: 이 주보다 앞선 주는 이미 끝난 주(기본 마감을 바꿔도 다시 안 열림).
- 같은 계산이 세 곳에 있어요: `firestore.rules`의 `open()`(실제로 막는 곳, 서버 시각), `manage/stats.js`의 `dueAt()`, `js/app.js`의 `submitDue()`. **하나를 고치면 셋을 같이 고쳐요.**
- 관리자는 마감 뒤에도 대신 올리고 지울 수 있어요. 그 자취는 `late`에 남고 관리자만 봐요.

## 자료 모양
부서 번호는 그 부서를 만든 사람의 로그인 번호예요. 부서 자료는 모두 `depts/{부서}/` 안에 있어요.

| 문서 | 내용 | 보는 사람 |
|---|---|---|
| `gate/signup` | 입장 코드 | 없음(콘솔에서만) |
| `signups/{로그인 번호}` | 입장 코드를 맞게 넣은 기록 | 없음 |
| `staff/{로그인 번호}` | `dept`, `role` admin 또는 viewer, `changed`(비밀번호 바꿈), `off`(뺌). 한 계정은 한 부서에만 | 본인, 그 부서 관리자 |
| `pins/{PIN}` | 그 PIN의 부서 번호 | PIN을 아는 사람만 한 장씩, 목록은 없음 |
| `depts/{부서}/club/main` | 부서 이름, 묶는 말(`unit`), 예배 요일(`base`, 옛 요일은 `past`), 예배 없는 날(`off`), 마감, `show`(부서원에게 전체 현황) | 부서원, 관리자, 볼 사람 |
| `…/club/roster` | 명단 `{people: {번호: {g 기수, n 이름, x 구분, s 세기 시작, o 순서, e 뺀 주}}}` | 〃 |
| `…/club/photos` | 달마다 사진 수와 크기 | 관리자, 볼 사람 |
| `…/secret/join` | 부서 PIN | 관리자 |
| `…/members/{기기}` | PIN을 맞게 넣은 기기와 고른 이름 | 없음 |
| `…/claims/{사람}` | 그 이름을 처음 고른 기기. 다른 기기에서 내면 관리자에게 표시돼요 | 부서원(한 장씩), 관리자, 볼 사람 |
| `…/entries/{기기_큐티}` | 큐티 글. 관리자가 올린 것은 `adm_{사람}_{날짜}` | 관리자, 볼 사람 |
| `…/marks/{사람_달_기기}` | '냄' 기록만. 통계는 이것만 읽어요. `at`은 바뀐 때 | 관리자, 볼 사람, 부서원(`show`가 false면 자기 것만) |
| `…/photos/{번호}` | 사진 한 장(긴 쪽 1500px, 위치 정보 없음) | 관리자, 볼 사람 |
| `…/late/{번호}` | 마감 뒤에 고친 자취 | 관리자 |

## 무료로 되는 만큼
- 하루 읽기 5만, 쓰기 2만 번, 저장 1GiB를 **모든 부서가 함께** 써요. 부서원 현황은 받은 기록을 기기에 두고 바뀐 것만 새로 받아서 읽기를 아껴요.
- 사진은 한 부서에 200MB(약 1,000장)까지 올리게 했어요(`manage/app.js`의 `ROOM`, 화면에서만 막아요). 관리자가 오래된 달을 내려받은 뒤 지울 수 있고, 저절로 지우지는 않아요.

## PIN
- 헷갈리는 글자를 뺀 영어와 숫자 6자리(약 9억 가지)이고 저절로 만들어요. PIN만으로 부서를 찾으니 부서 목록은 밖에 안 보여요.
- 규칙만으로는 여러 번 틀린 기기를 잠글 수 없어서, 짧은 숫자 PIN 대신 이렇게 정했어요. 숫자 4~6자리로 바꾸지 마세요.

## 알아 둘 약한 점
- PIN을 아는 사람은 부서원 이름과 현황을 볼 수 있고, 다른 사람 이름을 골라 낼 수도 있어요. 남이 낸 글을 읽거나 덮어쓸 수는 없고, 처음 고른 기기가 아니면 관리자에게 표시가 떠요. PIN이 새면 관리자가 바꿔요.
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

## js/vendor/firebase.js
파이어베이스 SDK(13.5.1)에서 쓰는 것만 묶은 파일이에요. 고칠 때는 아래처럼 다시 묶어요.
```sh
npx esbuild entry.mjs --bundle --format=esm --minify --target=es2019 --outfile=js/vendor/firebase.js
```
`entry.mjs`:
```js
export { initializeApp, deleteApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, reauthenticateWithCredential, EmailAuthProvider, sendPasswordResetEmail, signOut } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, serverTimestamp, deleteField, FieldPath, increment, Bytes } from 'firebase/firestore/lite';
```
