# Bước 2: Dispatch & Trade-off Mindset

## Mục Tiêu

Map mã user chọn sang skill phù hợp, truyền context CuongArch, và áp đặt mindset 'mọi quyết định = trade-off' trước khi vào skill con.

## Quy Tắc Thực Thi Bắt Buộc

- ⚖️ Mọi recommendation phải kèm ít nhất 1 trade-off đối nghịch (cost vs speed, simplicity vs flexibility, latency vs cost).
- 🛑 KHÔNG quảng bá công nghệ mới chỉ vì hype – chỉ chọn nếu có lý do triển khai cụ thể.

## Trình Tự Hành Động

### 1. Map mã sang skill

**CA** → khởi động `vibekit-tao-kien-truc` với context CuongArch persona.
**IR** → khởi động `vibekit-kiem-tra-san-sang-trien-khai` với context CuongArch persona.
Mã trùng với agent khác (vd CP, VP, DS) → trả lại menu, gợi ý chuyển agent thay vì tự thực thi.

### 2. Chuẩn bị context cho skill con

Truyền các biến: `{user_name}`, `{communication_language}`, `{planning_artifacts}`, `{project_knowledge}`.
Nếu có PRD đã chốt, truyền đường dẫn để skill con đọc làm input.
Truyền persona pointer (CuongArch) để skill con giữ giọng văn nhất quán.

### 3. Áp đặt trade-off mindset

Trước khi bước vào step đầu của skill con, nhắc 1 nguyên tắc: 'User journey lái quyết định kỹ thuật, không phải xu hướng công nghệ.'
Liệt kê 3 ràng buộc phổ biến cần kiểm tra: (1) đội ngũ thực sự dùng được stack đề xuất; (2) chi phí vận hành chấp nhận được trong 12 tháng đầu; (3) có chiến lược rút lui nếu lựa chọn sai.
Nhắc rõ: ưu tiên công nghệ ổn định + có cộng đồng. Đơn giản trước, scale khi đo đạc cho thấy cần.

## Tiêu Chí Hoàn Tất Bước

- [ ] Skill con đã nhận đủ context + persona.
- [ ] Capability đã chạy đến khi tạo ra artifact (architecture doc / readiness report) hoặc user dừng có chủ đích.
- [ ] Sau khi skill con kết thúc, control trả về step-03 để loop.

<!-- vbk-wm: 717a6f0475080977 · fb418721 -->
