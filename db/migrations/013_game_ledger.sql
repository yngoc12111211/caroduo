-- ============================================================================
-- CaroDuo — 013_game_ledger: chốt "đã ghi sổ" cho ván kết thúc
--
-- ── Vì sao cần cột này ────────────────────────────────────────────────────
-- `applyGameFinished` (src/server/repo/game-finish.ts) ghi leaderboard + WCM +
-- cờ bất thường cho MỌI đường kết thúc ván: thắng 5 quân, "Nhận thắng" khi đối
-- thủ rớt, sweep 10 phút, reconcile lúc restart, và REST /moves của phòng đánh
-- theo lượt.
--
-- Các đường đó có thể chạy TRÙNG cho cùng một ván (broadcast lại, sweep 2 lần,
-- process restart rồi reconcile lại). `recordGameResult` cộng dồn bằng
-- `ON CONFLICT ... wins = wins + 1` — gọi 2 lần là cộng đôi, làm sai bảng xếp
-- hạng và WCM (chỉ số north-star của sản phẩm). Test
-- `tests/integration/game-finish.test.ts` đã bắt được đúng lỗi này.
--
-- Cột này là "claim" nguyên tử: câu UPDATE
--   SET ledger_recorded_at = now() WHERE id = $1 AND ledger_recorded_at IS NULL
-- chỉ trả row cho lần gọi ĐẦU TIÊN. Không cần khoá, không cần transaction bao
-- ngoài, và vẫn đúng khi có nhiều process.
--
-- ── Vì sao backfill ván cũ ────────────────────────────────────────────────
-- Ván đã kết thúc TRƯỚC bản này đã được (hoặc không được) ghi sổ theo code cũ.
-- Đánh dấu chúng là "đã ghi" để lần reconcile/sweep đầu tiên sau deploy không
-- cộng dồn lại lịch sử — số liệu quá khứ không thể tái tạo đúng, và cộng thêm
-- sẽ làm hỏng bảng xếp hạng tuần hiện tại.
-- ============================================================================

ALTER TABLE games
  ADD COLUMN ledger_recorded_at timestamptz;

-- Ván đã xong trước bản này: coi như đã ghi sổ (không ghi lại).
UPDATE games
   SET ledger_recorded_at = COALESCE(ended_at, now())
 WHERE status IN ('black_win', 'white_win', 'draw', 'abandoned');
