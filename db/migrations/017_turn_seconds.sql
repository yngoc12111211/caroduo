-- ============================================================================
-- CaroDuo — 017_turn_seconds: thời gian tối đa mỗi lượt (giây), 0 = tắt
--
-- ── Vì sao cần migration này ─────────────────────────────────────────────────
-- Turn timer 15/30/60 giây là tuỳ chọn của phòng (duyệt 2026-12-20). Chu kỳ
-- mỗi lượt phải NẰM TRONG DB vì:
--   - server là nguồn sự thật (NFR-S1): timeout UPDATE dựa trên
--     `COALESCE(games.last_move_at, games.started_at) + rooms.turn_seconds`;
--   - gateway restart vẫn biết ván đang có luật thời gian nào;
--   - "Đấu lại" (`createRematch`) UPDATE `rooms SET status='playing'` giữ nguyên
--     row nên ván mới tự kế thừa `turn_seconds`.
--
-- ── Giá trị ──────────────────────────────────────────────────────────────────
-- 0 = tắt (mặc định, ván cũ và mọi caller cũ không phải sửa), 15/30/60 giây.
-- CHECK chặn giá trị lạ ngay ở DB; API còn validate lần nữa.
--
-- `games.last_move_at` đã có từ 007, `games.end_reason` đã cho `'timeout'`
-- từ 016 — migration này chỉ thêm đúng một cột.
-- ============================================================================

ALTER TABLE rooms
  ADD COLUMN turn_seconds smallint NOT NULL DEFAULT 0
  CHECK (turn_seconds IN (0, 15, 30, 60));
