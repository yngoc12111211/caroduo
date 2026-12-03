-- ============================================================================
-- CaroDuo — 014_rooms_finished_backfill: đóng phòng cũ + điền `end_reason` cũ
--
-- ── Vì sao cần migration này ──────────────────────────────────────────────
-- 013 mới chỉ đánh dấu `games.ledger_recorded_at`. Nhưng `rooms.status` còn
-- 2421 row `'playing'` trong khi ván đã kết thúc từ lâu (đo trên DB thật
-- 2026-12-03). Code mới chỉ đóng phòng khi ván kết thúc SAU khi deploy — dữ
-- liệu cũ vẫn giữ mã phòng MÃI MÃI, vì `idx_rooms_code_active` là partial
-- UNIQUE index trên `status IN ('waiting','playing')`.
--
-- Hệ quả nếu bỏ qua: bãi rác 2421 mã không bao giờ được nhả, cộng dồn mãi.
-- Ở 900.000 mã thì con số này chỉ tăng, không bao giờ giảm.
--
-- ── Điều kiện đóng phòng ─────────────────────────────────────────────────
--   * `rooms.status = 'playing'`
--   * KHÔNG còn ván nào `playing` trong phòng   ← chốt an toàn
--   * CÓ ít nhất một ván đã kết thúc
--
-- Phòng đang chơi thật (có ván `playing`) KHÔNG bị đụng. Phòng `waiting` để
-- cho `expireStaleRooms` xử lý (nó còn phải kiểm `expires_at`).
--
-- ── Vì sao backfill cả `end_reason` ──────────────────────────────────────
-- Trước bản sửa, `commitMove`/`commitAiMove` chỉ UPDATE `status`, không ghi
-- `end_reason` ⇒ 1081+ ván thắng có cột này NULL. Mọi đường kết thúc KHÁC đều
-- ghi rõ lý do: `disconnects.ts` ghi `'disconnect'` (cả claim_win lẫn sweep).
-- Vậy `black_win`/`white_win` mà `end_reason IS NULL` chỉ có một nghĩa: thắng
-- do đủ chuỗi 5 quân ⇒ `'five'`.
--
-- Không suy ngược `'draw'`: ván hòa đã có status `'draw'` nên ánh xạ thẳng.
-- Không đụng ván `'abandoned'` — nhánh đó chưa có lý do cụ thể trong dữ liệu cũ.
-- ============================================================================

-- 1. Điền lý do kết thúc còn thiếu (F-20 AC4 đọc cột này).
UPDATE games
   SET end_reason = CASE
                      WHEN status = 'draw' THEN 'draw'
                      WHEN status IN ('black_win', 'white_win') THEN 'five'
                      ELSE end_reason
                    END
 WHERE end_reason IS NULL
   AND status IN ('black_win', 'white_win', 'draw');

-- 2. Đóng phòng mà ván cuối đã xong — chỉ khi KHÔNG còn ván nào đang chơi.
UPDATE rooms r
   SET status = 'finished'
 WHERE r.status = 'playing'
   AND NOT EXISTS (
         SELECT 1 FROM games g
          WHERE g.room_id = r.id AND g.status = 'playing'
       )
   AND EXISTS (
         SELECT 1 FROM games g2
          WHERE g2.room_id = r.id
            AND g2.status IN ('black_win', 'white_win', 'draw', 'abandoned')
       );
