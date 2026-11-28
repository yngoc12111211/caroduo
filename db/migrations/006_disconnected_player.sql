-- ============================================================================
-- CaroDuo — 006_disconnected_player: biết AI rớt (F-08)
--
-- 001 đã có `disconnected_at` nhưng KHÔNG biết ai rớt. Khi gateway restart,
-- RAM registry mất ⇒ sweep 10 phút không suy được người thắng. Cột này lưu
-- playerId rớt để job sweep xử đúng.
--
-- Ràng buộc: `disconnected_at` và `disconnected_player` phải cùng NULL hoặc
-- cùng có giá trị — tránh trạng thái nửa vời (có thời điểm mà không biết ai).
-- ============================================================================

ALTER TABLE games
  ADD COLUMN disconnected_player uuid REFERENCES players(id) ON DELETE SET NULL;

ALTER TABLE games
  ADD CONSTRAINT games_disconnect_pair_consistent CHECK (
    (disconnected_at IS NULL AND disconnected_player IS NULL)
    OR (disconnected_at IS NOT NULL AND disconnected_player IS NOT NULL)
  );

-- Sweep 10 phút + claim 60s đều quét theo disconnected_at; index 002 đã có
-- `idx_games_disconnected` (status='playing' AND disconnected_at IS NOT NULL)
-- nên KHÔNG thêm index trùng.
