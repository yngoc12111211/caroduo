# Splitting Strategy – Khi Nào & Cách Tách Distillate

**Mục đích:** quy tắc semantic splitting cho distillate lớn, đảm bảo mỗi section vẫn lossless + self-contained.

## Khi nào split

Distillate dự đoán > 5,000 token.
User truyền `token_budget` mà single không đáp ứng.
Có > 4 cluster theme tự nhiên rõ rệt trong source.

## Khi nào KHÔNG split

≤ 5,000 token + không có token_budget cứng.
Source ít theme phân biệt rõ – split sẽ tạo overlap nhiều.
Downstream consumer cần context unified (vd 'PRD creation' thường cần 1 file).

## Quy tắc tách section

Tách theo ranh giới ngữ nghĩa tự nhiên – KHÔNG cắt arbitrary theo size.
Mỗi section có 1 theme chủ đạo.
Section size cân bằng (cho phép ±30% so trung bình).
Tránh split mid-relationship (vd quyết định + alternative bị reject phải cùng section).

## Root distillate (_index.md)

3-5 bullet orientation: distillate này về cái gì + cho ai + chia M phần.
Cross-references đến từng section file.
Cross-cutting items spanning multiple sections (vd terminology phổ biến, constraint áp dụng tất cả).
KHÔNG repeat content – chỉ orientation + manifest.

## Section file

Header 1 dòng: 'This section covers [topic]. Part N of M from [source].'
Sau đó các `##` theme + bullets như single distillate.
Self-contained: reader load 1 section vẫn hiểu được mà không cần load section khác.

## Naming convention

Folder: `{base-name}-distillate/`.
Index: `_index.md`.
Section: `{NN}-{topic-slug}.md` (NN = 01, 02, ...).
Topic slug: lowercase, kebab-case, ≤ 30 ký tự.

<!-- vbk-wm: 717a6f0475080977 · 9c12304f -->
