# Stage 3: Verify & Output

## Mục Tiêu

Completeness check + format check + determine single/split + save với frontmatter.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Tối đa 2 fix passes – không infinite loop.
- 🛑 Format không đạt chuẩn → fix pass thay vì recompress toàn bộ.

## Trình Tự Hành Động

### 1. Completeness check

Dùng `source_headings` + `source_named_entities` từ compressor.
Verify mỗi item appear trong distillate content.
Gap detected → send back compressor cho TARGETED fix pass (không full recompress).
Limit: 2 fix passes max.

### 2. Format check

Không prose paragraph (chỉ bullets).
Không decorative formatting (không bold để emphasize, không horizontal rule).
Không repeated information.
Mỗi bullet self-contained.
Themes delineate rõ với `##` headings.

### 3. Determine output format

**Single distillate** (≤~5,000 tokens hoặc không vượt token_budget):
  • Save 1 file với frontmatter:
    ```yaml
    ---
    type: vibekit-distillate
    sources: ['{relative path 1}', '{relative path 2}']
    downstream_consumer: '{consumer hoặc general}'
    created: '{date}'
    token_estimate: N
    parts: 1
    ---
    ```
**Split distillate** (>~5,000 tokens hoặc token_budget yêu cầu):
  • Tạo folder `{base-name}-distillate/`:
    ```
    {base-name}-distillate/
    ├── _index.md           # orientation, cross-cutting items, section manifest
    ├── 01-{topic-slug}.md  # self-contained section
    ├── 02-{topic-slug}.md
    └── 03-{topic-slug}.md
    ```
  • `_index.md` chứa: frontmatter sources (relative path từ folder), 3-5 bullet orientation, section manifest (filename + 1-line description), cross-cutting items spanning multiple sections.
  • Mỗi section file self-contained – loadable độc lập. Header 1 dòng: 'This section covers [topic]. Part N of M.'
  • Source paths trong frontmatter relative tới distillate location.

### 4. Measure distillate

Chạy `analyze_sources.py` trên file(s) cuối để có accurate token count.
Dùng `total_estimated_tokens` làm `distillate_total_tokens`.

### 5. Report results

Return JSON cấu trúc:
  ```json
  {
    "status": "complete",
    "distillate": "{path hoặc folder}",
    "section_distillates": ["{path1}", "{path2}"] hoặc null,
    "source_total_tokens": N,
    "distillate_total_tokens": N,
    "compression_ratio": "X:1",
    "source_documents": ["{path}"],
    "completeness_check": "pass" hoặc "pass_with_additions"
  }
  ```
`compression_ratio` = `source_total / distillate_total` format 'X:1' (vd '3.2:1').

### 6. Decide stage 4

`--validate` flag set → stage 4.
Else → done.

## Cập Nhật Frontmatter Artifact

- Distillate file: full frontmatter (single hoặc _index.md cho split).

## Tiêu Chí Hoàn Tất Bước

- [ ] Completeness pass (hoặc pass_with_additions).
- [ ] Format check pass.
- [ ] File saved với đúng layout.
- [ ] JSON result returned.

<!-- vbk-wm: 717a6f0475080977 · 435ac8a8 -->
