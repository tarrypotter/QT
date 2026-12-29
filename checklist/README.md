# QT Check List

관리자가 구성원의 큐티를 체크하고, 마감한 표를 이미지나 PDF로 공유하는 앱이에요. 주소는 https://tarrypotter.github.io/QT/checklist/

- **큐티노트(`/`)나 큐티 제출(`manage/`)과 상관없는 새 앱이에요** (2026-12-29 사용자: "지금 기존 큐티제출 앱 건들지마", "이거 새로운거야"). 서로 잇거나 코드를 나눠 쓰지 마세요. 같은 저장소와 주소만 써요.
- 로그인과 서버가 없어요. 이름과 체크는 그 기기에만 있어요(`localStorage`의 `qtcheck-v1`, 사본은 IndexedDB `qtcheck`). 저장소에 실제 이름을 넣지 마세요. 예시는 `?demo=30&s=5`(지어낸 이름, 저장 안 함, `&closed`를 붙이면 마감한 주).
- `core.js` 자료와 계산, `sheet.js` 공유하는 이미지와 PDF, `app.js` 화면. 주마다 명단을 따로 가져서, 구성원을 바꿔도 마감한 주는 그대로예요.
- 버전을 올릴 때: `index.html`의 `?v=`, `sw.js`의 `CACHE`와 `?v=`, `app.js`의 `VER`.
- 공유 창은 누른 그 순간에만 열려요. `navigator.share` 앞에 기다리는 일을 넣지 마세요.
- 글꼴은 SUIT(OFL, `suit-LICENSE.txt`).
