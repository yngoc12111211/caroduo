# Bước 4: Báo Cáo

## Mục Tiêu

Output báo cáo recommendation có ước lượng giảm.

## Quy Tắc Thực Thi Bắt Buộc

- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.
- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Format report

**Tóm tắt:** word count gốc / ước lượng sau / % giảm.
**Recommendation table:** | Action | Target | Lý do | Word giảm |
**PRESERVE list:** phần phải giữ lại.
**Next step:** chạy `vibekit-bien-tap-van-phong` cho copy editing sau khi user áp recommendation.

### 2. Quy tắc

User quyết định áp recommendation nào – KHÔNG tự sửa.
Không bao giờ sửa nội dung – chỉ đề xuất structure.

## Tiêu Chí Hoàn Tất Bước

- [ ] Report đầy đủ + next-step.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · fe2d6893 -->
