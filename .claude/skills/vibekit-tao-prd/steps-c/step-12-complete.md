# Bước 12: Đóng PRD

## Mục Tiêu

Hoàn tất artifact + tóm tắt + đề xuất next.

## Trình Tự Hành Động

### 1. Tóm tắt PRD

Vision + executive summary 1 dòng.
Số feature + breakdown P0/P1/P2.
North-star metric.
Domain + complexity.
Project type + required sections.

### 2. Đóng frontmatter

`stepsCompleted` thêm `'step-12-complete'`.
`status: complete`, `completed_at: {datetime}`.

### 3. Đề xuất next step

Nếu cần kiến trúc kỹ thuật: chạy `vibekit-tao-kien-truc`.
Nếu cần UX detail: chạy `vibekit-tao-thiet-ke-ux`.
Nếu cần break thành story: chạy skill tạo story.
Nếu domain phức tạp + chưa research: chạy `vibekit-nghien-cuu-linh-vuc`.

### 4. Lưu file + thông báo

Lưu PRD.
Báo user đường dẫn + summary 5 dòng.

### 5. Cập nhật bộ nhớ dự án (project-state)

Tạo/cập nhật `_vibekitvn/project-state.yaml`: set `current_phase: plan`, thêm vào `artifacts` mục `{name: prd.md, by: vibekit-tao-prd}`, thêm `vibekit-tao-prd` vào `completed_skills`.
Ghi vào `decisions` các chốt quan trọng (vision 1 dòng, đối tượng, north-star metric) để skill sau không hỏi lại.
Cập nhật `updated_at`. Giữ file ngắn gọn, chỉ thông tin skill khác cần.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` complete, `status: complete`.

## Tiêu Chí Hoàn Tất Bước

- [ ] PRD đóng với status=complete.
- [ ] User có summary + next-skill suggestion.
- [ ] `_vibekitvn/project-state.yaml` đã được cập nhật (prd.md vào artifacts, phase=plan, decisions chính).

<!-- vbk-wm: 717a6f0475080977 · 62d040d0 -->
