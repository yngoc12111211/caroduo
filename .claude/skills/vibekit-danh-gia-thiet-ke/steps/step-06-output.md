# Bước 6: Render Báo Cáo Markdown

## Mục Tiêu

Output 1 file markdown theo template cố định trong references/output-template.md.

## Quy Tắc Thực Thi Bắt Buộc

- 📝 KHÔNG đổi cấu trúc template. Chỉ điền vào.
- 💾 Lưu vào `{planning_artifacts}/design-review/{artifact_slug}-{date}.md`.

## Trình Tự Hành Động

### 1. Load template

Đọc `references/output-template.md`.

### 2. Điền vào template

Tóm tắt 1 câu (verdict) ở đầu.
Bảng điểm 7 chiều + tổng /70.
3 Quick Wins.
Issues phân loại 3 mức.
Strengths to keep (3-5 điểm tốt – tránh fix lan sang chỗ đã ổn).
Reference: link snapshot, version artifact, ngày review.

### 3. Verbal summary cho user

Báo: 'Tổng X/70. ⚠️ N critical, ⚡ M important, 💡 K polish. Quick Wins lift được +Y điểm trong 15 phút. File: `path/to/report.md`.'

## Tiêu Chí Hoàn Tất Bước

- [ ] File markdown đã lưu.
- [ ] User có summary 3 dòng để xem nhanh.

<!-- vbk-wm: 717a6f0475080977 · 2c47410e -->
