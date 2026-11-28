# Bước 2: Lấy Target Folder

## Mục Tiêu

Xác định folder đích + permission.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.
- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.

## Trình Tự Hành Động

### 1. Default

Cùng vị trí source, tên = basename source bỏ `.md`. Vd `/path/architecture.md` → `/path/architecture/`.

### 2. Hỏi user

**`[y]`** xác nhận default → dùng default.
Hoặc nhập custom path.

### 3. Verify permission

Folder tồn tại hoặc có thể tạo.
Write permission OK.
Thiếu permission → DỪNG.

## Tiêu Chí Hoàn Tất Bước

- [ ] Target valid + writable.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.

<!-- vbk-wm: 717a6f0475080977 · 2401ae95 -->
