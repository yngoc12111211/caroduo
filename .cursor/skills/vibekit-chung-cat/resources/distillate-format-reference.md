# Distillate Format Reference

**Mục đích:** chuẩn format đầu ra của distillate để skill verify + downstream LLM consume nhất quán.

## Cấu trúc tổng thể

1. Frontmatter YAML (skill thêm – compressor KHÔNG include).
2. Headings cấp 2 (`##`) cho mỗi theme.
3. Bullets `- ` dưới mỗi heading.
4. Không deeper headings (không H3+ trong distillate).

## Frontmatter (single distillate)

```yaml
---
type: vibekit-distillate
sources:
  - '{relative path 1}'
  - '{relative path 2}'
downstream_consumer: '{consumer hoặc general}'
created: '{YYYY-MM-DD}'
token_estimate: N
parts: 1
---
```

## Frontmatter (split _index.md)

```yaml
---
type: vibekit-distillate-index
sources:
  - '{relative path từ folder distillate}'
downstream_consumer: '{consumer}'
created: '{date}'
token_estimate: N
parts: M
section_files:
  - '01-{slug}.md'
  - '02-{slug}.md'
---
```

## Body rules

Mỗi bullet self-contained – decoded mà không cần context khác.
Specific over generic (số / tên / version / ngày).
Relationship làm rõ ('X bởi vì Y', 'X chặn Y').
Dấu chấm phẩy nối mục ngắn related trong cùng bullet (vd 'API rate limit 100/s; reset mỗi phút; trả 429 khi vượt').
Không decorative formatting.
Không prose paragraph.

## Heading examples

`## Vấn đề & Động lực`
`## Người dùng & Phân khúc`
`## Quyết định Kỹ thuật`
`## Ràng buộc & Compliance`
`## Phạm vi (In / Out / Deferred)`
`## Bối cảnh Cạnh tranh`
`## Tiêu chí Thành công`
`## Alternative Bị Reject`
`## Câu hỏi Mở`
`## Rủi ro & Cơ hội`

## Section file (split)

Header 1 dòng đầu: 'This section covers [topic]. Part N of M from [source name].'
Sau đó các `##` theme + bullets như single.
Self-contained – KHÔNG reference section file khác.

<!-- vbk-wm: 717a6f0475080977 · 80cbd735 -->
