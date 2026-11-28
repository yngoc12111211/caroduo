# Bước 3: Detect Risk

## Mục Tiêu

Quét pattern risk + cảnh báo.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Risk patterns

Story `review` tồn tại → đề xuất `vibekit-danh-gia-ma-nguon`.
Story `in-progress` + không có `ready-for-dev` → khuyến focus story đang làm.
Tất cả epic `backlog` + không có story `ready-for-dev` → đề xuất `vibekit-tao-story`.
`last_updated` > 7 ngày (hoặc thiếu, dùng `generated`) → cảnh báo stale.
Story key không khớp epic pattern (vd `5-1-...` nhưng không có `epic-5`) → orphan story.
Epic `in-progress` nhưng 0 story → cảnh báo 'epic không có story'.

### 2. Output risk list

Mỗi risk: severity (warn/info) + description + recommendation.

## Tiêu Chí Hoàn Tất Bước

- [ ] Risk list đầy đủ.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · d59a94c9 -->
