# Stage 1: Analyze Sources

## Mục Tiêu

Validate inputs + chạy `scripts/analyze_sources.py` để có routing decision + grouping.

## Quy Tắc Thực Thi Bắt Buộc

- 🛑 KHÔNG đọc source documents trực tiếp – để compressor đọc.
- 📋 Caller phải truyền đầy đủ params cần thiết.

## Trình Tự Hành Động

### 1. Validate inputs

**source_documents** (bắt buộc): file paths / folder / glob.
**downstream_consumer** (tuỳ chọn): vd 'PRD creation', 'architecture design'. Khi có → filter signal vs noise. Khi omit → giữ tất cả.
**token_budget** (tuỳ chọn): target size. Vượt → trigger semantic splitting.
**output_path** (tuỳ chọn): nơi save. Mặc định: cạnh primary source với suffix `-distillate.md`.
**--validate** (flag): chạy stage 4 sau.

### 2. Chạy analyze_sources.py

Lệnh: `python scripts/analyze_sources.py --help` (xem usage trước).
Lệnh: `python scripts/analyze_sources.py <source_paths>`.
Output: total token estimate, routing recommendation (`single` / `fan-out`), grouping (nếu fan-out), split prediction.

### 3. Lưu state cho Stage 2

`routing` (single/fan-out).
`groups` (list khi fan-out, mỗi group: paths + topic).
`source_total_tokens`.
`split_prediction` (boolean: distillate cuối có cần split không).

### 4. Route Stage 2

Single: spawn 1 compressor với toàn source.
Fan-out: spawn N compressor cho N group, sau đó merge compressor.

## Cập Nhật Frontmatter Artifact

- Runtime state.

## Tiêu Chí Hoàn Tất Bước

- [ ] Đã chạy analyze script + có routing + grouping.
- [ ] Đã validate inputs.

<!-- vbk-wm: 717a6f0475080977 · 08aea888 -->
