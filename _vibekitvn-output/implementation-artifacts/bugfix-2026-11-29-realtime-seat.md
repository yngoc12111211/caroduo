# Bug fix — phòng realtime bằng link KHÔNG BAO GIỜ có ván (2026-11-29)

**Mức độ: chặn sản phẩm.** Chế độ "Đánh ngay" (mặc định khi tạo phòng) tạo
link chia sẻ, nhưng **không có code path nào tạo `games`**. Hai người bạn mở
cùng 1 link đều thấy "Đang chờ đối thủ…" mãi mãi. Đây là journey J2 (đấu đồng
nghiệp) — một trục chính của sản phẩm.

## Phát hiện thế nào

Sau khi sửa bug nước quyết định, em viết `live-check` để thử luồng realtime
thật qua WS. Phòng tạo được, 2 client join WS được (`peer_joined count=1`),
nhưng snapshot vẫn `kind='waiting'`, mọi nước đi bị `GAME_NOT_STARTED`.

1154 unit + integration test đều pass. Lý do: `tests/integration/ws-*.test.ts`
tạo game bằng SQL `INSERT INTO games` trực tiếp trong setup — không test được
đường production.

## Chuỗi nhân quả

```
/create?mode=realtime ⇒ POST /api/rooms ⇒ INSERT rooms (waiting)
  ↓ chia sẻ link /r/<code>
người bạn mở link ⇒ SSR buildRoomView = waiting ⇒ Board trống
  ↓
POST /api/rooms/<code>/seat ⇒ isCorrespondenceRoom? mode='realtime' ⇒ 400 wrong_mode  ❌
  ↓
WS join ⇒ buildRoomView = waiting ⇒ gameIds.delete(code)
  ↓
mọi 'move' ⇒ GAME_NOT_STARTED
```

Chỉ có 3 chỗ trong toàn repo `INSERT INTO games`: matchmaking (4-4), AI (4-5),
correspondence (5-4) — không chỗ nào cho phòng realtime vào bằng link. Story
3-3 D3 ghi "không tự INSERT game — đó là story 4-1", nhưng 4-1 D5 ghi "gateway
CHỈ SELECT, không tạo game". Khoảng trống giữa 2 story không ai lấp.

## Sửa gì

| File | Thay đổi |
|---|---|
| `src/server/repo/room-seat.ts` (mới) | `joinRoomSeat()` dùng cho CẢ 2 chế độ. `UPDATE rooms WHERE status='waiting' AND NOT EXISTS(game)` chặn double-join. Creator vào trước ⇒ game 1 slot; bạn vào sau lấp slot. `ensurePlayer()` trước UPDATE lấp slot (FK). `seatAvailability()` SELECT-only cho SSR. |
| `src/server/repo/correspondence.ts` | `joinCorrespondenceGame` delegate sang helper dùng chung; thêm `findRoomMode` (chế độ lấy từ DB, không tin client). |
| `src/app/api/rooms/[code]/seat/route.ts` | Nhận CẢ `realtime` + `correspondence`. Trả thêm `mode`. |
| `src/client/room/RoomSeat.tsx` (mới) | Auto-seat khi mount (`active`) cho mọi chế độ. StrictMode guard bằng ref. Nút dự phòng khi lỗi. |
| `src/app/r/[code]/page.tsx` | Verify cookie ở SSR ⇒ `viewerId`. `seatAvailability()` ⇒ render `RoomSeat` cho phòng waiting HOẶC ván còn 1 slot. Không render UUID. |

## Bug thứ 2 phát hiện khi E2E

`claimEmptySlot` UPDATE `games.white_player` mà quên `ensurePlayer` — middleware
chỉ sinh UUID + cookie, KHÔNG tạo row `players` (lazy create). FK
`games_white_player_fkey` ⇒ 500 `seat_failed`. Đã sửa + 2 test hồi regress cho
"Cả 2 modes, người chơi chưa có row players".

## Test hồi quy

- `tests/integration/room-seat.test.ts` (mới, 12 test): cả 2 chế độ — tạo game,
  idempotent, spectator không chiếm slot, SSR playing, creator tự ghế, sai mode,
  lazy `ensurePlayer`.
- `tests/unit/correspondence-route.test.ts` +3: `/seat` realtime, room unavailable,
  mock repo mới.
- `scripts/e2e-realtime.mjs` (mới, 23 assertion): `pnpm e2e:realtime` — chơi thật
  9 nước + thắng + SSR bàn cuối qua HTTP + WS.

## Bài học

Unit test theo tầng không đủ khi **hợp đồng giữa các story** có khoảng trống
(3-3 nói "4-1 lo", 4-1 nói "không tạo game"). Test integration ws tạo DB bằng
SQL trực tiếp che mất đường production. Luôn cần 1 E2E chạy từ `/new-room` đến
nước thắng. Đây là bug thứ 2 dạng này trong 2 ngày (bug đầu: nước quyết định
trả 500).
