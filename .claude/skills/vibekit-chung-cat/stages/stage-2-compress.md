# Stage 2: Compress

## Mục Tiêu

Spawn compressor sub-agent (single hoặc fan-out + merge), thu thập distillate content.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 Compressor MUST tải `resources/compression-rules.md` trước.
- 🛑 Compressor tham khảo `resources/distillate-format-reference.md` để biết format expected.
- 🛑 KHÔNG include frontmatter trong compressor output – skill xử lý sau.

## Trình Tự Hành Động

### 1. Single mode

Spawn 1 sub-agent dùng `agents/distillate-compressor.md` với toàn source paths.
Sub-agent return JSON: `{distillate_content, source_headings, source_named_entities, token_estimate, sections}`.

### 2. Fan-out mode

Spawn 1 compressor / group từ analysis output.
Mỗi compressor nhận chỉ paths của group → produce intermediate distillate.
Sau khi tất cả return: spawn 1 **merge compressor** dùng cùng `agents/distillate-compressor.md`.
Pass intermediate distillate contents (KHÔNG phải original files) làm input cho merge.
Merge job: cross-group dedupe + thematic regroup + final compression.
Cleanup intermediate distillate khỏi memory (không save disk).

### 3. Graceful degradation

Nếu spawn sub-agent unavailable: skill main đọc source documents + thực thi compression theo cùng instruction trong `agents/distillate-compressor.md`.
Fan-out degraded: process group tuần tự rồi merge.

## Cập Nhật Frontmatter Artifact

- Runtime: compressed_content + headings + entities + token_estimate.

## Tiêu Chí Hoàn Tất Bước

- [ ] Có distillate content + structured JSON.
- [ ] Headings + entities list để verify.

<!-- vbk-wm: 717a6f0475080977 · a0f8bd06 -->
