# Bước 8: Đóng Tài Liệu

## Mục Tiêu

Hoàn tất artifact + tóm tắt + đề xuất next step.

## Trình Tự Hành Động

### 1. Tóm tắt kiến trúc

Pattern chọn + lý do chính.
Stack chọn + lý do.
Risk lớn nhất.
Open question + cách validate.

### 2. Đóng frontmatter

`stepsCompleted` thêm `'step-08'`.
`status: complete`.
`completed_at: {datetime}`.

### 3. Đề xuất next step

Nếu cần break PRD thành story: chạy skill tạo story.
Nếu cần PoC: dev nhanh để verify open question.
Nếu cần UX detail: chạy `vibekit-tao-thiet-ke-ux`.
Nếu PRD cần update theo kiến trúc: chạy `vibekit-chinh-sua-prd`.

### 4. Lưu file + thông báo

Lưu `architecture-decision.md`.
Báo user đường dẫn artifact + tóm tắt 5 dòng.

### 5. Cập nhật bộ nhớ dự án (project-state)

Cập nhật `_vibekitvn/project-state.yaml`: set `current_phase: solutioning` (hoặc giữ nếu đã xa hơn), thêm vào `artifacts` mục `{name: architecture.md, by: vibekit-tao-kien-truc}`, thêm `vibekit-tao-kien-truc` vào `completed_skills`.
Ghi vào `decisions` các chốt kiến trúc quan trọng (pattern chính, stack) để skill phát triển story dùng lại.
Cập nhật `updated_at`.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` complete, `status: complete`, `completed_at`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Artifact đóng với status=complete.
- [ ] User có summary + next-skill suggestion.
- [ ] `_vibekitvn/project-state.yaml` đã được cập nhật (architecture.md vào artifacts, decisions kiến trúc chính).

<!-- vbk-wm: 717a6f0475080977 · dbe3109a -->
