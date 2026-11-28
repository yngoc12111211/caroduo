# Bước 6: Tổng Hợp & Risk Assessment

## Mục Tiêu

Tổng hợp toàn bộ research thành đề xuất stack + risk register + roadmap implementation.

## Trình Tự Hành Động

### 1. Đề xuất stack tổng thể

Tóm tắt: integration pattern + architectural pattern + library/infra cụ thể.
Diagram cuối cùng (ASCII) thể hiện kiến trúc đề xuất.

### 2. Risk register

5-7 rủi ro lớn nhất: technical, ops, vendor, talent, security.
Mỗi rủi ro: severity (high/medium/low), likelihood, mitigation cụ thể.

### 3. Roadmap implementation

Phase 1 (MVP / proof-of-concept) – timeline ước lượng.
Phase 2 (production) – cần thêm gì (HA, monitoring, security hardening).
Phase 3 (scale) – cái gì sẽ là bottleneck đầu tiên.

### 4. Open questions

3-5 câu hỏi còn chưa có câu trả lời chắc chắn.
Đề xuất cách validate (PoC, benchmark, vendor demo).

### 5. Đề xuất bước tiếp theo

Nếu cần PRD chi tiết → `vibekit-tao-prd`.
Nếu cần kiến trúc chi tiết → `vibekit-tao-kien-truc`.
Nếu còn rủi ro lớn → vòng research nhỏ hơn cho từng rủi ro.

### 6. Đóng artifact

`status: complete`.
Thông báo đường dẫn artifact.

## Cập Nhật Frontmatter Artifact

- `stepsCompleted: [1, 2, 3, 4, 5, 6]`
- `status: complete`
- `top_risks: [<list 5-7 rủi ro>]`
- `open_questions: [<list 3-5 câu>]`

## Tiêu Chí Hoàn Tất Bước

- [ ] Đề xuất stack có diagram cuối + lý do.
- [ ] 5-7 risk với mitigation cụ thể.
- [ ] Roadmap 3 phase + open question + cách validate.

<!-- vbk-wm: 717a6f0475080977 · bc261323 -->
