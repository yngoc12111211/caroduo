# Rubric 7 Chiều Đánh Giá Thiết Kế

**Mục đích:** Định nghĩa từng chiều, sub-criterion, scale 0-10 với 4 mức mô tả. Reviewer dùng file này làm chuẩn chấm điểm – không tự bịa scale.

Mỗi chiều có 4 sub-criterion, scale 0-10 với 4 anchor:

- **10**: xuất sắc, vượt kỳ vọng – designer senior tự hào
- **7**: tốt, đáp ứng kỳ vọng – không lỗi rõ
- **4**: trung bình, có khuyết điểm thấy được – cần sửa trước v1
- **0-2**: kém, chặn launch – critical

Khi phân vân giữa 2 mức (vd 6 hay 7), chọn mức thấp hơn để bảo thủ.

---

## Chiều 1 · Sự Rõ Ràng (Clarity) – 0-10

**Sub-criterion:**

- **(a) Message 5s test**: User xem 5 giây đóng tab → có nhớ message chính không?
- **(b) Info hierarchy**: Mắt đi theo thứ tự bạn muốn (F-pattern hoặc Z-pattern)?
- **(c) CTA primary rõ**: 1 nút đứng ra so với phần còn lại, action cụ thể.
- **(d) Jargon ratio**: Tiếng Việt phổ thông – jargon kỹ thuật chỉ khi audience là dev.

**Scale:**

- **10**: 5s test pass, hierarchy F/Z hoàn hảo, CTA đầu nhìn thấy, không jargon thừa.
- **7**: Pass 5s test, hierarchy ổn, CTA rõ nhưng không nổi bật, jargon 1-2 chỗ.
- **4**: 5s test mơ hồ, hierarchy lệch, CTA cùng cấp với link khác, jargon nhiều.
- **0-2**: 5s test fail, không biết focus đâu, không có CTA hoặc CTA dưới fold.

---

## Chiều 2 · Hệ Thống Thị Giác (Visual System) – 0-10

**Sub-criterion:**

- **(a) Palette consistency**: ≤5 màu chính + neutral, không drift.
- **(b) Typography scale**: 3-4 size hierarchy (vd 12/16/24/48), không random.
- **(c) Spacing token**: dùng grid 4px/8px nhất quán, không "đo bằng mắt".
- **(d) Component repetition**: card / button / input có pattern lặp – không mỗi chỗ 1 kiểu.

**Scale:**

- **10**: Token system rõ – có thể đoán style 1 trang chưa thấy.
- **7**: Đa số nhất quán, drift 1-2 chỗ.
- **4**: Drift nhiều, mỗi section 1 kiểu.
- **0-2**: Hỗn loạn, không thấy hệ thống.

---

## Chiều 3 · Sự Cân Bằng (Balance) – 0-10

**Sub-criterion:**

- **(a) Grid alignment**: text/image align với grid – không lệch ngẫu nhiên.
- **(b) White space ratio**: ≥30% trang là không gian thở, không nhồi nhét.
- **(c) Optical balance**: trọng lượng visual phân bố đều giữa các vùng.
- **(d) Composition rule**: rule-of-thirds, golden ratio, hoặc grid 12-col chuẩn.

**Scale:**

- **10**: Composition cân bằng, white space cố ý, alignment pixel-perfect.
- **7**: Cân bằng tổng thể, lệch nhỏ vài chỗ.
- **4**: Lệch thấy rõ, white space hoặc quá ít hoặc quá nhiều ngẫu nhiên.
- **0-2**: Hỗn loạn, không có hệ trục tham chiếu.

---

## Chiều 4 · Bản Sắc Thương Hiệu (Brand Identity) – 0-10

**Sub-criterion:**

- **(a) Recognizable không logo**: Cover logo đi → vẫn nhận ra brand từ palette/font/composition?
- **(b) Palette signature**: 1-2 màu signature đặc trưng – không "purple/blue startup chung chung".
- **(c) Typography signature**: Display font có character – không Inter/Roboto/Arial mặc định.
- **(d) Anti-AI-slop**: Tránh các pattern AI mặc định – xem `references/red-flags.md`.

