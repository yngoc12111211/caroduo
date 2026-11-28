# Bước 10: Non-Functional Requirements

## Mục Tiêu

Performance + security + accessibility + scalability + observability.

## Trình Tự Hành Động

### 1. Performance

Latency target (p50/p95/p99 ms cho key endpoint).
Throughput (RPS, concurrent user).
Resource budget (memory, bundle size cho web).

> **Nếu bạn mới bắt đầu (chế độ Giải thích kỹ):**
> - NFR (non-functional requirement) = yêu cầu về 'chạy tốt thế nào', khác với tính năng là 'làm được gì'. Ví dụ: app mở nhanh, an toàn, dùng được cho người khiếm thị.
> - Latency = thời gian phản hồi. 'p95 dưới 1 giây' nghĩa là 95% lượt phản hồi nhanh hơn 1 giây.
> - Throughput / RPS = số yêu cầu phục vụ mỗi giây, tức bao nhiêu người dùng cùng lúc vẫn ổn.
> - Nếu bạn chưa rõ con số nên đặt bao nhiêu, mình gợi ý mức mặc định hợp lý theo loại sản phẩm rồi bạn chỉnh sau.

### 2. Security

Auth model (đã quyết step-04 ở `vibekit-tao-kien-truc` nếu có, ref vào).
Data classification (public/internal/sensitive/PII).
Threat model rough (top 3 threat + mitigation).

### 3. Accessibility

WCAG level mục tiêu (A / AA / AAA).
Cụ thể: contrast, keyboard nav, screen reader, motion preference.

### 4. Scalability

Target user scale 6 tháng + 12 tháng + 24 tháng.
Bottleneck dự kiến đầu tiên + scale strategy.

### 5. Observability

Logging strategy (structured / centralized).
Metric (RED: rate / error / duration; USE: util / sat / errors).
Alerting key threshold.

### 6. Compliance (nếu domain yêu cầu)

Áp dụng `key_concerns` của domain step-05 (HIPAA, PCI, GDPR, …).

## Cập Nhật Frontmatter Artifact

- Artifact: `stepsCompleted` thêm `'step-10'`, `nfrs_summary`.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5+ NFR có target đo được.
- [ ] Compliance theo domain (nếu có).

<!-- vbk-wm: 717a6f0475080977 · df00b416 -->
