# qt-vault — 코드 보관함 (Cloudflare Worker + D1)

로그인 없이 `QT-XXXX-XXXX-XXXX` 코드 하나로 여러 기기·브라우저의 큐티를 맞춰요 (1.4.0부터).

- 주소: `https://qt-vault.albajangbu-xh16.workers.dev`
- 코드는 열쇠일 뿐이에요. 큐티는 D1 데이터베이스 `qt-vault`에 저장되고, 서버에는 코드의 SHA-256 값만 있어요.
- 알림 워커(`qt-push`)의 KV와 **완전히 따로**예요. 보관함을 많이 써도 알림 용량은 줄지 않아요.
  (둘이 함께 쓰는 건 계정의 워커 호출 수 하루 10만 번뿐. 앱은 열 때 한 번 받고, 고친 뒤 5초 쉬었다가 바뀐 글만 올려요.)
- 비밀 값은 없어요.

## 엔드포인트
- `POST /vault/new` → `{ code }`
- `POST /vault/sync` `{ code, since, notes, deleted }` → `{ now, notes }` (같은 큐티는 `updatedAt`이 더 최근인 쪽을 남김)
- `POST /vault/renew` `{ code }` → `{ code }` (예전 코드는 못 씀)
- `POST /vault/delete` `{ code }` (보관함 지우기)

## 배포 (노트북)
```bash
cd vault-worker
npx wrangler d1 execute qt-vault --remote --file=schema.sql   # 처음 한 번
npx wrangler deploy
```

멀티노트에도 넣을 때는 같은 워커를 쓰면 같은 코드로 두 앱이 맞춰져요 (`ALLOWED_ORIGINS`에 이미 멀티노트 주소가 있어요).
