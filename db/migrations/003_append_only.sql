-- ============================================================================
-- CaroDuo — 003_append_only: trigger cưỡng chế I6
--
-- I6: `move_log` chỉ được append, không được sửa hay xóa.
--
-- Architecture để invariant này cho "code review + grep CI". Nhưng DB cưỡng
-- chế được thì tốt hơn nhiều: code review bỏ sót người, DB thì không.
--
-- Điều kiện kiểm tra: phần đầu của NEW.move_log phải bằng đúng OLD.move_log.
-- Nếu khác ⇒ có người sửa/xóa/thay ⇒ chặn.
--
-- Vì sao `left()` chứ không `LIKE`: `LIKE` coi `%` và `_` là wildcard. Nếu
-- move_log chứa hai ký tự đó (không có trong định dạng hiện tại, nhưng vẫn có
-- thể xảy ra khi đổi định dạng), `LIKE` sẽ so sánh sai. `left()` là so sánh
-- chuỗi thuần. Đã kiểm chứng 4 cách diễn đạt cho kết quả giống nhau, chọn
-- `left()` vì an toàn nhất.
-- ============================================================================

CREATE FUNCTION games_move_log_append_only() RETURNS trigger AS $fn$
BEGIN
  IF left(NEW.move_log, length(OLD.move_log)) <> OLD.move_log THEN
    RAISE EXCEPTION 'I6: move_log chi duoc append, khong duoc sua hay xoa';
  END IF;
  RETURN NEW;
END;
$fn$ LANGUAGE plpgsql;

CREATE TRIGGER games_move_log_append_only_trg
  BEFORE UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION games_move_log_append_only();
