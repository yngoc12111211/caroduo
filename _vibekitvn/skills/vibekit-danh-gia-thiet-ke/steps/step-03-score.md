# Bước 3: Chấm 7 Chiều Có Rubric

## Mục Tiêu

Mỗi chiều chọn sub-criterion áp dụng, dán evidence, ra điểm 0-10. Tổng /70.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG cho điểm thiếu evidence. Mỗi chiều phải có ít nhất 2 evidence cụ thể (vị trí trong artifact).
- 📊 Dùng rubric trong `references/dimension-rubric.md` – KHÔNG tự bịa scale.
- ⚖️ Khi phân vân giữa 2 mức (vd 6 hay 7), chọn mức thấp hơn để bảo thủ.

## Trình Tự Hành Động

### 1. Load rubric

Đọc `references/dimension-rubric.md` để có chi tiết 7 chiều × 4 sub-criterion × scale 0-10 (10/7/4/0).

### 2. Chấm chiều 1 – Sự Rõ Ràng (Clarity)

Sub: (a) message chính 5s test, (b) info hierarchy, (c) CTA primary rõ, (d) jargon ratio.
Evidence: vị trí + mô tả ngắn.
Score 0-10.

### 3. Chấm chiều 2 – Hệ Thống Thị Giác (Visual System)

Sub: (a) palette consistency ≤5 màu, (b) typography scale 3-4 size, (c) spacing token đều, (d) component repetition.

### 4. Chấm chiều 3 – Sự Cân Bằng (Balance)

Sub: (a) grid alignment, (b) white space ratio, (c) optical balance, (d) rule-of-thirds / golden ratio (nếu áp dụng).

### 5. Chấm chiều 4 – Bản Sắc Thương Hiệu (Brand Identity)

Sub: (a) recognizable trong 3s không cần logo, (b) palette signature, (c) typography signature, (d) anti-AI-slop check.

### 6. Chấm chiều 5 – Thực Thi Chi Tiết (Detail Execution)

Sub: (a) pixel alignment, (b) text wrap edge case, (c) empty state / error state, (d) micro-interaction.

### 7. Chấm chiều 6 – Tính Khả Dụng (Usability)

Sub: (a) touch target ≥44×44 (mobile), (b) contrast WCAG AA (4.5:1 text, 3:1 UI), (c) focus order keyboard, (d) screen reader landmark.

### 8. Chấm chiều 7 – Phù Hợp Ngữ Cảnh VN

Sub: (a) tiếng Việt không vỡ layout (dấu thanh trên ký tự), (b) số tiền VND format đúng (đ / 1.000), (c) văn hoá thị giác (lễ hội / cờ / màu sắc phù hợp), (d) tone giọng VN tự nhiên không 'kiểu dịch máy'.

### 9. Tổng kết scorecard

Bảng markdown 7 dòng × 3 cột (Chiều / Điểm / Comment 1 dòng). Tổng /70.

## Tiêu Chí Hoàn Tất Bước

- [ ] 7 chiều đã chấm (hoặc 3 nếu mode quick).
- [ ] Mỗi chiều có ≥2 evidence.
- [ ] Tổng điểm tính được.

<!-- vbk-wm: 717a6f0475080977 · f0c7d931 -->