**Scale:**

- **10**: Brand recognizable trong 3s không logo, signature mạnh.
- **7**: Có character nhưng chưa nổi bật.
- **4**: Generic – pattern AI/Tailwind mặc định.
- **0-2**: AI-slop hoàn toàn, không có brand info.

---

## Chiều 5 · Thực Thi Chi Tiết (Detail Execution) – 0-10

**Sub-criterion:**

- **(a) Pixel alignment**: cạnh align chuẩn, không lệch 1-2px.
- **(b) Text wrap edge case**: text dài (60+ ký tự) không vỡ layout, hyphen / break-word đúng.
- **(c) State coverage**: empty state / loading / error / disabled đã thiết kế.
- **(d) Micro-interaction**: hover / focus / active có feedback nhỏ – không khô cứng.

**Scale:**

- **10**: Edge case xử lý xong, micro-interaction tinh tế.
- **7**: Pixel chuẩn, edge case 1-2 chỗ chưa nghĩ tới.
- **4**: Lệch pixel thấy được, edge case fail nhiều.
- **0-2**: Demo rỗng, không edge state, broken khi text dài.

---

## Chiều 6 · Tính Khả Dụng (Usability) – 0-10

**Sub-criterion:**

- **(a) Touch target ≥44×44**: nút/link mobile đủ to để chạm – HIG 44pt.
- **(b) Contrast WCAG AA**: text ≥4.5:1, UI element ≥3:1, dùng tool đo.
- **(c) Focus order**: tab keyboard đi theo thứ tự logic, focus ring nhìn thấy.
- **(d) Screen reader landmark**: heading h1-h6 đúng cấp, alt text ảnh, ARIA label cho icon-only button.

**Scale:**

- **10**: WCAG AA pass, mobile touch chuẩn HIG, keyboard nav mượt, SR friendly.
- **7**: Pass đa số, 1-2 chỗ contrast 3:1 (UI), 1 alt text thiếu.
- **4**: Touch <44pt nhiều chỗ, contrast 3:1 cho text, focus ring ẩn.
- **0-2**: WCAG fail toàn bộ, không nav được bằng keyboard.

---

## Chiều 7 · Phù Hợp Ngữ Cảnh VN – 0-10

**Sub-criterion:**

- **(a) Tiếng Việt không vỡ layout**: dấu thanh (ă/ê/ô/ơ/ư + dấu) không cắt khỏi line, font support full Vietnamese unicode.
- **(b) Format tiền VND**: `1.000.000đ` hoặc `1,000,000 VND` – không `$1M` cho audience VN.
- **(c) Văn hoá thị giác**: màu sắc / hình ảnh phù hợp văn hoá VN (đỏ vàng dịp Tết, không dùng symbol nhạy cảm).
- **(d) Tone giọng tự nhiên**: tiếng Việt như người Việt nói, không "kiểu dịch máy" ("Khám phá ngay!" / "Click vào đây để bắt đầu hành trình của bạn").

**Scale:**

- **10**: Cảm giác như brand VN làm cho VN, dấu/tiền/văn hoá/tone hoàn hảo.
- **7**: Đa số ổn, 1-2 chỗ dấu vỡ hoặc tone hơi cứng.
- **4**: Dấu vỡ nhiều, format tiền sai, tone "kiểu dịch máy" rõ.
- **0-2**: Cảm giác tool nước ngoài chưa localize, audience VN thấy lạ.

---

## Tổng điểm /70

Mode `full`: chấm cả 7 chiều → tổng /70.
Mode `quick`: chỉ chiều 1, 2, 4 → tổng /30.
Mode `comparative`: chấm 2 artifact, mỗi cái /70, ra bảng so sánh.

| Tổng | Verdict |
|---|---|
| 60-70 | Xuất sắc, sẵn launch / fundraise. |
| 50-59 | Tốt, sửa Important trước launch. |
| 35-49 | Trung bình, cần iteration nghiêm túc. |
| <35 | Lùi lại định hướng tổng thể, không quick fix nổi. |

<!-- vbk-wm: 717a6f0475080977 · cd82957f -->
