-- ============================================================================
-- CaroDuo — 016_resign_end_reason: cho phép `end_reason = 'resign'`
--
-- ── Vì sao cần migration này ──────────────────────────────────────────────
-- Người chơi có thể chủ động xin thua giữa ván (realtime/AI qua WebSocket,
-- correspondence qua REST). `resignGame` ghi `status` cho đối thủ thắng và
-- `end_reason = 'resign'`. Ràng buộc CHECK trong 001_init chỉ cho 4 giá trị
-- cũ, nên thiếu migration này thì mọi lệnh xin thua ném 23514 và ván không
-- bao giờ kết thúc.
--
-- Giữ nguyên các giá trị cũ (kể cả 'timeout' đã ngừng dùng) để không phá dữ
-- liệu lịch sử. Tên constraint là tên Postgres tự sinh cho CHECK inline của
-- cột `end_reason` trong 001_init.
-- ============================================================================

ALTER TABLE games DROP CONSTRAINT IF EXISTS games_end_reason_check;

ALTER TABLE games
  ADD CONSTRAINT games_end_reason_check
  CHECK (end_reason IS NULL
         OR end_reason IN ('five', 'draw', 'timeout', 'disconnect', 'resign'));
