# Bước 3: Detail Pass – Đào Sâu File Critical

## Mục Tiêu

Đi qua file critical với code reference cụ thể, tập trung vào logic mới + edge case.

## Quy Tắc Thực Thi Bắt Buộc

- 📋 MỌI reference dùng `path:line` format.
- 🛑 Không đi qua MỌI file – chỉ critical (≤ 5-7 file). File trivial gộp 1 dòng.

## Trình Tự Hành Động

### 1. Chọn file critical

Tiêu chí: số dòng thay đổi nhiều, security/perf-sensitive, logic phức tạp, modify public API.
Tối đa 5-7 file.

### 2. Mỗi file critical

**Path:** `path/to/file.ts`.
**Mục đích thay đổi:** 1-2 câu.
**Logic mới:** trích đoạn code quan trọng + giải thích.
**Reference:** `path/to/file.ts:42` cho từng điểm important.
**Edge case dự kiến:** null / empty / boundary / concurrent.
**Side effect:** I/O, mutation, network, cache invalidation.
**Reviewer attention:** 1-3 câu hỏi reviewer phải tự trả lời.

### 3. File trivial

Gộp thành 1 dòng: 'X file format/typo only.'

### 4. Pause point

Hỏi user: 'File nào còn unclear? Cần đi sâu hơn?'

## Cập Nhật Frontmatter Artifact

- Không tạo file.

## Tiêu Chí Hoàn Tất Bước

- [ ] 5-7 file critical đã đi qua.
- [ ] Mọi reference `path:line`.
- [ ] User clear với từng file.

<!-- vbk-wm: 717a6f0475080977 · 834b3189 -->
