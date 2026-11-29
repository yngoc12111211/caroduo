# Bug fix — SSR hiện sai kết quả ván thắng do disconnect (2026-11-29)

**Mức độ: cao.** Sau khi đối thủ rớt >60s và người chơi bấm "Nhận thắng",
trang `/r/<code>` chỉ hiện **"Ván này đã kết thúc"** thay vì **"Đen thắng"**.
Người thắng không thấy mình thắng — lặp lại dạng bug của nước đi quyết định
(đều do lấy status sai nguồn).

## Phát hiện thế nào

E2E `scripts/e2e-disconnect.mjs` chơi thật 2 luồng qua WS. Server gửi đúng
`game_over { winner:'black', reason:'disconnect' }`, DB ghi `games.status =
'black_win'`, nhưng HTML SSR trả:

```
Vào phòng CaroDuo · Ván này đã kết thúc. Bạn có thể xem lại từng nước ...
```

## Chuỗi nhân quả

```
claim_win ⇒ UPDATE games SET status='black_win' (bàn chỉ có 1 nước)
  ↓
buildRoomView ⇒ view.kind='finished', state = replay(move_log)
  ↓
replay('H08') ⇒ state.status='playing'   (suy từ 5 quân — KHÔNG có)
  ↓
SSR resultText = state.status ⇒ rơi nhánh "Ván này đã kết thúc"  ❌
```

Decision 7-4/D7 đã nói rõ: **status của replay lấy từ `games.status`, không từ
`state.status`** — nhưng mới chỉ áp dụng cho `/replay/[code]`, chưa áp dụng
cho nhánh `finished` của `/r/[code]`.

## Sửa gì

| File | Thay đổi |
|---|---|
| `src/server/repo/room-view.ts` | `RoomView` finished mang thêm `gameStatus` lấy từ `games.status` |
| `src/app/r/[code]/page.tsx` | `resultStatus = view.gameStatus ?? finalState?.status` — ưu tiên DB |
| `tests/unit/room-view.test.ts` | +2 assert: `gameStatus` có mặt; case thắng disconnect với bàn 1 nước |
| `scripts/e2e-disconnect.mjs` (mới) | 10 assertion: chờ tiếp (<60s) + nhận thắng (>60s) + SSR đúng kết quả, `pnpm e2e:disconnect` |

`games.status` là nguồn sự thật duy nhất cho kết quả. `state.status` từ replay
chỉ để vẽ bàn, không để quyết ai thắng.

## E2E các luồng khác trong phiên này

| Journey | Script | Kết quả |
|---|---|---|
| Phòng riêng "Đánh ngay" (J2) | `pnpm e2e:realtime` | 23/23 |
| AI + ghép trận lạ (J1) | `pnpm e2e:ai-match` | 17/17 |
| Correspondence + replay + history | `pnpm e2e:play` | 34/34 |
| Disconnect >60s (F-08) | `pnpm e2e:disconnect` | 10/10 |

Tổng 84 assertion chạy thật trên stack Docker. 4 bug chặn/sai sản phẩm bị bắt
bởi E2E trong khi 1154 test unit/integration vẫn xanh — bài học: các bug nằm ở
**hợp đồng giữa các story**, không nằm trong từng tầng riêng lẻ.
