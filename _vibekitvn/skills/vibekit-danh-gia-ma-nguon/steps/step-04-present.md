# Bước 4: Trình Bày Kết Quả

## Mục Tiêu

Báo cáo actionable với 3 nhóm còn lại, kèm recommendation cụ thể.

## Trình Tự Hành Động

### 1. Header summary

Diff stats (số file, dòng +/-).
Mode + spec file path (nếu full).
Layer status: completed / failed.
Counts: decision_needed / patch / defer; dismiss count.

### 2. Decision Needed (full mode)

Cho mỗi finding: title + detail + location + 'Câu hỏi cần user trả lời:' (1-2 câu cụ thể).
Output thứ tự severity dự đoán cao → thấp.

### 3. Patches

Cho mỗi finding: title + location + recommended fix (code skeleton hoặc diff suggestion).
Đánh dấu `[AI-Review]` để dev có thể track trong story file Review Follow-ups.

### 4. Defer

Cho mỗi finding: title + location + 'Tại sao defer:' (1 câu).
Đề xuất tạo issue/ticket riêng nếu nghiêm trọng.

### 5. Failed layers

Nếu non-empty: 'Lưu ý – các lớp sau không thu được kết quả: {layers}. Review có thể chưa đầy đủ.'

### 6. Next step

Nếu có patch: gợi ý chạy `vibekit-phat-trien-story` để xử action item `[AI-Review]`.
Nếu có decision_needed: chờ user trả lời + áp dụng manually.
Nếu defer: tạo ticket / issue.
Nếu clean: gợi ý merge / deploy.

## Cập Nhật Frontmatter Artifact

- Không tạo file persistent – báo cáo in-chat.

## Tiêu Chí Hoàn Tất Bước

- [ ] Báo cáo có header + 3 nhóm rõ + warning nếu cần.
- [ ] Recommendation cụ thể cho mỗi patch.
- [ ] Next-step suggestion.

<!-- vbk-wm: 717a6f0475080977 · 22c8b20a -->
