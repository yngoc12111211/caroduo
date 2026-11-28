# Bước V-3: Density Validation

## Mục Tiêu

Đo mật độ chi tiết của PRD theo từng section và từng feature, phát hiện nơi thiếu thông tin (quá ngắn) và nơi thiếu kỷ luật (quá dài / loãng), đặt flag cụ thể cho từng vị trí để step report dùng sau.

## Quy Tắc Thực Thi Bắt Buộc

- 📐 Dùng số câu (nói 'câu', không phải 'dòng') làm đơn vị đo thay vì số từ – tiếng Việt bị sai nếu đếm từ.
- ⚠️ Section 'thiếu' và 'loãng' đều phải flag, không ưu tiên loại nào hơn.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ đo mật độ – không đánh giá chất lượng nội dung.
- Không đề xuất sửa cụ thể – chỉ gắn flag để bước V-13 tổng hợp.

## Trình Tự Hành Động

### 1. Đo size mỗi section

Section quá ngắn (< 3 câu cho section quan trọng) → flag.
Section quá dài (> 50 câu) → flag, đề xuất chia.

### 2. Density per feature

Mỗi feature có ≥ user story + ≥ 3 AC + 1-2 câu rationale.
Feature có < 50 từ tổng → 'thiếu chi tiết'.
Feature có > 300 từ → 'có thể split'.

### 3. Cảnh báo

PRD < 30 dòng → đề xuất `vibekit-tao-prd` tạo lại.
PRD > 1000 dòng → đề xuất chia thành PRD chính + appendix.

## Cập Nhật Frontmatter Artifact

- Runtime: density_score (1-5).
- Runtime: density_flags = mảng { section, location, type ∈ {short, long}, suggestion }.

## Tiêu Chí Hoàn Tất Bước

- [ ] Mỗi section cốt lõi đã có điểm density.
- [ ] Mỗi feature đã được đo (số câu + số AC + rationale).
- [ ] Đã cảnh báo nếu PRD tổng < 30 dòng (đề xuất rebuild) hoặc > 1000 dòng (đề xuất chia).

<!-- vbk-wm: 717a6f0475080977 · 05bc6a63 -->
