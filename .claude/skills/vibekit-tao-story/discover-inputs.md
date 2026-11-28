# Helper: Discover Inputs

**Mục đích:** quy tắc chuẩn để tìm các artifact đầu vào (epic, PRD, architecture, UX, project-context, story cùng epic) ở Bước 1 (Discovery) và Bước 2 (Validation) của workflow tạo story.
**Khi dùng:** chạy ở Bước 1 ngay sau khi user cung cấp story_key; rerun ở Bước 2 để verify đủ context.

## Vị trí tìm kiếm chuẩn

**Epic file:** `{planning_artifacts}/epics-and-stories.md` hoặc glob `*epics*.md` trong planning folder.
**PRD file:** `{planning_artifacts}/prd.md` hoặc glob `*prd*.md`.
**Architecture decision:** `{planning_artifacts}/architecture-decision.md` hoặc glob `*architecture*.md`.
**UX specification:** `{planning_artifacts}/ux-design-specification.md` hoặc glob `*ux*.md`.
**Project context:** `{project_knowledge}/project-context.md` hoặc glob `**/project-context.md` từ root.
**Story trước cùng epic:** `{implementation_artifacts}/<epic>-*-*.md` (vd `1-1-*.md` cho epic 1).

## Discovery rules

**Bước 1:** thử tìm theo path mặc định trước; chỉ fallback sang glob khi default không tồn tại.
**Nếu có nhiều file match** glob → hỏi user chọn, không tự đoán.
**Nếu không có file** → note 'missing' + đề xuất skill tạo trước (vd PRD missing → gợi ý `vibekit-tao-prd`).
**Không tự tạo file giả** chỉ để workflow tiếp tục được – luôn note rõ thiếu input.

## Tín hiệu chất lượng artifact

**Mới (< 30 ngày):** tin cậy cao, dùng làm input chính.
**Trung bình (30-90 ngày):** dùng được nhưng note để user verify còn đúng không.
**Cũ (> 90 ngày):** warn 'có thể stale, verify với user trước khi tin'.
**Status `draft` trong frontmatter:** warn 'chưa final, story có thể cần sửa sau khi artifact gốc được chốt'.
**Status `superseded` / `archived`:** dừng + đề xuất artifact thay thế.

## Edge case

Project có nhiều phiên bản PRD (vd `prd-v1.md`, `prd-v2.md`) → chọn version mới nhất + xác nhận với user.
Architecture decision rời rạc thành nhiều file ADR → liệt kê tất cả ADR liên quan story_key.
UX spec thiếu section cho story đang tạo → note 'UX gap' + gợi ý chạy `vibekit-tao-thiet-ke-ux`.

<!-- vbk-wm: 717a6f0475080977 · 91fd2f94 -->
