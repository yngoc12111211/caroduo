-- Story 4-5 D2 — phân biệt ván AI với ván PvP thật.
--
-- KHÔNG dùng `white_player IS NULL` làm flag: sau anonymize (NFR-S6) player
-- thật cũng có thể NULL. Cột boolean riêng là nguồn sự thật duy nhất.
-- Leaderboard (F-14) và matchmaking tier (4-4) đều lọc is_ai = false.

ALTER TABLE games
  ADD COLUMN is_ai boolean NOT NULL DEFAULT false;

-- Chỉ index khi cần — current queries lọc theo room_id/status trước.
-- Không thêm index ở đây để giữ migration nhỏ.
