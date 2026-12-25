# 큐티 제출 (파이어베이스)

여러 부서가 수·목·금·토·주일 큐티를 내고, 부서 관리자가 모아 보는 화면(`manage/`)이에요. **큐티노트와는 이어져 있지 않아요**(1.14.0, 2026-12-25 사용자: "큐티노트앱에서 연동하지 말자"). 주소와 저장소만 같이 써요. 무료 요금제(Spark)의 **Authentication과 Firestore만** 써요. Cloud Functions, Storage, 결제 수단은 쓰지 않아요.

**2.0.0(2026-12-25)부터 이메일 로그인이 없어요**(사용자: "관리자·부서원 모두 이메일 로그인 시스템을 없애고 익명 로그인 기반으로"). 처음에 이름과 직분(전도사·간사·교사·기수장·성도)만 정하면 시작되고, 새 부서를 만들거나 부서를 찾아 **입장 코드** 6자리를 넣어 들어가요. 한 사람이 여러 부서에 들어가고, 역할은 부서마다 달라요.

- **관리자**: 부서를 만든 사람. 명단, 입장 코드, 마감, 일정을 정하고 들어온 부서원 가운데서 다른 관리자나 볼 사람을 정해요. 명단에 자기를 넣으면 큐티도 낼 수 있어요.
- **볼 사람**: 글과 통계를 읽기만 해요. 자기 큐티는 부서원 화면에서 내요.
- **부서원**: 요일을 골라 사진, PDF, 글로 큐티를 내고 '냄' 현황을 봐요. 다른 사람 글과 사진은 못 봐요.

| 무엇 | 어디 |
|---|---|
| 주소 | https://tarrypotter.github.io/QT/manage/ (예시: `?demo` 관리자, `?demo=us` 부서원). 옛 주소의 `?admin`, `?us`는 같은 화면으로 열려요 |
| 나, 부서 찾기·만들기·들어가기, 백업 | `manage/net.js` |
| 관리자 자료 / 부서원 자료 | `manage/data.js` / `manage/us.js` |
| 화면 | `manage/app.js` (처음 `hello`, 부서 고르기 `lobby`, 입장 코드 `pinGate`, 백업 `vaultPage`, 공지 `GUIDE`, 맨 위 부서 이름의 내 부서 `rooms`) |
| 입장 코드가 든 링크 | `manage/#code/{코드}`. 관리자의 '단톡방에 보낼 글'에 들어 있고, 열면 주소에서 바로 지워요 |
| 연결 설정 | `manage/config.js` |
| 보안 규칙 | `submit-firebase/firestore.rules` |

## 로그인 없이 사람을 알아보는 법
- 기기마다 이름 없는 번호(익명 로그인)를 하나 받아요. 브라우저 기록을 지우면 번호가 바뀌어요.
- 부서에 들어갈 때 그 부서에서만 쓰는 **열쇠**(무작위 32자)를 기기에 만들고, 서버에는 열쇠의 지문(sha-256)만 `keys/{사람}`에 둬요. 기기는 `members/{기기}`에 `pid`와 열쇠를 적고, 규칙이 지문과 맞을 때만 받아요. 그 뒤로 이 기기는 그 사람이에요.
- 백업에는 부서마다의 `pid`와 열쇠가 들어 있어요. 새 기기에서 불러오면 새 번호로 같은 사람이 되고, 관리자 역할과 전에 낸 큐티가 그대로 이어져요. 여러 기기에서 함께 써도 돼요.
- 백업이 없으면 되살릴 수 없어요. 부서원은 관리자가 **명단 → 이름 → 기기 다시 잇기**를 하면 같은 이름으로 다시 들어올 수 있고, 관리자는 다른 관리자가 있어야 해요.
- 이 기기의 내용은 localStorage `qt-my`에 있어요.

