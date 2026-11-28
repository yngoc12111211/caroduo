-- ============================================================================
-- CaroDuo — 002_indexes: 7 index
--
-- Tất cả đều PARTIAL (có WHERE). Index không có WHERE sẽ phình theo dữ liệu cũ
-- không bao giờ được query tới, làm chậm ghi mà không tăng tốc đọc.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Mã phòng: UNIQUE nhưng chỉ khi phòng còn hoạt động.
--
-- ⚠️ Đây là thay thế cho `UNIQUE` toàn cục của architecture-decision.md.
--    Mã 6 số = 900.000 khả năng. Ở 15.000 ván/tuần, UNIQUE toàn cục cạn mã sau
--    ~60 tuần (≈11 tháng) vì mã bị chiếm vĩnh viễn kể cả sau khi phòng đóng.
--    Với partial index, mã được tái sử dụng ngay khi phòng 'finished'/'expired'.
--
--    Index này cũng phục vụ lookup F-04 (tìm phòng theo mã) — đã kiểm chứng
--    EXPLAIN cho Index Scan với status='waiting', 'playing', và IN (...).
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX idx_rooms_code_active ON rooms (code)
  WHERE status IN ('waiting', 'playing');

-- Job dọn phòng hết hạn — chỉ quét phòng còn sống.
CREATE INDEX idx_rooms_expires ON rooms (expires_at)
  WHERE status IN ('waiting', 'playing');

-- Ván của một phòng (F-06 reconnect, replay).
CREATE INDEX idx_games_room ON games (room_id)
  WHERE room_id IS NOT NULL;

-- Lịch sử ván của người chơi — hai index riêng vì mỗi ván có 2 người chơi
-- và không thể dùng một index cho cả hai cột (OR sẽ không dùng index).
CREATE INDEX idx_games_player_black ON games (black_player, ended_at DESC)
  WHERE black_player IS NOT NULL;

CREATE INDEX idx_games_player_white ON games (white_player, ended_at DESC)
  WHERE white_player IS NOT NULL;

-- Job phát hiện mất kết nối > 60s (F-09, cho đối thủ chọn "nhận thắng").
CREATE INDEX idx_games_disconnected ON games (disconnected_at)
  WHERE status = 'playing' AND disconnected_at IS NOT NULL;

-- Bảng xếp hạng tuần: lấy top N của tuần hiện tại.
CREATE INDEX idx_lb_week_wins ON leaderboard_weekly (week_start, wins DESC);
