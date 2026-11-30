# T3 — WS idle timeout 5 phút, 1 kết nối/ID, leaderboard cache 5 phút (2026-11-30)

## Mục tiêu

PRD 9.4 T3: "Giới hạn 1 kết nối/ID; đóng kết nối idle sau 5 phút. Cache leaderboard (tính lại mỗi 5 phút, không realtime)."

## Thay đổi

### WS idle timeout (T3)
- `src/server/ws/gateway.ts`:
  - `GatewayDeps.idleTimeoutMs` (mặc định 5 phút), `lastSeen` map theo socket.
  - Mỗi message cập nhật `lastSeen`; idle sweep (cùng chu kỳ sweep, tối đa 60s) đóng socket im lặng > idleTimeoutMs với code `4008` reason `Idle timeout`, dọn `lastSeen` cho socket đã đóng.
  - `close()` dọn `idleSweepTimer`, `lastSeen`, `aiTimers`, `playerSockets`.
  - `close` handler xóa `lastSeen`.
- `src/client/room/LiveRoom.tsx`: keepalive `ping` mỗi 60s khi socket OPEN; clear interval ở cleanup để client đang mở tab không bị server cắt sau 5 phút im lặng.

### 1 kết nối WS / ID (T3/PRD R5)
- `src/server/ws/gateway.ts`: `playerSockets` map `playerId -> WebSocket` hiện hành.
  - Khi connection mới cùng `playerId` được chấp nhận: dọn `matchQueue/timeouts` của player cũ, `terminate()` socket cũ, gán socket mới.
  - `close` handler phân biệt socket bị thay (`isReplaced`): chỉ dọn `lastSeen`; **không** xóa player state hiện hành, **không** mark disconnected/peer_left/broadcast peer_left, vì phiên mới còn sống. Vẫn detach socket cũ khỏi `RoomRegistry` để tránh stale count/socket.
  - Socket đóng bình thường vẫn giữ hành vi cũ: clear queue/timeout, detach, mark disconnected theo mode, broadcast `peer_left`.

### Leaderboard cache 5 phút
- `src/server/repo/leaderboard.ts`:
  - Cache module-level `{week, atMs, rows}` TTL 5 phút, limit 50 rows.
  - `weeklyTop` dùng cache theo `weekStart(now)`; `recordGameResult` invalidate cache sau khi ghi để ván vừa xong hiện ngay.
  - Export `resetLeaderboardCache()` cho test.
- `tests/integration/leaderboard.test.ts`: reset cache ở `beforeEach`.

## Kiểm thử

- `tests/integration/ws-idle-timeout.test.ts` (2): socket im lặng bị đóng code 4008; ping trong cửa sổ giữ kết nối sống. Gateway dùng `idleTimeoutMs` ngắn injectable.
- `tests/integration/ws-connection-limit.test.ts` (1): connection mới cùng playerId thay socket cũ; socket cũ đóng, socket mới vẫn ping/pong.
- `pnpm verify`: **108 file / 1319 test pass**, core 100/100/100/100.
- Docker: rebuild `app`+`ws`, `up -d app ws`; E2E pages 30/30, health 4/4, alerts exit 0.

## Ghi chú

- Idle timeout chỉ áp dụng cho kết nối không gửi bất kỳ WS message nào (kể cả ping). Client LiveRoom đã có keepalive 60s.
- Cache leaderboard là tối ưu đọc; không ảnh hưởng correctness vì invalidation khi ghi kết quả.
- 1 kết nối/ID được enforce ở WS gateway; HTTP rate limit NFR-S3 đã có ở middleware.