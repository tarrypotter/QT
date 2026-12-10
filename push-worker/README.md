# qt-push — 새 설교 웹 푸시 (Cloudflare Worker)

큐티노트 ver2는 서버가 없는 로컬 앱이라, **앱을 닫아 둔 상태의 알림**만 이 Worker가 맡습니다.
새 설교 감지는 15분마다 `captions/index.json`을 읽어 비교하는 방식이라, 설교를 누가(커밋·스케줄) 올려도 자동으로 동작합니다.

- 주소(예정): `https://qt-push.albajangbu-xh16.workers.dev`
- 엔드포인트
  - `GET /` 상태
  - `POST /subscribe` `{ subscription: { endpoint, keys: { p256dh, auth } } }`
  - `POST /unsubscribe` `{ endpoint }`
  - `POST /test` `{ subscription }` — 이 기기 하나에 테스트 발송
  - `POST /notify` `{ title, body, url }` (헤더 `x-push-token`) — 전체 수동 발송
  - `GET /check` — 새 설교 확인을 즉시 한 번 실행
- 바인딩: KV `QT_SUBS`, Secret `VAPID_PRIVATE`, `WEBHOOK_TOKEN`, 변수 `VAPID_PUBLIC`, `VAPID_SUB`
- VAPID 개인키는 저장소에 넣지 않습니다(Worker Secret에만).
- VAPID 공개키(앱 `js/app.js`의 `PUSH_VAPID`와 같은 값):
  `BOtGTdpRYV3vos9O3X1T0dpQdpVXZ0cybDzBsB8Rj33fMCzSTZ6-x4QV8BUc-xZ_DhjV8oM4R5AIkDsefBm6YEs`
- 배포된 주소: `https://qt-push.albajangbu-xh16.workers.dev` (계정 워커 서브도메인 기준)

## 배포

```bash
# API 토큰(Workers Scripts:Edit + Workers KV Storage:Edit)이 있을 때
CLOUDFLARE_API_TOKEN=... node scripts/deploy-push.mjs
```

또는 대시보드 → Workers → `qt-push` → Edit code → `worker.js` 붙여넣기 → Deploy,
Settings에서 KV 바인딩(`QT_SUBS`)·Secret·Cron(`*/15 * * * *`)을 등록합니다.
