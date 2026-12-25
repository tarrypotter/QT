# 큐티 제출 (파이어베이스)

청년3부 사람들이 큐티노트에서 수·목·금·토·주일 큐티를 내고, 관리자가 모아 보는 기능이에요. 무료 요금제(Spark)의 **Authentication과 Firestore만** 써요. Cloud Functions, Storage, 결제 수단은 쓰지 않아요.

| 무엇 | 어디 |
|---|---|
| 내는 화면 | `js/app.js`의 '큐티 제출', 주고받기는 `js/submit-api.js` |
| 관리자 화면 | `manage/` → https://tarrypotter.github.io/QT/manage/ (예시: 주소 뒤에 `?demo`) |
| 연결 설정 | `js/submit-config.js` (`null`이면 큐티노트 어디에도 제출이 안 보여요) |
| 보안 규칙 | `submit-firebase/firestore.rules` |

## 처음 연결하기
콘솔(https://console.firebase.google.com)에서 해요.

1. 프로젝트를 만들어요. 요금제는 **Spark** 그대로 둬요. 구글 애널리틱스는 꺼도 돼요.
2. **Authentication → 로그인 방법**에서 **익명**과 **이메일/비밀번호**를 켜요. (익명은 내는 사람, 이메일은 관리자와 볼 사람)
3. **Firestore Database**를 만들어요. 버전은 **Standard**, 위치는 **asia-northeast3(서울)**, **프로덕션 모드**.
4. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여 넣고 **게시**해요.
5. **Authentication → 사용자 → 사용자 추가**로 관리자 이메일과 처음 비밀번호를 만들어요. 만든 줄의 **사용자 UID**를 복사해요.
6. **Firestore → 데이터 → 컬렉션 시작**: 컬렉션 이름 `staff`, 문서 ID에 그 UID, 필드 `role`(string) = `admin`. 다른 필드는 넣지 않아요.
7. **프로젝트 설정 → 내 앱 → 웹**(`</>`)에서 앱을 추가하고 나오는 `firebaseConfig`를 `js/submit-config.js`에 넣어요.
   ```js
   window.QT_FIREBASE = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
   ```
8. 관리자가 `manage/`에 들어가면 처음에 비밀번호를 꼭 바꾸게 돼요. 그다음 **관리 → 명단**에 이름을 넣고 **관리 → 제출 코드 → 안내 글 복사**로 단톡방에 알려요.

이 저장소는 공개예요. `firebaseConfig`는 넣어도 되지만 **비밀번호, 제출 코드, 명단, 서비스 계정 키는 절대 넣지 마세요.**

## 마감
- 한 주의 첫날(수요일) 0시(한국)부터 몇 분 뒤인지로 적어요. `club/main.due` = 9840 → 다음 화요일 20:00.
- `duex`: 그 주만 다른 마감 `{ "<첫날을 1970-01-01부터 센 날수>": 분 }`. `shut`: 이 주보다 앞선 주는 이미 끝난 주(기본 마감을 바꿔도 다시 안 열림).
- 같은 계산이 세 곳에 있어요: `firestore.rules`의 `open()`(실제로 막는 곳, 서버 시각), `manage/stats.js`의 `dueAt()`, `js/app.js`의 `submitDue()`. **하나를 고치면 셋을 같이 고쳐요.**
- 관리자는 마감 뒤에도 대신 올리고 지울 수 있어요. 그 자취는 `late`에 남고 관리자만 봐요.

## 자료 모양
| 문서 | 내용 | 보는 사람 |
|---|---|---|
| `club/main` | 부서, 예배 요일(`base`, 옛 요일은 `past`), 예배 없는 날(`off`), 마감 | 내는 사람, 관리자, 볼 사람 |
| `club/roster` | 명단 `{people: {번호: {g 기수, n 이름, x 구분, s 세기 시작, o 순서, e 뺀 주}}}` | 〃 |
| `club/photos` | 달마다 사진 수와 크기 | 관리자, 볼 사람 |
| `secret/join` | 제출 코드 | 관리자 |
| `members/{기기}` | 코드를 맞게 넣은 기기와 고른 이름 | 없음 |
| `claims/{사람}` | 그 이름을 처음 고른 기기. 다른 기기에서 내면 관리자에게 표시돼요 | |
| `entries/{기기_큐티}` | 큐티 글. 관리자가 올린 것은 `adm_{사람}_{날짜}` | 관리자, 볼 사람 |
| `marks/{사람_달_기기}` | '냄' 기록만. 통계는 이것만 읽어요 | 관리자, 볼 사람 |
| `photos/{번호}` | 사진 한 장(긴 쪽 1500px, 위치 정보 없음) | 관리자, 볼 사람 |
| `late/{번호}` | 마감 뒤에 고친 자취 | 관리자 |
| `staff/{로그인 번호}` | `role` admin 또는 viewer, `changed`(비밀번호 바꿈), `off`(뺌) | 본인, 관리자 |

## 무료로 되는 만큼
- 사진 한 장이 100~240KB라 1GiB에 약 4,400장이 들어가요. 관리자 화면의 '내려받기와 사진 자리'에서 남은 자리를 보고, 오래된 달을 내려받은 뒤 지울 수 있어요. 저절로 지우지는 않아요.
- 하루 읽기 5만, 쓰기 2만 번. 30명이 쓰기에는 넉넉해요.

## 알아 둘 약한 점
제출 코드를 아는 사람은 다른 사람 이름을 골라 낼 수 있어요. 그래도 남이 낸 큐티를 읽거나 덮어쓸 수는 없고, 처음 고른 기기가 아니면 관리자에게 표시가 떠요. 파이어베이스 프로젝트 주인은 콘솔에서 모든 자료를 볼 수 있어요.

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
