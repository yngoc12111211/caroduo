-- ============================================================================
-- CaroDuo — 008_ad_rewards: nền rewarded ads, phần KHÔNG phụ thuộc network (7-5)
--
-- Client KHÔNG tự quyết đã xem ad. Adapter network (chưa chọn, AQ3) gọi
-- POST /api/ads/reward ⇒ server CẤP token dùng một lần. Token đổi lấy gợi ý
-- qua POST /api/rooms/<code>/hint. Không token ⇒ không hint (AC2/AC3).
--
-- F-16 AC4: tối đa 3 reward/player/ngày UTC. Dùng ngày thay vì "phiên" vì
-- cookie httpOnly không có session id ổn định — chặt hơn và không lưu PII.
-- NFR-C2: nếu consents.is_minor = true, server TỪ CHỐI phát reward.
-- ============================================================================

CREATE TABLE ad_rewards (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id     uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  token_hash    text NOT NULL UNIQUE,
  day           date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  created_at    timestamptz NOT NULL DEFAULT now(),
  consumed_at   timestamptz,
  -- Mỗi token đổi lấy ĐÚNG MỘT hint cho một ván. Gắn game để chống dùng lại
  -- token cho ván khác và để audit mà không lưu IP/fingerprint.
  hint_for_game uuid REFERENCES games(id) ON DELETE SET NULL,
  CHECK (consumed_at IS NULL OR hint_for_game IS NOT NULL)
);

CREATE INDEX idx_ad_rewards_cap ON ad_rewards (player_id, day)
  WHERE consumed_at IS NOT NULL;
