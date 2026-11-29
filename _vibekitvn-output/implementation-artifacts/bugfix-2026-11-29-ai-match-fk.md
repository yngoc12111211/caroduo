# Bug fix — AI / matchmaking gặp FK violation với người chơi mới (2026-11-29)

**Mức độ: chặn sản phẩm.** Người chơi MỚI (chưa có row `players`) bấm
"Chơi với AI" hoặc vào hàng đợi ghép trận ⇒ **500 / `INVALID_MESSAGE`**.
J1 — journey chính thứ 2 của sản phẩm — hỏng hoàn toàn.

## Phát hiện thế nào

Sau 2 bug trước, em viết E2E thật cho AI. Kết quả: `play_ai` trả
`INVALID_MESSAGE`, log gateway:

```
play_ai failed: insert or update on table "rooms" violates foreign key constraint
"rooms_created_by_fkey"
```

## Chuỗi nhân quả

```
middleware.applySession()
  → verify cookie thất bại (lần đầu) ⇒ signPlayerId() ⇒ UUID MỚI
  → CHỈ gán header + cookie; KHÔNG INSERT players (lazy create, cố ý)
  ↓
WS 'play_ai' / 'match'
  → createAiGame(db, { humanId }) / createMatchRoom(db, { playerA, playerB })
  → createRoom(db, { creatorId: humanId })
  → INSERT rooms (created_by = humanId)  ❌ FK rooms_created_by_fkey
```

`POST /api/rooms` (HTTP) đã gọi `ensurePlayer` trước `createRoom` — nhưng
đường WS thì không. Mọi integration test (`ws-move`, `ws-gateway`, ...) đều
`ensurePlayer` trong `beforeEach`, che mất lỗi.

## Sửa gì

| File | Thay đổi |
|---|---|
| `src/server/repo/ai-games.ts` | `await ensurePlayer(db, input.humanId)` trước `createRoom` |
| `src/server/repo/matches.ts` | `await ensurePlayer` cho CẢ `playerA` và `playerB` trước `createRoom` |
| `tests/integration/room-seat.test.ts` | +2 test: `createAiGame` / `createMatchRoom` với player chưa có row ⇒ tự tạo, FK không lỗi |
| `scripts/e2e-ai-match.mjs` (mới) | 17 assertion: AI trả lời nhiều nước + matchmaking 2 lạ, `pnpm e2e:ai-match` |

Không sửa `createRoom`: repo này **cố ý** bắt FK violation (có test riêng ở
`room-repo.test.ts`). Sửa ở đây sẽ làm mất tín hiệu lỗi lập trình.

## Bài học (lần 3 trong cùng ngày)

Ba bug liên tiếp đều cùng một gốc: **middleware sinh UUID mà không tạo row
`players`**, và các đường ghi DB khác nhau nhớ/ quên `ensurePlayer` không đồng
nhất. Cần danh sách kiểm tra cho mọi chỗ mới gọi `createRoom` /
`INSERT INTO games`: đã `ensurePlayer` cho MỌI UUID sẽ vào FK chưa?

E2E thật là cách duy nhất bắt được — 1154 test pass trước cả 3 bug.
