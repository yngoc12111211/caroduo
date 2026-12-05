-- ============================================================================
-- CaroDuo — 015_room_created_via
--
-- ── Vì sao cần cột này (sửa 2026-12-04) ────────────────────────────────────
-- F-20 AC2 nói "một ID tạo > 20 phòng trong 1 giờ ⇒ rate limit". Nhưng có BA
-- đường tạo phòng, và chúng KHÔNG cùng bản chất:
--
--   invite  — người chơi chủ động tạo phòng rồi chia sẻ link   (POST /api/rooms)
--   ai      — bấm "Chơi với AI", máy tạo hộ                     (WS play_ai)
--   match   — bấm "Chơi ngay", hệ thống ghép với người khác     (WS match)
--
-- Áp chung ngưỡng 20 cho cả ba là SAI: người chơi bình thường bấm "Chơi ngay"
-- 25 lần/giờ (mỗi ván 2–3 phút) sẽ bị chặn ở tính năng cốt lõi, và 20 ván AI
-- sẽ "đốt" mất quota tạo phòng mời bạn. Đo trên DB thật: không có ID nào vượt
-- 2 phòng/giờ, nhưng người luyện tập AI rất dễ vượt 20 ván/giờ.
--
-- Nên đếm RIÊNG: quota 20/giờ chỉ áp cho `invite` (đúng vector "cạn mã phòng"
-- mà F-20 AC2 nhắm tới), còn `ai`/`match` có ngưỡng cao riêng chỉ để chặn bot.
-- ============================================================================

ALTER TABLE rooms
  ADD COLUMN created_via text NOT NULL DEFAULT 'invite'
    CHECK (created_via IN ('invite', 'ai', 'match'));

-- ---------------------------------------------------------------------------
-- Backfill dữ liệu cũ: phòng nào có ván AI ⇒ do "Chơi với AI" tạo.
--
-- Cố ý KHÔNG cố phân biệt `match` với `invite` cho dữ liệu cũ: một phòng mời
-- bạn có 2 người cũng trông giống phòng ghép trận, và đoán sai sẽ làm quota
-- invite bỏ sót phòng thật. Mọi phòng cũ đều đã ngoài cửa sổ 1 giờ nên việc
-- gán 'invite' cho chúng không ảnh hưởng quota hiện tại.
-- ---------------------------------------------------------------------------
UPDATE rooms r
   SET created_via = 'ai'
 WHERE EXISTS (
   SELECT 1 FROM games g WHERE g.room_id = r.id AND g.is_ai = true
 );

-- ---------------------------------------------------------------------------
-- Index đếm quota theo nguồn. `idx_rooms_creator_recent` (004) chỉ có
-- (created_by, created_at DESC); thêm `created_via` để câu đếm không phải
-- lọc lại sau Index Scan khi người chơi có nhiều phòng cả ba nguồn.
-- ---------------------------------------------------------------------------
CREATE INDEX idx_rooms_creator_source_recent
  ON rooms (created_by, created_via, created_at DESC)
  WHERE created_by IS NOT NULL;
