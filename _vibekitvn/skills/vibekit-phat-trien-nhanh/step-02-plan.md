# Bước 2: Plan

## Mục Tiêu

Lên plan 2-5 step với file cần touch + test plan.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 Plan ngắn – nếu cần > 5 step → đề xuất chuyển sang `vibekit-phat-trien-story`.

## Trình Tự Hành Động

### 1. Liệt kê file cần touch

Path tương đối repo root.
Mỗi file: 1 dòng mô tả thay đổi.
Phân biệt: new / modify / delete.

### 2. Step plan

2-5 step thực thi tuần tự.
Mỗi step có test pass criterion.
Order TDD-friendly: test trước core implementation.

### 3. Test plan

Unit test cần thêm/sửa.
Integration / E2E nếu cần.
Manual test scenario nếu task khó cover bằng test.

### 4. Risk + alternative

Risk lớn nhất: cái gì có thể sai?
Alternative approach (nếu có) + lý do không chọn.

> Plan này ổn? Hay cần adjust?

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

## Cập Nhật Frontmatter Artifact

- Runtime: plan (file_list, steps, test_plan, risk).

## Tiêu Chí Hoàn Tất Bước

- [ ] File list + step plan + test plan.
- [ ] User duyệt.

<!-- vbk-wm: 717a6f0475080977 · f3dda853 -->
