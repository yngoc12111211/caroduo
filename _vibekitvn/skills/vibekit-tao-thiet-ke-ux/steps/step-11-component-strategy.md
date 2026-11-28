# Bước 11: Component Strategy

## Mục Tiêu

Liệt kê bộ component cần xây + state matrix + composition rule.

## Quy Tắc Thực Thi Bắt Buộc

- 🗒️ Output trung gian được ghi vào runtime state để các step sau dùng, không in ra hết.
- ❓ Nếu user yêu cầu vượt phạm vi step, đề xuất skill phù hợp thay vì tự xử lý.
- 🛑 Tuân thủ phạm vi step – không tự lan sang phần việc của step khác.

## Ranh Giới Ngữ Cảnh

- Mọi runtime state cập nhật phải được ghi lại để step kế dùng được.
- Step này có ranh giới rõ ràng – không lan sang phần việc của step trước/sau.

## Trình Tự Hành Động

### 1. Component inventory

Atom (button, input, tag, …) – đã làm step-06.
Molecule (form group, card, list item, modal, …).
Organism (header nav, sidebar, hero section, footer, …).
Template (auth layout, dashboard layout, content layout, …).

### 2. State matrix mỗi component

Default / hover / active / focused / disabled / loading / empty / error.
Variant (size: sm/md/lg; theme: primary/secondary; …).

### 3. Composition rule

Component nào được phép nest trong nào (vd Card có thể chứa Avatar nhưng không nest Modal).
Density rule: tối đa N hành động trong 1 view.

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-11'`, `component_count`.

## Tiêu Chí Hoàn Tất Bước

- [ ] Inventory 4 cấp đầy đủ.
- [ ] State matrix cho component chính.
- [ ] Composition rule rõ ràng.
- [ ] Step kế tiếp có đủ dữ liệu để bắt đầu mà không cần hỏi lại.
- [ ] Output trung gian đã được ghi vào runtime state.

<!-- vbk-wm: 717a6f0475080977 · 3649a408 -->
