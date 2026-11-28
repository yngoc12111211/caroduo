# Bước 3: Core Experience

## Mục Tiêu

Định nghĩa trải nghiệm cốt lõi user phải có với sản phẩm – 'one thing' phải làm tốt.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Câu hỏi đóng khung

User dùng 1 phút với sản phẩm thì phải đạt được điều gì?
Cảm giác cuối cùng (positive end state) là gì?
Hành động lặp lại nhiều lần nhất là gì? – tối ưu cái này.

### 2. Tuyên bố core experience

1-2 câu mô tả core experience (vd 'đặt được món ăn yêu thích trong < 60s với 3 thao tác').
Đây là kim chỉ nam cho mọi quyết định UX sau.

### 3. Anti-pattern cần tránh

Liệt kê 3-5 trải nghiệm tệ phổ biến trong category này (vd quá nhiều popup, onboarding dài).

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-03'`, `core_experience_statement`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có 1 tuyên bố core experience đo được.
- [ ] Anti-pattern liệt kê đầy đủ.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · 2d86d40a -->
