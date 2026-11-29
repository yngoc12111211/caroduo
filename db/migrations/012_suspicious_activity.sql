-- ============================================================================
-- 012_suspicious_activity — F-20 AC4: đánh dấu pattern bất thường để review
-- thủ công. KHÔNG tự ban: bảng này CHỈ ghi cờ + bằng chứng (số trận, khung
-- giờ), không có cột status/punishment, không API tự khoá player.
-- ============================================================================

CREATE TABLE suspicious_activity (
  id          bigserial PRIMARY KEY,
  player_id   uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind = 'rapid_win_streak'),
  game_id     uuid REFERENCES games(id) ON DELETE SET NULL,
  win_streak  int NOT NULL CHECK (win_streak >= 20),
  window_ms   int NOT NULL CHECK (window_ms > 0 AND window_ms <= 300_000),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX suspicious_activity_player_game_uq
  ON suspicious_activity (player_id, game_id) WHERE game_id IS NOT NULL;

CREATE INDEX suspicious_activity_player_created_idx
  ON suspicious_activity (player_id, created_at DESC);
