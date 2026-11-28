# Bước 2D: Luồng Tiến Triển

## Mục Tiêu

Bắt đầu rộng (kỹ thuật phân kỳ tự do) rồi thu hẹp dần (kỹ thuật tổ chức) một cách có hệ thống.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu thiếu input bắt buộc cho artifact, dừng và yêu cầu user bổ sung trước khi viết.
- 📄 Output phải có frontmatter đầy đủ + đường dẫn lưu chính xác.
- ✅ Mọi field trong template phải được điền hoặc đánh dấu N/A có lý do – không bỏ trống lặng lẽ.

## Ranh Giới Ngữ Cảnh

- Step này không thay đổi runtime state, chỉ ghi file ra đĩa.
- Không gộp nhiều artifact vào một file trừ khi schema đã khai báo gộp.

## Trình Tự Hành Động

### 1. Định nghĩa 3 giai đoạn

**Giai đoạn 1 — Phân kỳ rộng:** Brainstorming tự do hoặc Random Stimulation (mục tiêu: 30-50 ý tưởng thô).
**Giai đoạn 2 — Đào sâu:** First Principles hoặc Five Whys với 3-5 ý tưởng hứa hẹn (mục tiêu: hiểu rõ tại sao).
**Giai đoạn 3 — Hội tụ:** Solution Matrix hoặc Decision Tree (mục tiêu: chọn 1-2 ý tưởng để theo đuổi).

### 2. Trình bày luồng và xác nhận

> Bạn muốn đi theo luồng này, hay điều chỉnh kỹ thuật ở giai đoạn nào?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 3. Lưu danh sách kỹ thuật và nạp step-03

Frontmatter `techniques_used` lưu thứ tự ['Brainstorming tự do', 'First Principles', 'Solution Matrix'].
step-03 sẽ thực thi tuần tự từng kỹ thuật khi đạt mốc.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã thống nhất 3 kỹ thuật cho 3 giai đoạn.
- [ ] frontmatter đã ghi đúng thứ tự.
- [ ] File đã ghi tại đường dẫn đúng + có frontmatter đủ field.
- [ ] User đã được thông báo đường dẫn artifact + cấu trúc nội dung.

<!-- vbk-wm: 717a6f0475080977 · 2170eb64 -->
