# Bước 2: Build Sprint Status Structure

## Mục Tiêu

Tạo entries cho mỗi epic + stories + retrospective.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Mỗi epic

Epic key: `epic-<num>`, default `backlog`.
Stories của epic theo thứ tự: `<epic>-<story>-<slug>`, default `backlog`.
Retrospective: `epic-<num>-retrospective`, default `optional`.

### 2. Order

Epic → stories của epic → retrospective → epic kế.

## Tiêu Chí Hoàn Tất Bước

- [ ] Structure đầy đủ với default status.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 0b02d68a -->
