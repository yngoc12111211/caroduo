# Compression Rules – Quy Tắc Nén Lossless

**Mục đích:** chuẩn hoá việc nén ngôn ngữ để compressor agent có quy tắc rõ áp dụng nhất quán.

## Nguyên tắc cốt lõi

**Lossless first.** Khi unsure, GIỮ LẠI – ưu tiên preservation.
**Token efficient sau.** Sau khi đã giữ thông tin, mới strip overhead.
**Self-contained mỗi bullet.** Reader không cần đọc bullet khác để hiểu bullet hiện tại.
**Specific over generic.** Số / tên / version / ngày luôn keep – KHÔNG generalize ('vài ngày' → giữ '3 ngày').

## Loại bỏ (strip)

Prose chuyển tiếp ('Tiếp theo, ...', 'Như đã nói, ...', 'Hãy chuyển sang ...').
Hedging + rhetorical ('có thể nói', 'điều quan trọng là', 'rõ ràng rằng').
Explanation kiến thức phổ thông ('REST là một kiểu API', 'database là nơi lưu data').
Bullet đầu / cuối kiểu 'tóm tắt' khi đã có content cụ thể.
Adjective tu từ không carry signal ('rất quan trọng', 'cực kỳ phức tạp').
Repeat info đã xuất hiện section khác – dùng cross-reference thay vì duplicate.

## Giữ lại (preserve)

Quyết định + rationale + alternative bị reject.
Constraint (rõ + ngầm).
Scope boundary (in/out/deferred).
Open question.
Specific data (số, version, ngày, tên).
Relationship + dependency.
Risk + opportunity.

## Dedupe rules

Cùng fact xuất hiện nhiều nơi → giữ ở section relevant nhất, link từ nơi khác bằng phrase ngắn.
Quan điểm trùng giữa 2 source → giữ 1, note 'Source A + B đồng thuận'.
Quan điểm khác giữa 2 source → giữ CẢ HAI, note 'Source A: X / Source B: Y – chưa thống nhất'.

## Relationship clarification

'X bởi vì Y' (causal).
'X chặn Y' (blocking).
'X thay thế Y' (replacement).
'X depend on Y' (dependency).
'X conflicts with Y' (conflict).

## Format anti-patterns

Decorative formatting (bold để emphasize, horizontal rule).
Heading nested sâu (>3 cấp).
Prose paragraph – CHỈ dùng bullets.
Bullet quá dài (> 3 dòng) – split thành nhiều bullet.

<!-- vbk-wm: 717a6f0475080977 · ff5dcc92 -->
