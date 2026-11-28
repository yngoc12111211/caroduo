# Bước 3: Đề Xuất 4 Action

## Mục Tiêu

Sinh recommendation cụ thể: CUT / MERGE / MOVE / CONDENSE.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.
- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.

## Trình Tự Hành Động

### 1. Mỗi recommendation

**Action:** CUT / MERGE / MOVE / CONDENSE.
**Target:** section / paragraph / sub-section.
**Lý do:** cụ thể (vd 'lặp section X', 'không thuộc scope').
**Ước lượng:** giảm bao nhiêu từ.
**PRESERVE flag:** nếu có phần MUST KEEP.

### 2. Áp length_target

Nếu user truyền length_target: tổng giảm phải đạt target.
Ưu tiên CUT > CONDENSE > MOVE > MERGE.

## Tiêu Chí Hoàn Tất Bước

- [ ] Recommendation list có ước lượng.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.

<!-- vbk-wm: 717a6f0475080977 · d934bd74 -->
