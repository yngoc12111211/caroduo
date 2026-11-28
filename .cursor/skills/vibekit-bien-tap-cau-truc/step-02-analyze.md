# Bước 2: Phân Tích Structure + Flow

## Mục Tiêu

Đánh giá mỗi section: cần thiết / dư thừa / lặp / sai vị trí.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 NỘI DUNG BẤT KHẢ XÂM PHẠM – không sửa ý tưởng, chỉ structure.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.
- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.

## Trình Tự Hành Động

### 1. Phân tích section

Mỗi section: mục đích là gì, cần thiết không, có lặp section khác không?
Đếm word count mỗi section.

### 2. Phân tích flow

Thứ tự section logic không?
Front-load value: thông tin cốt lõi có ở đầu?
Section nào cần move lên / xuống?

### 3. Phát hiện anti-pattern

1 source of truth – có info trùng file khác không.
Scope discipline – nội dung thuộc tài liệu khác.
Dư thừa: same idea repeated.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đánh giá mỗi section + flow.
- [ ] Output trung gian đã được ghi vào runtime state.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.

<!-- vbk-wm: 717a6f0475080977 · d6570c3d -->
