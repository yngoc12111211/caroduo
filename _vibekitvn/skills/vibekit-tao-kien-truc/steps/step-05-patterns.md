# Bước 5: Pattern Cụ Thể

## Mục Tiêu

Áp dụng pattern thiết kế cụ thể: hexagonal, CQRS, repository, event-driven, … vào đâu.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.
- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.

## Trình Tự Hành Động

### 1. Phân tích cần dùng pattern nào

Dựa trên project_type + complexity: chọn 2-4 pattern chính.
Tránh over-engineering: pattern chỉ giúp khi có vấn đề thực sự.

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - Pattern (mẫu thiết kế) = cách sắp xếp code đã được kiểm chứng cho một loại vấn đề. Ví dụ: 'repository' = gom mọi chỗ đọc/ghi dữ liệu vào một nơi cho dễ quản lý.
> - Over-engineering = làm phức tạp quá mức cần thiết. Nếu app còn nhỏ, đừng vội thêm nhiều pattern — mình sẽ gợi ý mức vừa đủ.
> - Bạn không cần thuộc tên pattern; cứ mô tả app làm gì, mình chọn pattern phù hợp và giải thích vì sao.

### 2. Mỗi pattern

Định nghĩa 2 câu.
Áp dụng cho module/component nào trong project.
Ví dụ code skeleton ngắn (5-10 dòng).
Khi nào KHÔNG nên dùng pattern này.

### 3. Anti-pattern cần tránh

Liệt kê 3-5 anti-pattern phổ biến với project_type này.

### 4. Cập nhật artifact

Section `## Pattern Áp Dụng` + `## Anti-Pattern Cần Tránh`.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-05'`, `patterns_used`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 2-4 pattern chính có rationale + scope áp dụng.
- [ ] Anti-pattern đã liệt kê.
- [ ] Output trung gian đã được ghi vào runtime state.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.

<!-- vbk-wm: 717a6f0475080977 · e6107678 -->
