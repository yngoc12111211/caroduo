# Bước 8: Checkpoint Hoặc Rollback

## Mục Tiêu

Đóng phiên gỡ rối: nếu fix ăn → tạo commit checkpoint + tóm tắt cho user. Nếu fail nhiều lần → rollback an toàn về snapshot ban đầu, ghi lessons learned, đề xuất next step (đào sâu thêm hoặc hỏi support).

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 BẮT BUỘC commit checkpoint khi fix ăn – để sau này có điểm xanh để rollback về.
- 🛑 KHI rollback dùng snapshot ở bước 6, KHÔNG `git reset --hard` mất commit khác.
- 🛑 Mode recovery đi thẳng vào step này từ đầu, skip 4-7.

## Trình Tự Hành Động

### 1. Trường hợp fix ăn → checkpoint

Đề xuất commit message: `fix: <slug-error> (debug-session <timestamp>)`
Confirm với user, sau đó `git add . && git commit -m '<message>'`
Ghi commit SHA vào debug-session.md.
Tóm tắt cho user: root cause là gì, fix làm gì, file đã đổi, commit SHA, gợi ý next step (vd 'có thể chạy `vibekit-trien-khai-len-mang` để deploy').

### 2. Trường hợp fail nhiều lần → rollback

Hỏi user xác nhận muốn rollback.
Lấy snapshot identifier từ bước 6: nếu là stash → `git stash pop` (hoặc `apply` để giữ stash). Nếu là HEAD-SHA → `git reset --hard <sha>` (cảnh báo destructive).
Nếu mode recovery: hiển thị `git log --oneline -20` cho user, hỏi muốn rollback về commit nào, tạo branch backup `backup/<timestamp>` trước khi reset.
Ghi rollback action vào debug-session.md.

### 3. Tổng kết phiên

Update section 'Status' trong debug-session.md: resolved / partial / rolled-back.
Update section 'Lessons learned' nếu deep-debug: pattern lỗi này lần sau gặp xử lý ra sao.
Beginner mode: giải thích bằng ngôn ngữ thường 'phiên này đã làm gì' + 'khi gặp lại, làm theo các bước này'.

### 4. Đề xuất next step

Nếu resolved → đề xuất: tiếp tục dev / deploy / commit milestone.
Nếu rolled-back → đề xuất: hỏi support qua Telegram (@tiensinhcc), hoặc thử fork project clean rồi mang code có giá trị qua từng phần.
Nếu partial → đề xuất: tạo issue ghi rõ phần chưa fix để hôm sau làm tiếp.

## Cập Nhật Frontmatter Artifact

- Hoàn tất `debug-session.md`: Status, Commit SHA hoặc Rollback action, Lessons learned, Next step gợi ý.

## Tiêu Chí Hoàn Tất Bước

- [ ] Project ở 1 trong 3 trạng thái xanh-đã-commit / xanh-đã-rollback / partial-có-ghi-chú.
- [ ] Debug session file đã hoàn tất đầy đủ.
- [ ] User đã được tóm tắt + hướng dẫn bước tiếp theo.

<!-- vbk-wm: 717a6f0475080977 · 354b411a -->
