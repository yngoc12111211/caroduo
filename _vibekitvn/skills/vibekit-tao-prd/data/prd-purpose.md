# Chuẩn Mục Đích PRD VIBEKIT

**Mục đích:** Khung tiêu chí đánh giá chất lượng PRD VIBEKIT – kim chỉ nam cho cả workflow tạo + chỉnh.

## Triết lý cốt lõi

- PRD tốt = câu chuyện đủ rõ để team triển khai mà không cần hỏi lại tác giả.
- PRD KHÔNG phải spec kỹ thuật – không cần chi tiết implementation.
- PRD LÀ contract giữa stakeholder – mọi thay đổi phải có changelog.

## PRD tốt cần có

- **Vision rõ ràng** – 1-2 câu, specific, không sáo rỗng.
- **Executive summary** ≤ 1 trang – stakeholder bận đọc 1 phút hiểu kết luận.
- **Persona cụ thể** (3-5 nhóm) – có demographic + psychographic + use case.
- **Success criteria đo được** – north-star + KPI + counter-metric.
- **User journey 3-5** cho luồng quan trọng – touch point + state.
- **Domain analysis** – complexity + concern + required knowledge.
- **Project type** – detect được + áp dụng required section.
- **Scope rõ** – in/out/assumption/dependency.
- **Functional req với AC** – mỗi feature đo được.
- **NFR đầy đủ** – performance/security/accessibility/scalability.
- **Risk register** – top 5-7 rủi ro với mitigation.
- **Changelog** – timeline thay đổi để truy vết.

## Dấu hiệu PRD yếu

- Mục tiêu mơ hồ ('làm app tốt cho user').
- Persona không có data hỗ trợ – chỉ là tên với tuổi giả định.
- AC không đo được ('user happy', 'fast response').
- Scope không có 'out of scope' rõ ràng → scope creep.
- Thiếu NFR – chỉ có functional → vào dev mới phát hiện performance kém.
- Không có changelog – mọi người tranh luận nhớ gì sửa lúc nào.

## Đánh giá chất lượng

- **Pass:** tiêu chí đáp ứng + có dẫn chứng cụ thể trong PRD.
- **Partial:** có ý nhưng chưa đầy đủ – cần bổ sung.
- **Fail:** không tồn tại hoặc sai chuẩn nghiêm trọng.

## Pause point

- Sau Vision (step-02b).
- Sau Success criteria (step-03).
- Sau Scope (step-08).
- Sau Functional (step-09).
- Sau Polish (step-11).
- Tại mỗi pause, user phải duyệt 'C' trước khi tiếp tục.

<!-- vbk-wm: 717a6f0475080977 · e429b5e5 -->
