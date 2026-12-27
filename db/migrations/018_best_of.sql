-- ============================================================================
-- CaroDuo — 018_best_of: đấu loạt Bo3/Bo5 cho phòng đấu ngay
--
-- ── Vì sao cần migration này ─────────────────────────────────────────────────
-- Chủ phòng chọn "1 ván" (mặc định), "Bo3" (thắng 2 ván) hoặc "Bo5" (thắng 3
-- ván). Luật loạt phải NẰM TRONG DB vì:
--   - server là nguồn sự thật (NFR-S1): chỉ đóng phòng khi loạt đã ngã ngũ;
--     giữa 2 ván phòng vẫn `playing` để mã phòng không bị nhả/tái sử dụng;
--   - gateway restart vẫn biết loạt đang ở đâu;
--   - "Ván tiếp theo" (`createRematch`) kế thừa đúng `best_of` và biết khi nào
--     phải mở loạt mới (`games.series_no`).
--
-- ── Giá trị ──────────────────────────────────────────────────────────────────
-- `rooms.best_of`: 1 = ván đơn (mặc định, mọi caller cũ giữ nguyên hành vi),
-- 3 = Bo3, 5 = Bo5. CHECK chặn giá trị lạ; API validate lần nữa.
--
-- `games.series_no`: số thứ tự loạt TRONG PHÒNG (1, 2, ...). Ván mới trong
-- cùng loạt giữ nguyên `series_no`; hết loạt mà người chơi bấm "Đấu loạt mới"
-- thì `series_no` tăng 1. Ván cũ mặc định 1 — mọi phòng cũ là ván đơn.
-- ============================================================================

ALTER TABLE rooms
  ADD COLUMN best_of smallint NOT NULL DEFAULT 1
  CHECK (best_of IN (1, 3, 5));

ALTER TABLE games
  ADD COLUMN series_no smallint NOT NULL DEFAULT 1
  CHECK (series_no >= 1);
