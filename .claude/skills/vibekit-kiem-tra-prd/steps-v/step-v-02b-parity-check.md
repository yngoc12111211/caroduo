# Bước V-2b: Parity Check

## Mục Tiêu

Đối chiếu PRD với 11 tiêu chí trong `data/prd-purpose.md` và cho điểm Pass/Partial/Fail từng tiêu chí kèm dẫn chứng trích dẫn nguyên văn.

## Quy Tắc Thực Thi Bắt Buộc

- 📝 Mỗi điểm số phải kèm ít nhất 1 đoạn trích dẫn nguyên văn từ PRD – không tự bịến tấu.
- ⚖️ Nếu không tìm thấy dẫn chứng → mặc định Fail, không để Partial để 'tránh mất lòng'.
- 🔍 Khi nghi ngờ Pass vs Partial → chọn Partial. Bảo thủ về phía nghiêm khắc hơn là dễ dãi.

## Ranh Giới Ngữ Cảnh

- Đây là stage so chuẩn hình thức – KHÔNG đánh giá chất lượng sâu (mục đích dành cho stage holistic).
- Tham chiếu duy nhất là `data/prd-purpose.md`; không tự đặt thêm tiêu chí.

## Trình Tự Hành Động

### 1. Tải prd-purpose và liệt kê 11 tiêu chí

Đọc `data/prd-purpose.md`, trích ra danh sách 11 tiêu chí parity với mô tả ngắn.
Lập bảng trống với 11 dòng + 3 cột: tiêu chí | score | evidence.

### 2. Cho điểm theo thang Pass / Partial / Fail

**Pass** = tiêu chí được đáp ứng đầy đủ + có dẫn chứng nguyên văn trong PRD.
**Partial** = có ý nhưng thiếu dữ liệu, thiếu cấu trúc, hoặc mới nhắc qua một lần.
**Fail** = không tìm thấy hoặc sai chuẩn nghiêm trọng (vd vision sang tỉnh mục tiêu tài chính thay vì giá trị user).

### 3. Trích dẫn nguyên văn làm bằng chứng

Với mỗi Pass/Partial: copy 1-3 câu nguyên văn từ PRD kèm số dòng (vd `prd.md:142-145`).
Với mỗi Fail: ghi rõ 'không tìm thấy trong section X / Y / Z' để truy vết được.

### 4. Tổng hợp evidence pack

Output runtime gồm 11 entry: tiêu chí, score, evidence (liệt kê đoạn trich), gap (nếu Partial/Fail) → dùng cho report ở bước V-13.

## Cập Nhật Frontmatter Artifact

- Runtime: parity_scores = object 11 tiêu chí { score, evidence_lines, gap }.

## Tiêu Chí Hoàn Tất Bước

- [ ] 11 tiêu chí có score + evidence hoặc gap rõ ràng.
- [ ] Không tiêu chí nào bỏ lớn (không được để trống).
- [ ] Mọi Pass/Partial đều có line reference về PRD gốc.

<!-- vbk-wm: 717a6f0475080977 · cf2051e0 -->
