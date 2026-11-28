# Bước 2: Discovery – Persona & Bối Cảnh

## Mục Tiêu

Phác thảo 3-5 persona chính + bối cảnh sử dụng + ràng buộc cứng.

## Quy Tắc Thực Thi Bắt Buộc

- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.
- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Persona

3-5 persona: tên, age range, occupation, mục tiêu, pain point, kênh thông tin.
Trích từ PRD nếu đã có; bổ sung nếu PRD thiếu.

### 2. Bối cảnh sử dụng

Khi nào (sáng/tối, trên đường/ở nhà), thiết bị (mobile/desktop/tablet), tâm trạng (vội/thảnh thơi).
Tần suất sử dụng (hàng ngày/tuần/tháng).

### 3. Ràng buộc cứng

Brand guideline đã có (nếu có).
Tech stack frontend đã chọn (ảnh hưởng component framework).
Accessibility level mục tiêu (A / AA / AAA).
Localization yêu cầu (đa ngôn ngữ, RTL, …).

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-02'`, `personas`, `accessibility_level`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 3-5 persona có data hỗ trợ.
- [ ] Bối cảnh + ràng buộc rõ ràng.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · 641aad37 -->
