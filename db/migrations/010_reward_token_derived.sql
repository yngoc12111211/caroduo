-- ============================================================================
-- 010_reward_token_derived — KHÔNG lưu token plaintext trong DB.
--
-- 009 lưu `reward_token` dạng plaintext trong `ad_reward_sessions` để client
-- nhận lại sau SSV. Như vậy DB leak ⇒ kẻ tấn công đổi token thành hint, trái
-- với invariant "DB chỉ lưu hash" của `ad_rewards` (008).
--
-- Thay bằng: token = HMAC-SHA256(secret, 'reward:' || session_id) — server
-- tính lại mỗi lần client hỏi `/api/ads/reward`, không lưu plaintext ở đâu.
-- DB chỉ còn `reward_issued` (đã cấp reward hay chưa) và hash trong `ad_rewards`.
-- ============================================================================

ALTER TABLE ad_reward_sessions
  ADD COLUMN reward_issued boolean NOT NULL DEFAULT false;

-- Backfill dữ liệu cũ: session đã completed + có token ⇒ coi như đã cấp reward.
UPDATE ad_reward_sessions
   SET reward_issued = true
 WHERE reward_token IS NOT NULL;

ALTER TABLE ad_reward_sessions
  DROP COLUMN reward_token;
