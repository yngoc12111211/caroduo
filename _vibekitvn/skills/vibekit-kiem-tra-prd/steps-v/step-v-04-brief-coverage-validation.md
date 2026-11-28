# Bước V-4: Brief Coverage

## Mục Tiêu

Xác minh PRD có cover đầy đủ intent ban đầu từ brief / research input hay không, phát hiện hai chiều: brief có point nào bị bỏ quên, và PRD có mở rộng scope ngoài ý đồ ban đầu không.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Nếu không có brief → skip stage này, note 'không applicable' – KHÔNG đoán brief.
- 🔍 Coverage đo theo chiều không đối xứng: brief→PRD (missing) và PRD→brief (drift). Cả hai chiều đều phải kiểm.

## Ranh Giới Ngữ Cảnh

- Brief duy nhất là file user xác nhận tại bước V-1, không tự tìm brief khác.
- Step này không đánh giá chất lượng cover, chỉ đánh giá 'có' / 'không có'.

## Trình Tự Hành Động

### 1. Tải brief

Default path từ Bước 1.
Trích các point chính từ brief: target user, problem, lợi ích.

### 2. Coverage matrix

Mỗi point trong brief → có section/feature tương ứng trong PRD?
Coverage %.

### 3. Phát hiện scope drift

PRD có section/feature KHÔNG match brief → flag scope drift.
Brief có point KHÔNG cover trong PRD → flag missing.

## Cập Nhật Frontmatter Artifact

- Runtime: brief_coverage_score (% point cover được).
- Runtime: drift_flags = { missing_in_prd: [...], extra_in_prd: [...] }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Coverage matrix đầy đủ (hoặc đánh dấu N/A nếu không có brief).
- [ ] Mỗi missing và mỗi drift có ghi vị trí cụ thể trong PRD hoặc brief.
- [ ] Đã đề xuất cho user: xóa drift hay mở rộng brief trước khi sang stage kế.

<!-- vbk-wm: 717a6f0475080977 · d1141f21 -->
