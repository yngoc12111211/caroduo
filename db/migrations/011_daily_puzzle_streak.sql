-- ============================================================================
-- 011_daily_puzzle_streak — bài caro mỗi ngày + chuỗi ngày giải (P1)
--
-- Dùng chung anonymous ID với mọi write path khác: FK → players(id), xoá theo
-- CASCADE. `anonymizePlayer()` cũng xoá 2 bảng này trong transaction.
--
-- Không lưu move_log hay state bàn: bài được chọn deterministic từng ngày ở
-- `src/shared/daily-puzzle.ts`, DB chỉ lưu ĐÃ GIẢI hay chưa + streak.
-- ============================================================================

CREATE TABLE daily_puzzle_progress (
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  day       date NOT NULL,
  puzzle_id text NOT NULL,
  solved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, day)
);

CREATE TABLE daily_streaks (
  player_id        uuid PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE,
  current_streak   int NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  best_streak      int NOT NULL DEFAULT 0 CHECK (best_streak >= current_streak),
  total_solves     int NOT NULL DEFAULT 0 CHECK (total_solves >= current_streak),
  last_solved_day  date
);
