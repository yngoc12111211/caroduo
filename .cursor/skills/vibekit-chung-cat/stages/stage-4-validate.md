# Stage 4: Round-Trip Validate (--validate only)

## Mục Tiêu

Chứng minh distillate lossless bằng cách reconstruct source từ distillate alone + semantic diff.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Reconstructor TUYỆT ĐỐI KHÔNG có read access vào original sources.
- 🛑 Stage này tốn token đáng kể – chỉ dùng cho high-stakes documents.

## Trình Tự Hành Động

### 1. Spawn reconstructor

Dùng `agents/round-trip-reconstructor.md`.
Pass CHỈ distillate path (hoặc `_index.md` cho split).
Split distillate: spawn 1 reconstructor / section song song. Mỗi cái nhận section file + `_index.md` cho cross-cutting context.

### 2. Graceful degradation

Sub-agent unavailable: main agent KHÔNG thể thực hiện stage này (đã thấy original).
Report: 'Round-trip validation cần sub-agent support – skip.'

### 3. Receive reconstructions

Reconstructor return file paths của reconstruction (saved adjacent distillate).

### 4. Semantic diff

Đọc cả original sources + reconstructions.
Cho mỗi section original, đánh giá:
  • Core information có present trong reconstruction không?
  • Specific detail (số, tên, quyết định) có preserve không?
  • Relationship + rationale còn nguyên không?
  • Reconstruction có ADD thông tin không có trong original không? (indicator hallucination filling gaps)

### 5. Validation report

Save `{distillate-name}-validation-report.md`:
  ```markdown
  ---
  type: distillate-validation
  distillate: '{path}'
  sources: ['{paths}']
  created: '{date}'
  ---

  ## Validation Summary
  - Status: PASS | PASS_WITH_WARNINGS | FAIL
  - Information preserved: {%}
  - Gaps found: {count}
  - Hallucinations detected: {count}

  ## Gaps
  - {description} — Source: {original}, Section: {where}

  ## Hallucinations
  - {description} — appears to fill gap in: {section}

  ## Possible Gap Markers
  - {marker}
  ```

### 6. Fix pass nếu cần

Gaps found: offer targeted fix pass trên distillate (add missing info không full recompress).
Limit 2 fix passes max.

### 7. Cleanup

Xoá temporary reconstruction files sau khi report generated.

## Cập Nhật Frontmatter Artifact

- Validation report file riêng.

## Tiêu Chí Hoàn Tất Bước

- [ ] Validation report saved.
- [ ] Gaps + hallucinations đếm + fix passes trong limit.
- [ ] Reconstruction temp files cleaned.

<!-- vbk-wm: 717a6f0475080977 · 1bcfb808 -->
