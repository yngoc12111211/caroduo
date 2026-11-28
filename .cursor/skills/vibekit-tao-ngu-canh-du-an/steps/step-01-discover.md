# Bước 1: Discover Codebase + Pattern

## Mục Tiêu

Quét codebase + tài liệu hiện có để xác định: tech stack + version, lint/format config, test setup, pattern đặc thù, anti-pattern.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG sinh project-context khi chưa quét xong.
- 📋 Tập trung non-obvious – không ghi rule LLM đã biết sẵn.

## Trình Tự Hành Động

### 1. Tải config workflow

user_name, communication_language, document_output_language, planning_artifacts, project_knowledge.
`output_file = {output_folder}/project-context.md` (mặc định).

### 2. Quét tech stack

Đọc dependency manifest (package.json / requirements.txt / go.mod / Cargo.toml / …).
Trích: framework chính + version, runtime version, ORM/DB driver, testing framework, lint/format tool.

### 3. Quét convention

Đọc tsconfig / jsconfig / eslintrc / prettier / pyproject / go.mod settings.
Đọc 3-5 file source representative để xác định: import style, error handling, logging pattern, naming convention.

### 4. Hỏi user về non-obvious rule

Rule team đã thống nhất nhưng chưa documented (vd 'không dùng default export', 'mọi handler phải wrap với errorBoundary').
Anti-pattern thường xảy ra (vd 'tránh useEffect khi có alternative').
Library version constraint (vd 'không upgrade lodash > X vì lý do Y').

> Liệt kê 3-5 quy tắc đặc thù dự án mà LLM dễ làm sai nếu không biết trước.

**DỪNG — đợi phản hồi người dùng trước khi tiếp tục.**

### 5. Phát hiện artifact đã có

Nếu `{output_file}` tồn tại + có frontmatter `sections_completed` chưa đủ: load resume mode.
Nếu không: tạo mới từ template.

### 6. Tạo artifact ban đầu

Copy `project-context-template.md` → `{output_file}`.
Điền frontmatter: project_name, user_name, date, `sections_completed: ['discovery']`.

## Cập Nhật Frontmatter Artifact

- Artifact: `sections_completed: ['discovery']`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có tech stack + version.
- [ ] Có lint/format/test config.
- [ ] Có 3-5 non-obvious rule từ user.
- [ ] Artifact tạo xong với discovery data.

<!-- vbk-wm: 717a6f0475080977 · 0f4ee909 -->