## 백업
- **JSON 파일**: `큐티-제출-백업-날짜.json`. 이름, 직분, 부서, 열쇠. 큐티 글과 사진은 서버에 있어서 안 들어가요. 비밀번호처럼 다뤄요.
- **코드 보관함**: 큐티노트의 `vault-worker`를 그대로 써요(워커는 안 고쳤어요). 같은 코드를 큐티노트와 함께 쓸 수 있고, 항목 번호는 `qt-submit-backup`, `kind: 'presentation'`이라 큐티노트는 건너뛰어요(`sanitizeNote`). 부서나 역할이 바뀌면 저절로 다시 저장해요.

## 처음 연결하기
콘솔(https://console.firebase.google.com)에서 해요.

1. 프로젝트를 만들어요. 요금제는 **Spark** 그대로 둬요. 구글 애널리틱스는 꺼도 돼요.
2. **Authentication → 로그인 방법**에서 **익명**을 켜요. (이메일/비밀번호는 2.0.0부터 안 써요. 켜져 있어도 괜찮아요)
3. **Firestore Database**를 만들어요. 버전은 **Standard**, 위치는 **asia-northeast3(서울)**, **프로덕션 모드**.
4. Firestore의 **규칙** 탭에 `firestore.rules` 내용을 통째로 붙여 넣고 **게시**해요.
5. 관리자가 `manage/`를 열고 이름과 직분을 정한 뒤 **새 부서 만들기**를 누르면 부서와 입장 코드가 바로 생겨요.
6. **프로젝트 설정 → 내 앱 → 웹**(`</>`)에서 앱을 추가하고 나오는 `firebaseConfig`를 `manage/config.js`에 넣어요.
   ```js
   window.QT_FIREBASE = { apiKey: '…', authDomain: '…', projectId: '…', appId: '…' };
   ```
7. 관리자는 **관리 → 입장 코드**의 안내 글을 단톡방에 보내면 돼요. 명단은 비워 둬도 되고, 부서원이 들어오면 저절로 채워져요. 미리 넣어 둔 이름과 같은 이름으로 들어오면 그 사람으로 이어져요. **백업과 불러오기**도 꼭 한 번 해 둬요.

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
부서 번호는 무작위 20자예요. 부서 자료는 모두 `depts/{부서}/` 안에 있어요.

| 문서 | 내용 | 보는 사람 |
|---|---|---|
| `rooms/{부서}` | 부서 찾기 이름표: `name`, `place` 교회 이름, `q` 찾기용 글자 조각. 관리자가 끄면 없어져요 | 누구나(한 번에 50개까지) |
| `pins/{입장 코드}` | 그 입장 코드의 부서 번호 | 입장 코드를 아는 사람만 한 장씩, 목록은 없음 |
| `makers/{기기}` | 그 기기가 만든 부서 수. 10초에 하나, 20개까지 | 본인 |
| `depts/{부서}/club/main` | 부서 이름, `place`, `find`(찾기에 보이기), 묶는 말(`unit`), 예배 요일(`base`, 옛 요일은 `past`), 예배 없는 날(`off`), 마감, `show`(부서원에게 전체 현황) | 부서원, 관리자, 볼 사람 |
| `…/club/roster` | 명단 `{people: {번호: {g 기수, n 이름, t 직분, x 구분, s 세기 시작, o 순서, e 뺀 주}}, by}`. 스스로 들어온 사람의 번호는 `u{처음 기기 번호}` | 〃 |
| `…/secret/join` | 입장 코드 | 관리자 |
| `…/members/{기기}` | 이 기기가 누구인지 `{code, pid, k 열쇠, at}` | 관리자만 목록(기기를 끊을 때) |
| `…/keys/{사람}` | 열쇠의 지문 `{h, at}`. 있으면 쓰는 사람이 있는 이름 | 부서원(한 장씩), 관리자, 볼 사람 |
| `…/admins/{사람}` | `{role: admin 또는 viewer, n, t, at}` | 본인, 관리자, 볼 사람 |
| `…/entries/m_{사람}_{날짜}` | 큐티 글과 사진 수. 관리자가 올린 것은 `adm_{사람}_{날짜}` | 관리자, 볼 사람, 본인 |
| `…/marks/{사람}_{달}_m` | '냄' 기록만(관리자 것은 `_adm`). 통계는 이것만 읽어요 | 관리자, 볼 사람, 부서원(`show`가 false면 자기 것만) |
| `…/photos/{큐티 번호}_{쪽 0~9}` | 사진 한 장(PDF도 쪽마다 사진). 긴 쪽 1400px에 140KB쯤. 위치 정보 없음 | 관리자, 볼 사람, 본인 |
| `…/late/{번호}` | 마감 뒤에 고친 자취 | 관리자 |

1.17.x까지의 부서(`staff/…`와 이메일 계정)는 새 화면에서 안 열려요. 필요 없으면 콘솔에서 `staff`, 옛 `depts` 문서, Authentication의 이메일 계정을 지워도 돼요.

## 무료로 되는 만큼
- 하루 읽기 5만, 쓰기 2만 번, 저장 1GiB를 **모든 부서가 함께** 써요. 부서원 현황은 받은 기록을 기기에 두고 바뀐 것만 새로 받아서 읽기를 아껴요.
- 사진은 한 부서에 300MB(약 2,000장)를 몫으로 잡았어요(`manage/app.js`의 `ROOM`). 30명이 매번 1~2장씩 내면 두 달쯤이면 차요. 80%가 넘으면 관리자 화면 위에 알림이 떠요. 관리자가 지난달 것을 내려받고 지우면 되고, 저절로 지우지는 않아요. 몫을 넘어도 부서원은 계속 낼 수 있고, 모든 부서를 합쳐 1GiB가 차면 그때 막혀요.

## 입장 코드
- 헷갈리는 글자를 뺀 영어와 숫자 6자리(약 9억 가지)이고 저절로 만들어요. 부서 찾기에는 이름만 보이고, 들어가려면 입장 코드가 있어야 해요.
- 규칙만으로는 여러 번 틀린 기기를 잠글 수 없어서, 짧은 숫자 입장 코드 대신 이렇게 정했어요. 숫자 4~6자리로 바꾸지 마세요.

## 알아 둘 약한 점
- 주소를 아는 사람은 누구나 부서를 만들 수 있어요. 다른 부서 자료는 못 보지만 무료 양은 함께 써요. 모르는 부서가 생기면 콘솔에서 `rooms`, `pins`, `depts`의 그 문서를 지워요.
- 입장 코드를 아는 사람은 부서원 이름과 현황을 볼 수 있고, 아직 아무도 안 쓰는 이름으로 들어올 수도 있어요. 이미 쓰는 이름은 열쇠가 없으면 못 써요. 입장 코드가 새면 관리자가 바꿔요.
- 백업 파일이나 보관함 코드를 가진 사람은 그 사람이 될 수 있어요. 새면 부서원은 관리자가 '기기 다시 잇기'로 끊고, 큐티노트에서 보관함 코드를 새로 바꿔요.
- 누가 일부러 아주 많이 두드리면 그날 무료 양이 다 차서 모든 부서가 다음 날까지 못 쓸 수 있어요. 돈이 나가지는 않아요.
- 관리자가 모두 기기와 백업을 잃으면 콘솔에서 `depts/{부서}/admins/{사람}`에 새 사람을 `role: 'admin'`으로 넣어 줘야 해요.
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
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence, connectAuthEmulator, signInAnonymously } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, limit, serverTimestamp, deleteField, FieldPath, getAggregate, sum, count, Bytes } from 'firebase/firestore/lite';
```

## manage/vendor/pdf.js
부서원이 PDF를 고르면 그때만 받아 와서 쪽마다 사진으로 바꾸는 도구(pdf.js 4.10.38, Apache-2.0)예요. `pdfjs-dist`의 `legacy/build/pdf.min.mjs`, `pdf.worker.min.mjs`와 한글 `cmaps`를 그대로 옮겨 두었어요.
