-- ============================================================================
-- CaroDuo — 004_room_creator_index: hỗ trợ rate limit tạo phòng (F-20 AC2)
--
-- Query: SELECT count(*) FROM rooms WHERE created_by = $1 AND created_at >= ...
-- Index partial vì created_by có thể NULL (room tạo bởi player đã xóa).
-- ============================================================================

CREATE INDEX idx_rooms_creator_recent ON rooms (created_by, created_at DESC)
  WHERE created_by IS NOT NULL;
