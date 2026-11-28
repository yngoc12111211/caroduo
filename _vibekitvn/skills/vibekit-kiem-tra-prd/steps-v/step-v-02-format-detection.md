# Bước V-2: Format Detection

## Mục Tiêu

Phân loại PRD đang ở format VIBEKIT chuẩn hay format legacy/free-form, từ đó quyết định có chạy toàn bộ 13 dimension hay phải bỏ bớt các dimension không applicable.

## Quy Tắc Thực Thi Bắt Buộc

- 🔍 Format detection phải dựa trên bằng chứng hữu hình trong file (frontmatter / heading), không đoán.
- ⚠️ Khi PRD là legacy, KHÔNG để validator tiếp tục âm thầm – phải thông báo cho user trước.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ phân loại format – không đánh giá nội dung PRD.
- Không sửa PRD; mọi đề xuất convert phải đi qua skill `vibekit-chinh-sua-prd` ở một phiên khác.

## Điều Kiện Tiên Quyết

- PRD path đã verified tồn tại + readable từ bước V-1.
- PRD có ít nhất 1 dòng nội dung; nếu rỗng → dừng + báo lỗi.

## Trình Tự Hành Động

### 1. Quét frontmatter

Đọc 30 dòng đầu file, tìm block YAML giữa hai dấu `---`.
Có `workflowType: prd` + `stepsCompleted: [...]` → PRD VIBEKIT chuẩn.
Có frontmatter nhưng không có hai field trên → legacy có metadata; ghi nhận dạng phụ.
Không có frontmatter → legacy hoaàn toàn / free-form.

### 2. Quét cấu trúc heading

Liet ke heading cấp H1/H2: VIBEKIT chuẩn có 7-9 section cốt lõi: Vision, Persona, Success Criteria, User Journey, Domain Analysis, Project Type, Scope, Functional Requirements, Non-Functional Requirements.
Mặc định: ≥ 6/9 section → vẫn coi là VIBEKIT-compatible. < 6 → legacy/free-form.

### 3. Xử lý theo format

**VIBEKIT chuẩn:** tiếp tục full 11 dimension validation.
**Legacy có metadata:** chạy được 8/11 dimension; warn dimension SMART, traceability, project-type có thể cho score thấp oan.
**Free-form:** chỉ chạy density + measurability + holistic; đề xuất user chạy `vibekit-chinh-sua-prd` convert trước khi validate lại.

## Cập Nhật Frontmatter Artifact

- Runtime: prd_format ∈ {vibekit, legacy_metadata, free_form}.
- Runtime: detected_sections (mảng heading H1/H2 đã tìm được).

## Tiêu Chí Hoàn Tất Bước

- [ ] Format đã phân loại thành 1 trong 3 nhóm.
- [ ] User đã được thông báo nếu format không phải VIBEKIT chuẩn.
- [ ] Ghi nhận phạm vi 11 dimension nào sẽ được chạy ở các step sau.

<!-- vbk-wm: 717a6f0475080977 · 20526312 -->
