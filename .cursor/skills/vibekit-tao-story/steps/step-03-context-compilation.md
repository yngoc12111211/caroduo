# Bước 3: Context Compilation – Dev Notes

## Mục Tiêu

Gom Dev Notes từ tất cả artifact – đây là phần QUAN TRỌNG nhất story file.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Dev Notes phải đủ – dev KHÔNG cần ngắt để hỏi.
- 📋 Specific over generic – path + version + thư viện cụ thể.

## Trình Tự Hành Động

### 1. Gom từ Architecture

Pattern phải dùng (vd 'repository pattern cho data access').
Module boundary (story này được phép gọi module nào).
Cross-cutting concerns (logging, tracing, error handling).

### 2. Gom từ PRD

Functional requirement matching story.
NFR liên quan (latency, security, accessibility).
Acceptance Criteria epic-level liên quan.

### 3. Gom từ UX (nếu có)

Wireframe / mockup reference.
User journey + state.
Component cần dùng từ design system.

### 4. Gom từ Project Context

Convention liên quan story (naming, error handling, test pattern).
Anti-pattern cần tránh.

### 5. Gom bài học story trước

Đọc story đã done trong cùng epic.
Trích Completion Notes / Debug Log.
Lessons learned: cái gì surprise dev, pattern nên reuse.

### 6. Trích đặc tả kỹ thuật

Library + version cần dùng.
API endpoint / contract.
Database schema / migration.
Test framework + pattern.

### 7. Compile Dev Notes section

Format có cấu trúc: Architecture / Tech Stack / Patterns / Lessons / Tests.
Mỗi điểm 1-3 câu, không dài dòng.
Reference file/path cụ thể.

## Cập Nhật Frontmatter Artifact

- Runtime: dev_notes_compiled.

## Tiêu Chí Hoàn Tất Bước

- [ ] Dev Notes có 5-7 sub-section.
- [ ] Specific reference đầy đủ.
- [ ] Bài học story trước nếu có.

<!-- vbk-wm: 717a6f0475080977 · 7f9a1d1c -->
