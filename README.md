# 세종월드교회 큐티노트 ver2

설교 스크립트를 따라가며 오늘의 큐티를 적는 **로컬 전용** 웹앱. 서버·로그인·제출 기능이 없고,
작성한 기록은 이 브라우저(`localStorage`)에만 저장됩니다.

- **ver2 (이 저장소)** — 로그인 없이 내 기기에만 저장되는 로컬 버전
- **ver1 (멀티노트)** — 로그인·DB·제출 기능이 있는 버전: https://qt-life-sermon-20261109.web.app/

- 라이브: https://tarrypotter.github.io/QT/
- 이전 버전(v5.5 전체 기능: 실천 체크·성장 기록·발표문 등): https://tarrypotter.github.io/QT/legacy.html
- 설교 노트 원본(교회 멀티노트): https://qt-life-sermon-20261109.web.app/ — **이 저장소와 별개이며 수정하지 않습니다.**

## 구조

```
index.html            앱 셸 (헤더·시트·토스트)
app.css               디자인 시스템 (모바일 우선, 다크 모드)
js/app.js             저장소·라우터·화면·백업·설정
js/player.js          유튜브 / 음성 재생기 공통 인터페이스
js/export.js          PDF · Word · PNG 내보내기 (캔버스 렌더, 서버 없음)
captions/index.json   설교 목록 (멀티노트와 동일한 구조)
captions/<id>.json    설교 자막 {"segments":[{"start","end","text","words":[{"t","e","w"}]}]} — words는 단어별 실제 시각(음성 설교)
sw.js, manifest.webmanifest, *.png   PWA
legacy.html           이전 버전 앱 (IndexedDB 기록 그대로 사용)
```

## 설교 등록 (커밋만으로)

멀티노트와 같은 방식입니다.

1. 자막을 `captions/<videoId>.json` 으로 만듭니다. (`{"segments":[{"start":3.14,"end":8.3,"text":"..."}]}`)
2. `captions/index.json` 배열 맨 위에 한 줄을 추가합니다.
   ```json
   {"videoId":"...","title":"...","date":"2026-12-09","speaker":"임헌규 담임목사","passage":"열왕기하 9:1-10","source_type":"youtube","url":"https://www.youtube.com/watch?v=..."}
   ```
   음성 설교는 `"source_type":"audio"` 와 `"media_url"` 을 씁니다(유튜브 링크 대신).
3. `main`에 커밋·푸시하면 GitHub Pages가 1~2분 안에 반영합니다. 자막이 없는 설교는
   플레이어만 열리고 “스크립트가 아직 없어요”로 표시됩니다.

## 알림 (1.2.0~)

- **인앱 알림**: 헤더 종 아이콘(`알림`) → 새 설교 소식 목록·안 읽은 배지. `localStorage` `qtlife.notify.v1`에
  기록·읽음 상태를 두고, `captions/index.json`을 받을 때 새 `videoId`를 비교해 소식을 쌓습니다(첫 실행은 씨앗만).
- **공지사항**: 홈 상단 카드는 접기/펼치기(`prefs.noticeOpen`)되고, 안쪽은 소주제별 아코디언입니다.
- **백그라운드 푸시**: Cloudflare Worker `push-worker/`(Web Push·VAPID). 앱이 닫혀 있어도 새 설교 알림이 오고,
  누르면 그 설교가 열립니다. 아이폰은 홈 화면에 추가한 뒤에만 알림이 옵니다.
- **포커스 모드**: 큐티 각 항목의 `⛶ 크게 쓰기` → 전체 화면 입력(FOCUS MODE). 입력은 원래 칸에 바로 반영·자동 저장.

## 로컬 기록

- 저장 키: `qtlife.v2` (`localStorage`) — 설정에서 JSON 백업/불러오기(병합·덮어쓰기).
- 이전 QT 앱(v5.5)의 IndexedDB(`malssumdaero_qt_life` → `qtNotes`)는 첫 실행 때 한 번,
  또는 설정의 “이전 기록 가져오기”로 읽어 옵니다. 원본은 삭제하지 않습니다.
- 내보내기: PDF(캔버스→JPEG→PDF), Word(.doc, UTF-8), PNG. 공유는 `navigator.share({files})`,
  미지원 브라우저는 파일 저장 + 안내.
