# Bước V-7: Implementation Leakage

## Mục Tiêu

Phát hiện các chi tiết kỹ thuật bị leak vào PRD (tên library, pattern kiến trúc, schema database, code snippet) – những điều thuộc về architecture-decision chứ không phải product requirement.

## Quy Tắc Thực Thi Bắt Buộc

- ⚠️ Tên library/framework cụ thể trong PRD → flag, trừ khi NFR hoặc business reason bắt buộc.
- 🚫 Code snippet trong PRD → flag mạnh, luôn không hợp lệ.

## Ranh Giới Ngữ Cảnh

- Step này không đánh giá quyết định kỹ thuật đúng/sai – chỉ đánh giá vị trí đặt ở PRD có đúng chỗ không.
- Không đề xuất thay thế kỹ thuật cụ thể, chỉ đề xuất 'move to architecture-decision'.

## Trình Tự Hành Động

### 1. Quét anti-pattern

Tên thư viện cụ thể (vd 'dùng PostgreSQL', 'React 18') trong PRD → flag (trừ khi NFR yêu cầu).
Architecture pattern (CQRS, hexagonal) → flag, nên ở architecture-decision.
Code snippet → flag mạnh.
Database schema chi tiết → flag.

### 2. Exception OK

NFR có constraint kỹ thuật rõ (vd 'phải dùng OAuth2 do regulation').
Tech stack đã quyết do business reason (vd 'phải iOS native do compliance').

### 3. Score + recommendation

Liệt kê leak point với recommendation 'move to architecture-decision'.

## Cập Nhật Frontmatter Artifact

- Runtime: leakage_score (1-5, 5 = không leak).
- Runtime: leak_points = mảng { type, location, suggestion }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mọi leak point đã được xác định + phân loại (lib / pattern / schema / code).
- [ ] Mỗi leak point có câu gợi ý 'move to ...' cụ thể.
- [ ] Đã phân biệt exception (NFR-driven) và leak thật sự.

<!-- vbk-wm: 717a6f0475080977 · 0866754a -->
