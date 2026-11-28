-- ============================================================================
-- CaroDuo — 007_last_move_at: mốc nước đi cuối (F-09 AC4)
--
-- `started_at` chỉ nói lúc ván BẮT ĐẦU. Với correspondence (chơi xuyên múi
-- giờ) người chơi cần biết "đối thủ đã đi X giờ trước" — phải lấy mốc nước
-- cuối, không phải lúc tạo ván. Cột này được cập nhật trong commitMove /
-- commitAiMove (I3: SQL chỉ repo), không phải trigger — trigger không phân
-- biệt được append hợp lệ và backend sửa log.
-- ============================================================================

ALTER TABLE games
  ADD COLUMN last_move_at timestamptz;

-- Backfill cho ván cũ: đã kết thúc ⇒ ended_at; đang chơi có nước ⇒ started_at;
-- chưa có nước ⇒ để NULL (UI hiện "chưa có nước đi").
UPDATE games
   SET last_move_at = COALESCE(ended_at, started_at)
 WHERE move_count > 0;

CREATE INDEX idx_games_last_move ON games (last_move_at DESC)
  WHERE status = 'playing';
