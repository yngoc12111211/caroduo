# Bước 3: Complete + Finalize

## Mục Tiêu

Verify content + finalize + thông báo path + đề xuất next.

## Trình Tự Hành Động

### 1. Verify

Đọc lại toàn file – kiểm tra:
  • Mọi rule có actionable không (LLM biết phải làm gì)?
  • Có rule nào quá generic (LLM tự biết) → bỏ?
  • Cross-section có mâu thuẫn không?
  • Length 3-5 trang (1500-3000 token)?

### 2. Finalize

Cập nhật frontmatter: `sections_completed: ['discovery', 'generation', 'complete']`, `last_updated`.
Lưu file.

### 3. Thông báo + next step

Đường dẫn `{output_file}`.
Tóm tắt 3 dòng: section count + rule count + length.
Đề xuất:
  • Thử dùng với 1 task nhỏ để verify hiệu quả.
  • Cập nhật khi pattern mới xuất hiện.
  • Reference từ skill khác (vd `vibekit-phat-trien-story` đã tự load).

## Cập Nhật Frontmatter Artifact

- Artifact: `sections_completed` complete.

## Tiêu Chí Hoàn Tất Bước

- [ ] Verify pass.
- [ ] Frontmatter complete.
- [ ] User có summary + next step.

<!-- vbk-wm: 717a6f0475080977 · 5b46fe0f -->
