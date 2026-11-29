-- ============================================================================
-- 009_ad_reward_sessions — SSV session cho Google Ad Manager rewarded web.
--
-- Luồng (chống gian lận, không tin browser):
--   1. Client gọi POST /api/ads/session  → server cấp `session_id` + trả TFAT
--   2. Client GPT: rewardedSlotReady → makeRewardedVisible() → chờ xem xong
--   3. Server Google gọi GET /api/ads/ssv?... (có chữ ký HMAC) → đánh dấu
--      `ad_reward_sessions.completed_at`, CẤP 1 token trong ad_rewards.
--   4. Client (đã xem) gọi POST /api/ads/reward {sessionId} → nhận token
--      (chỉ khi SSV đã xác nhận). Đổi token lấy hint như cũ.
--
-- Session_id là random 32 byte do server sinh. Không lưu UUID player trong URL
-- public. Hết hạn sau AD_SESSION_TTL_MS; chưa hoàn thành thì KHÔNG cấp token.
-- ============================================================================

CREATE TABLE ad_reward_sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id     uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  session_id    text NOT NULL UNIQUE,
  tfat          smallint NOT NULL DEFAULT 0 CHECK (tfat IN (0, 2)),
  created_at    timestamptz NOT NULL DEFAULT now(),
  completed_at  timestamptz,
  -- reward_token NULL khi session bị từ chối (minor / hết cap) — vẫn phải
  -- đánh dấu completed_at để callback retry không cấp token sau này.
  reward_token  text
);

CREATE INDEX idx_ad_reward_sessions_player_recent
  ON ad_reward_sessions (player_id, created_at DESC);

-- Dùng để dọn session rác (bỏ xem ad giữa chừng) — không xoá reward đã cấp.
CREATE INDEX idx_ad_reward_sessions_expiry ON ad_reward_sessions (created_at)
  WHERE completed_at IS NULL;
