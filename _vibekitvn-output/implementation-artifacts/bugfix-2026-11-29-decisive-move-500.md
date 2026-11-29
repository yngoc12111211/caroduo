# Bug fix — nước đi quyết định trả HTTP 500 (2026-11-29)

**Mức độ: chặn sản phẩm.** Người đi nước làm ván kết thúc **không bao giờ thấy
mình thắng**. DB ghi đúng `black_win` nhưng client nhận 500 và hiện lỗi.

## Phát hiện thế nào

1142 unit + integration test đều pass. Bug chỉ lộ ra khi **chơi thật** qua HTTP
trên stack Docker: tạo phòng → 2 người → đi 9 nước → nước thứ 9 (nước thắng) trả
`500 {"error":"view_unavailable"}`.

Đây là lý do tồn tại của `scripts/e2e-play.mjs`.

## Chuỗi nhân quả

```
nước quyết định
  → commitMove() UPDATE games SET status='black_win'   ✅ ghi DB đúng
  → buildRoomView(db, code)
      → viewFor(room, game)
          game.status !== 'playing'  ⇒  { kind: 'finished', room }   ← KHÔNG có state
  → route: if (fresh.kind !== 'playing') return 500      ❌ coi 'finished' là lỗi
  → client: !response.ok ⇒ dispatch 'reject'             ❌ người thắng thấy lỗi
```

Ba tầng đều "đúng theo hợp đồng của chính nó": `viewFor` không hứa trả state cho
`finished`; route chỉ biết `playing`; client chỉ chấp nhận `state`. Không tầng
nào sai một mình, nên không unit test nào bắt được.

## Sửa gì

| File | Thay đổi |
|---|---|
| `src/server/repo/room-view.ts` | `finished` mang thêm `state?: GameState`. Dựng bằng `toGameState`; log hỏng ⇒ không kèm state (không ném) |
| `src/app/api/rooms/[code]/moves/route.ts` | Nhánh `finished` trả 200 + state cuối. Chỉ 500 khi view thật sự không dựng được |
| `src/app/api/rooms/[code]/state/route.ts` | `finished` trả `state` để đối thủ đang poll 15s thấy bàn cuối |
| `src/app/r/[code]/page.tsx` | Nhánh `finished` render **bàn cuối + ô thắng + kết quả** thay vì banner trơn |

## Test hồi quy

- `tests/unit/room-view.test.ts` +2: `finished` có state (log 9 nước), log hỏng ⇒ không state
- `tests/unit/correspondence-route.test.ts` +2: nước quyết định ⇒ 200 + state; view hỏng ⇒ 500
- `tests/unit/state-route.test.ts` +1: `finished` có state ⇒ poll thấy bàn cuối

## E2E thật

`scripts/e2e-play.mjs` — 34 assertion, chạy `pnpm e2e:play https://localhost`.
Kiểm: danh tính ẩn danh, tạo phòng, ghế idempotent, 9 nước, thắng, chặn đi tiếp,
poll sau ván, trang kết quả, replay `?move=9`, người ngoài, lịch sử, không lộ UUID.

## Bài học

Hai bug "đúng hợp đồng riêng lẻ" đã gặp trong dự án này (bug này + bug replay D6
ở story 7-4). Cả hai đều là **hợp đồng giữa các tầng**, không phải logic trong
một tầng. Unit test theo tầng không bao giờ thấy. Phải có ít nhất một đường chạy
thật xuyên hết các tầng.
