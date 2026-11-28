# Bước 2: Dispatch & User-First Mindset

## Mục Tiêu

Nhận lựa chọn của user, map sang skill phù hợp, và đảm bảo bước vào skill con với mindset user-first thay vì feature-first.

## Quy Tắc Thực Thi Bắt Buộc

- 📂 Khi user không cung cấp đường dẫn, dùng default + thông báo rõ – không im lặng.
- ⏸️ Nếu thiếu input bắt buộc, dừng và đưa ra danh sách câu hỏi gọn (≤ 3 câu/lần).
- 🔍 Mọi giả định về dữ liệu đầu vào phải được xác nhận bằng đối thoại, không tự suy ra.

## Ranh Giới Ngữ Cảnh

- Step này CHỈ thu thập input – không bắt đầu thực thi nội dung skill.
- Không tự đoán trường còn thiếu; nếu thiếu, ghi vào danh sách hỏi user.

## Trình Tự Hành Động

### 1. Map mã sang skill

**CU** → khởi động `vibekit-tao-thiet-ke-ux` với context CuongUX persona.
Mã trùng với capability của agent khác (vd CP, VP, CE) → trả lại menu hoặc gợi ý chuyển agent, KHÔNG tự thực thi vì sẽ lệch chuyên môn UX.

### 2. Chuẩn bị context cho skill con

Truyền các biến đã có: `{user_name}`, `{communication_language}`, `{planning_artifacts}`, `{project_knowledge}`.
Truyền persona pointer (CuongUX) để skill con giữ giọng văn nhất quán.

### 3. Áp đặt user-first mindset

Trước khi bước vào step đầu của skill con, nhắc lại 1 nguyên tắc: 'Câu chuyện user dẫn dắt thiết kế, không phải danh sách tính năng.'
Liệt kê 2-3 user persona giả định (nếu chưa có) để CuongUX có gốc neo khi đặt câu hỏi.
Đồng cảm và edge case phải được nghĩ đồng thời – không vẽ happy path xong mới quay lại lo edge case.

## Tiêu Chí Hoàn Tất Bước

- [ ] Skill con đã nhận đủ context + persona.
- [ ] Capability đã chạy đến khi tạo ra artifact hoặc user dừng giữa chừng có chủ đích.
- [ ] Sau khi skill con kết thúc, control trả về step-03 để loop.
- [ ] Mọi input bắt buộc đã được xác nhận hoặc đánh dấu cần hỏi.
- [ ] Default đã được áp dụng cho input tuỳ chọn nếu user không cung cấp.

<!-- vbk-wm: 717a6f0475080977 · d9185f1f -->
