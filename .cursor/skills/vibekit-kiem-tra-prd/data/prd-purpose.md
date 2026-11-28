# Chuẩn Mục Đích PRD VIBEKIT (Tóm Tắt cho Validator)

**Mục đích:** Khung 11 tiêu chí đánh giá chất lượng PRD – dùng cho parity check ở Bước V-2b. Đây là bản tóm tắt; phiên bản đầy đủ nằm trong `vibekit-tao-prd/data/prd-purpose.md`.

## 11 tiêu chí parity check

- **Vision** rõ ràng – 1-2 câu specific, gắn user và outcome đo được, không sáo rỗng kiểu 'thay đổi cách mọi người làm việc'.
- **Executive summary** ≤ 1 trang – đọc xong người ngoài hiểu sản phẩm là gì, ai dùng, vì sao đáng làm.
- **Persona** cụ thể – 3-5 nhóm với pain point, behavior data, không 'mọi người'.
- **Success criteria** đo được – có north-star metric, KPI hỗ trợ, counter-metric chống over-optimization.
- **User journey** 3-5 luồng quan trọng – step-by-step, điểm đau, cơ hội cải tiến.
- **Domain analysis** – complexity rating, key concern, required knowledge, special section nếu domain regulated.
- **Project type** detection – type được xác định + required section per type đầy đủ.
- **Scope** rõ – in scope (làm gì), out of scope (KHÔNG làm gì), assumption, dependency.
- **Functional requirements** với AC đo được – mỗi feature có user story + ≥ 3 AC concrete.
- **NFR** đầy đủ – performance, security, accessibility, scalability, observability.
- **Risk register + changelog** – risk top 5-7 với mitigation, changelog theo version.

## Thang điểm Pass / Partial / Fail

- **Pass:** đáp ứng đầy đủ + có dẫn chứng cụ thể trong PRD (đoạn trích nguyên văn).
- **Partial:** có ý nhưng chưa đầy đủ – thiếu data, thiếu cấu trúc, hoặc mới nhắc qua một lần.
- **Fail:** không tồn tại trong PRD hoặc sai chuẩn nghiêm trọng (vd vision thiếu user value).

## Quy tắc cho điểm

- Mỗi điểm phải kèm dẫn chứng nguyên văn (trích đoạn + số dòng).
- Nghi ngờ Pass vs Partial → chọn Partial. Bảo thủ về phía nghiêm khắc.
- Không tìm thấy dẫn chứng → mặc định Fail, không 'cho điểm bonus'.

## Tham chiếu mở rộng

- Phiên bản đầy đủ với guideline + ví dụ minh hoạ: xem `vibekit-tao-prd/data/prd-purpose.md`.
- Stage V-9 (project type) sử dụng `data/project-types.csv` để xác định required section per type.
- Stage V-8 (domain) sử dụng `data/domain-complexity.csv` để xác định special section per domain.

<!-- vbk-wm: 717a6f0475080977 · 35dc410e -->
