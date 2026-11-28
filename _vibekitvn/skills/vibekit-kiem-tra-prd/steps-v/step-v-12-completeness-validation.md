# Bước V-12: Final Completeness

## Mục Tiêu

Tổng hợp điểm số từ 11 dimension đã chấm, kiểm số lượng section cốt lõi, và áp dụng decision rule để ra kết luận cuối: Đạt / Cần cải thiện / Thiếu.

## Quy Tắc Thực Thi Bắt Buộc

- 📊 Aggregate weighted rõ ràng theo bảng trọng số; không đơn giản lấy trung bình.
- 🛑 Thiếu critical section (Vision / Functional / NFR) → cap aggregate ở 2.5/5 dù dimension khác điểm cao.

## Ranh Giới Ngữ Cảnh

- Step này không chấm thêm dimension mới, chỉ tổng hợp từ V-2b đến V-11.

## Trình Tự Hành Động

### 1. Aggregate scores

11 dimension đã chấm: parity / density / coverage / measurability / traceability / leakage / domain / project_type / SMART / holistic / structural.
Aggregate weighted (parity 20%, measurability 15%, traceability 15%, type 10%, SMART 10%, density 10%, holistic 10%, các khác 10%).

### 2. Section count check

PRD có ≥ 6 section chính (Vision / Persona / Success / Scope / Functional / NFR)?
Thiếu critical → cap aggregate.

### 3. Decision rule

≥ 4.0/5: Đạt – sẵn sàng dùng.
3.0-4.0: Cần cải thiện – fix HIGH issue trước khi dùng.
< 3.0: Thiếu – đề xuất rebuild.

## Cập Nhật Frontmatter Artifact

- Runtime: aggregate_score (1-5).
- Runtime: decision ∈ { 'Dạt', 'Cần cải thiện', 'Thiếu' }.
- Runtime: critical_blockers = [...] (nếu có).

## Tiêu Chí Hoàn Tất Bước

- [ ] Aggregate score đã tính weighted theo bảng.
- [ ] Section count check đã áp dụng cap nếu thiếu critical.
- [ ] Decision đã rõ ràng + phân loại theo ngưỡng đã định.

<!-- vbk-wm: 717a6f0475080977 · eab4a80e -->
