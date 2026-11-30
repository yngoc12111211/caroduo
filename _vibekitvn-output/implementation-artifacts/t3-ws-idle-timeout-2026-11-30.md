# T3 — WS idle timeout 5 phút + leaderboard cache 5 phút (2026-11-30)

## Mục tiêu

PRD 9.4: "Đóng kết nối idle sau 5 phút. Cache leaderboard (tính lại mỗi 5 phút, không realtime)."

## Thay đổi

### WS idle timeout (T3)
- `src/server/ws/gateway.ts`:
  - `GatewayDeps.idleTimeoutMs` (mặc định 5 phút), `lastSeen` map theo socket.
  - Mỗi message cập nhật `lastSeen`; idle sweep (cùng chu kỳ sweep, tối đa 60s) đóng socket im lặng > idleTimeoutMs với code `4008` reason `Idle timeout`, dọn `lastSeen` cho socket đã đóng.
  - `close()` dọn `idleSweepTimer`, `lastSeen`, `aiTimers`.
  - `close` handler xóa `lastSeen`.
- `src/client/room/LiveRoom.tsx`: keepalive `ping` mỗi 60s khi socket OPEN; clear interval ở cleanup để client đang mở tab không bị server cắt sau 5 phút im lặng.

### Leaderboard cache 5 phút
- `src/server/repo/leaderboard.ts`:
  - Cache module-level `{week, atMs, rows}` TTL 5 phút, limit 50 rows.
  - `weeklyTop` dùng cache theo `weekStart(now)`; `recordGameResult` invalidate cache sau khi ghi để ván vừa xong hiện ngay.
  - Export `resetLeaderboardCache()` cho test.
- `tests/integration/leaderboard.test.ts`: reset cache ở `beforeEach`.

## Kiểm thử

- `tests/integration/ws-idle-timeout.test.ts` (2): socket im lặng bị đóng code 4008; ping trong cửa sổ giữ kết nối sống. Gateway dùng `idleTimeoutMs` ngắn injectable.
- `pnpm verify`: **107 file / 1318 test pass** (bao gồm 2 test idle mới), core 100/100/100/100.
- Docker: rebuild `app`, `up -d app ws`; E2E hồi quy pages 30/30, health 4/4, alerts exit 0.

## Ghi chú

- Idle timeout chỉ áp dụng cho kết nối không gửi bất kỳ WS message nào (kể cả ping). Client LiveRoom đã có keepalive 60s.
- Cache leaderboard là tối ưu đọc; không ảnh hưởng correctness vì invalidation khi ghi kết quả.