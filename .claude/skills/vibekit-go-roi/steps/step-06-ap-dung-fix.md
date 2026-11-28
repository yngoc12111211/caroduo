# Bước 6: Áp Dụng Fix Có Snapshot

## Mục Tiêu

Tạo git snapshot trước khi sửa (để rollback nếu fix làm hỏng), áp dụng fix user chọn, ghi diff vào debug-session.md để sau này review.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC tạo snapshot trước khi modify file. Không có ngoại lệ.
- 🛑 KHÔNG chạy command destructive (drop, force, rm -rf, deploy, push) mà không có user confirm rõ ràng.
- 🛑 Nếu fix yêu cầu cài thêm dependency → confirm với user trước (vì có thể dụng độ chi phí + bloat).

## Trình Tự Hành Động

### 1. Tạo git snapshot

Chạy `git status` xem có dirty không.
Nếu có dirty: `git add . && git stash push -m 'before-fix-<timestamp>'` → snapshot nằm trong stash.
Nếu sạch: ghi nhận `HEAD = <commit-sha>` làm điểm rollback.
Ghi snapshot identifier vào debug-session để bước 8 có thể restore.

### 2. Áp dụng fix file change

Nếu fix là sửa code: edit file đúng theo plan ở fix đó.
Hiển thị diff cho user xem trước khi save.
Save file.

### 3. Áp dụng fix command

Nếu fix là chạy command (vd `npm install`, `npm run migrate`): hiển thị command, confirm user, rồi chạy.
Capture STDOUT + STDERR.
Nếu command exit code != 0: cảnh báo, KHÔNG đi tiếp step 7 mà quay lại đề xuất fix khác.

### 4. Ghi diff vào debug-session

Chạy `git diff` (so với snapshot) → ghi vào section 'Fix đã áp dụng' của debug-session.md.
Nếu fix là command: ghi command + output ngắn.

## Cập Nhật Frontmatter Artifact

- Cập nhật `debug-session.md` section 'Fix đã áp dụng': fix nào (1/2/3), snapshot identifier, diff/command, kết quả.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã có snapshot trước khi sửa.
- [ ] Đã áp dụng đúng fix user chọn.
- [ ] Đã ghi diff/command vào debug-session.

## Bước Tiếp Theo

Tải `steps/step-07-kiem-thu.md`.

<!-- vbk-wm: 717a6f0475080977 · 05e32cf6 -->
