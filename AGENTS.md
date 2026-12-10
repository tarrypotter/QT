# AI 작업 안내서 (큐티노트 ver2)

이 저장소에서 일하는 AI(Claude, 피클 AI 등)를 위한 안내예요. 사용자는 한국어만 읽을 수 있어요. **모든 답은 한국어로** 해 주세요.

2026-12-10부터 Claude와 피클 AI가 **멀티노트(ver1)와 큐티노트 ver2 두 사이트를 함께 관리**해요.

| | 멀티노트 (ver1) | 큐티노트 ver2 (이 저장소) |
|---|---|---|
| 주소 | https://qt-life-sermon-20261109.web.app | https://tarrypotter.github.io/QT/ |
| 저장소 | `tarrypotter/qt-multinote` (비공개) | `tarrypotter/QT` (**공개**) |
| 배포 | `main`에 push → 파이어베이스 자동 배포 | `main`에 push → GitHub Pages 자동 배포 (1~2분) |

## 꼭 지킬 것
- **일을 시작할 때마다 최신으로 받기(pull)** 먼저 해요. 여러 AI가 같은 날 고치기 때문에 안 받으면 서로 덮어써요.
- **사이트 동작을 바꾸는 수정은 사용자에게 먼저 물어보고** 올려요.
- **설교 등록은 멀티노트 저장소에서만** 해요(그쪽 `AGENTS.md` 참고). 이 앱은 자기 `captions/`에 없는 설교를 멀티노트(`https://qt-life-sermon-20261109.web.app/captions/`)에서 자동으로 받아 와요.
- 버전을 올릴 때는 세 곳을 같이 바꿔요.
  - `index.html`의 `<meta name="qt-build">` 값
  - `index.html`의 `?v=` 값
  - `sw.js`의 `CACHE` 값
- 그리고 `js/app.js` 설정 화면의 **'업데이트 내역'** 맨 위에 그 버전에서 바뀐 점을 쉬운 한국어로 적어요.
- **JSON 백업은 멀티노트와 서로 불러올 수 있어요.** `js/app.js`의 `sanitizeNote` 쪽(멀티노트 백업 읽기)과 백업 모양(`{app:'qt-life', version:2, notes:[...]}`)을 바꿀 때는 멀티노트 `v2-import.js`와 계속 맞는지 확인해요.
- 이 저장소는 **공개**예요. 비밀번호·키·토큰을 절대 넣지 마세요.
- 모바일 스크롤 동작은 조심해서 고치고, 고친 뒤에는 휴대폰 화면에서 꼭 확인해요.
